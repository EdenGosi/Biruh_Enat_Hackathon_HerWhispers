import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { completeCampaign, publishCampaign } from "@/app/actions/campaigns"
import SubmitButton from "@/app/dashboard/SubmitButton"
import { formatDate } from "@/lib/format"
import { syncCampaignStatuses } from "@/lib/campaigns"

export default async function CampaignsPage() {
await syncCampaignStatuses()

const campaigns = await prisma.campaigns.findMany({
include: {
assessments: true,
participants: true,
},
orderBy: {
created_at: "desc",
},
})

  return (
    <div>
      <PageHeader
        title="Campaigns"
        description="Manage HerWhispers support campaigns."
        actions={<Link href="/dashboard/campaigns/new" className="btn btn-primary">+ New Campaign</Link>}
      />

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead>
            <tr>
              <th className="px-6 py-3.5">Campaign</th>
              <th className="px-6 py-3.5">Assessment</th>
              <th className="px-6 py-3.5">Registration</th>
              <th className="px-6 py-3.5">Distribution Date</th>
              <th className="px-6 py-3.5">Participants</th>
              <th className="px-6 py-3.5">Status</th>
              <th className="px-6 py-3.5">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {campaigns.map((campaign) => (
              <tr key={campaign.id} className="relative hover:bg-violet-50/40">
                <td data-label="Campaign" className="px-6 py-5">
                  <Link
                    href={`/dashboard/campaigns/${campaign.id}/participants`}
                    className="font-medium text-slate-900 after:absolute after:inset-0 hover:text-violet-700 hover:underline"
                  >
                    {campaign.name}
                  </Link>
                  <div className="mt-1 max-w-xs text-xs text-slate-500">
                    {campaign.description || "No description provided"}
                  </div>
                </td>

                <td data-label="Assessment" className="px-6 py-5 text-slate-600">
                  {campaign.assessments.title}
                </td>

                <td data-label="Registration" className="whitespace-nowrap px-6 py-5 text-slate-600">
                  {formatDate(campaign.registration_start)} –{" "}
                  {formatDate(campaign.registration_end)}
                </td>

                <td data-label="Distribution Date" className="whitespace-nowrap px-6 py-5 text-slate-600">
                  {campaign.distribution_date
                    ? formatDate(campaign.distribution_date)
                    : "Not scheduled"}
                </td>

                <td data-label="Participants" className="px-6 py-5 text-slate-600">
                  {campaign.participants.length}
                </td>

                <td data-label="Status" className="px-6 py-5">
                  <StatusBadge status={campaign.status} />
                </td>

                <td data-label="Action" className="relative z-10 px-6 py-5">
                  {["ACTIVE", "REGISTRATION_CLOSED", "DISTRIBUTION"].includes(campaign.status) ? (
                    <form action={completeCampaign}>
                      <input type="hidden" name="campaignId" value={campaign.id} />
                      <SubmitButton
                        className="btn btn-secondary"
                        confirm={`Mark ${campaign.name} as completed? It can't be reopened.`}
                      >
                        Complete
                      </SubmitButton>
                    </form>
                  ) : campaign.status === "DRAFT" ? (
                    <form action={publishCampaign}>
                      <input type="hidden" name="campaignId" value={campaign.id} />
                      <SubmitButton className="btn btn-secondary">Publish</SubmitButton>
                    </form>
                  ) : (
                    <span className="text-sm text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}

            {campaigns.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <p className="font-medium text-slate-900">No campaigns found</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Create a campaign to see it listed here.
                  </p>
                  <Link
                    href="/dashboard/campaigns/new"
                    className="btn btn-primary mt-4"
                  >
                    Create Campaign
                  </Link>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
