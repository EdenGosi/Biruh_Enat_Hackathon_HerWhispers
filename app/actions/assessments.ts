"use server"

import { requireAdmin } from "@/lib/auth"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { save, type FormState } from "@/lib/forms"

const RESULTS = ["ELIGIBLE", "NOT_ELIGIBLE", "NEEDS_REVIEW"] as const

export type AssessmentFormState = {
  ok: boolean
  errors?: Record<string, string>
}

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "").trim()

/** "" → null, otherwise a whole number or NaN. */
const optionalInt = (value: string) =>
  value === "" ? null : Number.isInteger(Number(value)) ? Number(value) : NaN

export async function createRule(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const assessmentId = text(formData, "assessment_id")
  const name = text(formData, "name")
  const result = text(formData, "result") as (typeof RESULTS)[number]
  const reason = text(formData, "reason")
  const reasonAm = text(formData, "reason_am")
  const minimumScore = optionalInt(text(formData, "minimum_score"))
  const maximumScore = optionalInt(text(formData, "maximum_score"))
  const priority = Number(text(formData, "priority"))

  if (!name) return { error: "Rule name is required." }
  if (!RESULTS.includes(result)) return { error: "Choose a result." }
  if (Number.isNaN(minimumScore) || Number.isNaN(maximumScore)) {
    return { error: "Scores must be whole numbers." }
  }
  if (!Number.isSafeInteger(priority) || priority < 1) {
    return { error: "Priority must be a whole number of at least 1." }
  }
  if (minimumScore !== null && maximumScore !== null && minimumScore > maximumScore) {
    return { error: "Minimum score cannot be greater than maximum score." }
  }

  // Rules are checked in priority order, so two rules with the same
  // priority would make the result depend on database order.
  const clash = await prisma.eligibility_rules
    .findFirst({ where: { assessment_id: assessmentId, priority } })
    .catch(() => null)
  if (clash) {
    return { error: `Rule "${clash.name}" already has priority ${priority}. Choose a different number.` }
  }

  const failed = await save(() =>
    prisma.eligibility_rules.create({
      data: {
        assessment_id: assessmentId,
        name,
        minimum_score: minimumScore,
        maximum_score: maximumScore,
        result,
        reason: reason || null,
        reason_am: reasonAm || null,
        priority,
      },
    })
  )
  if (failed) return failed

  revalidatePath(`/dashboard/assessments/${assessmentId}`)
  redirect(`/dashboard/assessments/${assessmentId}`)
}

export async function deleteRule(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = text(formData, "id")
  const failed = await save(() => prisma.eligibility_rules.delete({ where: { id } }))
  if (failed) return failed

  revalidatePath("/dashboard/assessments", "layout")
  return {}
}

/** Adds an answer option. Redirects to the assessment when the form sends redirect=1. */
export async function createOption(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const assessmentId = text(formData, "assessment_id")
  const questionId = text(formData, "question_id")
  const label = text(formData, "label")
  const labelAm = text(formData, "label_am")
  const scoreWeight = Number(text(formData, "score_weight") || "0")

  if (!label) return { error: "Answer label (English) is required." }
  if (!labelAm) return { error: "Answer label (Amharic) is required." }
  if (!Number.isSafeInteger(scoreWeight)) {
    return { error: "Score must be a whole number." }
  }

  const question = await prisma.questions
    .findFirst({ where: { id: questionId, assessment_id: assessmentId } })
    .catch(() => null)

  if (!question) return { error: "This question no longer exists." }
  if (question.type === "NUMBER") {
    return { error: "Number questions are answered with a number, so they have no answer options." }
  }

  const failed = await save(() =>
    prisma.answer_options.create({
      data: {
        question_id: questionId,
        label,
        label_am: labelAm,
        score_weight: scoreWeight,
        is_disqualifier: formData.get("is_disqualifier") === "on",
      },
    })
  )
  if (failed) return failed

  revalidatePath(`/dashboard/assessments/${assessmentId}`)
  if (formData.get("redirect") === "1") {
    redirect(`/dashboard/assessments/${assessmentId}`)
  }
  return {}
}

export async function createAssessment(
  _prev: AssessmentFormState,
  formData: FormData
): Promise<AssessmentFormState> {
  await requireAdmin()

  const title = text(formData, "title")
  const titleAm = text(formData, "title_am")
  const description = text(formData, "description")
  const descriptionAm = text(formData, "description_am")
  const errors: Record<string, string> = {}

  if (!title) errors.title = "English assessment title is required."
  if (!titleAm) errors.title_am = "Amharic assessment title is required."
  if (title.length > 200) {
    errors.title = "Assessment titles must be 200 characters or fewer."
  }
  if (titleAm.length > 200) {
    errors.title_am = "Assessment titles must be 200 characters or fewer."
  }
  if (Object.keys(errors).length > 0) {
    return { ok: false, errors }
  }

  const failed = await save(() => prisma.assessments.create({
    data: {
      title,
      title_am: titleAm,
      description: description || null,
      description_am: descriptionAm || null,
      is_active: formData.get("is_active") === "on",
    },
  }))
  if (failed) return { ok: false, errors: { title: failed.error ?? "Could not save the assessment." } }

  revalidatePath("/dashboard/assessments")
  redirect("/dashboard/assessments")
}
