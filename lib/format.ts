type DateLike = Date | string | null | undefined

/* Admins and students are in Ethiopia; the server runs in UTC. */
const timeZone = "Africa/Addis_Ababa"

const date = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  day: "numeric",
  month: "short",
  year: "numeric",
})

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
})

/** "21 Nov 2026" ("—" when missing) */
export function formatDate(d: DateLike) {
  return d ? date.format(new Date(d)) : "—"
}

/** "21 Nov 2026, 13:50" ("—" when missing) */
export function formatDateTime(d: DateLike) {
  return d ? dateTime.format(new Date(d)) : "—"
}

/**
 * plural(2, "month") → "2 months", plural(16, "box") → "16 boxes" (also -ss/-sh/-ch/-z);
 * other words already ending in "s" (e.g. "pcs") are left alone.
 */
export function plural(n: number, word: string) {
  const suffix = n === 1 ? "" : /(x|z|ss|sh|ch)$/i.test(word) ? "es" : /s$/i.test(word) ? "" : "s"
  return `${n.toLocaleString()} ${word}${suffix}`
}
