import type { Metadata } from "next"
import { PickupDemo } from "./PickupDemo"

export const metadata: Metadata = {
  title: "Pickup demo (simulated)",
  robots: { index: false, follow: false },
}

export default function PickupDemoPage() {
  return <PickupDemo />
}
