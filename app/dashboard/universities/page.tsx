import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { deleteUniversity } from "@/app/actions/universities"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

export default async function UniversitiesPage() {
  const universities = await prisma.universities.findMany({
    include: {
      students: true,
    },
    orderBy: {
      name: "asc",
    },
  })

  return (
    <div>
      <PageHeader
        title="Universities"
        description="Manage participating universities"
        actions={<Link href="/dashboard/universities/new" className="btn btn-primary">+ New University</Link>}
      />

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="px-6 py-3.5">
                University
              </th>

              <th className="px-6 py-3.5">
                Code
              </th>

              <th className="px-6 py-3.5">
                Students
              </th>

              <th className="px-6 py-3.5">
                Status
              </th>

              <th className="px-6 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {universities.map((university) => (
              <tr key={university.id} className="relative hover:bg-violet-50/40">
                <td data-label="University" className="px-6 py-4 text-sm font-medium text-slate-900">
                  <Link
                    href={`/dashboard/universities/${university.id}`}
                    className="after:absolute after:inset-0 hover:underline"
                  >
                    {university.name}
                  </Link>
                </td>

                <td data-label="Code" className="px-6 py-4 text-sm text-slate-600">
                  {university.code}
                </td>

                <td data-label="Students" className="px-6 py-4 text-sm text-slate-600">
                  {university.students.length}
                </td>

                <td data-label="Status" className="px-6 py-4 text-sm">
                  <StatusBadge status={university.is_active ? "Active" : "Inactive"} />
                </td>

                <td data-label="Actions" className="px-6 py-4 text-sm">
                  <div className="relative z-10 flex items-center justify-end gap-3">
                    <Link
                      href={`/dashboard/universities/${university.id}/edit`}
                      className="-my-1.5 inline-flex py-1.5 font-medium text-violet-700 hover:text-violet-900"
                    >
                      Edit
                    </Link>

                    <ActionForm action={deleteUniversity} className="flex flex-col items-end gap-1">
                      <input type="hidden" name="id" value={university.id} />

                      <SubmitButton
                        className="font-medium text-red-600 hover:underline"
                        confirm={`Delete ${university.name}? This can't be undone.`}
                      >
                        Delete
                      </SubmitButton>
                    </ActionForm>
                  </div>
                </td>
              </tr>
            ))}

            {universities.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-sm text-slate-500"
                >
                  No universities found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
