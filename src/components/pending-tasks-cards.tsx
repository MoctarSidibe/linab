import Link from "next/link"
import type { PendingTask } from "@/lib/tasks"

const tones: Record<string, string> = {
  rejected: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
  drafts: "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100",
  received: "border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100",
  to_forward: "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100",
  payments: "border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
  to_approve: "border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100",
  licenses: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
}

export function PendingTasksCards({ tasks }: { tasks: PendingTask[] }) {
  if (!tasks.length) return null

  return (
    <section className="space-y-2">
      <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">Actions requises</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tasks.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            className={`rounded-xl border p-4 flex items-center gap-4 transition-shadow hover:shadow-md ${
              tones[t.key] ?? "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
            }`}
          >
            <span className="text-3xl font-extrabold leading-none">{t.count}</span>
            <span className="text-sm font-semibold leading-snug">{t.label}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
