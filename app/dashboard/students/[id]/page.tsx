import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"
import DeleteStudentButton from "../DeleteStudentButton"

type StudentDetailPageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function StudentDetailPage({
  params,
}: StudentDetailPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const student = await prisma.students.findUnique({
    where: { id },
    include: {
      universities: true,
      participants: {
        include: {
          campaigns: true,
        },
        orderBy: { registered_at: "desc" },
      },
      assessment_attempts: {
        include: {
          assessments: true,
          campaigns: true,
        },
        orderBy: { started_at: "desc" },
      },
    },
  })

  if (!student) {
    notFound()
  }

  const studentLabel =
    student.participants[0]?.participant_code ??
    `Telegram ID ${String(student.telegram_id)}`

  const field = (label: string, value: React.ReactNode) => (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm text-slate-900">
        {value ?? <span className="text-slate-400">—</span>}
      </p>
    </div>
  )

  return (
    <div>
      <PageHeader
        title={studentLabel}
        description="Student details and activity"
        back={{ href: "/dashboard/students", label: "Students" }}
        actions={
          <>
            <DeleteStudentButton
              studentId={student.id}
              studentName={studentLabel}
              redirectTo="/dashboard/students"
              className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50"
            />

            <Link
              href={`/dashboard/students/${student.id}/edit`}
              className="btn btn-primary"
            >
              Edit Student
            </Link>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Profile
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field("Telegram ID", String(student.telegram_id))}
            {field(
              "HerWhispers code",
              student.participants[0]?.participant_code ?? null
            )}
            {field("University", student.universities?.name)}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Status
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field("Status", <StatusBadge status={student.status} />)}
            {field(
              "Created",
              formatDate(student.created_at)
            )}
            {field(
              "Updated",
              formatDate(student.updated_at)
            )}
            {field(
              "Campaigns joined",
              String(student.participants.length)
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Assessment Attempts
          </h2>

          {student.assessment_attempts.length === 0 ? (
            <p className="text-sm text-slate-500">
              No assessment attempts yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {student.assessment_attempts.map((attempt) => (
                <li
                  key={attempt.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {attempt.assessments.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      Score {attempt.total_score}
                    </p>
                  </div>

                  <StatusBadge status={attempt.result ?? "Pending"} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <div className="border-b px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Campaign Participation
          </h2>
        </div>

        {student.participants.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            This student has not joined any campaigns yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-6 py-3.5">
                    Campaign
                  </th>
                  <th className="px-6 py-3.5">
                    Participant code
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
                {student.participants.map((participant) => (
                  <tr key={participant.id}>
                    <td data-label="Campaign" className="px-6 py-3 text-slate-900">
                      <Link
                        href={`/dashboard/campaigns/${participant.campaign_id}/participants`}
                        className="hover:text-violet-700 hover:underline"
                      >
                        {participant.campaigns.name}
                      </Link>
                    </td>
                    <td data-label="Participant code" className="px-6 py-3 text-slate-700">
                      <Link
                        href={`/dashboard/participants/${participant.id}`}
                        className="font-medium text-violet-700 hover:underline"
                      >
                        {participant.participant_code}
                      </Link>
                    </td>
                    <td data-label="Status" className="px-6 py-3">
                      <StatusBadge status={participant.status} />
                    </td>
                    <td data-label="Registered" className="whitespace-nowrap px-6 py-3 text-slate-500">
                      {formatDate(participant.registered_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
