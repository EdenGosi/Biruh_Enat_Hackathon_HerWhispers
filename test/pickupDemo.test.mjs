import { test } from "node:test"
import assert from "node:assert/strict"
import {
  campusReport,
  createKeys,
  enroll,
  redeem,
  requestPickup,
  syntheticHandovers,
  CODE_HOURS,
  DAYS_BETWEEN_REQUESTS,
} from "../lib/pickupDemo.ts"

const NOW = 1_800_000_000_000

async function setup() {
  const keys = await createKeys()
  const vault = new Map()
  const requests = []
  const programId = enroll(vault, "Test Student")
  const input = { programId, point: "library", campus: "Campus A", dorm: "Dorm 1" }
  const code = await requestPickup(requests, input, keys.privateKey, NOW)
  const desk = { point: "library", publicKey: keys.publicKey, used: new Set() }
  return { keys, vault, requests, programId, input, code, desk }
}

test("no table holds both a name and a request", async () => {
  const { vault, requests, programId, code } = await setup()
  assert.deepEqual(Object.keys(vault.get(programId)), ["contact"])
  assert.ok(!JSON.stringify(requests).includes("Test Student"))
  assert.ok(!code.includes(programId))

  // Deleting the vault row leaves only a random ID behind.
  vault.delete(programId)
  assert.ok(!JSON.stringify([...vault, ...requests]).includes("Test Student"))
})

test("a code works once, even on a double tap", async () => {
  const { code, desk } = await setup()
  const results = await Promise.all([redeem(code, desk, NOW), redeem(code, desk, NOW)])
  assert.deepEqual(results.map((r) => r.ok).sort(), [false, true])
  assert.deepEqual(await redeem(code, desk, NOW), { ok: false, reason: "used" })
})

test("the desk rejects altered, foreign, misplaced and expired codes", async () => {
  const { code, desk } = await setup()
  const reason = async (c, d = desk, now = NOW) => (await redeem(c, d, now)).reason
  const clinic = { ...desk, point: "clinic" }
  const stranger = { ...desk, publicKey: (await createKeys()).publicKey }

  assert.equal(await reason(code.replace("library", "clinic"), clinic), "invalid")
  assert.equal(await reason("HW1.library.1.abc.%%%"), "invalid")
  assert.equal(await reason(code, stranger), "invalid")
  assert.equal(await reason(code, clinic), "wrong-point")
  assert.equal(await reason(code, desk, NOW + CODE_HOURS * 3_600_000 + 1), "expired")
  assert.equal(desk.used.size, 0)
})

test("one code per program ID per period", async () => {
  const { requests, input, keys } = await setup()
  const later = NOW + DAYS_BETWEEN_REQUESTS * 86_400_000
  assert.equal(await requestPickup(requests, input, keys.privateKey, later - 1), null)
  assert.ok(await requestPickup(requests, input, keys.privateKey, later))

  const other = { ...input, programId: "other" }
  const both = await Promise.all([
    requestPickup(requests, other, keys.privateKey, NOW),
    requestPickup(requests, other, keys.privateKey, NOW),
  ])
  assert.equal(both.filter(Boolean).length, 1)
})

const rows = (dorm, count, campus = "Campus A") =>
  Array.from({ length: count }, (_, i) => ({ programId: `${campus}${dorm}${i}`, campus, dorm, kits: 1 }))

test("reports under the minimum size are blank", () => {
  assert.deepEqual(campusReport(rows("Dorm 1", 9)), [{ campus: "Campus A", kits: null, dorms: null }])
  assert.equal(campusReport(rows("Dorm 1", 10))[0].kits, 10)

  // One small dorm hides every dorm, so it cannot be found by subtraction.
  const [mixed] = campusReport([...rows("Dorm 1", 20), ...rows("Dorm 2", 3)])
  assert.equal(mixed.kits, 23)
  assert.equal(mixed.dorms, null)

  // Twelve kits for one person is still a group of one.
  const onePerson = Array(12).fill(rows("Dorm 1", 1)[0])
  assert.equal(campusReport(onePerson)[0].kits, null)
})

test("synthetic data shows all three report states", () => {
  const [a, b, c] = campusReport(syntheticHandovers())
  assert.deepEqual([a.kits, a.dorms], [59, null])
  assert.equal(b.dorms.length, 2)
  assert.equal(c.kits, null)
})
