"use client"

import { useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import type { PublicChampionnat } from "@/lib/public-data"
import { GameCard, EmptyState, formatMatchDate } from "@/components/public/ui"
import { isPlayed } from "@/lib/classement"

type StatusFilter = "all" | "upcoming" | "played"

const STATUS_TABS: Array<{ id: StatusFilter; label: string }> = [
  { id: "all", label: "Tous" },
  { id: "upcoming", label: "À venir" },
  { id: "played", label: "Résultats" },
]

const DAY_FMT = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

export function CalendrierView({
  saisonLabel,
  championnats,
}: {
  saisonLabel: string | null
  championnats: PublicChampionnat[]
}) {
  const [champId, setChampId] = useState<string>("all")
  const [phase, setPhase] = useState<string>("all")
  const [status, setStatus] = useState<StatusFilter>("all")

  const active = championnats.find((c) => c.id === champId) ?? null

  const phases = useMemo(() => {
    const src = active?.matches ?? championnats.flatMap((c) => c.matches)
    const seen: string[] = []
    for (const m of src) {
      if (m.phase && !seen.includes(m.phase)) seen.push(m.phase)
    }
    return seen
  }, [active, championnats])

  const filtered = useMemo(() => {
    let list = (active ? [active] : championnats).flatMap((c) =>
      c.matches.map((m) => ({ m, champName: c.name })),
    )
    if (phase !== "all") list = list.filter(({ m }) => m.phase === phase)
    if (status === "played") list = list.filter(({ m }) => isPlayed(m))
    if (status === "upcoming") list = list.filter(({ m }) => !isPlayed(m))
    return list
  }, [active, championnats, phase, status])

  const byDate = useMemo(() => {
    const map = new Map<string, Array<{ m: (typeof filtered)[number]["m"]; champName: string }>>()
    for (const item of filtered) {
      const key = new Date(item.m.date).toISOString().slice(0, 10)
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(item)
    }
    return Array.from(map.entries()).sort(([a], [b]) =>
      status === "played" ? b.localeCompare(a) : a.localeCompare(b),
    )
  }, [filtered, status])

  if (championnats.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <EmptyState title="Calendrier en préparation" hint="Aucune saison publiée pour le moment." />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Calendrier &amp; Résultats</h1>
        {saisonLabel && <p className="mt-1 text-sm text-slate-400">Saison {saisonLabel}</p>}
      </header>

      {/* Filters */}
      <div className="space-y-3 mb-7">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { setChampId("all"); setPhase("all") }}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide transition-colors",
              champId === "all" ? "bg-[#1a5632] text-white" : "border border-white/15 text-slate-300 hover:bg-white/5",
            )}
          >
            Tous les championnats
          </button>
          {championnats.map((c) => (
            <button
              key={c.id}
              onClick={() => { setChampId(c.id); setPhase("all") }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide transition-colors",
                champId === c.id ? "bg-[#1a5632] text-white" : "border border-white/15 text-slate-300 hover:bg-white/5",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full border border-white/15 p-0.5">
            {STATUS_TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setStatus(t.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                  status === t.id ? "bg-white/15 text-white" : "text-slate-400 hover:text-white",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          {phases.length > 0 && (
            <select
              value={phase}
              onChange={(e) => setPhase(e.target.value)}
              className="rounded-full border border-white/15 bg-[#122a19] px-3 py-1.5 text-xs font-semibold text-slate-200 outline-none focus:border-emerald-400/50"
            >
              <option value="all">Toutes les phases</option>
              {phases.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          )}
          <span className="ml-auto text-xs text-slate-500">
            {filtered.length} match{filtered.length > 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Grouped by date */}
      {byDate.length === 0 ? (
        <EmptyState title="Aucun match ne correspond à ces filtres" />
      ) : (
        <div className="space-y-8">
          {byDate.map(([day, items]) => (
            <section key={day}>
              <h2 className="mb-3 flex items-center gap-3 text-sm font-bold uppercase tracking-wide text-slate-400">
                {DAY_FMT.format(new Date(day))}
                <span className="h-px flex-1 bg-white/10" />
                <span className="text-slate-600">{items.length}</span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map(({ m, champName }) => (
                  <GameCard key={m.id} match={m} championnatName={champName} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
