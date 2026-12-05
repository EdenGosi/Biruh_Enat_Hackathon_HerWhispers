"use server"

import { requireAdmin } from "@/lib/auth"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { save, type FormState } from "@/lib/forms"

function readUniversity(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim()
  const code = String(formData.get("code") ?? "").trim()
  const is_active = formData.get("is_active") === "on"
  const error = !name
    ? "University name is required."
    : !code
      ? "University code is required."
      : undefined
  return { data: { name, code, is_active }, error }
}

export async function createUniversity(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const { data, error } = readUniversity(formData)
  if (error) return { error }

  const failed = await save(() => prisma.universities.create({ data }))
  if (failed) return failed

  revalidatePath("/dashboard/universities")
  redirect("/dashboard/universities")
}

export async function updateUniversity(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()
  const { data, error } = readUniversity(formData)
  if (!id) return { error: "University ID is required." }
  if (error) return { error }

  const failed = await save(() =>
    prisma.universities.update({
      where: { id },
      data: { ...data, updated_at: new Date() },
    })
  )
  if (failed) return failed

  revalidatePath("/dashboard/universities")
  redirect("/dashboard/universities")
}

export async function deleteUniversity(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()

  if (!id) {
    return { error: "University ID is required." }
  }

  const [students, links] = await Promise.all([
    prisma.students.count({ where: { university_id: id } }),
    prisma.assessment_universities.count({ where: { university_id: id } }),
  ])

  if (students > 0 || links > 0) {
    return {
      error:
        "Can't delete: students or assessments are linked to this university. Mark it inactive instead.",
    }
  }

  const failed = await save(() => prisma.universities.delete({ where: { id } }))
  if (failed) return failed

  revalidatePath("/dashboard/universities")
  return {}
}
