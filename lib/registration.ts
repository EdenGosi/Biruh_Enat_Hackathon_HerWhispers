import { randomUUID } from "crypto"

import type { participants, qr_codes } from "@prisma/client"

import { prisma } from "@/lib/prisma"
import { evaluateAssessment } from "@/lib/assessment"

function generateParticipantCode() {
  const year = new Date().getFullYear()

  return `HW-${year}-${randomUUID()
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase()}`
}

/**
 * Creates the participant and its QR code for an eligible attempt in one
 * write, so a crash or double tap can never leave a participant without a
 * QR. Safe to call repeatedly: returns the existing registration (adding
 * a missing QR code if an older registration lacks one).
 */
export async function registerParticipant(attempt: {
  id: string
  student_id: string
  campaign_id: string
}): Promise<{
  participant: participants
  qrCode: qr_codes
  created: boolean
}> {
  const existing = await prisma.participants.findUnique({
    where: { assessment_attempt_id: attempt.id },
    include: { qr_codes: true },
  })

  if (existing) {
    const qrCode =
      existing.qr_codes ??
      (await prisma.qr_codes.upsert({
        where: { participant_id: existing.id },
        create: { participant_id: existing.id, qr_token: randomUUID() },
        update: {},
      }))

    return { participant: existing, qrCode, created: false }
  }

  try {
    const { qr_codes: qrCode, ...participant } =
      await prisma.participants.create({
        data: {
          participant_code: generateParticipantCode(),
          student_id: attempt.student_id,
          campaign_id: attempt.campaign_id,
          assessment_attempt_id: attempt.id,
          status: "VERIFIED",
          qr_codes: { create: { qr_token: randomUUID() } },
        },
        include: { qr_codes: true },
      })

    return { participant, qrCode: qrCode!, created: true }
  } catch (error) {
    // A concurrent call registered this attempt first: return that one.
    if ((error as { code?: string }).code === "P2002") {
      return registerParticipant(attempt)
    }

    throw error
  }
}

export async function completeRegistration(attemptId: string) {
  const evaluation = await evaluateAssessment(attemptId)

  if (evaluation.result !== "ELIGIBLE") {
    const matchingRule = evaluation.result_reason
      ? await prisma.eligibility_rules.findFirst({
          where: {
            assessment_id: evaluation.assessment_id,
            reason: evaluation.result_reason,
          },
          select: { reason_am: true },
        })
      : null

    return {
      result: evaluation.result,
      reason: evaluation.result_reason,
      reasonAm: matchingRule?.reason_am ?? null,
    }
  }

  const { participant, qrCode, created } =
    await registerParticipant(evaluation)

  return {
    result: created
      ? ("ELIGIBLE" as const)
      : ("ALREADY_REGISTERED" as const),
    participant,
    qrCode,
    reason: evaluation.result_reason,
    reasonAm: null,
  }
}
