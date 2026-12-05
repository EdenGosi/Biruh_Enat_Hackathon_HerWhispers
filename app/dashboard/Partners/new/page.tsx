import PageHeader from "@/app/dashboard/PageHeader"
import { createPartner } from "@/app/actions/partners"
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
} from "@/lib/productCategories"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

export default function NewPartnerPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Add Partner"
        description="Register a new campaign partner."
        back={{ href: "/dashboard/Partners", label: "Partners" }}
      />

      <ActionForm
        action={createPartner}
        className="card space-y-6 p-6"
      >
        <div>
          <label
            htmlFor="company_name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Company name
          </label>

          <input
            id="company_name"
            name="company_name"
            type="text"
            required
            placeholder="e.g. Acme Trading"
            className="w-full"
          />
        </div>

        <div>
          <label
            htmlFor="contact_person"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Contact person
            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          <input
            id="contact_person"
            name="contact_person"
            type="text"
            className="w-full"
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="phone"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Phone
              <span className="ml-2 text-xs font-normal text-slate-400">
                Optional
              </span>
            </label>

            <input
              id="phone"
              name="phone"
              type="tel"
              className="w-full"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email
              <span className="ml-2 text-xs font-normal text-slate-400">
                Optional
              </span>
            </label>

            <input
              id="email"
              name="email"
              type="email"
              className="w-full"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="address"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Address
            <span className="ml-2 text-xs font-normal text-slate-400">
              Optional
            </span>
          </label>

          <textarea
            id="address"
            name="address"
            rows={3}
            className="w-full"
          />
        </div>

        <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            What did they donate?
          </h2>

          <p className="mt-1 mb-4 text-xs text-slate-500">
            Enter how many of each category. Leave blank for none. These are
            added to the inventory.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {PRODUCT_CATEGORIES.map((category) => (
              <label key={category} className="text-sm">
                <span className="mb-1 block font-medium text-slate-700">
                  {PRODUCT_CATEGORY_LABELS[category]}
                </span>

                <input
                  name={`donation_${category}`}
                  type="number"
                  min={0}
                  step={1}
                  placeholder="0"
                  className="w-full"
                />
              </label>
            ))}
          </div>

          <label className="mt-4 flex items-center gap-3 text-sm text-slate-700">
            <input
              name="received"
              type="checkbox"
              defaultChecked
            />
            Already received. Add to stock now
          </label>
        </div>

        <div className="flex items-center gap-3">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            defaultChecked
          />

          <label htmlFor="is_active" className="text-sm text-slate-700">
            Active partner
          </label>
        </div>

        <SubmitButton className="btn btn-primary w-full">Add Partner</SubmitButton>
      </ActionForm>
    </div>
  )
}
