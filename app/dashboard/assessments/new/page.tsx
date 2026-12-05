import Link from "next/link"
import PageHeader from "@/app/dashboard/PageHeader"
import AssessmentForm from "./AssessmentForm"

export default function NewAssessmentPage() {
  return (
    <div>
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href="/dashboard/assessments"
          className="mb-4 inline-flex text-sm font-medium text-violet-700 hover:underline"
        >
          Back to Assessments
        </Link>
        <PageHeader
          title="Create Assessment"
          description="Set up an eligibility assessment for campaigns."
        />
        <AssessmentForm />
      </div>
    </div>
  )
}
