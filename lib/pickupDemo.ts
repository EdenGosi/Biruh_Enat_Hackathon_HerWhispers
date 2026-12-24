/*
 * Core of the pickup demo (/demo/pickup). Pure code: no database, no
 * network, synthetic data only. The real bot and dashboard do not use it.
 *
 * A pickup code is signed, so a desk holding only the public key can
 * check it with no internet. The code carries a point, an expiry time
 * and a random nonce, and nothing about the student.
 */

export const MIN_GROUP_SIZE = 10
export const CODE_HOURS = 48
export const DAYS_BETWEEN_REQUESTS = 30

const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" }
const SIGNATURE = { name: "ECDSA", hash: "SHA-256" }
const HOUR = 3_600_000

export type PickupRequest = {
  programId: string
  nonce: string
  point: string
  campus: string
  dorm: string
  requestedAt: number
}

/** Who is who. Kept apart from the requests, and deletable on its own. */
export type Vault = Map<string, { contact: string }>

export function createKeys() {
  return crypto.subtle.generateKey(ALGORITHM, false, ["sign", "verify"])
}

/** A random ID, never derived from the contact. */
export function enroll(vault: Vault, contact: string) {
  for (const [programId, row] of vault) {
    if (row.contact === contact) return programId
  }
  const programId = crypto.randomUUID()
  vault.set(programId, { contact })
  return programId
}

const encode = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")

const decode = (text: string) =>
  Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) =>
    c.charCodeAt(0)
  )

export async function requestPickup(
  requests: PickupRequest[],
  input: Pick<PickupRequest, "programId" | "point" | "campus" | "dorm">,
  privateKey: CryptoKey,
  now = Date.now()
) {
  const tooSoon = () =>
    requests.some(
      (r) =>
        r.programId === input.programId &&
        now - r.requestedAt < DAYS_BETWEEN_REQUESTS * 24 * HOUR
    )
  if (tooSoon()) return null

  const nonce = crypto.randomUUID().slice(0, 8)
  const body = `HW1.${input.point}.${now + CODE_HOURS * HOUR}.${nonce}`
  const signature = await crypto.subtle.sign(
    SIGNATURE,
    privateKey,
    new TextEncoder().encode(body)
  )

  // Checked again: a second request may have finished while we signed.
  if (tooSoon()) return null
  requests.push({ ...input, nonce, requestedAt: now })

  return `${body}.${encode(signature)}`
}

export type Redemption =
  | { ok: true; nonce: string }
  | { ok: false; reason: "invalid" | "wrong-point" | "expired" | "used" }

/** Runs on the desk device. `used` is the desk's own list of spent codes. */
export async function redeem(
  code: string,
  desk: { point: string; publicKey: CryptoKey; used: Set<string> },
  now = Date.now()
): Promise<Redemption> {
  const parts = code.trim().split(".")
  const [version, point, expires, nonce, signature] = parts

  let genuine = false
  if (parts.length === 5 && version === "HW1") {
    try {
      genuine = await crypto.subtle.verify(
        SIGNATURE,
        desk.publicKey,
        decode(signature),
        new TextEncoder().encode(parts.slice(0, 4).join("."))
      )
    } catch {
      genuine = false // the signature is not valid base64
    }
  }

  if (!genuine) return { ok: false, reason: "invalid" }
  if (point !== desk.point) return { ok: false, reason: "wrong-point" }
  if (now > Number(expires)) return { ok: false, reason: "expired" }

  // No await between the check and the add, so a double tap cannot pass twice.
  if (desk.used.has(nonce)) return { ok: false, reason: "used" }
  desk.used.add(nonce)

  return { ok: true, nonce }
}

export type Handover = { programId: string; campus: string; dorm: string; kits: number }

export type CampusReport = {
  campus: string
  kits: number | null
  dorms: { dorm: string; kits: number }[] | null
}

const sumKits = (rows: Handover[]) => rows.reduce((sum, r) => sum + r.kits, 0)
const people = (rows: Handover[]) => new Set(rows.map((r) => r.programId)).size

/*
 * Group size counts distinct people, not kits. A campus under the minimum
 * is blank. If any one dorm is under it, the whole dorm breakdown is
 * hidden, because one hidden row could be worked out from the total.
 * There is no grand total for the same reason.
 */
export function campusReport(handovers: Handover[]): CampusReport[] {
  const campuses = [...new Set(handovers.map((h) => h.campus))].sort()

  return campuses.map((campus) => {
    const rows = handovers.filter((h) => h.campus === campus)
    if (people(rows) < MIN_GROUP_SIZE) return { campus, kits: null, dorms: null }

    const dorms = [...new Set(rows.map((r) => r.dorm))].sort().map((dorm) => {
      const inDorm = rows.filter((r) => r.dorm === dorm)
      return { dorm, size: people(inDorm), kits: sumKits(inDorm) }
    })

    return {
      campus,
      kits: sumKits(rows),
      dorms: dorms.some((d) => d.size < MIN_GROUP_SIZE)
        ? null
        : dorms.map(({ dorm, kits }) => ({ dorm, kits })),
    }
  })
}

/** Made-up history so the report has something to show. */
export function syntheticHandovers(): Handover[] {
  const groups: [string, string, number][] = [
    ["Campus A", "Dorm 1", 31],
    ["Campus A", "Dorm 2", 24],
    ["Campus A", "Dorm 3", 4],
    ["Campus B", "Dorm 1", 18],
    ["Campus B", "Dorm 2", 12],
    ["Campus C", "Dorm 1", 6],
  ]
  return groups.flatMap(([campus, dorm, count]) =>
    Array.from({ length: count }, (_, i) => ({
      programId: `sim-${campus}-${dorm}-${i}`,
      campus,
      dorm,
      kits: 1,
    }))
  )
}
