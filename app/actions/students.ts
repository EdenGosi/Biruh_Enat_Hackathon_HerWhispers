"use server"

import { requireAdmin } from "@/lib/auth"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { save, type FormState } from "@/lib/forms"

export async function updateStudent(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()

  if (!id) {
    return { error: "Student ID is required." }
  }

  const university_id = String(formData.get("university_id") ?? "").trim()

  const failed = await save(() => prisma.students.update({
      where: { id },
      data: {
        university_id: university_id || null,
        updated_at: new Date(),
      },
  }))
  if (failed) return failed

  revalidatePath("/dashboard/students")
  redirect("/dashboard/students")
}

export type DeleteStudentResult = {
  ok: boolean
  error?: string
}

/**
 * Removes a student together with their assessment attempts, answers,
 * participation and QR code, so they can register again from scratch.
 * Students who have been allocated or given products are kept: deleting
 * them would remove stock records.
 */
export async function removeStudent(
  id: string
): Promise<DeleteStudentResult> {
  await requireAdmin()

  if (!id) {
    return { ok: false, error: "Student ID is required." }
  }

  const participants = await prisma.participants.findMany({
    where: { student_id: id },
    select: { id: true },
  })

  const participantIds = participants.map((participant) => participant.id)

  if (participantIds.length > 0) {
    const [allocations, distributions] = await Promise.all([
      prisma.allocations.count({
        where: { participant_id: { in: participantIds } },
      }),
      prisma.distributions.count({
        where: { participant_id: { in: participantIds } },
      }),
    ])

    if (allocations > 0 || distributions > 0) {
      return {
        ok: false,
        error:
          "This student has been allocated or given products, so they can't be deleted.",
      }
    }
  }

  try {
    await prisma.$transaction([
      prisma.qr_codes.deleteMany({
        where: { participant_id: { in: participantIds } },
      }),
      prisma.waiting_list.deleteMany({
        where: { participant_id: { in: participantIds } },
      }),
      prisma.participants.deleteMany({ where: { student_id: id } }),
      prisma.assessment_answers.deleteMany({
        where: { assessment_attempts: { student_id: id } },
      }),
      prisma.assessment_attempts.deleteMany({ where: { student_id: id } }),
      prisma.students.delete({ where: { id } }),
    ])
  } catch (error) {
    console.error("STUDENT DELETE ERROR:", error)

    return { ok: false, error: "Could not delete the student." }
  }

  revalidatePath("/dashboard/students")
  revalidatePath("/dashboard/participants")

  return { ok: true }
}
