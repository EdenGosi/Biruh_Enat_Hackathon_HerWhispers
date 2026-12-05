"use client"

import { useEffect } from "react"
import Link from "next/link"

/* Friendly fallback for anything a page or form didn't handle itself. */
export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  useEffect(() => console.error(error), [error])

  return (
    <div role="alert" className="card mx-auto mt-10 max-w-lg p-8 text-center">
      <h2 className="text-lg font-semibold text-slate-900">Something went wrong</h2>
      <p className="mt-2 text-sm text-slate-500">
        This page hit an unexpected problem. Nothing you saved before is lost.
        Try again, or go back to the overview.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" onClick={() => retry()} className="btn btn-primary">
          Try again
        </button>
        <Link href="/dashboard" className="btn btn-secondary">
          Overview
        </Link>
      </div>
    </div>
  )
}
