import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"

type ProductDetailPageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const product = await prisma.products.findUnique({
    where: { id },
    include: {
      campaign_products: {
        include: {
          campaigns: true,
          allocation_rules: true,
        },
      },
      partner_contributions: {
        include: {
          partners: true,
          campaigns: true,
        },
        orderBy: { created_at: "desc" },
      },
    },
  })

  if (!product) {
    notFound()
  }

  const totalContributed = product.partner_contributions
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
        title={product.name}
        description="Product details, campaigns and contributions"
        back={{ href: "/dashboard/Products", label: "Inventory" }}
        actions={<Link href={`/dashboard/Products/${product.id}/edit`} className="btn btn-primary">Edit Product</Link>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            {field("Unit", product.unit)}
            {field("Status", <StatusBadge status={product.is_active ? "Active" : "Inactive"} />)}
            {field("Description", product.description)}
            {field(
              "Created",
              formatDate(product.created_at)
            )}
          </div>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Contributed
          </h2>

          <p className="text-3xl font-bold text-slate-900">
            {totalContributed.toLocaleString()}
          </p>

          <p className="mt-1 text-sm text-slate-500">
            {product.unit} from {product.partner_contributions.length}{" "}
            {product.partner_contributions.length === 1
              ? "contribution"
              : "contributions"}
          </p>
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">
            Campaigns
          </h2>

          {product.campaign_products.length === 0 ? (
            <p className="text-sm text-slate-500">
              Not used in any campaign yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {product.campaign_products.map((link) => (
                <li
                  key={`${link.campaign_id}-${link.product_id}`}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="text-slate-900">
                    {link.campaigns.name}
                  </span>

                  {link.allocation_rules && (
                    <span className="text-xs text-slate-500">
                      {link.allocation_rules.quantity_per_participant}{" "}
                      {product.unit}/student
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <div className="border-b px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Partner Contributions
          </h2>
        </div>

        {product.partner_contributions.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            No partner contributions recorded for this product yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-6 py-3.5">
                    Partner
                  </th>
                  <th className="px-6 py-3.5">
                    Campaign
                  </th>
                  <th className="px-6 py-3.5">
                    Quantity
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
                {product.partner_contributions.map((contribution) => (
                  <tr key={contribution.id} className="hover:bg-violet-50/40">
                    <td data-label="Partner" className="px-6 py-3 font-medium text-slate-900">
                      {contribution.partners.company_name}
                    </td>
                    <td data-label="Campaign" className="px-6 py-3 text-slate-700">
                      {contribution.campaigns?.name ?? "Shared pool"}
                    </td>
                    <td data-label="Quantity" className="px-6 py-3 text-slate-700">
                      {contribution.quantity.toLocaleString()}{" "}
                      {product.unit}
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
