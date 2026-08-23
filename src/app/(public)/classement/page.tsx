import type { Metadata } from "next"
import { loadPublicSeason } from "@/lib/public-data"
import { computeFormByTeam, computeStandings } from "@/lib/classement"
import { ClubLogo, EmptyState } from "@/components/public/ui"
import { cn } from "@/lib/utils"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Classements",
  description:
    "Classements officiels des championnats LINAB : points FIBA, différences de paniers, forme et séries en cours.",
}

const FORM_COLOR: Record<string, string> = {
  V: "bg-emerald-400",
  D: "bg-rose-500/80",
  N: "bg-slate-400",
}

export default async function ClassementPage() {
  const { saison, championnats } = await loadPublicSeason()

  if (championnats.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <EmptyState title="Classements en préparation" hint="Aucune saison publiée pour le moment." />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Classements</h1>
        {saisonLabel(saison?.label)}
        <p className="mt-2 text-xs text-slate-500">
          Barème FIBA : victoire 2 pts · défaite 1 pt · forfait 0 pt. Égalité départagée face-à-face.
          <span className="ml-2 inline-flex items-center gap-1">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-400/20 text-[9px] font-black text-emerald-300">Q</span>
            qualifié pour les demi-finales
          </span>
        </p>
      </header>

      <div className="space-y-8">
        {championnats.map((c) => {
          const rows = computeStandings(c.matches)
          const formByTeam = computeFormByTeam(c.matches)
          return (
            <section key={c.id} className="rounded-xl border border-white/10 bg-[#122a19] overflow-hidden">
              <div className="px-4 sm:px-5 py-3.5 border-b border-white/5 flex items-center gap-3">
                <span className="h-5 w-1.5 rounded-full bg-[#1a5632]" aria-hidden />
                <h2 className="font-extrabold tracking-tight">{c.name}</h2>
              </div>
              {rows.length === 0 ? (
                <p className="px-5 py-8 text-sm text-slate-500">
                  Classement disponible dès le premier match joué de ce championnat.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[560px]">
                    <thead>
                      <tr className="text-[11px] uppercase tracking-wider text-slate-500 border-b border-white/5">
                        <th className="pl-4 pr-1 py-2.5 text-left w-10">#</th>
                        <th className="py-2.5 text-left">Équipe</th>
                        <th className="px-2 py-2.5 text-right">J</th>
                        <th className="px-2 py-2.5 text-right">V</th>
                        <th className="px-2 py-2.5 text-right">D</th>
                        <th className="px-2 py-2.5 text-right hidden sm:table-cell">N</th>
                        <th className="px-2 py-2.5 text-right hidden sm:table-cell">PP</th>
                        <th className="px-2 py-2.5 text-right hidden sm:table-cell">PC</th>
                        <th className="px-2 py-2.5 text-right">Diff</th>
                        <th className="px-2 py-2.5 text-left hidden md:table-cell pl-4">Forme</th>
                        <th className="px-2 sm:pr-5 py-2.5 text-right pr-4">Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r, i) => {
                        const club = c.clubs.find((cl) => cl.name === r.team)
                        const form = formByTeam.get(r.team)
                        const qualified = i < 2 && r.played > 0
                        const diff = r.ptsFor - r.ptsAgainst
                        return (
                          <tr key={r.team} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                            <td className={cn("pl-4 pr-1 py-2.5 tabular-nums font-bold", qualified ? "text-emerald-400" : "text-slate-500")}>
                              {i + 1}
                            </td>
                            <td className="py-2.5 pr-3">
                              <span className="flex items-center gap-2 min-w-0">
                                <ClubLogo logoUrl={club?.logoUrl} name={r.team} size={20} />
                                <span className={cn("truncate", qualified ? "font-bold" : "font-medium")}>{r.team}</span>
                                {qualified && (
                                  <span className="shrink-0 inline-flex h-4 w-4 items-center justify-center rounded bg-emerald-400/20 text-[9px] font-black text-emerald-300">
                                    Q
                                  </span>
                                )}
                              </span>
                            </td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-slate-300">{r.played}</td>
                            <td className="px-2 py-2.5 text-right tabular-nums">{r.won}</td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-slate-400">{r.lost}</td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-slate-400 hidden sm:table-cell">{r.drawn}</td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-slate-400 hidden sm:table-cell">{r.ptsFor}</td>
                            <td className="px-2 py-2.5 text-right tabular-nums text-slate-400 hidden sm:table-cell">{r.ptsAgainst}</td>
                            <td className={cn("px-2 py-2.5 text-right tabular-nums font-semibold", diff > 0 ? "text-emerald-400" : diff < 0 ? "text-rose-400" : "text-slate-400")}>
                              {diff > 0 ? "+" : ""}{diff}
                            </td>
                            <td className="px-2 py-2.5 hidden md:table-cell">
                              <span className="flex items-center gap-1.5 pl-4">
                                {(form?.last5 ?? []).map((f, k) => (
                                  <span key={k} title={f} className={cn("inline-block h-2 w-2 rounded-full", FORM_COLOR[f])} />
                                ))}
                                {form?.streak && (
                                  <span className="ml-1 text-[11px] font-semibold text-slate-500">{form.streak}</span>
                                )}
                              </span>
                            </td>
                            <td className="px-2 sm:pr-5 py-2.5 text-right pr-4 font-extrabold tabular-nums text-emerald-400">
                              {r.points}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

function saisonLabel(label?: string) {
  return label ? <p className="mt-1 text-sm text-slate-400">Saison {label}</p> : null
}
