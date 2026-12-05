import { requireAdmin } from "@/lib/auth"
import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import { notFound, redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { save, type FormState } from "@/lib/forms"
import ActionForm from "@/app/dashboard/ActionForm"
import SubmitButton from "@/app/dashboard/SubmitButton"

type NewQuestionPageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

async function createQuestion(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  "use server"
  await requireAdmin()

  const assessmentId = String(formData.get("assessmentId") || "")
  const prompt = String(formData.get("prompt") || "").trim()
  const promptAm = String(formData.get("prompt_am") || "").trim()
  const type = String(formData.get("type") || "SINGLE_CHOICE")
  const isRequired = formData.get("isRequired") === "on"

  if (!isValidUUID(assessmentId)) {
    return { error: "Invalid assessment ID." }
  }

  if (!prompt) {
    return { error: "Question text (English) is required." }
  }

  if (!promptAm) {
    return { error: "Question text (Amharic) is required." }
  }

  if (
    type !== "SINGLE_CHOICE" &&
    type !== "MULTIPLE_CHOICE" &&
    type !== "NUMBER"
  ) {
    return { error: "Invalid question type." }
  }

  const assessment = await prisma.assessments.findUnique({
    where: {
      id: assessmentId,
    },
    select: {
      id: true,
    },
  })

  if (!assessment) {
    return { error: "This assessment no longer exists." }
  }

  const lastQuestion = await prisma.questions.findFirst({
    where: {
      assessment_id: assessmentId,
    },
    orderBy: {
      order_index: "desc",
    },
    select: {
      order_index: true,
    },
  })

  const nextOrderIndex = (lastQuestion?.order_index ?? 0) + 1

  const failed = await save(() =>
    prisma.questions.create({
      data: {
        assessment_id: assessmentId,
        prompt,
        prompt_am: promptAm,
        type,
        order_index: nextOrderIndex,
        is_required: isRequired,
      },
    })
  )
  if (failed) return failed

  redirect(`/dashboard/assessments/${assessmentId}`)
}

export default async function NewQuestionPage({
  params,
}: NewQuestionPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const assessment = await prisma.assessments.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      title: true,
      description: true,
    },
  })

  if (!assessment) {
    notFound()
  }

  return (
    <div>
      <div className="max-w-2xl">
        <PageHeader
          title="Create a New Question"
          description={`Add a question that students will answer as part of the ${assessment.title} assessment.`}
          back={{ href: `/dashboard/assessments/${assessment.id}`, label: "Assessment" }}
        />

        {/* Form */}
        <div>
          <ActionForm
            action={createQuestion}
            className="card"
          >
            <input
              type="hidden"
              name="assessmentId"
              value={assessment.id}
            />

            <div className="space-y-7 p-6 md:p-8">

              {/* Question (English) */}
              <div>
                <label
                  htmlFor="prompt"
                  className="block text-sm font-bold text-slate-800"
                >
                  Question (English)
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <p className="mt-1 text-sm text-slate-500">
                  Write the question exactly as the student should see it in English.
                </p>

                <textarea
                  id="prompt"
                  name="prompt"
                  rows={3}
                  required
                  placeholder="Example: What is your current level of study?"
                  className="mt-3 w-full"
                />
              </div>

              {/* Question (Amharic) */}
              <div>
                <label
                  htmlFor="prompt_am"
                  className="block text-sm font-bold text-slate-800"
                >
                  Question (Amharic / አማርኛ)
                  <span className="ml-1 text-red-500">*</span>
                </label>

                <p className="mt-1 text-sm text-slate-500">
                  Required. Students who select Amharic will see this wording.
                </p>

                <textarea
                  id="prompt_am"
                  name="prompt_am"
                  rows={3}
                  required
                  placeholder="ምሳሌ፡ አሁን በምን የትምህርት ደረጃ ላይ ይገኛሉ?"
                  className="mt-3 w-full"
                />
              </div>

              {/* Question Type */}
              <div>
                <label
                  htmlFor="type"
                  className="block text-sm font-bold text-slate-800"
                >
                  Question Type
                </label>

                <p className="mt-1 text-sm text-slate-500">
                  Choose how the student will answer this question.
                </p>

                <select
                  id="type"
                  name="type"
                  defaultValue="SINGLE_CHOICE"
                  className="mt-3 w-full"
                >
                  <option value="SINGLE_CHOICE">
                    Single Choice
                  </option>

                  <option value="MULTIPLE_CHOICE">
                    Multiple Choice
                  </option>

                  <option value="NUMBER">
                    Number
                  </option>
                </select>
              </div>

              {/* Required */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    name="isRequired"
                    defaultChecked
                    className="mt-0.5"
                  />

                  <span>
                    <span className="block text-sm font-bold text-slate-800">
                      Required question
                    </span>

                    <span className="mt-1 block text-sm text-slate-500">
                      Students must answer this question before continuing.
                    </span>
                  </span>
                </label>
              </div>

              {/* Information */}
              <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
                <p className="text-sm font-semibold text-violet-900">
                  Answer options
                </p>

                <p className="mt-1 text-sm leading-6 text-violet-700">
                  For Single Choice and Multiple Choice questions, you can add
                  the answer options (in both English and Amharic) after creating the question.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 p-6 sm:flex-row sm:justify-end">
              <Link
                href={`/dashboard/assessments/${assessment.id}`}
                className="btn btn-secondary"
              >
                Cancel
              </Link>

              <SubmitButton>Create Question</SubmitButton>
            </div>
          </ActionForm>
        </div>

      </div>
    </div>
  )
}
