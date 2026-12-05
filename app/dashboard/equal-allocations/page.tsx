import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import { prisma } from "@/lib/prisma"
import { getEqualAllocationPreview } from "@/lib/allocations"
import CategoryBadge from "@/app/dashboard/CategoryBadge"

export const dynamic = "force-dynamic"

export default async function EqualAllocationIndexPage() {
  const campaignProducts =
    await prisma.campaign_products.findMany({
      include: {
        campaigns: true,
        products: true,
      },
      orderBy: {
        campaigns: {
          name: "asc",
        },
      },
    })

  const rows = await Promise.all(
    campaignProducts.map(async (campaignProduct) => ({
      campaignProduct,
      preview: await getEqualAllocationPreview(
        campaignProduct.campaign_id,
        campaignProduct.id
      ),
    }))
  )

  return (
    <div>
      <div>
        <PageHeader
          title="Choose a Campaign Product"
          description="Available quantity is the stock assigned to the campaign minus non-cancelled allocations. Only verified participants assessed as eligible, without a live allocation for the campaign product, are counted."
          back={{ href: "/dashboard/allocations", label: "Allocations" }}
        />

        <div className="card overflow-hidden">
          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-bold text-slate-900">
              Campaign Products
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Every eligible participant receives the same quantity.
            </p>
          </div>

          {rows.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-semibold text-slate-800">
                No campaign products yet
              </p>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Link a product to a campaign before creating allocations.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead>
                  <tr>
                    {[
                      "Campaign",
                      "Product",
                      "Assigned",
                      "Allocated",
                      "Available",
                      "Eligible",
                      "Per participant",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-6 py-3.5"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {rows.map(({ campaignProduct, preview }) => {
                    const canAllocate =
                      preview.quantityPerParticipant > 0

                    return (
                      <tr
                        key={campaignProduct.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td data-label="Campaign" className="px-6 py-4">
                          <p
                            title={campaignProduct.campaigns.name}
                            className="max-w-[16rem] truncate text-sm font-semibold text-slate-700"
                          >
                            {campaignProduct.campaigns.name}
                          </p>
                        </td>

                        <td data-label="Product" className="px-6 py-4">
                          <p
                            title={campaignProduct.products.name}
                            className="max-w-[16rem] truncate text-sm font-semibold text-slate-800"
                          >
                            {campaignProduct.products.name}
                          </p>

                          <div className="mt-1 flex items-center gap-2">
                            <CategoryBadge
                              category={campaignProduct.products.category}
                            />
                            <span className="text-xs text-slate-400">
                              {campaignProduct.products.unit}
                            </span>
                          </div>
                        </td>

                        <td data-label="Assigned" className="px-6 py-4 text-sm text-slate-600">
                          {preview.contributedQuantity}
                        </td>

                        <td data-label="Allocated" className="px-6 py-4 text-sm text-slate-600">
                          {preview.allocatedQuantity}
                        </td>

                        <td data-label="Available" className="px-6 py-4">
                          <span className="inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-700">
                            {preview.availableQuantity}
                          </span>
                        </td>

                        <td data-label="Eligible" className="px-6 py-4 text-sm text-slate-600">
                          {preview.eligibleParticipantCount}
                        </td>

                        <td data-label="Per participant" className="px-6 py-4 text-sm text-slate-600">
                          {preview.quantityPerParticipant > 0
                            ? preview.quantityPerParticipant
                            : "—"}
                        </td>

                        <td data-label="Action" className="px-6 py-4">
                          {canAllocate ? (
                            <Link
                              href={`/dashboard/equal-allocations/${campaignProduct.campaign_id}/${campaignProduct.product_id}`}
                              className="btn btn-primary btn-sm"
                            >
                              Allocate
                            </Link>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400">
                              Not available
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
