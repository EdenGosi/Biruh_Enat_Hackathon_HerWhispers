"use server"

import { requireAdmin } from "@/lib/auth"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { createEqualAllocations } from "@/lib/allocations"

const LIST_PATH = "/dashboard/allocations"

export async function triggerEqualAllocation(
  campaignId: string,
  campaignProductId: string,
  productId: string,
  formData: FormData
) {
  await requireAdmin()

  // Available quantity is derived on the server from the campaign's
  // assigned stock minus existing allocations; the client only picks how
  // much of the equal share each participant gets.
  let error = ""
  try {
    await createEqualAllocations(
      campaignId,
      campaignProductId,
      Number(formData.get("per_participant"))
    )
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2034") {
      error = "Another allocation was running at the same time. Check the numbers below and try again."
    } else if (err instanceof Error && !err.constructor.name.startsWith("PrismaClient")) {
      error = err.message
    } else {
      throw err
    }
  }

  if (error) {
    redirect(`/dashboard/equal-allocations/${campaignId}/${productId}?error=${encodeURIComponent(error)}`)
  }

  revalidatePath(LIST_PATH)
  revalidatePath("/dashboard/participants")
  revalidatePath("/dashboard/equal-allocations", "layout")

  redirect(LIST_PATH)
}

export async function approveAllocation(
  allocationId: string
) {
  await requireAdmin()

  // updateMany with the PROPOSED guard makes repeated clicks a no-op
  // instead of overwriting an already confirmed/cancelled record.
  await prisma.allocations.updateMany({
    where: {
      id: allocationId,
      status: "PROPOSED",
    },
    data: {
      status: "CONFIRMED",
      confirmed_at: new Date(),
    },
  })

  revalidatePath(LIST_PATH)
}

/**
 * Cancels a PROPOSED or not-yet-handed-over CONFIRMED allocation, which
 * frees its stock. A participant left with no live allocation goes back
 * to VERIFIED (or SUPPORTED if everything left was already handed over).
 */
export async function cancelAllocation(allocationId: string) {
  await requireAdmin()

  await prisma.$transaction(async (tx) => {
    const allocation = await tx.allocations.findUnique({ where: { id: allocationId } })
    if (!allocation) return
    // Same lock as confirmHandover, so a handover and a cancel can't interleave.
    await tx.$executeRaw`SELECT 1 FROM participants WHERE id = ${allocation.participant_id}::uuid FOR UPDATE`

    const { count } = await tx.allocations.updateMany({
      where: { id: allocationId, status: { in: ["PROPOSED", "CONFIRMED"] }, distributions: { is: null } },
      data: { status: "CANCELLED" },
    })
    if (!count) return

    const live = await tx.allocations.findMany({
      where: { participant_id: allocation.participant_id, status: { not: "CANCELLED" } },
      include: { distributions: true },
    })
    if (live.every((a) => a.distributions)) {
      await tx.participants.updateMany({
        where: { id: allocation.participant_id, status: "ALLOCATED" },
        data: { status: live.length ? "SUPPORTED" : "VERIFIED" },
      })
    }
  })

  revalidatePath(LIST_PATH)
  revalidatePath("/dashboard/participants")
  revalidatePath("/dashboard/equal-allocations", "layout")
}
