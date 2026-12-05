import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"
import PageHeader from "@/app/dashboard/PageHeader"
import {
  assignHealthQuestion,
  createDoctor,
  setStoryStatus,
  toggleDoctor,
} from "@/app/actions/health"
import SubmitButton from "@/app/dashboard/SubmitButton"
import ActionForm from "@/app/dashboard/ActionForm"

export const dynamic = "force-dynamic"

export default async function HealthPage() {
  const [questions, doctors, categories, stories] = await Promise.all([
    prisma.health_questions.findMany({
      include: { health_categories: true, doctors: true },
      orderBy: { created_at: "desc" },
      take: 100,
    }),
    prisma.doctors.findMany({
      include: { health_categories: true },
      orderBy: { full_name: "asc" },
    }),
    prisma.health_categories.findMany({
      where: { is_active: true },
      orderBy: { sort_order: "asc" },
    }),
    prisma.anonymous_stories.findMany({
      include: { health_categories: true },
      orderBy: { created_at: "desc" },
      take: 100,
    }),
  ])

  const activeDoctors = doctors.filter((doctor) => doctor.is_active)

  return (
    <div>
      <PageHeader
        title="Health"
        description="Assign doctors to health questions and review anonymous stories"
      />

      {/* Questions */}
      <h2 className="mb-3 text-lg font-semibold text-slate-900">
        Questions ({questions.length})
      </h2>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="px-6 py-3.5">
                Question
              </th>
              <th className="px-6 py-3.5">
                Category
              </th>
              <th className="px-6 py-3.5">
                Status
              </th>
              <th className="px-6 py-3.5">
                Doctor
              </th>
              <th className="px-6 py-3.5">
                Date
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {questions.map((question) => (
              <tr key={question.id} className="align-top hover:bg-violet-50/40">
                <td data-label="Question" className="max-w-md whitespace-pre-wrap px-6 py-4 text-sm text-slate-900">
                  {question.question_text}
                </td>

                <td data-label="Category" className="px-6 py-4 text-sm text-slate-600">
                  {question.health_categories.name}
                </td>

                <td data-label="Status" className="px-6 py-4 text-sm">
                  <StatusBadge status={question.status} />
                </td>

                <td data-label="Doctor" className="px-6 py-4 text-sm">
                  {question.status === "ANSWERED" ||
                  question.status === "CLOSED" ? (
                    <span className="text-slate-600">
                      {question.doctors?.full_name ?? "—"}
                    </span>
                  ) : (
                    <ActionForm
                      action={assignHealthQuestion}
                      className="flex flex-wrap items-center gap-2"
                    >
                      {question.doctors && (
                        <span className="basis-full text-slate-600">
                          Assigned to {question.doctors.full_name}
                        </span>
                      )}
                      <input
                        type="hidden"
                        name="question_id"
                        value={question.id}
                      />

                      <select
                        name="doctor_id"
                        aria-label="Assign doctor"
                        required
                        defaultValue={question.assigned_doctor_id ?? ""}
                        className="py-1.5 pl-3"
                      >
                        <option value="" disabled>
                          Select doctor
                        </option>
                        {activeDoctors.map((doctor) => (
                          <option key={doctor.id} value={doctor.id}>
                            {doctor.full_name}
                            {doctor.health_categories
                              ? ` (${doctor.health_categories.name})`
                              : ""}
                          </option>
                        ))}
                      </select>

                      <SubmitButton className="btn btn-primary btn-sm">
                        {question.assigned_doctor_id ? "Reassign" : "Assign"}
                      </SubmitButton>
                    </ActionForm>
                  )}
                </td>

                <td data-label="Date" className="whitespace-nowrap px-6 py-4 text-sm text-slate-500">
                  {formatDate(question.created_at)}
                </td>
              </tr>
            ))}

            {questions.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-sm text-slate-500"
                >
                  No questions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Doctors */}
      <h2 className="mb-3 mt-10 text-lg font-semibold text-slate-900">
        Doctors ({doctors.length})
      </h2>

      <ActionForm
        action={createDoctor}
        className="card mb-4 flex flex-wrap items-end gap-3 p-4"
      >
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Name</span>
          <input
            name="full_name"
            required
            className="px-3 py-2"
          />
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Telegram ID</span>
          <input
            name="telegram_id"
            inputMode="numeric"
            placeholder="e.g. 123456789"
            className="px-3 py-2"
          />
        </label>

        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Specialty</span>
          <select
            name="category_id"
            defaultValue=""
            className="py-2 pl-3"
          >
            <option value="">Any</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>

        <SubmitButton>+ Add doctor</SubmitButton>
      </ActionForm>

      <p className="mb-3 text-xs text-slate-500">
        A doctor can only receive questions in Telegram if their Telegram ID is
        set. They can find it by messaging @userinfobot, and must have started
        the bot first.
      </p>

      <div className="card overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className="px-6 py-3.5">
                Name
              </th>
              <th className="px-6 py-3.5">
                Specialty
              </th>
              <th className="px-6 py-3.5">
                Telegram ID
              </th>
              <th className="px-6 py-3.5">
                Status
              </th>
              <th className="px-6 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {doctors.map((doctor) => (
              <tr key={doctor.id} className="hover:bg-violet-50/40">
                <td data-label="Name" className="px-6 py-4 text-sm font-medium text-slate-900">
                  {doctor.full_name}
                </td>
                <td data-label="Specialty" className="px-6 py-4 text-sm text-slate-600">
                  {doctor.health_categories?.name ?? "Any"}
                </td>
                <td data-label="Telegram ID" className="px-6 py-4 text-sm text-slate-600">
                  {doctor.telegram_id?.toString() ?? (
                    <span className="text-slate-400">Not set</span>
                  )}
                </td>
                <td data-label="Status" className="px-6 py-4 text-sm">
                  <StatusBadge status={doctor.is_active ? "Active" : "Inactive"} />
                </td>
                <td data-label="Actions" className="px-6 py-4 text-right text-sm">
                  <ActionForm action={toggleDoctor}>
                    <input type="hidden" name="id" value={doctor.id} />
                    <SubmitButton
                      className="font-medium text-slate-900 hover:underline"
                      confirm={
                        doctor.is_active
                          ? `Deactivate ${doctor.full_name}? They will stop receiving new questions.`
                          : undefined
                      }
                    >
                      {doctor.is_active ? "Deactivate" : "Activate"}
                    </SubmitButton>
                  </ActionForm>
                </td>
              </tr>
            ))}

            {doctors.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-10 text-center text-sm text-slate-500"
                >
                  No doctors yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Stories */}
      <h2 className="mb-3 mt-10 text-lg font-semibold text-slate-900">
        Anonymous stories ({stories.length})
      </h2>

      <div className="grid gap-4 md:grid-cols-2">
        {stories.map((story) => (
          <div
            key={story.id}
            className="card flex flex-col justify-between p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-violet-700">
                  {story.health_categories.name}
                </span>
                <StatusBadge status={story.status} />
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-900">
                {story.story_text}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t pt-3">
              <span className="text-xs text-slate-500">
                {formatDate(story.created_at)}
              </span>

              <div className="flex gap-3 text-sm">
                {story.status !== "APPROVED" && (
                  <ActionForm action={setStoryStatus}>
                    <input type="hidden" name="id" value={story.id} />
                    <input type="hidden" name="status" value="APPROVED" />
                    <SubmitButton className="font-medium text-green-700 hover:underline">Approve</SubmitButton>
                  </ActionForm>
                )}

                {story.status !== "REJECTED" && (
                  <ActionForm action={setStoryStatus}>
                    <input type="hidden" name="id" value={story.id} />
                    <input type="hidden" name="status" value="REJECTED" />
                    <SubmitButton
                      className="font-medium text-red-600 hover:underline"
                      confirm="Reject this story? It won't be shown to anyone."
                    >
                      Reject
                    </SubmitButton>
                  </ActionForm>
                )}
              </div>
            </div>
          </div>
        ))}

        {stories.length === 0 && (
          <div className="col-span-full rounded-xl border bg-white p-10 text-center text-sm text-slate-500">
            No stories yet.
          </div>
        )}
      </div>
    </div>
  )
}
