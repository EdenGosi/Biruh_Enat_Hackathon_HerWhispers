import ReviewQueue from "./ReviewQueue"
import PageHeader from "@/app/dashboard/PageHeader"

import Link from "next/link"
import { prisma } from "@/lib/prisma"
import StatusBadge from "@/app/dashboard/StatusBadge"
import { formatDate } from "@/lib/format"

export default async function AssessmentsPage() {
  const [assessments, resultCounts] = await Promise.all([
    prisma.assessments.findMany({
      include: {
        questions: true,
        campaigns: true,
      },
      orderBy: {
        created_at: "desc",
      },
    }),

    prisma.assessment_attempts.groupBy({
      by: ["assessment_id", "result"],
      where: {
        result: { not: null },
      },
      _count: {
        _all: true,
      },
    }),
  ])

  const countsByAssessment = new Map<
    string,
    { eligible: number; notEligible: number; needsReview: number }
  >()

  let totalEligible = 0
  for (const row of resultCounts) {
    const entry = countsByAssessment.get(row.assessment_id) ?? {
      eligible: 0,
      notEligible: 0,
      needsReview: 0,
    }

    if (row.result === "ELIGIBLE") {
      entry.eligible = row._count._all
      totalEligible += row._count._all
    } else if (row.result === "NOT_ELIGIBLE") {
      entry.notEligible = row._count._all
    } else if (row.result === "NEEDS_REVIEW") {
      entry.needsReview = row._count._all
    }

    countsByAssessment.set(row.assessment_id, entry)
  }

  const activeCount = assessments.filter((a) => a.is_active).length

  return (
    <div>
      <PageHeader
        title="Assessments"
        description="Manage eligibility assessments, questions, and scoring rules for HerWhispers campaigns."
        actions={
          <>
            <div className="card px-5 py-3">
              <p className="text-xs font-medium text-slate-500">Assessments</p>
              <p className="text-xl font-bold text-slate-900">{assessments.length}</p>
            </div>
            <div className="card px-5 py-3">
              <p className="text-xs font-medium text-slate-500">Active</p>
              <p className="text-xl font-bold text-emerald-600">{activeCount}</p>
            </div>
            <div className="card px-5 py-3">
              <p className="text-xs font-medium text-slate-500">Total eligible</p>
              <p className="text-xl font-bold text-violet-700">{totalEligible}</p>
            </div>
          </>
        }
      />

      <ReviewQueue />

      {/* Assessments List */}
      <div className="mb-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold text-slate-900">
            All assessments
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
            {assessments.length}
          </span>
        </div>
        <Link
          href="/dashboard/assessments/new"
          className="btn btn-primary whitespace-nowrap"
        >
          + Create Assessment
        </Link>
      </div>

      <div className="card overflow-hidden">
        {assessments.length === 0 ? (
          <div className="p-8 text-center">
            <h3 className="text-lg font-semibold text-slate-900">
              No assessments found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Create an assessment before creating a campaign.
            </p>
            <Link
              href="/dashboard/assessments/new"
              className="btn btn-primary mt-4 inline-flex"
            >
              Create Assessment
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead>
                <tr>
                  <th className="px-5 py-3.5">Assessment</th>
                  <th className="px-4 py-3.5 text-center">Questions</th>
                  <th className="px-4 py-3.5 text-center">Campaigns</th>
                  <th className="px-4 py-3.5">Student Results</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {assessments.map((assessment) => {
                  const counts = countsByAssessment.get(assessment.id) ?? {
                    eligible: 0,
                    notEligible: 0,
                    needsReview: 0,
                  }

                  return (
                    <tr
                      key={assessment.id}
                      className="relative transition hover:bg-violet-50/40"
                    >
                      <td data-label="Assessment" className="min-w-[260px] max-w-md px-5 py-4">
                        <Link
                          href={`/dashboard/assessments/${assessment.id}`}
                          className="font-semibold text-slate-900 after:absolute after:inset-0 hover:text-violet-700"
                        >
                          {assessment.title}
                        </Link>

                        {assessment.title_am && (
                          <p className="mt-0.5 text-xs font-medium text-slate-500">
                            {assessment.title_am}
                          </p>
                        )}

                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                          {assessment.description ?? "No description"}
                        </p>
                      </td>

                      <td data-label="Questions" className="px-4 py-4 text-center text-sm font-medium text-slate-700">
                        {assessment.questions.length}
                      </td>

                      <td data-label="Campaigns" className="px-4 py-4 text-center text-sm font-medium text-slate-700">
                        {assessment.campaigns.length}
                      </td>

                      <td data-label="Student Results" className="px-4 py-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            {counts.eligible} eligible
                          </span>
                          <span className="whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
                            {counts.notEligible} not eligible
                          </span>
                          <span className="whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
                            {counts.needsReview} review
                          </span>
                        </div>
                      </td>

                      <td data-label="Status" className="px-4 py-4">
                        <StatusBadge status={assessment.is_active ? "Active" : "Inactive"} />
                      </td>

                      <td data-label="Created" className="whitespace-nowrap px-4 py-4 text-sm text-slate-500">
                        {formatDate(assessment.created_at)}
                      </td>

                      <td data-label="Action" className="relative z-10 px-5 py-4 text-right">
                        <Link
                          href={`/dashboard/assessments/${assessment.id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
