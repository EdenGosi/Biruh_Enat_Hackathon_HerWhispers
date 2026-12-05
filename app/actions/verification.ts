"use server"

import { requireAdmin } from "@/lib/auth"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { Prisma } from "@prisma/client"

export type VerificationResult = {
  success: boolean
  message?: string
  participant?: {
    id: string
    participant_code: string
    status: string
    registered_at: Date
    student: {
      id: string
      telegram_id: string
    }
    campaign: {
      id: string
      name: string
      status: string
    }
    qrCode: {
      id: string
      qr_token: string
      issued_at: Date
      revoked_at: Date | null
    } | null
    assessment: {
      id: string
      total_score: number
      result: string | null
      result_reason: string | null
      submitted_at: Date | null
    } | null
    allocations: Array<{
      id: string
      quantity: number
      status: string
      productName: string
      unit: string
      distributed: boolean
    }>
    distributions: Array<{
      id: string
      quantity: number
      status: string
      distributed_at: Date
    }>
    /** Why nothing can be handed over now; null when the handover is allowed. */
    blocker: string | null
  }
}

const participantInclude = {
  students: true,
  campaigns: true,
  qr_codes: true,
  assessment_attempts: true,
  allocations: {
    include: {
      distributions: true,
      campaign_products: { include: { products: true } },
    },
  },
  distributions: { orderBy: { distributed_at: "desc" } },
} satisfies Prisma.participantsInclude

const HANDOVER_CAMPAIGN_STATUSES = ["ACTIVE", "REGISTRATION_CLOSED", "DISTRIBUTION"]

/** Why products can't be handed over right now, or null when they can. */
function handoverBlocker(p: {
  status: string
  campaigns: { status: string }
  qr_codes: { revoked_at: Date | null } | null
  allocations: { status: string; distributions: unknown }[]
}) {
  const open = p.allocations.filter((a) => !a.distributions && a.status !== "CANCELLED")
  if (p.status === "CANCELLED") return "This participant was cancelled."
  if (p.status === "WAITING_LIST") return "This participant is on the waiting list."
  if (p.qr_codes?.revoked_at) return "This participant's QR code was revoked."
  if (!HANDOVER_CAMPAIGN_STATUSES.includes(p.campaigns.status))
    return `The campaign is ${p.campaigns.status.toLowerCase().replace("_", " ")}, so handovers are closed.`
  if (p.status === "ALLOCATED" && open.some((a) => a.status === "CONFIRMED")) return null
  if (p.status === "SUPPORTED" || (!open.length && p.allocations.some((a) => a.distributions)))
    return "This participant has already received their products."
  if (open.length) return "The allocation is still waiting for approval on the Allocations page."
  return "This participant has no confirmed allocation yet."
}

export async function verifyTokenOrCode(
  input: string
): Promise<VerificationResult> {
  await requireAdmin()

  let query = input.trim()

  if (!query) {
    return {
      success: false,
      message: "Please enter a QR token or Participant Code.",
    }
  }

  // Handle scanned URLs (e.g. https://.../?token=XYZ or ?code=HW-...)
  if (query.startsWith("http://") || query.startsWith("https://")) {
    try {
      const url = new URL(query)
      const tokenParam =
        url.searchParams.get("token") || url.searchParams.get("qr_token")
      const codeParam =
        url.searchParams.get("code") || url.searchParams.get("participant_code")
      if (tokenParam) {
        query = tokenParam.trim()
      } else if (codeParam) {
        query = codeParam.trim()
      }
    } catch {
      // Ignore URL parsing errors and fallback to raw string
    }
  }

  // 1. A QR token, 2. otherwise a Participant Code (e.g. HW-2026-...)
  const participant =
    (
      await prisma.qr_codes.findUnique({
        where: { qr_token: query },
        include: { participants: { include: participantInclude } },
      })
    )?.participants ??
    (await prisma.participants.findUnique({
      where: { participant_code: query.toUpperCase() },
      include: participantInclude,
    }))

  if (!participant) {
    return {
      success: false,
      message: "No participant found matching this QR code or Participant Code.",
    }
  }

  const qrRecord = participant.qr_codes
  const attempt = participant.assessment_attempts

  return {
    success: true,
    participant: {
      id: participant.id,
      participant_code: participant.participant_code,
      status: participant.status,
      registered_at: participant.registered_at,
      student: {
        id: participant.students.id,
        telegram_id: participant.students.telegram_id.toString(),
      },
      campaign: {
        id: participant.campaigns.id,
        name: participant.campaigns.name,
        status: participant.campaigns.status,
      },
      qrCode: qrRecord
        ? {
            id: qrRecord.id,
            qr_token: qrRecord.qr_token,
            issued_at: qrRecord.issued_at,
            revoked_at: qrRecord.revoked_at,
          }
        : null,
      assessment: attempt
        ? {
            id: attempt.id,
            total_score: attempt.total_score,
            result: attempt.result,
            result_reason: attempt.result_reason,
            submitted_at: attempt.submitted_at,
          }
        : null,
      allocations: participant.allocations.map((a) => ({
        id: a.id,
        quantity: a.quantity,
        status: a.status,
        productName: a.campaign_products.products.name,
        unit: a.campaign_products.products.unit,
        distributed: !!a.distributions,
      })),
      distributions: participant.distributions.map((d) => ({
        id: d.id,
        quantity: d.quantity,
        status: d.status,
        distributed_at: d.distributed_at,
      })),
      blocker: handoverBlocker(participant),
    },
  }
}

/**
 * Hands over every CONFIRMED, not-yet-distributed allocation of the
 * participant, each for exactly its allocated quantity. Never creates
 * allocations and never takes a quantity from the client.
 */
export async function confirmHandover(
  participantId: string
): Promise<{ ok: boolean; error?: string }> {
  await requireAdmin()

  try {
    const error = await prisma.$transaction(async (tx) => {
      // Row lock: a second click (or a cancellation) waits here, then sees the result.
      await tx.$queryRaw`SELECT id FROM participants WHERE id = ${participantId}::uuid FOR UPDATE`
      const participant = await tx.participants.findUnique({
        where: { id: participantId },
        include: { campaigns: true, qr_codes: true, allocations: { include: { distributions: true } } },
      })
      if (!participant) return "Participant not found."
      const blocker = handoverBlocker(participant)
      if (blocker) return blocker

      await tx.distributions.createMany({
        data: participant.allocations
          .filter((a) => a.status === "CONFIRMED" && !a.distributions)
          .map((a) => ({
            allocation_id: a.id,
            campaign_id: participant.campaign_id,
            participant_id: participant.id,
            quantity: a.quantity,
            status: "COMPLETED" as const,
          })),
      })
      // Stays ALLOCATED while a not-yet-approved allocation is still open.
      if (!participant.allocations.some((a) => a.status === "PROPOSED"))
        await tx.participants.update({ where: { id: participant.id }, data: { status: "SUPPORTED" } })
      return null
    })
    if (error) return { ok: false, error }
  } catch (err) {
    // distributions.allocation_id is unique: a duplicate handover can never be recorded.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
      return { ok: false, error: "This participant has already received their products." }
    throw err
  }

  revalidatePath("/dashboard/Verification")
  revalidatePath("/dashboard/distributions")
  revalidatePath("/dashboard")

  return { ok: true }
}
