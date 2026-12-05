import PageHeader from "@/app/dashboard/PageHeader"
import { createProduct } from "@/app/actions/products"
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
} from "@/lib/productCategories"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

export default function NewProductPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Add Product"
        description="Add a new product to the inventory."
        back={{ href: "/dashboard/Products", label: "Inventory" }}
      />

      <ActionForm
        action={createProduct}
        className="card space-y-6 p-6"
      >
        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Product name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="e.g. Disposable Pads"
            className="w-full"
          />
        </div>

        <div>
          <label
            htmlFor="description"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Description
            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Describe this product..."
            className="w-full"
          />
        </div>

        <div>
          <label
            htmlFor="category"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Category
          </label>

          <select
            id="category"
            name="category"
            defaultValue="DISPOSABLE_PAD"
            className="w-full"
          >
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {PRODUCT_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="unit"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Unit
          </label>

          <input
            id="unit"
            name="unit"
            type="text"
            defaultValue="piece"
            className="w-full"
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            defaultChecked
          />

          <label htmlFor="is_active" className="text-sm text-slate-700">
            Active product
          </label>
        </div>

        <SubmitButton className="btn btn-primary w-full">Add Product</SubmitButton>
      </ActionForm>
    </div>
  )
}
