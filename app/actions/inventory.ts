"use server"

import { requireAdmin } from "@/lib/auth"

import { revalidatePath } from "next/cache"
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"
import { ensureCategoryProduct, getInventory } from "@/lib/inventory"
import { isProductCategory } from "@/lib/productCategories"

export type InventoryActionResult = {
  ok: boolean
  error?: string
}

/** Campaigns in these states can't be given more stock. */
const CLOSED_CAMPAIGN_STATUSES = ["COMPLETED", "CANCELLED"]

function refresh() {
  revalidatePath("/dashboard/Products")
  revalidatePath("/dashboard/equal-allocations")
  revalidatePath("/dashboard/allocations")
}

/**
 * Serialises every change to one category's pool until the transaction
 * ends, so two tabs can't both pass the "enough stock?" check.
 */
async function lockCategory(tx: Prisma.TransactionClient, category: string) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"stock:" + category}))`
}

/**
 * Gives a campaign a share of the stock pool for one category.
 * The quantity is added to whatever the campaign already has.
 */
export async function assignStockToCampaign(
  _prev: InventoryActionResult,
  formData: FormData
): Promise<InventoryActionResult> {
  await requireAdmin()

  const category = String(formData.get("category") ?? "").trim()
  const campaignId = String(formData.get("campaign_id") ?? "").trim()
  const quantity = Number(formData.get("quantity"))

  if (!isProductCategory(category)) {
    return { ok: false, error: "Choose a category." }
  }

  if (!/^[0-9a-f-]{36}$/i.test(campaignId)) {
    return { ok: false, error: "Choose a campaign." }
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, error: "Quantity must be a whole number above 0." }
  }

  const error = await prisma.$transaction(async (tx) => {
    await lockCategory(tx, category)

    const campaign = await tx.campaigns.findUnique({ where: { id: campaignId } })
    if (!campaign || CLOSED_CAMPAIGN_STATUSES.includes(campaign.status)) {
      return "Choose a campaign that is still open."
    }

    const { categories } = await getInventory(tx)
    const free = categories.find((item) => item.category === category)?.unassigned ?? 0
    if (quantity > free) {
      return `Exceeds the inventory: only ${Math.max(free, 0)} are available in this category.`
    }

    // Reuse the campaign's existing product for this category if it has one.
    const existing = await tx.campaign_products.findFirst({
      where: { campaign_id: campaignId, products: { category } },
      orderBy: { assigned_quantity: "desc" },
    })

    if (existing) {
      await tx.campaign_products.update({
        where: { id: existing.id },
        data: { assigned_quantity: { increment: quantity } },
      })
    } else {
      const product = await ensureCategoryProduct(category, tx)

      await tx.campaign_products.create({
        data: {
          campaign_id: campaignId,
          product_id: product.id,
          assigned_quantity: quantity,
        },
      })
    }

    return null
  })

  if (error) return { ok: false, error }

  refresh()

  return { ok: true }
}

/**
 * Sets a campaign's share of a category to an exact number. It can't go
 * below what has already been allocated to participants, or above what
 * the pool can cover.
 */
export async function setCampaignStock(
  campaignProductId: string,
  quantity: number
): Promise<InventoryActionResult> {
  await requireAdmin()

  if (!Number.isInteger(quantity) || quantity < 0) {
    return { ok: false, error: "Quantity must be a whole number, 0 or more." }
  }

  const error = await prisma.$transaction(async (tx) => {
    const target = await tx.campaign_products.findUnique({
      where: { id: campaignProductId },
      include: { products: true, campaigns: true },
    })

    if (!target) {
      return "That assignment no longer exists."
    }

    await lockCategory(tx, target.products.category)
    // Allocating locks this row too, so "already allocated" can't change under us.
    await tx.$executeRaw`SELECT 1 FROM campaign_products WHERE id = ${campaignProductId}::uuid FOR UPDATE`

    const { categories, assignments } = await getInventory(tx)
    const row = assignments.find((item) => item.campaignProductId === campaignProductId)!

    if (quantity < row.allocated) {
      return `${row.allocated} are already allocated to participants, so this can't go below ${row.allocated}.`
    }

    const increase = quantity - row.assigned
    const free = categories.find((item) => item.category === row.category)?.unassigned ?? 0

    if (increase > 0 && CLOSED_CAMPAIGN_STATUSES.includes(target.campaigns.status)) {
      return "This campaign is closed, so it can't be given more stock."
    }

    if (increase > 0 && increase > free) {
      return `Exceeds the inventory: only ${Math.max(free, 0)} more are available in this category.`
    }

    await tx.campaign_products.update({
      where: { id: campaignProductId },
      data: { assigned_quantity: quantity },
    })

    return null
  })

  if (error) return { ok: false, error }

  refresh()

  return { ok: true }
}
