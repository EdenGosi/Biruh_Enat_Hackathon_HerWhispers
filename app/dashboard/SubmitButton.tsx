"use client"

import type { ReactNode } from "react"
import { useFormStatus } from "react-dom"

/** Submit button for server-action forms: shows a spinner while pending and can ask first. */
export default function SubmitButton({
  children,
  className = "btn btn-primary",
  confirm,
}: {
  children: ReactNode
  className?: string
  /** If set, the user must confirm this message before the form submits. */
  confirm?: string
}) {
  const { pending } = useFormStatus()

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={className}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault()
      }}
    >
      {pending && (
        <span
          aria-hidden="true"
          // .btn is flex with a gap; plain text-link buttons need their own spacing.
          className={`inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent align-middle ${className.includes("btn") ? "" : "mr-1.5"}`}
        />
      )}
      {children}
    </button>
  )
}
