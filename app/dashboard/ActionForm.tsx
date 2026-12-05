"use client"

import { useActionState, useRef, type ReactNode } from "react"
import type { FormState } from "@/lib/forms"

type Action = (state: FormState, formData: FormData) => Promise<FormState>

/**
 * useActionState that keeps what was typed when the action returns an error.
 * React 19 resets a form after its action finishes; that reset is cancelled
 * when the action failed, so the admin can fix the input and resubmit.
 */
export function useKeptForm(action: Action) {
  const failed = useRef(false)
  const [state, formAction, pending] = useActionState(
    async (prev: FormState, data: FormData) => {
      const next = await action(prev, data)
      failed.current = Boolean(next?.error || next?.errors)
      return next
    },
    {}
  )

  const formProps = {
    action: formAction,
    onReset: (event: React.FormEvent) => {
      if (failed.current) event.preventDefault()
    },
  }

  return { state, pending, formProps }
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {message}
    </p>
  )
}

/** A form for a server action that returns FormState: shows its error or notice and keeps the input. */
export default function ActionForm({
  action,
  className,
  children,
}: {
  action: Action
  className?: string
  children: ReactNode
}) {
  const { state, formProps } = useKeptForm(action)

  return (
    <form {...formProps} className={className}>
      {children}
      <div className="basis-full empty:hidden">
        <FormError message={state.error} />
        {state.notice && <p role="status" className="text-xs text-slate-500">{state.notice}</p>}
      </div>
    </form>
  )
}
