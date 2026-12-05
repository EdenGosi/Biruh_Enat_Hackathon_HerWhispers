import { Prisma } from "@prisma/client"

/** What a form's server action returns when it can't save; the form shows it inline. */
export type FormState = { error?: string; errors?: Record<string, string>; notice?: string }

const DB_ERRORS: Record<string, (target: string) => string> = {
  P2002: (target) => `Another record already uses this ${target || "value"}.`,
  P2003: () => "This is linked to other records, or refers to something that no longer exists.",
  P2023: () => "Something you selected isn't valid. Refresh the page and try again.",
  P2025: () => "This record no longer exists. Refresh the page and try again.",
  P2020: () => "A number is too large.",
}

/** Largest quantity a single form accepts. */
export const MAX_QUANTITY = 1_000_000

/** Digits only, from min to MAX_QUANTITY; anything else ("1e3", "2.5", "-1", "") is null. */
export function wholeNumber(raw: FormDataEntryValue | null, min = 1) {
  const text = String(raw ?? "").trim()
  const n = Number(text)
  return /^\d+$/.test(text) && n >= min && n <= MAX_QUANTITY ? n : null
}

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

/** Runs a database write. Returns null on success, or a FormState with a plain-language error. */
export async function save(write: () => Promise<unknown>): Promise<FormState | null> {
  try {
    await write()
    return null
  } catch (error) {
    const known = error instanceof Prisma.PrismaClientKnownRequestError ? error : null
    const message = known && DB_ERRORS[known.code]
    if (!message) console.error(error)
    const target = [known?.meta?.target].flat().join(", ").replaceAll("_", " ")
    return { error: message ? message(target) : "Something went wrong while saving. Please try again." }
  }
}
