import PageHeader from "@/app/dashboard/PageHeader"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { updateStudent } from "@/app/actions/students"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

type EditStudentPageProps = {
  params: Promise<{
    id: string
  }>
}


function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export default async function EditStudentPage({
  params,
}: EditStudentPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const [student, universities] = await Promise.all([
    prisma.students.findUnique({
      where: { id },
    }),
    prisma.universities.findMany({
      where: { is_active: true },
      orderBy: { name: "asc" },
    }),
  ])

  if (!student) {
    notFound()
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Edit Student"
        description={`Telegram ID ${String(student.telegram_id)} cannot be changed.`}
        back={{ href: "/dashboard/students", label: "Students" }}
      />

      <ActionForm
        action={updateStudent}
        className="card space-y-6 p-6"
      >
        <input type="hidden" name="id" value={student.id} />

        <div>
          <label
            htmlFor="university_id"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            University
            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          <select
            id="university_id"
            name="university_id"
            defaultValue={student.university_id ?? ""}
            className="w-full"
          >
            <option value="">Not assigned</option>

            {universities.map((university) => (
              <option key={university.id} value={university.id}>
                {university.name}
              </option>
            ))}
          </select>
        </div>

        <SubmitButton className="btn btn-primary w-full">Save Changes</SubmitButton>
      </ActionForm>
    </div>
  )
}
