import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { createRule } from "@/app/actions/assessments"
import ActionForm from "@/app/dashboard/ActionForm"
import SubmitButton from "@/app/dashboard/SubmitButton"

type NewRulePageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function NewRulePage({
  params,
}: NewRulePageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const assessment =
    await prisma.assessments.findUnique({
      where: {
        id,
      },
      include: {
        eligibility_rules: {
          orderBy: {
            priority: "desc",
          },
          take: 1,
        },
      },
    })

  if (!assessment) {
    notFound()
  }

  const nextPriority =
    (assessment.eligibility_rules[0]?.priority ?? 0) + 1

  return (
    <div>
      <div className="max-w-2xl">
        <PageHeader
          title="Add Eligibility Rule"
          description="Define how assessment scores should be converted into eligibility results."
          back={{ href: `/dashboard/assessments/${id}`, label: "Assessment" }}
        />

        <div>

          <ActionForm
            action={createRule}
            className="card overflow-hidden"
          >

            <input
              type="hidden"
              name="assessment_id"
              value={id}
            />

            <div className="border-b border-slate-200 px-6 py-5">

              <h2 className="text-lg font-bold text-slate-900">
                Rule Details
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Set the score range and result for this rule.
              </p>

            </div>

            <div className="space-y-7 p-6">

              {/* Name */}

              <div>

                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Rule Name
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  placeholder="Example: Eligible"
                  className="w-full"
                />

              </div>


              {/* Score Range */}

              <div>

                <label className="mb-2 block text-sm font-semibold text-slate-800">
                  Score Range
                </label>

                <div className="grid gap-4 sm:grid-cols-2">

                  <div>

                    <label
                      htmlFor="minimum_score"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Minimum Score
                    </label>

                    <input
                      id="minimum_score"
                      name="minimum_score"
                      type="number"
                      placeholder="0"
                      className="w-full"
                    />

                  </div>


                  <div>

                    <label
                      htmlFor="maximum_score"
                      className="mb-2 block text-xs font-medium text-slate-500"
                    >
                      Maximum Score
                    </label>

                    <input
                      id="maximum_score"
                      name="maximum_score"
                      type="number"
                      placeholder="100"
                      className="w-full"
                    />

                  </div>

                </div>

              </div>


              {/* Result */}

              <div>

                <label
                  htmlFor="result"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Assessment Result
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <select
                  id="result"
                  name="result"
                  required
                  defaultValue="ELIGIBLE"
                  className="w-full"
                >
                  <option value="ELIGIBLE">
                    Eligible
                  </option>

                  <option value="NEEDS_REVIEW">
                    Needs Review
                  </option>

                  <option value="NOT_ELIGIBLE">
                    Not Eligible
                  </option>
                </select>

              </div>


              {/* Reason (English) */}

              <div>

                <label
                  htmlFor="reason"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Reason (English)
                </label>

                <textarea
                  id="reason"
                  name="reason"
                  rows={3}
                  placeholder="Explain why this score range produces this result..."
                  className="w-full resize-none"
                />

              </div>

              {/* Reason (Amharic) */}

              <div>

                <label
                  htmlFor="reason_am"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Reason (Amharic / አማርኛ)
                </label>

                <textarea
                  id="reason_am"
                  name="reason_am"
                  rows={3}
                  placeholder="ውጤቱ ለምን እንደተሰጠ በአማርኛ ይግለጹ..."
                  className="w-full resize-none"
                />

              </div>


              {/* Priority */}

              <div>

                <label
                  htmlFor="priority"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Priority
                </label>

                <input
                  id="priority"
                  name="priority"
                  type="number"
                  min="1"
                  required
                  defaultValue={nextPriority}
                  className="w-full"
                />

                <p className="mt-2 text-xs text-slate-400">
                  Lower priority numbers are evaluated first.
                </p>

              </div>

            </div>


            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-5 sm:flex-row sm:justify-end">

              <Link
                href={`/dashboard/assessments/${id}`}
                className="btn btn-secondary"
              >
                Cancel
              </Link>

              <SubmitButton>
                <span>+</span>
                Create Eligibility Rule
              </SubmitButton>

            </div>

          </ActionForm>

        </div>

      </div>
    </div>
  )
}