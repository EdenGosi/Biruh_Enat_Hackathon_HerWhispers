import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"

/**
 * Participants who can still receive an allocation (and whose assessment
 * result is ELIGIBLE). SUPPORTED, WAITING_LIST
 * and CANCELLED participants are excluded.
 */
const ELIGIBLE_PARTICIPANT_STATUSES: Array<
  "VERIFIED" | "ALLOCATED"
> = ["VERIFIED", "ALLOCATED"]

type DbClient = Prisma.TransactionClient

export type EqualAllocationSplit = {
  quantityPerParticipant: number
  remainderQuantity: number
}

export type EqualAllocationPreview = {
  contributedQuantity: number
  allocatedQuantity: number
  availableQuantity: number
  eligibleParticipantCount: number
  quantityPerParticipant: number
  remainderQuantity: number
}

export type EqualAllocationResult = EqualAllocationPreview & {
  createdCount: number
}

/**
 * Approved equal allocation rule: every eligible participant receives the
 * same whole-number quantity. Any quantity that cannot be divided evenly
 * stays unallocated - it is never given to a participant with a higher
 * assessment score or any other priority.
 */
export function splitEqually(
  availableQuantity: number,
  participantCount: number
): EqualAllocationSplit {
  if (
    !Number.isInteger(availableQuantity) ||
    availableQuantity < 0
  ) {
    throw new Error(
      "Available quantity must be a non-negative whole number."
    )
  }

  if (
    !Number.isInteger(participantCount) ||
    participantCount < 0
  ) {
    throw new Error(
      "Participant count must be a non-negative whole number."
    )
  }

  if (participantCount === 0) {
    return {
      quantityPerParticipant: 0,
      remainderQuantity: 0,
    }
  }

  const quantityPerParticipant = Math.floor(
    availableQuantity / participantCount
  )

  return {
    quantityPerParticipant,
    remainderQuantity:
      availableQuantity -
      quantityPerParticipant * participantCount,
  }
}

async function findCampaignProduct(
  db: DbClient,
  campaignId: string,
  campaignProductId: string
) {
  return db.campaign_products.findFirst({
    where: {
      id: campaignProductId,
      campaign_id: campaignId,
    },
    select: {
      id: true,
      product_id: true,
      assigned_quantity: true,
    },
  })
}

/**
 * Available quantity = the stock assigned to this campaign for the product
 * (taken from the shared inventory pool on the Inventory page), minus
 * quantities already committed by non-cancelled allocations.
 */
async function getQuantityBalance(
  db: DbClient,
  campaignId: string,
  campaignProduct: {
    id: string
    product_id: string
    assigned_quantity: number
  }
) {
  const allocations = await db.allocations.aggregate({
    where: {
      campaign_id: campaignId,
      campaign_product_id: campaignProduct.id,
      status: {
        not: "CANCELLED",
      },
    },
    _sum: {
      quantity: true,
    },
  })

  const contributedQuantity = campaignProduct.assigned_quantity

  const allocatedQuantity =
    allocations._sum.quantity ?? 0

  return {
    contributedQuantity,
    allocatedQuantity,
    availableQuantity: Math.max(
      contributedQuantity - allocatedQuantity,
      0
    ),
  }
}

function eligibleParticipantsWhere(
  campaignId: string,
  campaignProductId: string
): Prisma.participantsWhereInput {
  return {
    campaign_id: campaignId,
    status: {
      in: ELIGIBLE_PARTICIPANT_STATUSES,
    },

    assessment_attempts: { result: "ELIGIBLE" },

    // A participant who already has a live (not cancelled) allocation for
    // this campaign product is never allocated twice.
    allocations: {
      none: {
        campaign_id: campaignId,
        campaign_product_id:
          campaignProductId,
        status: { not: "CANCELLED" },
      },
    },
  }
}

export async function getEqualAllocationPreview(
  campaignId: string,
  campaignProductId: string
): Promise<EqualAllocationPreview> {
  const campaignProduct =
    await findCampaignProduct(
      prisma,
      campaignId,
      campaignProductId
    )

  if (!campaignProduct) {
    throw new Error(
      "Campaign product not found."
    )
  }

  const {
    contributedQuantity,
    allocatedQuantity,
    availableQuantity,
  } = await getQuantityBalance(
    prisma,
    campaignId,
    campaignProduct
  )

  const eligibleParticipantCount =
    await prisma.participants.count({
      where: eligibleParticipantsWhere(
        campaignId,
        campaignProduct.id
      ),
    })

  const {
    quantityPerParticipant,
    remainderQuantity,
  } = splitEqually(
    availableQuantity,
    eligibleParticipantCount
  )

  return {
    contributedQuantity,
    allocatedQuantity,
    availableQuantity,
    eligibleParticipantCount,
    quantityPerParticipant,
    remainderQuantity,
  }
}

export async function createEqualAllocations(
  campaignId: string,
  campaignProductId: string,
  /** What each participant gets; at most the equal share. */
  perParticipant: number
): Promise<EqualAllocationResult> {
  return prisma.$transaction(
    async (tx) => {
      // Row lock: a second run (or a stock edit) for this campaign product
      // waits here, then sees the allocations the first run created.
      await tx.$executeRaw`SELECT 1 FROM campaign_products WHERE id = ${campaignProductId}::uuid FOR UPDATE`

      // Products can't be handed over once a campaign is completed or cancelled.
      const campaign = await tx.campaigns.findUnique({ where: { id: campaignId }, select: { status: true } })
      if (!campaign || ["COMPLETED", "CANCELLED", "DRAFT"].includes(campaign.status)) {
        throw new Error("This campaign isn't open for allocations.")
      }

      const campaignProduct =
        await findCampaignProduct(
          tx,
          campaignId,
          campaignProductId
        )

      if (!campaignProduct) {
        throw new Error(
          "Campaign product not found."
        )
      }

      const {
        contributedQuantity,
        allocatedQuantity,
        availableQuantity,
      } = await getQuantityBalance(
        tx,
        campaignId,
        campaignProduct
      )

      const eligibleParticipants =
        await tx.participants.findMany({
          where: eligibleParticipantsWhere(
            campaignId,
            campaignProduct.id
          ),
          select: {
            id: true,
          },
          orderBy: {
            registered_at: "asc",
          },
        })

      const eligibleParticipantCount =
        eligibleParticipants.length

      if (eligibleParticipantCount === 0) {
        throw new Error(
          "No eligible participants are left without an allocation for this product."
        )
      }

      const { quantityPerParticipant: share } = splitEqually(
        availableQuantity,
        eligibleParticipantCount
      )

      if (share <= 0) {
        throw new Error(
          "There is not enough available product to allocate at least one unit to each eligible participant."
        )
      }

      if (!Number.isInteger(perParticipant) || perParticipant < 1 || perParticipant > share) {
        throw new Error(
          `Quantity per participant must be a whole number from 1 to ${share} (the equal share for ${eligibleParticipantCount} participants).`
        )
      }

      const quantityPerParticipant = perParticipant
      const remainderQuantity =
        availableQuantity - perParticipant * eligibleParticipantCount

      await tx.allocations.createMany({
        data: eligibleParticipants.map(
          (participant) => ({
            participant_id: participant.id,
            campaign_id: campaignId,
            campaign_product_id:
              campaignProduct.id,
            quantity: quantityPerParticipant,
            status: "PROPOSED" as const,
          })
        ),
      })

      await tx.participants.updateMany({
        where: {
          id: {
            in: eligibleParticipants.map(
              (participant) => participant.id
            ),
          },
        },
        data: {
          status: "ALLOCATED",
        },
      })

      return {
        contributedQuantity,
        allocatedQuantity,
        availableQuantity,
        eligibleParticipantCount,
        quantityPerParticipant,
        remainderQuantity,
        createdCount:
          eligibleParticipants.length,
      }
    },
    {
      maxWait: 5000,
      timeout: 30000,
    }
  )
}
