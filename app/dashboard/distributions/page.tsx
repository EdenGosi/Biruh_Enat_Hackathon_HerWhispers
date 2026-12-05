import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { formatDate } from "@/lib/format"
import PageHeader from "@/app/dashboard/PageHeader"
import StatusBadge from "@/app/dashboard/StatusBadge"

export default async function DistributionsPage() {
  const distributions = await prisma.distributions.findMany({
    include: {
      participants: {
        include: {
          students: true,
          campaigns: true,
        },
      },
    },
    orderBy: {
      distributed_at: "desc",
    },
  })

  const totalQuantity = distributions.reduce(
    (sum, distribution) => sum + (distribution.quantity ?? 0),
    0
  )

  return (
    <div>
      <PageHeader
        title="Supported Students"
        description="Students who have received their products, with what they got and when"
        actions={
          <>
            <div className="card px-5 py-3">
              <p className="text-xs font-medium text-slate-500">Times supported</p>
              <p className="text-xl font-bold text-slate-900">
                {distributions.length}
              </p>
            </div>

            <div className="card px-5 py-3">
              <p className="text-xs font-medium text-slate-500">
                Products handed out
              </p>
              <p className="text-xl font-bold text-violet-600">
                {totalQuantity}
              </p>
            </div>
          </>
        }
      />

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="px-6 py-3.5">
                Participant
              </th>
              <th className="px-6 py-3.5">
                Campaign
              </th>
              <th className="px-6 py-3.5">
                Products received
              </th>
              <th className="px-6 py-3.5">
                Date
              </th>
              <th className="px-6 py-3.5">
                Status
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {distributions.map((distribution) => {
              return (
                <tr
                  key={distribution.id}
                  className="relative transition hover:bg-violet-50/40"
                >
                  <td data-label="Participant" className="px-6 py-4">
                    <Link
                      href={`/dashboard/participants/${distribution.participant_id}`}
                      className="font-mono text-sm font-semibold text-slate-900 after:absolute after:inset-0 hover:text-violet-700 hover:underline"
                    >
                      {distribution.participants?.participant_code ?? "—"}
                    </Link>
                  </td>

                  <td data-label="Campaign" className="px-6 py-4 text-sm text-slate-700">
                    <Link
                      href={`/dashboard/campaigns/${distribution.campaign_id}/participants`}
                      className="relative z-10 hover:text-violet-700 hover:underline"
                    >
                      {distribution.participants?.campaigns?.name ?? "—"}
                    </Link>
                  </td>

                  <td data-label="Products received" className="px-6 py-4 text-sm font-semibold text-slate-900">
                    {distribution.quantity ?? "—"}
                  </td>

                  <td data-label="Date" className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                    {formatDate(distribution.distributed_at)}
                  </td>

                  <td data-label="Status" className="px-6 py-4">
                    <StatusBadge status={distribution.status} />
                  </td>
                </tr>
              )
            })}

            {distributions.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-12 text-center text-sm text-slate-500"
                >
                  No one has received products yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
