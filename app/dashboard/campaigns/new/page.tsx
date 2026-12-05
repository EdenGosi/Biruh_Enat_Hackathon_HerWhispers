import PageHeader from "@/app/dashboard/PageHeader";
import { prisma } from "@/lib/prisma";
import CampaignForm from "./CampaignForm";

export default async function NewCampaignPage() {
  const assessments = await prisma.assessments.findMany({
    where: { is_active: true },
    select: { id: true, title: true },
    orderBy: { created_at: "desc" },
  });

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Create Campaign"
        description="Create a new HerWhispers support campaign."
        back={{ href: "/dashboard/campaigns", label: "Campaigns" }}
      />

      <CampaignForm assessments={assessments} />
    </div>
  );
}
