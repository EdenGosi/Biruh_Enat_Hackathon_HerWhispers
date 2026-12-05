import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { createOption } from "@/app/actions/assessments"
import ActionForm from "@/app/dashboard/ActionForm"
import SubmitButton from "@/app/dashboard/SubmitButton"

type NewOptionPageProps = {
  params: Promise<{
    id: string
    questionId: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

export default async function NewOptionPage({
  params,
}: NewOptionPageProps) {
  const { id, questionId } = await params

  if (
    !isValidUUID(id) ||
    !isValidUUID(questionId)
  ) {
    notFound()
  }

  const question =
    await prisma.questions.findFirst({
      where: {
        id: questionId,
        assessment_id: id,
      },
    })

  // Number questions are answered with a number and have no options.
  if (!question || question.type === "NUMBER") {
    notFound()
  }

  return (
    <div>
      <div className="max-w-2xl">
        <PageHeader
          title="Add Answer Option"
          description="Create an answer and define how it contributes to the student's assessment score."
          back={{ href: `/dashboard/assessments/${id}`, label: "Assessment" }}
        />

        {/* Question Context */}

        <div className="card p-5">

          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Question
          </p>

          <div className="mt-3 flex gap-4">

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
              ?
            </div>

            <div>
              <p className="text-base font-semibold leading-6 text-slate-900">
                {question.prompt}
              </p>
              {question.prompt_am && (
                <p className="mt-1 text-sm text-slate-500">
                  {question.prompt_am}
                </p>
              )}
            </div>

          </div>

        </div>


        {/* Form */}

        <div className="mt-6">

          <ActionForm
            action={createOption}
            className="card overflow-hidden"
          >

            <input type="hidden" name="redirect" value="1" />

            <input
              type="hidden"
              name="assessment_id"
              value={id}
            />

            <input
              type="hidden"
              name="question_id"
              value={questionId}
            />

            <div className="border-b border-slate-200 px-6 py-5">
              <h2 className="text-lg font-bold text-slate-900">
                Option Details
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Configure the answer students can select.
              </p>
            </div>

            <div className="space-y-7 p-6">

              {/* Label */}

              <div>

                <label
                  htmlFor="label"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Answer Label (English)
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <input
                  id="label"
                  name="label"
                  type="text"
                  required
                  placeholder="Example: Undergraduate"
                  className="w-full"
                />

                <p className="mt-2 text-xs text-slate-400">
                  This is the answer students using English will see.
                </p>

              </div>

              {/* Label Amharic */}

              <div>

                <label
                  htmlFor="label_am"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Answer Label (Amharic / አማርኛ)
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <input
                  id="label_am"
                  name="label_am"
                  type="text"
                  required
                  placeholder="ምሳሌ፡ የመጀመሪያ ዲግሪ ተማሪ"
                  className="w-full"
                />

                <p className="mt-2 text-xs text-slate-400">
                  Required. Amharic translation for students selecting Amharic language.
                </p>

              </div>


              {/* Score */}

              <div>

                <label
                  htmlFor="score_weight"
                  className="mb-2 block text-sm font-semibold text-slate-800"
                >
                  Score Weight
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <div className="relative">

                  <input
                    id="score_weight"
                    name="score_weight"
                    type="number"
                    required
                    defaultValue="0"
                    className="w-full pr-16"
                  />

                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                    POINTS
                  </span>

                </div>

                <p className="mt-2 text-xs text-slate-400">
                  Points added to the student's total assessment score.
                </p>

              </div>


              {/* Disqualifier */}

              <div className="rounded-xl border border-red-100 bg-red-50/50 p-4">

                <label className="flex cursor-pointer gap-3">

                  <input
                    id="is_disqualifier"
                    name="is_disqualifier"
                    type="checkbox"
                    className="mt-0.5"
                  />

                  <span>

                    <span className="block text-sm font-semibold text-slate-800">
                      Disqualifying answer
                    </span>

                    <span className="mt-1 block text-xs leading-5 text-slate-500">
                      Selecting this answer will make the assessment
                      result NOT ELIGIBLE.
                    </span>

                  </span>

                </label>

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
                Create Answer Option
              </SubmitButton>

            </div>

          </ActionForm>

        </div>

      </div>
    </div>
  )
}
