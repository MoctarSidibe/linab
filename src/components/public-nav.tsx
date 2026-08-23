"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/calendrier", label: "Calendrier" },
  { href: "/classement", label: "Classement" },
  { href: "/stats", label: "Stats Joueurs" },
  { href: "/linab", label: "Linab" },
]

export function PublicNav({ className }: { className?: string }) {
  const pathname = usePathname()
  return (
    <nav className={cn("flex items-center gap-1 overflow-x-auto", className)}>
      {LINKS.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href)
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cn(
              "whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-[#1a5632] text-white shadow-sm shadow-emerald-900/40"
                : "text-slate-300 hover:text-white hover:bg-white/5",
            )}
          >
            {l.label}
          </Link>
        )
      })}
    </nav>
  )
}
