import { prisma } from "@/lib/prisma"
import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import StatusBadge from "@/app/dashboard/StatusBadge"


export default async function ParticipantsPage() {
  const participants = await prisma.participants.findMany({
    include: {
      students: {
        include: {
          universities: true,
        },
      },
      campaigns: true,
    },
    orderBy: {
      registered_at: "desc",
    },
  })

  const verified = participants.filter(
    (participant) => participant.status === "VERIFIED"
  ).length

  return (
    <div>
      <PageHeader
        title="Participants"
        description="Manage campaign participants"
        actions={
          <>
            <div className="card px-5 py-3">
              <p className="text-xs font-medium text-slate-500">Total</p>
              <p className="text-xl font-bold text-slate-900">
                {participants.length}
              </p>
            </div>

            <div className="card px-5 py-3">
              <p className="text-xs font-medium text-slate-500">Verified</p>
              <p className="text-xl font-bold text-emerald-600">{verified}</p>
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
                University
              </th>
              <th className="px-6 py-3.5">
                Campaign
              </th>
              <th className="px-6 py-3.5">
                Status
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {participants.map((participant) => {
              const student = participant.students

              return (
                <tr
                  key={participant.id}
                  className="relative transition hover:bg-violet-50/40"
                >
                  <td data-label="Participant" className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                        {participant.participant_code.slice(-2)}
                      </span>

                      <div>
                        <Link
                          href={`/dashboard/participants/${participant.id}`}
                          className="font-mono text-sm font-semibold text-slate-900 after:absolute after:inset-0 hover:text-violet-700 hover:underline"
                        >
                          {participant.participant_code}
                        </Link>

                        <p className="text-xs text-slate-500">
                          Telegram ID {String(student.telegram_id)}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td data-label="University" className="px-6 py-4 text-sm text-slate-700">
                    {student.universities?.name ? (
                      <span title={student.universities.name} className="block max-w-[16rem] truncate">
                        {student.universities.name}
                      </span>
                    ) : (
                      <span className="text-slate-400">Not assigned</span>
                    )}
                  </td>

                  <td data-label="Campaign" className="px-6 py-4 text-sm text-slate-700">
                    {participant.campaigns.name}
                  </td>

                  <td data-label="Status" className="px-6 py-4">
                    <StatusBadge status={participant.status} />
                  </td>
                </tr>
              )
            })}

            {participants.length === 0 && (
              <tr>
                <td
                  colSpan={4}
                  className="px-6 py-12 text-center text-sm text-slate-500"
                >
                  No participants yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
