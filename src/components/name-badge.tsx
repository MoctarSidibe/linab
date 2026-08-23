import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

const tones = {
  green: "bg-green-100 border-green-200 text-green-800",
  blue: "bg-blue-100 border-blue-200 text-blue-800",
  sky: "bg-sky-100 border-sky-200 text-sky-800",
  purple: "bg-purple-100 border-purple-200 text-purple-800",
  amber: "bg-amber-100 border-amber-200 text-amber-800",
  teal: "bg-teal-100 border-teal-200 text-teal-800",
  rose: "bg-rose-100 border-rose-200 text-rose-800",
} as const

export type NameBadgeTone = keyof typeof tones

interface NameBadgeProps {
  name: string
  tone?: NameBadgeTone
  icon?: LucideIcon
  title?: string
}

export function NameBadge({ name, tone = "green", icon: Icon, title }: NameBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-sm font-semibold max-w-full min-w-0",
        tones[tone]
      )}
      title={title ?? name}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
      <span className="whitespace-normal break-words">{name}</span>
    </span>
  )
}

/** Labelled row: "Président : [badge]" — wraps gracefully when several badges are shown. */
export function NameBadgeRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mt-1 flex-wrap min-w-0">
      <span className="text-sm text-gray-500">{label}</span>
      {children}
    </div>
  )
}
