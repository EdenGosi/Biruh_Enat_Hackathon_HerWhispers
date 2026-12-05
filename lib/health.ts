import { prisma } from "@/lib/prisma"

export type BotStateName =
  | "health_question"
  | "anonymous_story"
  | "doctor_reply"
  | "assessment"

export async function getActiveHealthCategories() {
  return prisma.health_categories.findMany({
    where: { is_active: true },
    orderBy: { sort_order: "asc" },
  })
}

export async function setBotState(
  telegramId: bigint,
  state: BotStateName,
  data: Record<string, string>
) {
  await prisma.bot_states.upsert({
    where: { telegram_id: telegramId },
    create: { telegram_id: telegramId, state, data },
    update: { state, data, updated_at: new Date() },
  })
}

export async function getBotState(telegramId: bigint) {
  return prisma.bot_states.findUnique({
    where: { telegram_id: telegramId },
  })
}

export async function clearBotState(telegramId: bigint) {
  await prisma.bot_states.deleteMany({
    where: { telegram_id: telegramId },
  })
}

export async function createHealthQuestion(input: {
  studentId: string
  categoryId: string
  text: string
}) {
  return prisma.health_questions.create({
    data: {
      student_id: input.studentId,
      category_id: input.categoryId,
      question_text: input.text,
    },
  })
}

export async function createAnonymousStory(input: {
  categoryId: string
  text: string
}) {
  return prisma.anonymous_stories.create({
    data: {
      category_id: input.categoryId,
      story_text: input.text,
    },
  })
}

export async function findDoctorByTelegramId(telegramId: bigint) {
  return prisma.doctors.findFirst({
    where: { telegram_id: telegramId, is_active: true },
  })
}

/**
 * Saves a doctor's reply. Only the active doctor assigned to a question
 * that is still unanswered may answer it, once. Returns the student's
 * Telegram id so the bot can relay the reply without ever exposing the
 * student to the doctor, or null when the reply is refused.
 */
export async function saveDoctorAnswer(input: {
  questionId: string
  doctorId: string
  text: string
}) {
  return prisma.$transaction(async (tx) => {
    // Claiming the question by its status makes a double send answer it once.
    const { count } = await tx.health_questions.updateMany({
      where: {
        id: input.questionId,
        assigned_doctor_id: input.doctorId,
        status: "ASSIGNED",
        doctors: { is: { is_active: true } },
      },
      data: { status: "ANSWERED", answered_at: new Date() },
    })

    if (count === 0) {
      return null
    }

    await tx.health_answers.create({
      data: {
        question_id: input.questionId,
        doctor_id: input.doctorId,
        answer_text: input.text,
      },
    })

    const question = await tx.health_questions.findUniqueOrThrow({
      where: { id: input.questionId },
      include: { students: true },
    })

    return {
      studentTelegramId: question.students.telegram_id,
      studentLanguage: question.students.language,
      questionText: question.question_text,
    }
  })
}

/**
 * Assigns a doctor to a question that is not answered yet. Returns null
 * when the question is missing, answered or closed. The caller notifies
 * the doctor (see assignHealthQuestion).
 */
export async function assignDoctor(
  questionId: string,
  doctorId: string
) {
  const { count } = await prisma.health_questions.updateMany({
    where: { id: questionId, status: { in: ["PENDING", "ASSIGNED"] } },
    data: { assigned_doctor_id: doctorId, status: "ASSIGNED" },
  })

  return count === 0
    ? null
    : prisma.health_questions.findUnique({
        where: { id: questionId },
        include: { health_categories: true },
      })
}
