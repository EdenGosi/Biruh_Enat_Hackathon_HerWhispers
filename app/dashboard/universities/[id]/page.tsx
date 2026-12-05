import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"

type UniversityDetailPageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function UniversityDetailPage({
  params,
}: UniversityDetailPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const university = await prisma.universities.findUnique({
    where: { id },
    include: {
      students: {
        orderBy: { created_at: "desc" },
        include: {
          participants: {
            select: { participant_code: true },
            orderBy: { registered_at: "desc" },
            take: 1,
          },
        },
      },
      assessment_universities: {
        include: {
          assessments: true,
        },
      },
    },
  })

  if (!university) {
    notFound()
  }

  const field = (label: string, value: string | null | undefined) => (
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
        title={university.name}
        description="University details and enrolled students"
        back={{ href: "/dashboard/universities", label: "Universities" }}
        actions={<Link href={`/dashboard/universities/${university.id}/edit`} className="btn btn-primary">Edit University</Link>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field("Code", university.code)}
            {field(
              "Status",
              university.is_active ? "ACTIVE" : "INACTIVE"
            )}
            {field(
              "Created",
              formatDate(university.created_at)
            )}
            {field(
              "Updated",
              formatDate(university.updated_at)
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Students
          </h2>

          <p className="text-3xl font-bold text-slate-900">
            {university.students.length}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Enrolled at this university
          </p>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Linked Assessments
          </h2>

          {university.assessment_universities.length === 0 ? (
            <p className="text-sm text-slate-500">
              No assessments linked yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {university.assessment_universities.map((link) => (
                <li
                  key={link.assessment_id}
                  className="text-sm text-slate-900"
                >
                  {link.assessments.title}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <div className="border-b px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Enrolled Students
          </h2>
        </div>

        {university.students.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            No students are enrolled at this university yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-6 py-3.5">Telegram ID</th>
                  <th className="px-6 py-3.5">HerWhispers code</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Joined</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {university.students.map((student) => (
                  <tr key={student.id} className="hover:bg-violet-50/40">
                    <td data-label="Telegram ID" className="px-6 py-3">
                      <Link
                        href={`/dashboard/students/${student.id}`}
                        className="font-mono font-medium text-slate-900 hover:underline"
                      >
                        {String(student.telegram_id)}
                      </Link>
                    </td>
                    <td data-label="HerWhispers code" className="whitespace-nowrap px-6 py-3 font-mono text-slate-700">
                      {student.participants[0]?.participant_code ?? "—"}
                    </td>
                    <td data-label="Status" className="px-6 py-3">
                      <StatusBadge status={student.status} />
                    </td>
                    <td data-label="Joined" className="whitespace-nowrap px-6 py-3 text-slate-500">
                      {formatDate(student.created_at)}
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
