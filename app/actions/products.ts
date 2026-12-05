"use server"

import { requireAdmin } from "@/lib/auth"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import { isProductCategory } from "@/lib/productCategories"
import { save, type FormState } from "@/lib/forms"

const LIST_PATH = "/dashboard/Products"

function readProduct(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim()
  const unit = String(formData.get("unit") ?? "").trim() || "piece"
  const is_active = formData.get("is_active") === "on"
  const category = String(formData.get("category") ?? "").trim()

  if (!name) return { error: "Product name is required." }
  if (!isProductCategory(category)) return { error: "Choose a valid product category." }

  return {
    data: { name, description: description || null, unit, category, is_active },
  }
}

export async function createProduct(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const { data, error } = readProduct(formData)
  if (!data) return { error }

  const failed = await save(() => prisma.products.create({ data }))
  if (failed) return failed

  revalidatePath(LIST_PATH)
  redirect(LIST_PATH)
}

export async function updateProduct(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()
  const { data, error } = readProduct(formData)

  if (!id) return { error: "Product ID is required." }
  if (!data) return { error }

  // Stock is counted by the product's category, so moving a product that
  // already has stock would silently move its whole history.
  const current = await prisma.products.findUnique({
    where: { id },
    select: {
      category: true,
      _count: { select: { partner_contributions: true, campaign_products: true } },
    },
  })
  if (
    current &&
    current.category !== data.category &&
    current._count.partner_contributions + current._count.campaign_products > 0
  ) {
    return {
      error:
        "The category can't change because this product already has donations or campaign stock counted under it. Create a new product instead.",
    }
  }

  const failed = await save(() =>
    prisma.products.update({
      where: { id },
      data: { ...data, updated_at: new Date() },
    })
  )
  if (failed) return failed

  revalidatePath(LIST_PATH)
  redirect(LIST_PATH)
}

export async function deleteProduct(
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  await requireAdmin()

  const id = String(formData.get("id") ?? "").trim()

  if (!id) {
    return { error: "Product ID is required." }
  }

  const [campaignProducts, contributions] = await Promise.all([
    prisma.campaign_products.count({ where: { product_id: id } }),
    prisma.partner_contributions.count({ where: { product_id: id } }),
  ])

  if (campaignProducts > 0 || contributions > 0) {
    return {
      error:
        "Can't delete: this product is used in campaigns or partner contributions. Mark it inactive instead.",
    }
  }

  const failed = await save(() => prisma.products.delete({ where: { id } }))
  if (failed) return failed

  revalidatePath(LIST_PATH)
  return {}
}
