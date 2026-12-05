"use server"

import { requireAdmin } from "@/lib/auth"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { ensureCategoryProduct } from "@/lib/inventory"
import { PRODUCT_CATEGORIES } from "@/lib/productCategories"
import { isEmail, MAX_QUANTITY, save, wholeNumber, type FormState } from "@/lib/forms"

const LIST_PATH = "/dashboard/Partners"

export async function createPartner(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const company_name = String(formData.get("company_name") ?? "").trim()
  const contact_person = String(formData.get("contact_person") ?? "").trim()
  const phone = String(formData.get("phone") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim()
  const address = String(formData.get("address") ?? "").trim()
  const is_active = formData.get("is_active") === "on"

  if (!company_name) {
    return { error: "Company name is required." }
  }

  if (email && !isEmail(email)) {
    return { error: "Enter a valid email address, or leave it blank." }
  }

  // Optional first donation: one number per category. Blank or 0 is skipped.
  const received = formData.get("received") === "on"

  const donations: Array<{
    category: (typeof PRODUCT_CATEGORIES)[number]
    quantity: number
  }> = []

  for (const category of PRODUCT_CATEGORIES) {
    const raw = String(formData.get(`donation_${category}`) ?? "").trim()

    if (!raw) {
      continue
    }

    const quantity = wholeNumber(raw, 0)

    if (quantity === null) {
      return {
        error: `Donation quantities must be whole numbers from 0 to ${MAX_QUANTITY.toLocaleString()}.`,
      }
    }

    if (quantity > 0) {
      donations.push({ category, quantity })
    }
  }

  const failed = await save(async () => {
    const products = await Promise.all(
      donations.map((donation) => ensureCategoryProduct(donation.category))
    )

    await prisma.partners.create({
      data: {
        company_name,
        contact_person: contact_person || null,
        phone: phone || null,
        email: email || null,
        address: address || null,
        is_active,
        partner_contributions: {
          create: donations.map((donation, index) => ({
            product_id: products[index].id,
            contribution_type: "PHYSICAL_PRODUCT" as const,
            quantity: donation.quantity,
            delivery_status: received
              ? ("DELIVERED" as const)
              : ("PENDING" as const),
            delivered_at: received ? new Date() : null,
          })),
        },
      },
    })
  })
  if (failed) return failed

  revalidatePath(LIST_PATH)
  revalidatePath("/dashboard/Products")
  redirect(LIST_PATH)
}

export async function updatePartner(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()
  const company_name = String(formData.get("company_name") ?? "").trim()
  const contact_person = String(formData.get("contact_person") ?? "").trim()
  const phone = String(formData.get("phone") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim()
  const address = String(formData.get("address") ?? "").trim()
  const is_active = formData.get("is_active") === "on"

  if (!id) {
    return { error: "Partner ID is required." }
  }

  if (!company_name) {
    return { error: "Company name is required." }
  }

  if (email && !isEmail(email)) {
    return { error: "Enter a valid email address, or leave it blank." }
  }

  const failed = await save(() =>
    prisma.partners.update({
      where: { id },
      data: {
        company_name,
        contact_person: contact_person || null,
        phone: phone || null,
        email: email || null,
        address: address || null,
        is_active,
        updated_at: new Date(),
      },
    })
  )
  if (failed) return failed

  revalidatePath(LIST_PATH)
  redirect(LIST_PATH)
}

export async function deletePartner(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()

  if (!id) {
    return { error: "Partner ID is required." }
  }

  const contributions = await prisma.partner_contributions.count({
    where: { partner_id: id },
  })

  if (contributions > 0) {
    return {
      error:
        "Can't delete: this partner has recorded contributions. Mark it inactive instead.",
    }
  }

  const failed = await save(() => prisma.partners.delete({ where: { id } }))
  if (failed) return failed

  revalidatePath(LIST_PATH)
  return {}
}
