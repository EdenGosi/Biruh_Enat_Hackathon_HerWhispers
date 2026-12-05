import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { formatDate } from "@/lib/format"
import StatusBadge from "@/app/dashboard/StatusBadge"
import CategoryBadge from "@/app/dashboard/CategoryBadge"

type ParticipantDetailPageProps = {
  params: Promise<{
    id: string
  }>
}

function isValidUUID(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <div className="mt-1 text-sm text-slate-900">
        {children ?? <span className="text-slate-400">—</span>}
      </div>
    </div>
  )
}

function Card({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="card p-6">
      <h2 className="mb-4 text-sm font-semibold text-slate-900">{title}</h2>
      {children}
    </div>
  )
}

export default async function ParticipantDetailPage({
  params,
}: ParticipantDetailPageProps) {
  const { id } = await params

  if (!isValidUUID(id)) {
    notFound()
  }

  const participant = await prisma.participants.findUnique({
    where: { id },
    include: {
      students: { include: { universities: true } },
      campaigns: true,
      assessment_attempts: { include: { assessments: true } },
      qr_codes: true,
      allocations: {
        include: { campaign_products: { include: { products: true } } },
        orderBy: { created_at: "desc" },
      },
      distributions: { orderBy: { distributed_at: "desc" } },
    },
  })

  if (!participant) {
    notFound()
  }

  const student = participant.students
  const attempt = participant.assessment_attempts

  return (
    <div>
      <PageHeader
        title={participant.participant_code}
        description={participant.campaigns.name}
        back={{ href: "/dashboard/participants", label: "Participants" }}
        actions={<StatusBadge status={participant.status} />}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card title="Student">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Telegram ID">
              <Link
                href={`/dashboard/students/${student.id}`}
                className="font-mono font-medium text-violet-700 hover:underline"
              >
                {String(student.telegram_id)}
              </Link>
            </Field>
            <Field label="University">{student.universities?.name}</Field>
          </div>
        </Card>

        <Card title="Registration">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Campaign">
              <Link
                href={`/dashboard/campaigns/${participant.campaign_id}/participants`}
                className="font-medium text-violet-700 hover:underline"
              >
                {participant.campaigns.name}
              </Link>
            </Field>
            <Field label="Registered">
              {formatDate(participant.registered_at)}
            </Field>
            <Field label="QR code">
              {participant.qr_codes ? (
                <StatusBadge status="ISSUED" tone="success" />
              ) : (
                <StatusBadge status="NOT ISSUED" tone="neutral" />
              )}
            </Field>
            <Field label="Distributed">
              {participant.distributions.length > 0 ? "Yes" : "Not yet"}
            </Field>
          </div>
        </Card>

        <Card title="Assessment">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Assessment">{attempt.assessments.title}</Field>
            <Field label="Result">
              <StatusBadge status={attempt.result ?? "PENDING"} />
            </Field>
            <Field label="Score">{String(attempt.total_score)}</Field>
            <Field label="Submitted">
              {attempt.submitted_at
                ? formatDate(attempt.submitted_at)
                : null}
            </Field>
          </div>

          {attempt.result_reason && (
            <p className="mt-4 text-sm text-slate-500">
              {attempt.result_reason}
            </p>
          )}
        </Card>
      </div>

      <div className="card mt-4 overflow-x-auto">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">Allocations</h2>
        </div>

        {participant.allocations.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            No products allocated yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-6 py-3.5">
                    Product
                  </th>
                  <th className="px-6 py-3.5">
                    Quantity
                  </th>
                  <th className="px-6 py-3.5">
                    Status
                  </th>
                  <th className="px-6 py-3.5">
                    Confirmed
                  </th>
                </tr>
              </thead>
  
              <tbody className="divide-y divide-slate-100">
                {participant.allocations.map((allocation) => (
                  <tr key={allocation.id}>
                    <td data-label="Product" className="px-6 py-3 text-slate-900">
                      <div className="flex flex-wrap items-center gap-2">
                        {allocation.campaign_products.products.name}
                        <CategoryBadge
                          category={allocation.campaign_products.products.category}
                        />
                      </div>
                    </td>
                    <td data-label="Quantity" className="px-6 py-3 font-semibold text-slate-900">
                      {allocation.quantity}
                    </td>
                    <td data-label="Status" className="px-6 py-3">
                      <StatusBadge status={allocation.status} />
                    </td>
                    <td data-label="Confirmed" className="whitespace-nowrap px-6 py-3 text-slate-500">
                      {allocation.confirmed_at
                        ? formatDate(allocation.confirmed_at)
                        : "Pending"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card mt-4 overflow-x-auto">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Distributions
          </h2>
        </div>

        {participant.distributions.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">
            Nothing has been handed out yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  <th className="px-6 py-3.5">
                    Quantity
                  </th>
                  <th className="px-6 py-3.5">
                    Status
                  </th>
                  <th className="px-6 py-3.5">
                    Date
                  </th>
                </tr>
              </thead>
  
              <tbody className="divide-y divide-slate-100">
                {participant.distributions.map((distribution) => (
                  <tr key={distribution.id}>
                    <td data-label="Quantity" className="px-6 py-3 font-semibold text-slate-900">
                      {distribution.quantity}
                    </td>
                    <td data-label="Status" className="px-6 py-3">
                      <StatusBadge status={distribution.status} />
                    </td>
                    <td data-label="Date" className="whitespace-nowrap px-6 py-3 text-slate-500">
                      {formatDate(distribution.distributed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
