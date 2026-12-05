"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { createOption } from "@/app/actions/assessments"

export type OptionData = {
  id: string
  label: string
  label_am?: string | null
  score_weight: number
  is_disqualifier: boolean
}

type RowState = {
  label: string
  label_am: string
  score: string
  disqualifier: boolean
}

const inputClass =
  "px-3 py-2"

function OptionRow({ option }: { option: OptionData }) {
  const router = useRouter()

  const [row, setRow] = useState<RowState>({
    label: option.label,
    label_am: option.label_am ?? "",
    score: String(option.score_weight),
    disqualifier: option.is_disqualifier,
  })
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{
    kind: "ok" | "error"
    text: string
  } | null>(null)

  const changed =
    row.label !== option.label ||
    row.label_am !== (option.label_am ?? "") ||
    row.score !== String(option.score_weight) ||
    row.disqualifier !== option.is_disqualifier

  async function save() {
    if (!row.label.trim()) {
      setMessage({ kind: "error", text: "English answer is required." })
      return
    }

    if (!row.label_am.trim()) {
      setMessage({ kind: "error", text: "Amharic answer is required." })
      return
    }

    setBusy(true)
    setMessage(null)

    try {
      const response = await fetch(`/api/assessments/options/${option.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: row.label.trim(),
          label_am: row.label_am.trim(),
          scoreWeight: row.score,
          isDisqualifier: row.disqualifier,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage({ kind: "error", text: data.error ?? "Could not save." })
        return
      }

      setMessage({ kind: "ok", text: "Saved" })
      router.refresh()
    } catch {
      setMessage({ kind: "error", text: "Could not save." })
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!window.confirm(`Delete the option "${option.label}"?`)) {
      return
    }

    setBusy(true)
    setMessage(null)

    try {
      const response = await fetch(`/api/assessments/options/${option.id}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (!response.ok) {
        setMessage({ kind: "error", text: data.error ?? "Could not delete." })
        return
      }

      router.refresh()
    } catch {
      setMessage({ kind: "error", text: "Could not delete." })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 items-end">
        <label className="sm:col-span-1 lg:col-span-4 text-sm">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            Answer (English) <span className="text-red-500">*</span>
          </span>
          <input
            value={row.label}
            onChange={(event) =>
              setRow({ ...row, label: event.target.value })
            }
            required
            className={`${inputClass} w-full`}
          />
        </label>

        <label className="sm:col-span-1 lg:col-span-4 text-sm">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            Answer (Amharic / አማርኛ) <span className="text-red-500">*</span>
          </span>
          <input
            value={row.label_am}
            onChange={(event) =>
              setRow({ ...row, label_am: event.target.value })
            }
            required
            placeholder="አማርኛ ትርጉም..."
            className={`${inputClass} w-full`}
          />
        </label>

        <label className="lg:col-span-2 text-sm">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            Score
          </span>
          <input
            type="number"
            step={1}
            value={row.score}
            onChange={(event) =>
              setRow({ ...row, score: event.target.value })
            }
            className={`${inputClass} w-full`}
          />
        </label>

        <div className="lg:col-span-2 flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={row.disqualifier}
              onChange={(event) =>
                setRow({ ...row, disqualifier: event.target.checked })
              }
              className="h-4 w-4 rounded border-slate-300"
            />
            Disqualifier
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={save}
              disabled={busy || !changed || !row.label.trim() || !row.label_am.trim()}
              className="btn btn-primary btn-sm"
            >
              Save
            </button>

            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="btn btn-danger btn-sm"
            >
              Delete
            </button>
          </div>
        </div>
      </div>

      {message && (
        <p
          className={`mt-2 text-xs font-medium ${
            message.kind === "ok" ? "text-emerald-600" : "text-rose-600"
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  )
}

function NewOptionRow({
  assessmentId,
  questionId,
}: {
  assessmentId: string
  questionId: string
}) {
  const router = useRouter()

  const [label, setLabel] = useState("")
  const [labelAm, setLabelAm] = useState("")
  const [score, setScore] = useState("0")
  const [disqualifier, setDisqualifier] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function add() {
    if (!label.trim()) {
      setError("Answer in English is required.")
      return
    }

    if (!labelAm.trim()) {
      setError("Answer in Amharic is required.")
      return
    }

    setBusy(true)
    setError("")

    try {
      const form = new FormData()
      form.set("assessment_id", assessmentId)
      form.set("question_id", questionId)
      form.set("label", label.trim())
      form.set("label_am", labelAm.trim())
      form.set("score_weight", score)

      if (disqualifier) {
        form.set("is_disqualifier", "on")
      }

      const result = await createOption({}, form)

      if (result.error) {
        setError(result.error)
        return
      }

      setLabel("")
      setLabelAm("")
      setScore("0")
      setDisqualifier(false)
      router.refresh()
    } catch {
      setError("Could not add the option.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-dashed border-violet-300 bg-violet-50/40 p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 items-end">
        <label className="sm:col-span-1 lg:col-span-4 text-sm">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            New answer (English) <span className="text-red-500">*</span>
          </span>
          <input
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="e.g. Yes"
            required
            className={`${inputClass} w-full`}
          />
        </label>

        <label className="sm:col-span-1 lg:col-span-4 text-sm">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            New answer (Amharic / አማርኛ) <span className="text-red-500">*</span>
          </span>
          <input
            value={labelAm}
            onChange={(event) => setLabelAm(event.target.value)}
            placeholder="ምሳሌ፡ አዎ"
            required
            className={`${inputClass} w-full`}
          />
        </label>

        <label className="lg:col-span-2 text-sm">
          <span className="mb-1 block text-xs font-medium text-slate-500">
            Score
          </span>
          <input
            type="number"
            step={1}
            value={score}
            onChange={(event) => setScore(event.target.value)}
            className={`${inputClass} w-full`}
          />
        </label>

        <div className="lg:col-span-2 flex flex-col gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={disqualifier}
              onChange={(event) => setDisqualifier(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Disqualifier
          </label>

          <button
            type="button"
            onClick={add}
            disabled={busy || !label.trim() || !labelAm.trim()}
            className="btn btn-primary btn-sm"
          >
            + Add Option
          </button>
        </div>
      </div>

      {error && <p className="mt-2 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}

export default function OptionsEditor({
  assessmentId,
  questionId,
  options,
}: {
  assessmentId: string
  questionId: string
  options: OptionData[]
}) {
  return (
    <div className="card mt-6 p-6">
      <h2 className="text-lg font-semibold text-slate-900">Answer options</h2>

      <p className="mt-1 mb-5 text-sm text-slate-500">
        Both English and Amharic answers are required. Change the wording or score of each answer and press Save on that row.
        New scores apply to answers given from now on. Answers students have
        already given keep the score they were given at the time.
      </p>

      <div className="space-y-3">
        {options.map((option) => (
          <OptionRow key={option.id} option={option} />
        ))}

        {options.length === 0 && (
          <p className="text-sm text-slate-500">No answer options yet.</p>
        )}

        <NewOptionRow assessmentId={assessmentId} questionId={questionId} />
      </div>
    </div>
  )
}
