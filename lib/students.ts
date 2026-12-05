import { prisma } from "@/lib/prisma"

type TelegramStudentData = {
  telegramId: bigint
}

export async function findStudentByTelegramId(
  telegramId: bigint
) {
  return prisma.students.findUnique({
    where: {
      telegram_id: telegramId,
    },
  })
}

export async function getOrCreateStudent(
  data: TelegramStudentData
) {
  // upsert: two first messages at once must not both try to create the student.
  return prisma.students.upsert({
    where: { telegram_id: data.telegramId },
    update: {},
    create: {
      telegram_id: data.telegramId,
      language: "en",
    },
  })
}

export async function updateStudentLanguage(
  telegramId: bigint,
  language: string
) {
  return prisma.students.upsert({
    where: {
      telegram_id: telegramId,
    },
    update: {
      language,
    },
    create: {
      telegram_id: telegramId,
      language,
    },
  })
}
