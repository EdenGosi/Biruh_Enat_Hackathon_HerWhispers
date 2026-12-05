"use server"

import { requireAdmin } from "@/lib/auth"

import { InlineKeyboard } from "grammy"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { assignDoctor } from "@/lib/health"
import { notify } from "@/telegram/notify"
import { t } from "@/telegram/i18n"
import { save, type FormState } from "@/lib/forms"

/** Runs a health mutation, refreshing the page on success and returning failures for inline display. */
async function run(mutate: () => Promise<FormState | void>): Promise<FormState> {
  let result: FormState = {}
  const failed = await save(async () => {
    result = (await mutate()) ?? {}
  })
  if (failed) return failed
  revalidatePath("/dashboard/health")
  return result
}

export async function createDoctor(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const fullName = String(formData.get("full_name") ?? "").trim()
  const telegramIdValue = String(formData.get("telegram_id") ?? "").trim()
  const categoryId = String(formData.get("category_id") ?? "").trim()

  if (!fullName) {
    return { error: "Doctor name is required." }
  }

  if (telegramIdValue && !/^\d+$/.test(telegramIdValue)) {
    return { error: "Telegram ID must be a number." }
  }

  return run(async () => {
    await prisma.doctors.create({
      data: {
        full_name: fullName,
        telegram_id: telegramIdValue ? BigInt(telegramIdValue) : null,
        category_id: categoryId || null,
      },
    })
  })
}

export async function toggleDoctor(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()

  return run(async () => {
    const doctor = await prisma.doctors.findUnique({ where: { id } })

    if (!doctor) {
      return { error: "Doctor not found." }
    }

    await prisma.doctors.update({
      where: { id },
      data: { is_active: !doctor.is_active },
    })
  })
}

export async function assignHealthQuestion(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const questionId = String(formData.get("question_id") ?? "").trim()
  const doctorId = String(formData.get("doctor_id") ?? "").trim()

  if (!questionId || !doctorId) {
    return { error: "Choose a doctor." }
  }

  return run(async () => {
    const doctor = await prisma.doctors.findUnique({
      where: { id: doctorId },
    })

    if (!doctor?.is_active) {
      return { error: "This doctor is inactive or no longer exists." }
    }

    const question = await assignDoctor(questionId, doctorId)

    if (!question) {
      return { error: "This question was already answered or closed." }
    }

    // Notifying the doctor is best-effort; the assignment is already saved.
    if (!doctor.telegram_id) {
      return { notice: "Assigned. The doctor has no Telegram ID, so they were not notified." }
    }

    const doctorStudent = await prisma.students.findUnique({
      where: { telegram_id: doctor.telegram_id },
      select: { language: true },
    })
    const lang = doctorStudent?.language ?? "en"
    const tr = t(lang)
    const categoryLabel =
      lang === "am" && question.health_categories.name_am
        ? question.health_categories.name_am
        : question.health_categories.name

    const sent = await notify(doctor.telegram_id, (api, chatId) =>
      api.sendMessage(
        chatId,
        tr.doctorNewQuestion(categoryLabel, question.question_text),
        {
          reply_markup: new InlineKeyboard().text(
            tr.btnReply,
            `hq_reply:${question.id}`
          ),
        }
      )
    )

    return {
      notice: sent
        ? "Assigned and sent to the doctor on Telegram."
        : "Assigned. The doctor could not be notified on Telegram (bot not configured or message failed).",
    }
  })
}

export async function setStoryStatus(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()
  const status = String(formData.get("status") ?? "").trim()

  if (status !== "APPROVED" && status !== "REJECTED") {
    return { error: "Invalid status." }
  }

  return run(async () => {
    await prisma.anonymous_stories.update({
      where: { id },
      data: { status },
    })
  })
}
