import PageHeader from "@/app/dashboard/PageHeader"
import Link from "next/link"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { VerificationScanner } from "./VerificationScanner"

export const dynamic = "force-dynamic"

export default async function VerificationPage() {
  const participants = await prisma.participants.findMany({
    include: {
      students: true,
      campaigns: true,
      qr_codes: true,
      distributions: true,
      assessment_attempts: true,
    },
    orderBy: {
      registered_at: "desc",
    },
  })

  return (
    <div>
      <PageHeader
        title="Distribution & Eligibility Verification"
        description="Scan student QR codes or verify participant codes to confirm eligibility and record product distribution."
      />

      {/* Interactive Scanner & Lookup Form */}
      <VerificationScanner />

      {/* Registered Participants Directory */}
      <div className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">
          Recent Registered Participants ({participants.length})
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          List of all registered participants across campaigns.
        </p>

        <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {participants.map((participant) => {
            const isDistributed = participant.distributions.length > 0

            return (
              <div
                key={participant.id}
                className="card p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-900 font-mono">
                      <Link href={`/dashboard/participants/${participant.id}`} className="hover:text-violet-700 hover:underline">
                        {participant.participant_code}
                      </Link>
                    </h3>

                    <StatusBadge status={participant.status} />
                  </div>

                  <p className="mt-3 text-sm text-slate-700">
                    Telegram ID: <span className="font-mono text-xs">{participant.students.telegram_id.toString()}</span>
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Campaign: <Link href={`/dashboard/campaigns/${participant.campaign_id}/participants`} className="font-medium text-slate-700 hover:text-violet-700 hover:underline">{participant.campaigns.name}</Link>
                  </p>

                  <div className="mt-2">
                    <span className="text-xs text-slate-500">Assessment Score: </span>
                    <span className="text-xs font-bold text-slate-800">
                      {participant.assessment_attempts?.total_score ?? "N/A"} pts
                    </span>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block">QR Code:</span>
                    <span className="font-medium text-slate-700">
                      {!participant.qr_codes ? "Not issued" : participant.qr_codes.revoked_at ? "Revoked" : "Active"}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block">Distribution:</span>
                    <span
                      className={`font-semibold ${
                        isDistributed ? "text-purple-600" : "text-amber-600"
                      }`}
                    >
                      {isDistributed ? "Collected" : "Awaiting"}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}

          {participants.length === 0 && (
            <div className="col-span-full rounded-xl border bg-white p-10 text-center text-sm text-slate-500">
              No participants found.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}