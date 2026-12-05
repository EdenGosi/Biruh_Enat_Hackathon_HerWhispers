"use server";

import { requireAdmin } from "@/lib/auth"

import { prisma } from "@/lib/prisma";
import { syncCampaignStatuses } from "@/lib/campaigns";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { save, type FormState } from "@/lib/forms";

// datetime-local sends "YYYY-MM-DDTHH:mm" with no zone; admins enter Ethiopia time (UTC+3, no DST),
// but the server runs in UTC.
function parseEthiopiaDateTime(value: string) {
  return new Date(`${value}:00+03:00`);
}

export async function createCampaign(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireAdmin()

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const assessmentId = String(formData.get("assessment_id") ?? "").trim();

  const registrationStartValue = String(
    formData.get("registration_start") ?? "",
  ).trim();
  const registrationEndValue = String(
    formData.get("registration_end") ?? "",
  ).trim();
  const distributionDateValue = String(
    formData.get("distribution_date") ?? "",
  ).trim();

  const errors: Record<string, string> = {};

  // Required text fields
  if (!name) errors.name = "Campaign name is required.";
  if (!assessmentId) errors.assessment_id = "Assessment is required.";
  if (!registrationStartValue)
    errors.registration_start = "Registration start is required.";
  if (!registrationEndValue)
    errors.registration_end = "Registration end is required.";

  const registrationStart = registrationStartValue
    ? parseEthiopiaDateTime(registrationStartValue)
    : null;
  const registrationEnd = registrationEndValue
    ? parseEthiopiaDateTime(registrationEndValue)
    : null;

  if (registrationStart && Number.isNaN(registrationStart.getTime())) {
    errors.registration_start = "Invalid registration start date.";
  }
  if (registrationEnd && Number.isNaN(registrationEnd.getTime())) {
    errors.registration_end = "Invalid registration end date.";
  }

  // Date ordering check
  if (
    registrationStart &&
    registrationEnd &&
    !errors.registration_start &&
    !errors.registration_end &&
    registrationEnd <= registrationStart
  ) {
    errors.registration_end =
      "Registration end must be after registration start.";
  } else if (registrationEnd && registrationEnd < new Date()) {
    errors.registration_end = "Registration end is already in the past.";
  }

  // Distribution date — optional
  let distributionDate: Date | null = null;
  if (distributionDateValue) {
    distributionDate = parseEthiopiaDateTime(distributionDateValue);
    if (Number.isNaN(distributionDate.getTime())) {
      errors.distribution_date = "Invalid distribution date.";
    } else if (registrationStart && distributionDate < registrationStart) {
      errors.distribution_date =
        "Distribution date can't be before registration starts.";
    }
  }

  // If anything failed, return errors instead of throwing
  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  // ----- All valid from here -----

  const now = new Date();

  const activeCampaign = await prisma.campaigns.findFirst({
    where: { status: "ACTIVE" },
  });

  // Open now if nothing else is running; otherwise queue it. It opens by
  // itself once the running campaign ends (see syncCampaignStatuses).
  const status =
    !activeCampaign && registrationStart! <= now ? "ACTIVE" : "UPCOMING";

  const failed = await save(() => prisma.campaigns.create({
      data: {
        name,
        description: description || null,
        assessment_id: assessmentId,
        registration_start: registrationStart!,
        registration_end: registrationEnd!,
        distribution_date: distributionDate,
        status,
      },
  }));
  if (failed) return failed;

  // Sync campaign statuses to ensure correct states
  await syncCampaignStatuses();

  revalidatePath("/dashboard/campaigns");
  revalidatePath("/dashboard");
  redirect("/dashboard/campaigns");
}

/* DRAFT -> UPCOMING: the campaign opens when its registration window starts. */
export async function publishCampaign(formData: FormData) {
  await requireAdmin()

  await prisma.campaigns.updateMany({
    where: { id: String(formData.get("campaignId") ?? ""), status: "DRAFT" },
    data: { status: "UPCOMING", updated_at: new Date() },
  });
  await syncCampaignStatuses();
  revalidatePath("/dashboard/campaigns");
  revalidatePath("/dashboard");
}

export async function completeCampaign(formData: FormData) {
  await requireAdmin()

  const campaignId = String(formData.get("campaignId") ?? "").trim();

  if (!campaignId) {
    throw new Error("Campaign ID is required.");
  }

  const campaign = await prisma.campaigns.findUnique({
    where: { id: campaignId },
  });

  if (!campaign) {
    throw new Error("Campaign not found.");
  }

  if (campaign.status === "COMPLETED") {
    return;
  }

  await prisma.campaigns.update({
    where: { id: campaignId },
    data: {
      status: "COMPLETED",
      updated_at: new Date(),
    },
  });

  // Opens the next scheduled campaign, if any (drafts stay drafts).
  await syncCampaignStatuses();

  revalidatePath("/dashboard/campaigns");
  revalidatePath("/dashboard");
  redirect("/dashboard/campaigns");
}
