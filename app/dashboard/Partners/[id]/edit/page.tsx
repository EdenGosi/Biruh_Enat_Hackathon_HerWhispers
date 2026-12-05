import PageHeader from "@/app/dashboard/PageHeader"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { updatePartner } from "@/app/actions/partners"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

type EditPartnerPageProps = {
  params: Promise<{
    id: string
  }>
}


function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

export default async function EditPartnerPage({
  params,
}: EditPartnerPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const partner = await prisma.partners.findUnique({
    where: { id },
  })

  if (!partner) {
    notFound()
  }

  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Edit Partner"
        description="Update this partner's contact details."
        back={{ href: "/dashboard/Partners", label: "Partners" }}
      />

      <ActionForm
        action={updatePartner}
        className="card space-y-6 p-6"
      >
        <input type="hidden" name="id" value={partner.id} />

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
            defaultValue={partner.company_name}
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
            defaultValue={partner.contact_person ?? ""}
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
              defaultValue={partner.phone ?? ""}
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
              defaultValue={partner.email ?? ""}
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
            defaultValue={partner.address ?? ""}
            className="w-full"
          />
        </div>

        <div className="flex items-center gap-3">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            defaultChecked={partner.is_active}
          />

          <label htmlFor="is_active" className="text-sm text-slate-700">
            Active partner
          </label>
        </div>

        <SubmitButton className="btn btn-primary w-full">Save Changes</SubmitButton>
      </ActionForm>
    </div>
  )
}
