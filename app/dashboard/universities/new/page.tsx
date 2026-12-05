import PageHeader from "@/app/dashboard/PageHeader"
import { createUniversity } from "@/app/actions/universities"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

export default function NewUniversityPage() {
  return (
    <div className="max-w-2xl">
      <PageHeader
        title="Add University"
        description="Register a new participating university."
        back={{ href: "/dashboard/universities", label: "Universities" }}
      />

      <ActionForm
        action={createUniversity}
        className="card space-y-6 p-6"
      >
        <div>
          <label
            htmlFor="name"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            University name
          </label>

          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="e.g. Addis Ababa University"
            className="w-full"
          />
        </div>

        <div>
          <label
            htmlFor="code"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Code
          </label>

          <input
            id="code"
            name="code"
            type="text"
            required
            placeholder="e.g. AAU"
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
            Active and accepting students
          </label>
        </div>

        <SubmitButton className="btn btn-primary w-full">Add University</SubmitButton>
      </ActionForm>
    </div>
  )
}
