import type { Metadata } from "next"
import { loadPublicSeason } from "@/lib/public-data"
import { computePlayerAverages } from "@/lib/classement"
import { EmptyState, SectionTitle } from "@/components/public/ui"
import { cn } from "@/lib/utils"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Statistiques Joueurs",
  description:
    "Marqueurs, rebondeurs, passeurs et moyennes complètes des joueurs des championnats LINAB.",
}

export default async function StatsPage() {
  const { saison, championnats } = await loadPublicSeason()

  const clubNameByPlayer = new Map<string, string>()
  for (const c of championnats) {
    const clubById = new Map(c.clubs.map((cl) => [cl.id, cl.name]))
    for (const m of c.matches) {
      for (const l of m.playerStats) {
        if (!clubNameByPlayer.has(l.playerId)) {
          clubNameByPlayer.set(l.playerId, clubById.get(l.player.clubId) ?? "—")
        }
      }
    }
  }
  const agg = computePlayerAverages(
    championnats.flatMap((c) => c.matches),
    { clubNameOf: (pid) => clubNameByPlayer.get(pid) ?? "—" },
  )

  if (agg.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16">
        <EmptyState
          title="Statistiques bientôt disponibles"
          hint={
            saison
              ? `Les moyennes individuelles de la saison ${saison.label} apparaîtront après saisie des premières feuilles de match.`
              : "Aucune saison publiée pour le moment."
          }
        />
      </div>
    )
  }

  const pct = (made: number, att: number) => (att > 0 ? `${((made / att) * 100).toFixed(1)}%` : "—")

  const boards = [
    { title: "Marqueurs", color: "text-amber-400", ring: "ring-amber-400/20", avg: (a: typeof agg[number]) => a.pts / a.games },
    { title: "Rebondeurs", color: "text-sky-400", ring: "ring-sky-400/20", avg: (a: typeof agg[number]) => a.reb / a.games },
    { title: "Passeurs", color: "text-violet-400", ring: "ring-violet-400/20", avg: (a: typeof agg[number]) => a.ast / a.games },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Statistiques Joueurs</h1>
        {saison && <p className="mt-1 text-sm text-slate-400">Saison {saison.label} · tous championnats confondus</p>}
      </header>

      {/* Leaderboards */}
      <div className="grid gap-4 md:grid-cols-3 mb-10">
        {boards.map((lb) => (
          <div key={lb.title} className={cn("rounded-xl border border-white/10 bg-[#122a19] p-4")}>
            <p className={cn("text-xs font-bold uppercase tracking-widest mb-3", lb.color)}>{lb.title}</p>
            <ol className="space-y-3">
              {agg.slice().sort((x, y) => lb.avg(y) - lb.avg(x)).slice(0, 8).map((a, i) => (
                <li key={a.playerId} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-black tabular-nums",
                      i === 0 ? `ring-2 ${lb.ring} bg-white/5 text-white` : "text-slate-500",
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{a.name}</span>
                    <span className="block truncate text-[11px] text-slate-500">{a.clubName}</span>
                  </span>
                  <span className={cn("tabular-nums font-extrabold", i === 0 ? lb.color : "text-slate-300")}>
                    {lb.avg(a).toFixed(1)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>

      {/* Full averages */}
      <section>
        <SectionTitle>Moyennes Complètes</SectionTitle>
        <div className="rounded-xl border border-white/10 bg-[#122a19] overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-slate-500 border-b border-white/5">
                <th className="pl-4 py-2.5 text-left w-8">#</th>
                <th className="py-2.5 pr-3 text-left">Joueur</th>
                <th className="py-2.5 pr-3 text-left">Club</th>
                <th className="px-1.5 py-2.5 text-right">MJ</th>
                <th className="px-1.5 py-2.5 text-right">Min</th>
                <th className="px-1.5 py-2.5 text-right font-extrabold text-amber-400/90">Pts</th>
                <th className="px-1.5 py-2.5 text-right hidden sm:table-cell">T2%</th>
                <th className="px-1.5 py-2.5 text-right hidden sm:table-cell">T3%</th>
                <th className="px-1.5 py-2.5 text-right hidden sm:table-cell">LF%</th>
                <th className="px-1.5 py-2.5 text-right text-sky-400/90">Reb</th>
                <th className="px-1.5 py-2.5 text-right text-violet-400/90">Pd</th>
                <th className="px-1.5 py-2.5 text-right hidden md:table-cell">Int</th>
                <th className="px-1.5 py-2.5 text-right hidden md:table-cell">Ct</th>
                <th className="px-1.5 py-2.5 text-right hidden md:table-cell">BP</th>
                <th className="px-1.5 pr-4 py-2.5 text-right hidden md:table-cell">F</th>
              </tr>
            </thead>
            <tbody>
              {agg.map((a, i) => (
                <tr key={a.playerId} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                  <td className="pl-4 py-2.5 tabular-nums text-slate-600 font-semibold">{i + 1}</td>
                  <td className="py-2.5 pr-3 font-medium whitespace-nowrap">{a.name}</td>
                  <td className="py-2.5 pr-3 text-slate-400 whitespace-nowrap max-w-[140px] truncate">{a.clubName}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-300">{a.games}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-400">{(a.minutes / a.games).toFixed(1)}</td>
                  <td className="px-1.5 py-2.5 text-right font-extrabold tabular-nums text-amber-400">
                    {(a.pts / a.games).toFixed(1)}
                  </td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-400 hidden sm:table-cell">{pct(a.twoMade, a.twoAtt)}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-400 hidden sm:table-cell">{pct(a.threeMade, a.threeAtt)}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-400 hidden sm:table-cell">{pct(a.ftMade, a.ftAtt)}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums font-semibold text-sky-300">{(a.reb / a.games).toFixed(1)}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums font-semibold text-violet-300">{(a.ast / a.games).toFixed(1)}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-400 hidden md:table-cell">{(a.stl / a.games).toFixed(1)}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-400 hidden md:table-cell">{(a.blk / a.games).toFixed(1)}</td>
                  <td className="px-1.5 py-2.5 text-right tabular-nums text-slate-400 hidden md:table-cell">{(a.tov / a.games).toFixed(1)}</td>
                  <td className="px-1.5 pr-4 py-2.5 text-right tabular-nums text-slate-400 hidden md:table-cell">{(a.fouls / a.games).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-slate-600">
          MJ = matchs joués · Pts/T2/T3/LF/Reb/Pd… = moyennes par match · % calculés sur les totaux de la saison.
        </p>
      </section>
    </div>
  )
}
