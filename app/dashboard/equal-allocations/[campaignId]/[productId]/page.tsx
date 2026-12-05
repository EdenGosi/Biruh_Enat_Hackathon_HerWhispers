import PageHeader from "@/app/dashboard/PageHeader"
import { categoryLabel } from "@/lib/productCategories"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { plural } from "@/lib/format"
import { getEqualAllocationPreview } from "@/lib/allocations"
import { triggerEqualAllocation } from "@/app/actions/allocations"
import SubmitButton from "@/app/dashboard/SubmitButton"

export const dynamic = "force-dynamic"

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function EqualAllocationPage({
  params,
  searchParams,
}: {
  params: Promise<{
    campaignId: string
    productId: string
  }>
  searchParams: Promise<{ error?: string }>
}) {
  const { campaignId, productId } = await params
  const { error } = await searchParams

  if (
    !isValidUUID(campaignId) ||
    !isValidUUID(productId)
  ) {
    notFound()
  }

  const campaign = await prisma.campaigns.findUnique({
    where: { id: campaignId },
  })

  const campaignProduct =
    await prisma.campaign_products.findFirst({
      where: {
        campaign_id: campaignId,
        product_id: productId,
      },
      include: {
        products: true,
        allocation_rules: true,
      },
    })

  if (!campaign || !campaignProduct) {
    notFound()
  }

  const product = campaignProduct.products

  const preview = await getEqualAllocationPreview(
    campaignId,
    campaignProduct.id
  )

  const canAllocate =
    preview.quantityPerParticipant > 0 &&
    preview.eligibleParticipantCount > 0

  return (
    <div>
      <PageHeader
        title="Equal Allocation"
        description={`Campaign: ${campaign.name} · Product: ${product.name} · ${categoryLabel(product.category)}${product.unit ? ` (${product.unit})` : ""}`}
        back={{ href: "/dashboard/equal-allocations", label: "Campaign products" }}
      />

      <div className="card">
        <div className="border-b p-6">
          <p className="text-sm text-slate-500">
            Every eligible participant receives the same quantity. Any
            remainder stays unallocated; no participant is prioritised.
          </p>
        </div>

        <div className="grid gap-4 border-b p-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Assigned to this campaign
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {preview.contributedQuantity}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Already allocated
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {preview.allocatedQuantity}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Available
            </p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {preview.availableQuantity}
            </p>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <p className="mb-4 rounded-lg bg-rose-50 p-4 text-sm font-medium text-rose-700">{error}</p>
          )}
          <p className="text-sm text-slate-500">
            Eligible participants:{" "}
            {preview.eligibleParticipantCount}
          </p>

          {preview.availableQuantity === 0 && (
            <div className="mt-4 rounded-lg bg-slate-100 p-4 text-slate-700">
              <p className="font-medium">
                No available quantity
              </p>
              <p className="mt-1 text-sm text-slate-600">
                All the stock assigned to this campaign for this
                product is already allocated.
              </p>
            </div>
          )}

          {preview.availableQuantity > 0 &&
            preview.eligibleParticipantCount === 0 && (
              <div className="mt-4 rounded-lg bg-slate-100 p-4 text-slate-700">
                <p className="font-medium">
                  No eligible participants
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Every eligible participant already has an allocation
                  for this product.
                </p>
              </div>
            )}

          {canAllocate && (
            <div className="mt-4 rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-600">
                The equal share is at most{" "}
                <span className="font-bold text-slate-900">
                  {plural(preview.quantityPerParticipant, product.unit || "unit")}
                </span>{" "}
                per participant. Choose how many each one gets below; the
                rest stays in this campaign&apos;s stock.
              </p>

              {preview.remainderQuantity > 0 && (
                <p className="mt-1 text-sm text-slate-500">
                  {plural(preview.remainderQuantity, product.unit || "unit")} cannot be divided
                  equally and will remain unallocated.
                </p>
              )}
            </div>
          )}

          {preview.availableQuantity > 0 &&
            preview.eligibleParticipantCount > 0 &&
            preview.quantityPerParticipant === 0 && (
              <div className="mt-4 rounded-lg bg-red-100 p-4 text-red-800">
                <p className="font-medium">
                  Not enough quantity for equal allocation
                </p>
                <p className="mt-1 text-sm text-red-600">
                  Each of the {preview.eligibleParticipantCount} eligible
                  participants would receive 0 units, but the rule
                  requires at least 1 unit each.
                </p>
              </div>
            )}

          {canAllocate && (
            <form
              action={triggerEqualAllocation.bind(
                null,
                campaignId,
                campaignProduct.id,
                productId
              )}
              className="mt-6 space-y-3"
            >
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Quantity per participant ({product.unit || "units"}, 1–{preview.quantityPerParticipant})
                </span>
                <input
                  name="per_participant"
                  type="number"
                  required
                  min={1}
                  max={preview.quantityPerParticipant}
                  step={1}
                  defaultValue={Math.min(
                    preview.quantityPerParticipant,
                    campaignProduct.allocation_rules?.quantity_per_participant ?? preview.quantityPerParticipant
                  )}
                  className="w-40"
                />
              </label>
              <SubmitButton
                className="btn btn-primary w-full"
                confirm={`Give ${product.name} to each of ${preview.eligibleParticipantCount} participants in the quantity you entered? This can't be undone.`}
              >
                Allocate Equally Among{" "}
                {preview.eligibleParticipantCount} Participants
              </SubmitButton>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
