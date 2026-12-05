"use client"

import { useActionState } from "react"
import {
  assignStockToCampaign,
  type InventoryActionResult,
} from "@/app/actions/inventory"
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
  type ProductCategory,
} from "@/lib/productCategories"

const initialState: InventoryActionResult = { ok: false }

export default function AssignStockForm({
  campaigns,
  unassigned,
}: {
  campaigns: { id: string; name: string }[]
  unassigned: Record<ProductCategory, number>
}) {
  const [state, formAction, pending] = useActionState(
    assignStockToCampaign,
    initialState
  )

  return (
    <form
      action={formAction}
      className="card p-6"
    >
      <h2 className="text-lg font-semibold text-slate-900">
        Assign stock to a campaign
      </h2>
      <p className="mt-1 mb-5 text-sm text-slate-500">
        Take part of the pool and give it to a campaign. The campaign can then
        allocate it to its verified participants.
      </p>

      <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_8rem_auto]">
        <label>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            Category
          </span>
          <select
            name="category"
            required
            defaultValue=""
            className="w-full"
          >
            <option value="" disabled>
              Select category
            </option>
            {PRODUCT_CATEGORIES.map((category) => (
              <option
                key={category}
                value={category}
                disabled={unassigned[category] <= 0}
              >
                {PRODUCT_CATEGORY_LABELS[category]} ({Math.max(unassigned[category], 0)}{" "}
                free)
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            Campaign
          </span>
          <select
            name="campaign_id"
            required
            defaultValue=""
            className="w-full"
          >
            <option value="" disabled>
              Select campaign
            </option>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span className="mb-1.5 block text-sm font-medium text-slate-700">
            Quantity
          </span>
          <input
            name="quantity"
            type="number"
            min={1}
            step={1}
            required
            placeholder="e.g. 500"
            className="w-full"
          />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary"
        >
          {pending ? "Assigning..." : "Assign"}
        </button>
      </div>

      {state.error && (
        <p className="mt-3 text-sm font-medium text-rose-600">{state.error}</p>
      )}

      {state.ok && !state.error && (
        <p className="mt-3 text-sm font-medium text-emerald-600">
          Stock assigned.
        </p>
      )}
    </form>
  )
}
