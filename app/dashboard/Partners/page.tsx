import Link from "next/link"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { deletePartner } from "@/app/actions/partners"
import PageHeader from "../PageHeader"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

export default async function PartnersPage() {
  const partners = await prisma.partners.findMany({
    include: {
      partner_contributions: true,
    },
    orderBy: {
      company_name: "asc",
    },
  })

  return (
    <div>
      <PageHeader
        title="Partners"
        description="Manage campaign partners and contributions"
        actions={<Link href="/dashboard/Partners/new" className="btn btn-primary">+ New Partner</Link>}
      />

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className="px-6 py-3.5">
                  Company
                </th>

                <th className="px-6 py-3.5">
                  Contact
                </th>

                <th className="px-6 py-3.5">
                  Contributions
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
              {partners.map((partner) => (
                <tr key={partner.id} className="border-b last:border-b-0 hover:bg-violet-50/40">
                  <td data-label="Company" className="px-6 py-4">
                    <div className="font-medium text-slate-900">
                      <Link
                        href={`/dashboard/Partners/${partner.id}`}
                        className="hover:underline"
                      >
                        {partner.company_name}
                      </Link>
                    </div>

                    {partner.email && (
                      <div className="mt-1 text-xs text-slate-500">
                        {partner.email}
                      </div>
                    )}
                  </td>

                  <td data-label="Contact" className="px-6 py-4 text-slate-600">
                    {partner.contact_person ?? "—"}
                  </td>

                  <td data-label="Contributions" className="px-6 py-4 text-slate-600">
                    {partner.partner_contributions.length}
                  </td>

                  <td data-label="Status" className="px-6 py-4">
                    <StatusBadge status={partner.is_active ? "Active" : "Inactive"} />
                  </td>

                  <td data-label="Actions" className="px-6 py-4">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/dashboard/Partners/${partner.id}/edit`}
                        className="text-sm -my-1.5 inline-flex py-1.5 font-medium text-violet-700 hover:text-violet-900"
                      >
                        Edit
                      </Link>

                      <ActionForm action={deletePartner} className="flex flex-col items-end gap-1">
                        <input type="hidden" name="id" value={partner.id} />

                        <SubmitButton
                          className="text-sm font-medium text-red-600 hover:underline"
                          confirm={`Delete ${partner.company_name}? This can't be undone.`}
                        >
                          Delete
                        </SubmitButton>
                      </ActionForm>
                    </div>
                  </td>
                </tr>
              ))}

              {partners.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    No partners found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
