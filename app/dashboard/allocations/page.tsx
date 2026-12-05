import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"
import { approveAllocation, cancelAllocation } from "@/app/actions/allocations"
import CategoryBadge from "@/app/dashboard/CategoryBadge"
import { getInventory } from "@/lib/inventory"
import AssignStockForm from "@/app/dashboard/Products/AssignStockForm"
import AssignmentRow from "@/app/dashboard/Products/AssignmentRow"
import SubmitButton from "@/app/dashboard/SubmitButton"

export const dynamic = "force-dynamic"

export default async function AllocationsPage() {
  const allocations =
    await prisma.allocations.findMany({
      include: {
        participants: {
          include: {
            students: true,
          },
        },
        campaigns: true,
        distributions: true,
        campaign_products: {
          include: {
            products: true,
          },
        },
      },
      orderBy: {
        created_at: "desc",
      },
    })

  const [{ categories, assignments }, campaigns] = await Promise.all([
    getInventory(),
    prisma.campaigns.findMany({
      where: { status: { notIn: ["COMPLETED", "CANCELLED"] } },
      select: { id: true, name: true },
      orderBy: { created_at: "desc" },
    }),
  ])

  const unassigned = Object.fromEntries(
    categories.map((stock) => [stock.category, stock.unassigned])
  ) as Record<
    "DISPOSABLE_PAD" | "REUSABLE_PAD" | "TAMPON" | "OTHER",
    number
  >

  const proposedCount = allocations.filter(
    (allocation) =>
      allocation.status === "PROPOSED"
  ).length

  const confirmedCount = allocations.filter(
    (allocation) =>
      allocation.status === "CONFIRMED"
  ).length

  return (
    <div>
      <div>
        <PageHeader
          title="Product Allocations"
          description="Review and manage product quantities allocated to eligible HerWhispers participants."
          actions={<Link href="/dashboard/equal-allocations" className="btn btn-primary">+ New allocation</Link>}
        />

        {/* Step 1: give a campaign its share of the inventory */}
        <div>
          <AssignStockForm campaigns={campaigns} unassigned={unassigned} />

          <div className="card mt-4 overflow-x-auto">
            <div className="border-b border-slate-100 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Stock assigned to campaigns
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                You can't assign more than the inventory holds. Change a
                number and press Save to adjust a campaign's share.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    {["Campaign", "Category", "Assigned", "Given to participants", "Left"].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-6 py-3.5"
                        >
                          {heading}
                        </th>
                      )
                    )}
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
                      <td data-label="Assigned" className="px-6 py-4">
                        <AssignmentRow
                          campaignProductId={row.campaignProductId}
                          assigned={row.assigned}
                          allocated={row.allocated}
                        />
                      </td>
                      <td data-label="Given to participants" className="px-6 py-4 text-slate-600">
                        {row.allocated}
                      </td>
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
        </div>

        {/* Stats */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Allocations
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {allocations.length}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              All allocation records
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Proposed
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {proposedCount}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Awaiting confirmation
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Confirmed
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {confirmedCount}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Ready for distribution
            </p>
          </div>

        </div>

        {/* Table */}
        <div className="card mt-8 overflow-hidden">

          <div className="border-b border-slate-200 px-6 py-5">
            <h2 className="text-lg font-bold text-slate-900">
              Allocation Records
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Products assigned to eligible participants.
            </p>
          </div>

          {allocations.length === 0 ? (
            <div className="p-12 text-center">

              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-lg text-slate-400">
                ○
              </div>

              <p className="mt-4 font-semibold text-slate-800">
                No allocations yet
              </p>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Allocations will appear here once products are assigned
                to eligible participants.
              </p>

            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">

                <thead>
                  <tr>

                    <th className="px-6 py-3.5">
                      Participant
                    </th>

                    <th className="px-6 py-3.5">
                      Campaign
                    </th>

                    <th className="px-6 py-3.5">
                      Product
                    </th>

                    <th className="px-6 py-3.5">
                      Quantity
                    </th>

                    <th className="px-6 py-3.5">
                      Status
                    </th>

                    <th className="px-6 py-3.5">
                      Created
                    </th>

                    <th className="px-6 py-3.5">
                      Confirmed
                    </th>

                    <th className="px-6 py-3.5">
                      Actions
                    </th>

                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {allocations.map(
                    (allocation) => (
                      <tr
                        key={allocation.id}
                        className="transition hover:bg-slate-50"
                      >

                        {/* Participant */}
                        <td data-label="Participant" className="px-6 py-4">
                          <p className="font-mono text-sm font-bold text-slate-800">
                            {
                              allocation
                                .participants
                                .participant_code
                            }
                          </p>
                        </td>

                        {/* Campaign */}
                        <td data-label="Campaign" className="px-6 py-4">
                          <p className="max-w-[220px] truncate text-sm font-semibold text-slate-700">
                            {allocation.campaigns.name}
                          </p>
                        </td>

                        {/* Product */}
                        <td data-label="Product" className="px-6 py-4">
                          <p className="text-sm font-semibold text-slate-800">
                            {
                              allocation
                                .campaign_products
                                .products
                                .name
                            }
                          </p>

                          <div className="mt-1 flex items-center gap-2">
                            <CategoryBadge
                              category={
                                allocation.campaign_products.products
                                  .category
                              }
                            />
                            <span className="text-xs text-slate-400">
                              {
                                allocation
                                  .campaign_products
                                  .products
                                  .unit
                              }
                            </span>
                          </div>
                        </td>

                        {/* Quantity */}
                        <td data-label="Quantity" className="px-6 py-4">
                          <span className="inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-700">
                            {allocation.quantity}
                          </span>
                        </td>

                        {/* Status */}
                        <td data-label="Status" className="px-6 py-4">
                          <StatusBadge status={allocation.status} />
                        </td>

                        {/* Created */}
                        <td data-label="Created" className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                          {formatDate(allocation.created_at)}
                        </td>

                        <td data-label="Confirmed" className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                          {allocation.confirmed_at
                            ? formatDate(allocation.confirmed_at)
                            : "Pending"}
                        </td>

                        <td data-label="Actions" className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/dashboard/allocations/${allocation.id}`}
                              className="btn btn-secondary btn-sm"
                            >
                              View
                            </Link>

                            {allocation.status ===
                              "PROPOSED" && (
                              <form
                                action={approveAllocation.bind(
                                  null,
                                  allocation.id
                                )}
                              >
                                <SubmitButton
                                  className="btn btn-primary btn-sm"
                                  confirm={`Approve ${allocation.campaign_products.products.name} for ${allocation.participants.participant_code}? This can't be undone.`}
                                >
                                  Approve
                                </SubmitButton>
                              </form>
                            )}

                            {allocation.status !== "CANCELLED" && !allocation.distributions && (
                              <form action={cancelAllocation.bind(null, allocation.id)}>
                                <SubmitButton
                                  className="btn btn-danger btn-sm"
                                  confirm={`Cancel this allocation of ${allocation.quantity} for ${allocation.participants.participant_code}? The stock goes back to the campaign.`}
                                >
                                  Cancel
                                </SubmitButton>
                              </form>
                            )}
                          </div>
                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>
            </div>
          )}

        </div>

      </div>
    </div>
  )
}