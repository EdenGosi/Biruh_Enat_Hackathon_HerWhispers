import type { Prisma } from "@prisma/client"

import { prisma } from "@/lib/prisma"

/*
 * A student gets ONE attempt per campaign. Until it is submitted the
 * student may answer (in order) or reset it; once evaluated, its result
 * is final. Every write runs under a row lock on the attempt, so double
 * taps are applied one after the other and can't create duplicates.
 */

async function withAttemptLock<T>(
  attemptId: string,
  write: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T | null> {
  return prisma.$transaction(async (tx) => {
    const [attempt] = await tx.$queryRaw<{ submitted_at: Date | null }[]>`
      SELECT submitted_at FROM assessment_attempts WHERE id = ${attemptId}::uuid FOR UPDATE`

    // null: missing or already submitted, so the answers can't change.
    return attempt && !attempt.submitted_at ? write(tx) : null
  })
}

export async function getAssessmentAttempt(
  studentId: string,
  campaignId: string
) {
  return prisma.assessment_attempts.findUnique({
    where: {
      student_id_campaign_id: {
        student_id: studentId,
        campaign_id: campaignId,
      },
    },
    include: {
      assessment_answers: true,
    },
  })
}

export async function createAssessmentAttempt(
  studentId: string,
  campaignId: string,
  assessmentId: string
) {
  // upsert: a double tap on "Get Pad Support" reuses the same attempt.
  return prisma.assessment_attempts.upsert({
    where: {
      student_id_campaign_id: {
        student_id: studentId,
        campaign_id: campaignId,
      },
    },
    create: {
      student_id: studentId,
      campaign_id: campaignId,
      assessment_id: assessmentId,
    },
    update: {},
    include: {
      assessment_answers: true,
    },
  })
}

/** Clears an unsubmitted attempt. Returns null for a submitted one: results are final. */
export async function resetAssessmentAttempt(
  attemptId: string
) {
  return withAttemptLock(attemptId, async (tx) => {
    await tx.assessment_answers.deleteMany({
      where: { attempt_id: attemptId },
    })

    return tx.assessment_attempts.update({
      where: { id: attemptId },
      data: {
        total_score: 0,
        result: null,
        result_reason: null,
        started_at: new Date(),
      },
      include: { assessment_answers: true },
    })
  })
}

/**
 * Saves the one answer of a single-choice or NUMBER question. A repeated
 * or second tap keeps the first answer (alreadyAnswered). Returns null
 * once the attempt is submitted.
 */
export async function saveAnswerOnce(
  attemptId: string,
  questionId: string,
  answer: { optionId: string } | { number: number }
) {
  return withAttemptLock(attemptId, async (tx) => {
    const existing = await tx.assessment_answers.findFirst({
      where: { attempt_id: attemptId, question_id: questionId },
    })

    if (existing) {
      return { alreadyAnswered: true }
    }

    const option =
      "optionId" in answer
        ? await tx.answer_options.findFirstOrThrow({
            where: { id: answer.optionId, question_id: questionId },
          })
        : null

    await tx.assessment_answers.create({
      data: {
        attempt_id: attemptId,
        question_id: questionId,
        answer_option_id: option?.id,
        number_value: "number" in answer ? answer.number : null,
        // NUMBER answers score 0: eligibility rules only look at the
        // total score and there is no per-number scoring to configure.
        // The value is stored for reviewers.
        score: option?.score_weight ?? 0,
      },
    })

    return { alreadyAnswered: false }
  })
}

/**
 * Toggles one option of a multiple-choice question against the saved
 * answers and returns the selected option ids as saved, or null once the
 * attempt is submitted.
 */
export async function toggleMultipleChoiceAnswer(
  attemptId: string,
  questionId: string,
  optionId: string
) {
  return withAttemptLock(attemptId, async (tx) => {
    const where = { attempt_id: attemptId, question_id: questionId }
    const existing = await tx.assessment_answers.findFirst({
      where: { ...where, answer_option_id: optionId },
    })

    if (existing) {
      await tx.assessment_answers.deleteMany({
        where: { ...where, answer_option_id: optionId },
      })
    } else {
      const option = await tx.answer_options.findFirstOrThrow({
        where: { id: optionId, question_id: questionId },
      })

      await tx.assessment_answers.create({
        data: { ...where, answer_option_id: optionId, score: option.score_weight },
      })
    }

    const saved = await tx.assessment_answers.findMany({ where })

    return new Set(saved.map((answer) => answer.answer_option_id!))
  })
}

/**
 * Moves the student's current question (kept in bot_states) from one
 * question to the next. Only the first of two concurrent taps succeeds.
 */
export async function advanceQuestion(
  telegramId: bigint,
  fromQuestionId: string,
  toQuestionId: string
) {
  const { count } = await prisma.bot_states.updateMany({
    where: {
      telegram_id: telegramId,
      state: "assessment",
      data: { path: ["question_id"], equals: fromQuestionId },
    },
    data: {
      data: { question_id: toQuestionId },
      updated_at: new Date(),
    },
  })

  return count === 1
}

/**
 * Scores and submits an attempt. Every required question must be
 * answered. Evaluating a submitted attempt returns its stored result
 * unchanged.
 */
export async function evaluateAssessment(
  attemptId: string
) {
  const evaluated = await withAttemptLock(attemptId, async (tx) => {
    const attempt = await tx.assessment_attempts.findUniqueOrThrow({
      where: { id: attemptId },
      include: {
        assessments: {
          include: {
            eligibility_rules: { orderBy: { priority: "asc" } },
            questions: { include: { answer_options: true } },
          },
        },
        assessment_answers: true,
      },
    })

    const questions = attempt.assessments.questions
    const answers = attempt.assessment_answers

    if (
      questions.some(
        (question) =>
          question.is_required &&
          !answers.some((answer) => answer.question_id === question.id)
      )
    ) {
      throw new Error("Required questions are unanswered.")
    }

    const options = new Map(
      questions
        .flatMap((question) => question.answer_options)
        .map((option) => [option.id, option])
    )

    const totalScore = answers.reduce((sum, answer) => sum + answer.score, 0)

    const hasDisqualifier = answers.some(
      (answer) =>
        answer.answer_option_id &&
        options.get(answer.answer_option_id)?.is_disqualifier
    )

    const matchingRule = hasDisqualifier
      ? null
      : attempt.assessments.eligibility_rules.find(
          (rule) =>
            (rule.minimum_score === null || totalScore >= rule.minimum_score) &&
            (rule.maximum_score === null || totalScore <= rule.maximum_score)
        )

    return tx.assessment_attempts.update({
      where: { id: attemptId },
      data: {
        total_score: totalScore,
        result: hasDisqualifier
          ? "NOT_ELIGIBLE"
          : matchingRule?.result ?? "NEEDS_REVIEW",
        result_reason: hasDisqualifier
          ? "The submitted assessment contains a disqualifying answer."
          : matchingRule
            ? matchingRule.reason
            : "No eligibility rule matched the assessment score.",
        submitted_at: new Date(),
      },
    })
  })

  return (
    evaluated ??
    prisma.assessment_attempts.findUniqueOrThrow({
      where: { id: attemptId },
    })
  )
}
