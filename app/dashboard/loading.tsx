/* Shown instantly on navigation while the page's data loads. */
export default function Loading() {
  const bar = "rounded-lg bg-slate-200/70"
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className={`${bar} h-7 w-48`} />
      <div className={`${bar} mt-3 h-4 w-72 max-w-full`} />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${bar} h-24 rounded-2xl`} />
        ))}
      </div>
      <div className={`${bar} mt-6 h-80 rounded-2xl`} />
    </div>
  )
}
