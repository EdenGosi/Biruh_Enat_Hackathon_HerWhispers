import { prisma } from "@/lib/prisma"
import { formatDate } from "@/lib/format"
import { reviewAttempt } from "@/app/actions/review"
import ActionForm from "@/app/dashboard/ActionForm"
import SubmitButton from "@/app/dashboard/SubmitButton"

/** Submitted attempts with result NEEDS_REVIEW (including "no rule matched"), oldest first. */
export default async function ReviewQueue() {
  const attempts = await prisma.assessment_attempts.findMany({
    where: { result: "NEEDS_REVIEW", submitted_at: { not: null } },
    include: {
      students: true,
      campaigns: true,
      assessment_answers: { include: { questions: true } },
    },
    orderBy: { submitted_at: "asc" },
  })

  if (attempts.length === 0) {
    return (
      <section className="mb-8">
        <div className="card flex flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Review queue
              </h2>
              <p className="text-xs text-slate-500">
                No student attempts are waiting for manual review.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            0 pending
          </span>
        </div>
      </section>
    )
  }

  const optionIds = attempts.flatMap((attempt) =>
    attempt.assessment_answers.flatMap((a) => a.answer_option_id ?? [])
  )

  const options = new Map(
    (
      await prisma.answer_options.findMany({
        where: {
          id: { in: optionIds },
        },
      })
    ).map((option) => [option.id, option.label])
  )

  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center gap-2.5">
        <h2 className="text-lg font-semibold text-slate-900">
          Needs review
        </h2>
        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
          {attempts.length}
        </span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[880px]">
          <thead>
            <tr>
              <th className="px-5 py-3.5">Telegram ID</th>
              <th className="px-5 py-3.5">Campaign</th>
              <th className="px-5 py-3.5">Score</th>
              <th className="px-5 py-3.5">Answers</th>
              <th className="px-5 py-3.5">Submitted</th>
              <th className="px-5 py-3.5 text-right">Decision</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {attempts.map((attempt) => {
              const student = attempt.students
              const byQuestion = new Map<string, typeof attempt.assessment_answers>()

              for (const answer of [...attempt.assessment_answers].sort(
                (a, b) => a.questions.order_index - b.questions.order_index
              )) {
                byQuestion.set(answer.question_id, [...(byQuestion.get(answer.question_id) ?? []), answer])
              }

              const answers = [...byQuestion.values()]

              return (
                <tr key={attempt.id} className="align-top hover:bg-violet-50/40">
                  <td data-label="Telegram ID" className="px-5 py-4 text-sm font-medium text-slate-900">
                    <span className="font-mono">{student.telegram_id.toString()}</span>
                  </td>
                  <td data-label="Campaign" className="px-5 py-4 text-sm text-slate-600">
                    {attempt.campaigns.name}
                  </td>
                  <td data-label="Score" className="px-5 py-4 text-sm font-medium text-slate-700">
                    {attempt.total_score}
                  </td>
                  <td data-label="Answers" className="max-w-md px-5 py-4 text-sm text-slate-600">
                    <ol className="space-y-1">
                      {answers.map((group) => (
                        <li key={group[0].question_id}>
                          <span className="text-slate-900">{group[0].questions.prompt}</span>{" "}
                          {group
                            .map((a) =>
                              a.answer_option_id
                                ? options.get(a.answer_option_id)
                                : a.number_value?.toString()
                            )
                            .join(", ")}
                        </li>
                      ))}
                    </ol>
                  </td>
                  <td data-label="Submitted" className="whitespace-nowrap px-5 py-4 text-sm text-slate-500">
                    {formatDate(attempt.submitted_at)}
                  </td>
                  <td data-label="Decision" className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      {(["ELIGIBLE", "NOT_ELIGIBLE"] as const).map((decision) => (
                        <ActionForm key={decision} action={reviewAttempt}>
                          <input type="hidden" name="attempt_id" value={attempt.id} />
                          <input type="hidden" name="decision" value={decision} />
                          {decision === "ELIGIBLE" ? (
                            <SubmitButton
                              className="btn btn-primary btn-sm"
                              confirm="Approve this student? They'll be registered and sent their QR code."
                            >
                              Approve
                            </SubmitButton>
                          ) : (
                            <SubmitButton
                              className="btn btn-danger btn-sm"
                              confirm="Reject this student for this campaign? The result is final."
                            >
                              Reject
                            </SubmitButton>
                          )}
                        </ActionForm>
                      ))}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
