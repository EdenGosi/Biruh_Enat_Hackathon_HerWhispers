"use client"

import { useActionState } from "react"
import {
  createAssessment,
  type AssessmentFormState,
} from "@/app/actions/assessments"

const initialState: AssessmentFormState = { ok: false }

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900"
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700"
const errorClass = "mt-1.5 text-sm text-rose-600"

export default function AssessmentForm() {
  const [state, formAction, isPending] = useActionState(
    createAssessment,
    initialState
  )

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="title" className={labelClass}>
            English title <span className="text-rose-500">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            maxLength={200}
            required
            className={inputClass}
          />
          {state.errors?.title && (
            <p className={errorClass}>{state.errors.title}</p>
          )}
        </div>

        <div className="min-w-0">
          <label htmlFor="title_am" className={labelClass}>
            Amharic title <span className="text-rose-500">*</span>
          </label>
          <input
            id="title_am"
            name="title_am"
            type="text"
            maxLength={200}
            required
            className={inputClass}
          />
          {state.errors?.title_am && (
            <p className={errorClass}>{state.errors.title_am}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <label htmlFor="description" className={labelClass}>
            English description
          </label>
          <textarea
            id="description"
            name="description"
            rows={4}
            className={inputClass}
          />
        </div>

        <div className="min-w-0">
          <label htmlFor="description_am" className={labelClass}>
            Amharic description
          </label>
          <textarea
            id="description_am"
            name="description_am"
            rows={4}
            className={inputClass}
          />
        </div>
      </div>

      <label className="flex items-center gap-3 text-sm text-slate-700">
        <input name="is_active" type="checkbox" defaultChecked />
        Active and available for campaigns
      </label>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {isPending ? "Creating…" : "Create Assessment"}
        </button>
      </div>
    </form>
  )
}
