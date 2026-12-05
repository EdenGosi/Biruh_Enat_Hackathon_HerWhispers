import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { deleteProduct } from "@/app/actions/products"
import { getInventory } from "@/lib/inventory"
import PageHeader from "../PageHeader"
import CategoryBadge from "../CategoryBadge"
import StatusBadge from "../StatusBadge"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

const th =
  "px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"

export default async function InventoryPage() {
  const [{ categories, assignments }, products] =
    await Promise.all([
      getInventory(),
      prisma.products.findMany({
        include: {
          campaign_products: true,
          partner_contributions: true,
        },
        orderBy: { name: "asc" },
      }),
    ])

  const totalInStock = categories.reduce(
    (sum, stock) => sum + Math.max(stock.unassigned, 0),
    0
  )

  return (
    <div>
      <PageHeader
        title="Inventory"
        description="Everything partners donated, counted by category"
        actions={
          <>
            <Link href="/dashboard/contributions/new" className="btn btn-secondary">+ Record donation</Link>
            <Link href="/dashboard/Products/new" className="btn btn-primary">+ New Product</Link>
          </>
        }
      />

      {/* Stock by category */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {categories.map((stock) => (
          <div
            key={stock.category}
            className="card p-5"
          >
            <CategoryBadge category={stock.category} />

            {stock.unassigned < 0 ? (
              <>
                <p className="mt-4 text-3xl font-bold text-rose-600">
                  Over by {(-stock.unassigned).toLocaleString()}
                </p>
                <p className="text-sm text-rose-600">campaigns were given more than was received</p>
              </>
            ) : (
              <>
                <p className="mt-4 text-3xl font-bold text-slate-900">
                  {stock.unassigned.toLocaleString()}
                </p>
                <p className="text-sm text-slate-500">in stock, not yet assigned</p>
              </>
            )}

            <dl className="mt-4 space-y-1 text-xs text-slate-500">
              <div className="flex justify-between">
                <dt>Received from partners</dt>
                <dd className="font-semibold text-slate-700">
                  {stock.delivered.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Assigned to campaigns</dt>
                <dd className="font-semibold text-slate-700">
                  {stock.assigned.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt>Promised, not received</dt>
                <dd className="font-semibold text-slate-700">
                  {stock.expected.toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      <p className="mt-3 text-sm text-slate-500">
        {totalInStock.toLocaleString()} items across all categories are not
        yet assigned to a campaign.
      </p>

      {/* Campaign assignments */}
      <div className="card mt-6 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Stock assigned to campaigns
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Assigning stock to a campaign is done on the Allocations page.
            </p>
          </div>

          <Link
            href="/dashboard/allocations"
            className="btn btn-primary"
          >
            Allocate stock to a campaign
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className={th}>Campaign</th>
                <th className={th}>Category</th>
                <th className={th}>Assigned</th>
                <th className={th}>Given to participants</th>
                <th className={th}>Left</th>
              </tr>
            </thead>
  
            <tbody className="divide-y divide-slate-100">
              {assignments.map((row) => (
                <tr
                  key={row.campaignProductId}
                  className="transition hover:bg-violet-50/40"
                >
                  <td data-label="Campaign" className="px-6 py-4 font-medium text-slate-900">
                    {row.campaignName}
                  </td>
                  <td data-label="Category" className="px-6 py-4">
                    <CategoryBadge category={row.category} />
                  </td>
                  <td data-label="Assigned" className="px-6 py-4 font-semibold text-slate-900">
                    {row.assigned.toLocaleString()}
                  </td>
                  <td data-label="Given to participants" className="px-6 py-4 text-slate-600">{row.allocated}</td>
                  <td data-label="Left" className={`px-6 py-4 font-semibold ${row.assigned < row.allocated ? "text-rose-600" : "text-slate-900"}`}>
                    {row.assigned - row.allocated}
                  </td>
                </tr>
              ))}
  
              {assignments.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-sm text-slate-500"
                  >
                    No campaign has been given any stock yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Products */}
      <div className="card mt-6">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Products</h2>
          <p className="mt-1 text-sm text-slate-500">
            Each category is stocked through one product. Add more only if you
            need to tell brands apart.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr>
                <th className={th}>Product</th>
                <th className={th}>Category</th>
                <th className={th}>Unit</th>
                <th className={th}>Donations</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {products.map((product) => (
                <tr
                  key={product.id}
                  className="transition hover:bg-violet-50/40"
                >
                  <td data-label="Product" className="px-6 py-4">
                    <Link
                      href={`/dashboard/Products/${product.id}`}
                      className="font-medium text-slate-900 hover:underline"
                    >
                      {product.name}
                    </Link>

                    {product.description && (
                      <div className="mt-1 max-w-xs text-xs text-slate-500">
                        {product.description}
                      </div>
                    )}
                  </td>

                  <td data-label="Category" className="px-6 py-4">
                    <CategoryBadge category={product.category} />
                  </td>

                  <td data-label="Unit" className="px-6 py-4 text-slate-600">{product.unit}</td>

                  <td data-label="Donations" className="px-6 py-4 text-slate-600">
                    {product.partner_contributions.length}
                  </td>

                  <td data-label="Status" className="px-6 py-4">
                    <StatusBadge
                      status={product.is_active ? "ACTIVE" : "INACTIVE"}
                    />
                  </td>

                  <td data-label="Actions" className="px-6 py-4">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/dashboard/Products/${product.id}/edit`}
                        className="text-sm -my-1.5 inline-flex py-1.5 font-medium text-violet-700 hover:text-violet-900"
                      >
                        Edit
                      </Link>

                      <ActionForm action={deleteProduct} className="flex flex-col items-end gap-1">
                        <input type="hidden" name="id" value={product.id} />

                        <SubmitButton
                          className="text-sm font-medium text-rose-600 hover:underline"
                          confirm={`Delete ${product.name}? This can't be undone.`}
                        >
                          Delete
                        </SubmitButton>
                      </ActionForm>
                    </div>
                  </td>
                </tr>
              ))}

              {products.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    No products yet. They are created automatically when you
                    record a donation.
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
