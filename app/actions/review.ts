"use server"

import { requireAdmin } from "@/lib/auth"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { registerParticipant } from "@/lib/registration"
import { notify, qrPhoto } from "@/telegram/notify"
import { localizeReason, t } from "@/telegram/i18n"
import type { FormState } from "@/lib/forms"

/**
 * Approves (ELIGIBLE: registers the participant with a QR code, like the
 * bot does) or rejects (NOT_ELIGIBLE) an attempt that needs review, then
 * tells the student on Telegram when the bot is configured.
 */
export async function reviewAttempt(
  _state: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("attempt_id") ?? "")
  const decision = formData.get("decision")

  if (decision !== "ELIGIBLE" && decision !== "NOT_ELIGIBLE") {
    return { error: "Invalid decision." }
  }

  try {
    const reason =
      decision === "ELIGIBLE" ? "Approved after review." : "Not approved after review."

    if (decision === "ELIGIBLE") {
      const { campaigns } = await prisma.assessment_attempts.findUniqueOrThrow({
        where: { id },
        select: { campaigns: { select: { status: true } } },
      })
      if (["COMPLETED", "CANCELLED"].includes(campaigns.status)) {
        return { error: "This campaign has ended, so the student can't be registered." }
      }
    }

    // Only a submitted attempt still waiting for review can be decided, once.
    const { count } = await prisma.assessment_attempts.updateMany({
      where: { id, result: "NEEDS_REVIEW", submitted_at: { not: null } },
      data: { result: decision, result_reason: reason },
    })

    if (count === 0) {
      return { error: "This attempt was already reviewed." }
    }

    const attempt = await prisma.assessment_attempts.findUniqueOrThrow({
      where: { id },
      include: { students: true },
    })
    const lang = attempt.students.language
    const tr = t(lang)
    const chatId = attempt.students.telegram_id

    if (decision === "ELIGIBLE") {
      const { participant, qrCode } = await registerParticipant(attempt)
      const code = participant.participant_code

      await notify(chatId, async (api, chat) =>
        api.sendPhoto(chat, await qrPhoto(qrCode.qr_token, code), {
          caption: tr.registrationComplete(code),
        })
      )
    } else {
      await notify(chatId, (api, chat) =>
        api.sendMessage(
          chat,
          tr.registrationStatus(
            tr.resultLabel.NOT_ELIGIBLE,
            localizeReason(reason, null, lang)
          )
        )
      )
    }

    revalidatePath("/dashboard/assessments")
    return {}
  } catch (error) {
    console.error("Review failed:", error)
    return { error: "Something went wrong. Please try again." }
  }
}
