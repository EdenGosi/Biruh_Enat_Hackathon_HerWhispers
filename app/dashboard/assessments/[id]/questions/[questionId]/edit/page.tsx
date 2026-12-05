import PageHeader from "@/app/dashboard/PageHeader"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import EditQuestionForm from "./EditQuestionForm"
import OptionsEditor from "./OptionsEditor"
import DeleteQuestionButton from "../../../DeleteQuestionButton"

type EditQuestionPageProps = {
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

export default async function EditQuestionPage({
  params,
}: EditQuestionPageProps) {
  const { id, questionId } = await params

  if (!isValidUUID(id) || !isValidUUID(questionId)) {
    notFound()
  }

  const question = await prisma.questions.findFirst({
    where: {
      id: questionId,
      assessment_id: id,
    },
    include: {
      answer_options: {
        orderBy: { label: "asc" },
      },
    },
  })

  if (!question) {
    notFound()
  }

  return (
    <div>
      <div className="max-w-2xl">
        <PageHeader
          title="Edit Question"
          description="Update the question text, Amharic translation, question type, or required status."
          back={{ href: `/dashboard/assessments/${id}`, label: "Assessment" }}
        />

        <EditQuestionForm
          assessmentId={id}
          question={{
            id: question.id,
            prompt: question.prompt,
            prompt_am: question.prompt_am,
            type: question.type,
            is_required: question.is_required,
            order_index: question.order_index,
          }}
        />

        {question.type !== "NUMBER" && (
          <OptionsEditor
            assessmentId={id}
            questionId={question.id}
            options={question.answer_options.map((option) => ({
              id: option.id,
              label: option.label,
              label_am: option.label_am,
              score_weight: option.score_weight,
              is_disqualifier: option.is_disqualifier,
            }))}
          />
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-200 bg-rose-50/50 p-6">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Delete this question
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Removes the question and its answer options. Questions that
              students have already answered can't be deleted.
            </p>
          </div>

          <DeleteQuestionButton
            questionId={question.id}
            redirectTo={`/dashboard/assessments/${id}`}
          />
        </div>
      </div>
    </div>
  )
}
