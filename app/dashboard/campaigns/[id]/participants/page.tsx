import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"

type PageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function CampaignParticipantsPage({
  params,
}: PageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const campaign =
    await prisma.campaigns.findUnique({
      where: {
        id,
      },
      include: {
        participants: {
          include: {
            students: {
              include: {
                universities: true,
              },
            },
          },
          orderBy: {
            registered_at: "desc",
          },
        },
      },
    })

  if (!campaign) {
    notFound()
  }

  return (
    <div>
      <div>
        <PageHeader
          title={campaign.name}
          description="Manage students who qualified for this campaign."
          back={{ href: "/dashboard/campaigns", label: "Campaigns" }}
        />

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Participants
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {campaign.participants.length}
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Allocated
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {
                campaign.participants.filter(
                  (participant) =>
                    participant.status ===
                    "ALLOCATED"
                ).length
              }
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Supported
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {
                campaign.participants.filter(
                  (participant) =>
                    participant.status ===
                    "SUPPORTED"
                ).length
              }
            </p>
          </div>

        </div>

        {/* Table */}
        <div className="card mt-8 overflow-hidden">

          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-bold text-slate-900">
              Participants
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Students who qualified for this campaign.
            </p>
          </div>

          {campaign.participants.length === 0 ? (
            <div className="p-12 text-center">

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                ○
              </div>

              <p className="mt-4 font-semibold text-slate-800">
                No participants yet
              </p>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Eligible students will appear here after completing
                the assessment.
              </p>

            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left">

                <thead>
                  <tr>

                    <th className="px-6 py-3.5">
                      Participant
                    </th>

                    <th className="px-6 py-3.5">
                      Telegram ID
                    </th>

                    <th className="px-6 py-3.5">
                      University
                    </th>

                    <th className="px-6 py-3.5">
                      Status
                    </th>

                    <th className="px-6 py-3.5">
                      Registered
                    </th>

                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {campaign.participants.map(
                    (participant) => (
                      <tr
                        key={participant.id}
                        className="relative transition hover:bg-slate-50"
                      >

                        <td data-label="Participant" className="px-6 py-4">
                          <Link
                            href={`/dashboard/participants/${participant.id}`}
                            className="font-mono text-sm font-bold text-slate-800 after:absolute after:inset-0 hover:text-violet-700 hover:underline"
                          >
                            {participant.participant_code}
                          </Link>
                        </td>

                        <td data-label="Telegram ID" className="px-6 py-4">
                          <p className="font-mono text-sm text-slate-800">
                            {String(participant.students.telegram_id)}
                          </p>
                        </td>

                        <td data-label="University" className="px-6 py-4 text-sm text-slate-600">
                          <span title={participant.students.universities?.name} className="block max-w-[16rem] truncate">
                            {participant.students.universities?.name ?? "—"}
                          </span>
                        </td>

                        <td data-label="Status" className="px-6 py-4">
                          <StatusBadge status={participant.status} />
                        </td>

                        <td data-label="Registered" className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                          {formatDate(participant.registered_at)}
                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>
            </div>
          )}

        </div>

      </div>
    </div>
  )
}