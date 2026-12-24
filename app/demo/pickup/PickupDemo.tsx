"use client"

import { useEffect, useRef, useState } from "react"
import QRCode from "qrcode"
import {
  campusReport,
  createKeys,
  enroll,
  redeem,
  requestPickup,
  syntheticHandovers,
  CODE_HOURS,
  DAYS_BETWEEN_REQUESTS,
  MIN_GROUP_SIZE,
  type Handover,
  type PickupRequest,
  type Vault,
} from "@/lib/pickupDemo"

const POINTS = { library: "Library desk", clinic: "Campus clinic" }
type Point = keyof typeof POINTS
const CONTACT = "Simulated student"

const RESULTS = {
  invalid: "Rejected: not a genuine code.",
  "wrong-point": "Rejected: this code is for another pickup point.",
  expired: "Rejected: the code has expired.",
  used: "Rejected: this code was already used.",
}

const field = "mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm"
const button =
  "rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"

function Select(props: {
  label: string
  value: string
  options: Record<string, string>
  onChange: (value: string) => void
}) {
  return (
    <label className="block text-sm">
      {props.label}
      <select className={field} value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {Object.entries(props.options).map(([value, name]) => (
          <option key={value} value={value}>{name}</option>
        ))}
      </select>
    </label>
  )
}

const same = (names: string[]) => Object.fromEntries(names.map((n) => [n, n]))

export function PickupDemo() {
  // Everything lives in this tab's memory. A reload makes new keys and data.
  const [keys, setKeys] = useState<CryptoKeyPair | null>(null)
  const vault = useRef<Vault>(new Map())
  const requests = useRef<PickupRequest[]>([])
  const used = useRef(new Set<string>())

  const [point, setPoint] = useState<Point>("library")
  const [campus, setCampus] = useState("Campus A")
  const [dorm, setDorm] = useState("Dorm 1")
  const [chat, setChat] = useState<{ from: "student" | "bot"; text: string }[]>([])
  const [code, setCode] = useState("")
  const [qr, setQr] = useState("")
  const [deskPoint, setDeskPoint] = useState<Point>("library")
  const [entered, setEntered] = useState("")
  const [result, setResult] = useState("")
  const [handovers, setHandovers] = useState<Handover[]>(syntheticHandovers)

  useEffect(() => {
    createKeys().then(setKeys)
  }, [])

  function say(reply: string) {
    setChat((c) => [...c, { from: "student", text: "/request" }, { from: "bot", text: reply }])
  }

  async function sendRequest() {
    if (!keys) return
    const programId = enroll(vault.current, CONTACT)
    const next = await requestPickup(
      requests.current,
      { programId, point, campus, dorm },
      keys.privateKey
    )
    if (!next) {
      say(`Only one code every ${DAYS_BETWEEN_REQUESTS} days.`)
      return
    }
    setCode(next)
    setQr(await QRCode.toDataURL(next, { margin: 1, width: 220 }))
    say(`Your code is below. Collect at: ${POINTS[point]}. Valid ${CODE_HOURS} hours, one use.`)
  }

  async function handOver() {
    if (!keys) return
    const outcome = await redeem(entered, {
      point: deskPoint,
      publicKey: keys.publicKey,
      used: used.current,
    })
    if (!outcome.ok) {
      setResult(RESULTS[outcome.reason])
      return
    }
    const request = requests.current.find((r) => r.nonce === outcome.nonce)
    if (request) {
      const { programId, campus, dorm } = request
      setHandovers((h) => [...h, { programId, campus, dorm, kits: 1 }])
    }
    setResult("Accepted: hand over one kit.")
  }

  return (
    <main className="mx-auto w-full max-w-5xl p-6">
      <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
        <strong>Simulation.</strong> No real students, messages or database. This page is
        separate from the HerWhispers bot and dashboard, and all data is made up.
      </p>
      <h1 className="mt-6 text-2xl font-bold text-slate-900">Private pickup demo</h1>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card p-6 space-y-3">
          <h2 className="font-semibold text-slate-900">1. Student chat (simulated Telegram)</h2>
          <Select label="Pickup point" value={point} options={POINTS} onChange={(v) => setPoint(v as Point)} />
          <Select label="Campus" value={campus} options={same(["Campus A", "Campus B", "Campus C"])} onChange={setCampus} />
          <Select label="Dorm" value={dorm} options={same(["Dorm 1", "Dorm 2", "Dorm 3"])} onChange={setDorm} />
          <button className={button} disabled={!keys} onClick={sendRequest}>Send /request</button>

          {chat.map((message, i) => (
            <p key={i} className={`w-fit rounded-2xl px-3 py-2 text-sm ${message.from === "student" ? "ml-auto bg-violet-100" : "bg-slate-100"}`}>
              {message.text}
            </p>
          ))}
          {code && (
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element -- generated data URL */}
              <img src={qr || undefined} alt="Pickup code as a QR image" width={220} height={220} />
              <p className="break-all font-mono text-xs text-slate-600">{code}</p>
              <button className="mt-2 text-sm font-medium text-violet-700 underline" onClick={() => setEntered(code)}>
                Show this code at the desk
              </button>
            </div>
          )}
        </section>

        <section className="card p-6 space-y-3">
          <h2 className="font-semibold text-slate-900">2. Desk (works offline)</h2>
          <p className="text-sm text-slate-500">
            Load the page, switch on airplane mode, then redeem. The desk checks the signature on this device.
          </p>
          <Select label="This desk is" value={deskPoint} options={POINTS} onChange={(v) => setDeskPoint(v as Point)} />
          <label className="block text-sm">
            Code
            <textarea className={`${field} font-mono`} rows={4} value={entered} onChange={(e) => setEntered(e.target.value)} />
          </label>
          <button className={button} disabled={!keys || !entered} onClick={handOver}>Check and hand over</button>
          <p role="status" className="text-sm font-semibold text-slate-900">{result}</p>
        </section>
      </div>

      <section className="card mt-6 p-6">
        <h2 className="font-semibold text-slate-900">3. Donor report (synthetic data plus your handovers)</h2>
        <p className="mt-1 text-sm text-slate-500">
          Groups under {MIN_GROUP_SIZE} people are not shown. No names or program IDs.
        </p>
        <table className="mt-3 w-full text-left text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="py-2">Campus</th>
              <th>Kits</th>
              <th>By dorm</th>
            </tr>
          </thead>
          <tbody>
            {campusReport(handovers).map((row) => (
              <tr key={row.campus} className="border-b border-slate-100">
                <td className="py-2">{row.campus}</td>
                <td>{row.kits ?? "Hidden (small group)"}</td>
                <td>{row.dorms?.map((d) => `${d.dorm}: ${d.kits}`).join(", ") ?? "Hidden (small group)"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  )
}
