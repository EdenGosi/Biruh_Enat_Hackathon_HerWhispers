import PageHeader from "@/app/dashboard/PageHeader"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { updateUniversity } from "@/app/actions/universities"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

type EditUniversityPageProps = {
  params: Promise<{
    id: string
  }>
}


function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export default async function EditUniversityPage({
  params,
}: EditUniversityPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const university = await prisma.universities.findUnique({
    where: { id },
  })

  if (!university) {
    notFound()
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Edit University"
        description="Update this university's details."
        back={{ href: "/dashboard/universities", label: "Universities" }}
      />

      <ActionForm
        action={updateUniversity}
        className="card space-y-6 p-6"
      >
        <input type="hidden" name="id" value={university.id} />

        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            University name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            required
            defaultValue={university.name}
            className="w-full"
          />
        </div>

        <div>
          <label
            htmlFor="code"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Code
          </label>

          <input
            id="code"
            name="code"
            type="text"
            required
            defaultValue={university.code}
            className="w-full"
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            defaultChecked={university.is_active}
          />

          <label htmlFor="is_active" className="text-sm text-slate-700">
            Active and accepting students
          </label>
        </div>

        <SubmitButton className="btn btn-primary w-full">Save Changes</SubmitButton>
      </ActionForm>
    </div>
  )
}
