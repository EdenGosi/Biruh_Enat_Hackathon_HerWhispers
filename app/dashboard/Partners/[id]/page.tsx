import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"
import CategoryBadge from "@/app/dashboard/CategoryBadge"

type PartnerDetailPageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function PartnerDetailPage({
  params,
}: PartnerDetailPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const partner = await prisma.partners.findUnique({
    where: { id },
    include: {
      partner_contributions: {
        include: {
          campaigns: true,
          products: true,
        },
        orderBy: { created_at: "desc" },
      },
    },
  })

  if (!partner) {
    notFound()
  }

  const totalContributed = partner.partner_contributions
    .filter((contribution) => contribution.delivery_status !== "CANCELLED")
    .reduce((sum, contribution) => sum + contribution.quantity, 0)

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
        title={partner.company_name}
        description="Partner details and campaign contributions"
        back={{ href: "/dashboard/Partners", label: "Partners" }}
        actions={
          <>
            <Link
              href={`/dashboard/contributions/new?partner=${partner.id}`}
              className="btn btn-primary"
            >
              + Record donation
            </Link>

            <Link
              href={`/dashboard/Partners/${partner.id}/edit`}
              className="btn btn-secondary"
            >
              Edit Partner
            </Link>
          </>
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Contact
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field("Contact person", partner.contact_person)}
            {field("Phone", partner.phone)}
            {field("Email", partner.email)}
            {field("Address", partner.address)}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field("Status", <StatusBadge status={partner.is_active ? "Active" : "Inactive"} />)}
            {field(
              "Created",
              formatDate(partner.created_at)
            )}
            {field(
              "Updated",
              formatDate(partner.updated_at)
            )}
            {field("Contributions", String(partner.partner_contributions.length))}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Total Contributed
          </h2>

          <p className="text-3xl font-bold text-slate-900">
            {totalContributed.toLocaleString()}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Units, excluding cancelled contributions
          </p>
        </div>
      </div>

      <div className="card mt-4">
        <div className="border-b px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Campaign Contributions
          </h2>
        </div>

        {partner.partner_contributions.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            This partner has not made any contributions yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-6 py-3.5">
                    Category
                  </th>
                  <th className="px-6 py-3.5">
                    Campaign
                  </th>
                  <th className="px-6 py-3.5">
                    Quantity
                  </th>
                  <th className="px-6 py-3.5">
                    Type
                  </th>
                  <th className="px-6 py-3.5">
                    Delivery
                  </th>
                  <th className="px-6 py-3.5">
                    Created
                  </th>
                </tr>
              </thead>
  
              <tbody className="divide-y divide-slate-100">
                {partner.partner_contributions.map((contribution) => (
                  <tr key={contribution.id} className="hover:bg-violet-50/40">
                    <td data-label="Category" className="px-6 py-3 font-medium text-slate-900">
                      <CategoryBadge category={contribution.products.category} />
                    </td>
                    <td data-label="Campaign" className="px-6 py-3 text-slate-700">
                      {contribution.campaigns?.name ?? "Shared pool"}
                    </td>
                    <td data-label="Quantity" className="px-6 py-3 text-slate-700">
                      {contribution.quantity.toLocaleString()}
                    </td>
                    <td data-label="Type" className="px-6 py-3 text-slate-700">
                      {contribution.contribution_type === "PHYSICAL_PRODUCT" ? "Physical product" : "Paid to manufacturer"}
                    </td>
                    <td data-label="Delivery" className="px-6 py-3">
                      <StatusBadge status={contribution.delivery_status} />
                    </td>
                    <td data-label="Created" className="whitespace-nowrap px-6 py-3 text-slate-500">
                      {formatDate(contribution.created_at)}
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
