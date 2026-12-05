"use client"

import { useEffect, useState, ViewTransition } from "react"
import { signOut } from "@/app/login/actions"
import SidebarNav from "./SidebarNav"

const Logo = () => (
  <div className="flex items-center gap-3">
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 font-bold text-white shadow-sm">
      H
    </span>
    <div>
      <p className="font-bold leading-tight tracking-tight">HerWhispers</p>
      <p className="text-xs text-slate-500">Admin Dashboard</p>
    </div>
  </div>
)

/* Sidebar is a drawer below `lg`, a sticky column above it. */
export default function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("keydown", onKey)
    document.body.style.overflow = "hidden"
    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
    }
  }, [open])

  return (
    <div className="min-h-screen bg-[#f8f8fd] text-slate-900 lg:flex">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="-ml-1 rounded-lg p-2 text-slate-600 hover:bg-slate-100"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </button>
        <Logo />
      </header>

      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-30 bg-slate-900/20 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#f2f3fb] transition-transform duration-500 ease-[cubic-bezier(.32,.72,0,1)] lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          open ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div className="px-6 pt-6 pb-2">
          <Logo />
        </div>
        <SidebarNav onNavigate={() => setOpen(false)} />
        <div className="flex items-center gap-3 border-t border-slate-200/70 px-6 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
            AD
          </span>
          <span className="text-sm font-medium text-slate-700">Admin</span>
          <form action={signOut} className="ml-auto">
            <button type="submit" className="btn btn-ghost btn-sm">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <ViewTransition default="page">{children}</ViewTransition>
      </main>
    </div>
  )
}
