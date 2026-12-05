import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import { categoryLabel } from "@/lib/productCategories"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate, formatDateTime } from "@/lib/format"

export const dynamic = "force-dynamic"

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

function DetailItem({
  label,
  value,
  mono = false,
}: {
  label: string
  value: ReactNode
  mono?: boolean
}) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">
        {label}
      </dt>

      <dd
        className={`mt-1 break-words text-sm text-slate-800 ${
          mono ? "font-mono" : ""
        }`}
      >
        {value || "—"}
      </dd>
    </div>
  )
}

export default async function AllocationDetailPage({
  params,
}: {
  params: Promise<{
    id: string
  }>
}) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const allocation = await prisma.allocations.findUnique({
    where: { id },
    include: {
      participants: {
        include: {
          students: {
            include: {
              universities: true,
            },
          },
        },
      },
      campaigns: true,
      campaign_products: {
        include: {
          products: true,
        },
      },
      distributions: true,
    },
  })

  if (!allocation) {
    notFound()
  }

  const participant = allocation.participants
  const student = participant.students
  const campaign = allocation.campaigns
  const product = allocation.campaign_products.products
  const distribution = allocation.distributions

  return (
    <div>
      <div>
        <PageHeader
          title={participant.participant_code}
          description={allocation.id}
          back={{ href: "/dashboard/allocations", label: "Allocations" }}
          actions={<StatusBadge status={allocation.status} />}
        />

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Allocated quantity
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {allocation.quantity}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {product.unit}
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Status
            </p>

            <div className="mt-3">
              <StatusBadge status={allocation.status} />
            </div>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Created
            </p>

            <p className="mt-2 text-sm font-semibold text-slate-800">
              {formatDateTime(allocation.created_at)}
            </p>
          </div>

          <div className="card p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Confirmed
            </p>

            <p className="mt-2 text-sm font-semibold text-slate-800">
              {allocation.confirmed_at
                ? formatDateTime(allocation.confirmed_at)
                : "Not confirmed yet"}
            </p>
          </div>
        </div>

        {/* Details */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {/* Participant */}
          <section className="card p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                Participant
              </h2>

              <Link
                href={`/dashboard/participants/${participant.id}`}
                className="text-xs font-semibold text-slate-400 transition hover:text-slate-700"
              >
                View participant →
              </Link>
            </div>

            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <DetailItem
                label="Participant code"
                value={participant.participant_code}
                mono
              />

              <DetailItem
                label="Participant status"
                value={participant.status}
              />

              <DetailItem
                label="University"
                value={student.universities?.name ?? "—"}
              />

              <DetailItem
                label="Telegram ID"
                value={student.telegram_id.toString()}
                mono
              />

              <DetailItem
                label="Registered"
                value={formatDate(participant.registered_at)}
              />
            </dl>
          </section>

          {/* Campaign + product */}
          <div className="space-y-6">
            <section className="card p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">
                  Campaign
                </h2>

                <Link
                  href={`/dashboard/campaigns/${campaign.id}/participants`}
                  className="text-xs font-semibold text-slate-400 transition hover:text-slate-700"
                >
                  View campaign →
                </Link>
              </div>

              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <DetailItem
                  label="Name"
                  value={campaign.name}
                />

                <DetailItem
                  label="Campaign status"
                  value={campaign.status}
                />

                <DetailItem
                  label="Registration opens"
                  value={formatDate(
                    campaign.registration_start
                  )}
                />

                <DetailItem
                  label="Registration closes"
                  value={formatDate(
                    campaign.registration_end
                  )}
                />

                <DetailItem
                  label="Distribution date"
                  value={formatDate(
                    campaign.distribution_date
                  )}
                />
              </dl>
            </section>

            <section className="card p-6">
              <h2 className="text-lg font-bold text-slate-900">
                Product
              </h2>

              <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                <DetailItem
                  label="Name"
                  value={product.name}
                />

                <DetailItem
                  label="Category"
                  value={categoryLabel(product.category)}
                />

                <DetailItem
                  label="Unit"
                  value={product.unit}
                />

                <div className="sm:col-span-2">
                  <DetailItem
                    label="Description"
                    value={product.description ?? "—"}
                  />
                </div>
              </dl>
            </section>
          </div>
        </div>

        {/* Distribution */}
        <section className="card mt-6 p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Distribution
            </h2>

            <Link
              href="/dashboard/distributions"
              className="text-xs font-semibold text-slate-400 transition hover:text-slate-700"
            >
              View distributions →
            </Link>
          </div>

          {distribution ? (
            <dl className="mt-5 grid gap-5 sm:grid-cols-3">
              <DetailItem
                label="Quantity distributed"
                value={distribution.quantity}
              />

              <DetailItem
                label="Status"
                value={distribution.status}
              />

              <DetailItem
                label="Distributed at"
                value={formatDateTime(
                  distribution.distributed_at
                )}
              />
            </dl>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              This allocation has not been distributed yet.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
