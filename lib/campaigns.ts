import { prisma } from "@/lib/prisma"

export async function syncCampaignStatuses() {
  const now = new Date()

  // Registration is over: stop accepting students. Only the admin
  // "Complete" action marks a campaign COMPLETED.
  await prisma.campaigns.updateMany({
    where: { status: "ACTIVE", registration_end: { lt: now } },
    data: { status: "REGISTRATION_CLOSED", updated_at: now },
  })

  const activeCampaign = await prisma.campaigns.findFirst({
    where: { status: "ACTIVE" },
  })

  if (activeCampaign) {
    return activeCampaign
  }

  // Only scheduled (UPCOMING) campaigns open by themselves, and only
  // when their assessment is active and has questions. Drafts never do.
  const nextCampaign = await prisma.campaigns.findFirst({
    where: {
      status: "UPCOMING",
      registration_start: { lte: now },
      registration_end: { gte: now },
      assessments: { is_active: true, questions: { some: {} } },
    },
    orderBy: { registration_start: "asc" },
  })

  return nextCampaign
    ? prisma.campaigns.update({
        where: { id: nextCampaign.id },
        data: { status: "ACTIVE", updated_at: now },
      })
    : null
}

/*
 * Get the active campaign together with
 * its assessment, questions, and answer options.
 *
 * This is used by the Telegram bot.
 */
export async function getActiveCampaign() {
  const campaign = await syncCampaignStatuses()

  if (!campaign) {
    return null
  }

  return prisma.campaigns.findUnique({
    where: {
      id: campaign.id,
    },
    include: {
      assessments: {
        include: {
          questions: {
            include: {
              answer_options: true,
            },
            orderBy: {
              order_index: "asc",
            },
          },
        },
      },
    },
  })
}