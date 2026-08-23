import Link from "next/link"
import { loadPublicSeason } from "@/lib/public-data"
import {
  computePlayerAverages,
  computeStandings,
  isPlayed,
} from "@/lib/classement"
import { ClubLogo, GameCard, SectionTitle, EmptyState, ChampionnatLink, formatMatchDate } from "@/components/public/ui"

export const revalidate = 60

export default async function HomePage() {
  const { saison, championnats } = await loadPublicSeason()

  const tagged = championnats.flatMap((c) => c.matches.map((m) => ({ m, champ: c })))
  const played = tagged
    .filter(({ m }) => isPlayed(m))
    .sort((a, b) => new Date(b.m.date).getTime() - new Date(a.m.date).getTime())
  const upcoming = tagged
    .filter(({ m }) => !isPlayed(m))
    .sort((a, b) => new Date(a.m.date).getTime() - new Date(b.m.date).getTime())

  const allPlayerMatches = championnats.flatMap((c) =>
    c.matches.map((m) => ({ ...m, playerStats: m.playerStats })),
  )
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

  // Marquee: dedup clubs across championnats
  const seen = new Set<string>()
  const marqueeClubs = championnats
    .flatMap((c) => c.clubs)
    .filter((cl) => {
      const key = `${cl.name}|${cl.logoUrl ?? ""}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .map((cl) => ({ key: `${cl.name}|${cl.logoUrl ?? ""}`, name: cl.name, logoUrl: cl.logoUrl }))
  const agg = computePlayerAverages(allPlayerMatches, {
    clubNameOf: (pid) => clubNameByPlayer.get(pid) ?? "—",
  })

  const leaders = [
    { title: "Marqueurs", color: "text-amber-400", top: agg.slice().sort((a, b) => b.pts / b.games - a.pts / a.games).slice(0, 5), avg: (a: (typeof agg)[number]) => a.pts / a.games },
    { title: "Rebondeurs", color: "text-sky-400", top: agg.slice().sort((a, b) => b.reb / b.games - a.reb / a.games).slice(0, 5), avg: (a: (typeof agg)[number]) => a.reb / a.games },
    { title: "Passeurs", color: "text-violet-400", top: agg.slice().sort((a, b) => b.ast / b.games - a.ast / a.games).slice(0, 5), avg: (a: (typeof agg)[number]) => a.ast / a.games },
  ]
  const hasStats = agg.length > 0

  return (
    <div>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-br from-[#0d1f12] via-[#1a5632]/60 to-[#0d1f12]">
        <div className="mx-auto max-w-6xl px-4 pt-4 pb-9 sm:pt-5 sm:pb-11 text-center">
          <img
            src="/linab-logo.png"
            alt="Logo LINAB"
            className="h-20 w-20 sm:h-24 sm:w-24 mx-auto rounded-full object-cover ring-4 ring-white/15 shadow-2xl mb-5"
          />
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">
            Ligue Nationale de Basketball du Gabon
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-300 sm:whitespace-nowrap">
            Calendrier, résultats en direct, classements et statistiques des championnats nationaux.
          </p>
          {saison && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-300">
                Saison {saison.label}
              </span>
              <Link
                href="/calendrier"
                className="rounded-full bg-[#1a5632] px-6 py-2 text-sm font-bold hover:bg-[#226a40] transition-colors shadow-lg shadow-emerald-950/50"
              >
                Voir le calendrier
              </Link>
              <Link
                href="/classement"
                className="rounded-full border border-white/20 px-6 py-2 text-sm font-bold text-slate-200 hover:bg-white/5 transition-colors"
              >
                Classements
              </Link>
            </div>
          )}

          {/* Club logos — infinite marquee */}
          {marqueeClubs.length > 0 && (
            <div
              className="relative mt-9 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]"
            >
              <div className="flex w-max items-center gap-10 animate-marquee">
                {[...marqueeClubs, ...marqueeClubs].map((c, i) => (
                  <img
                    key={`${c.key}-${i}`}
                    src={c.logoUrl || "/linab-logo.png"}
                    alt={c.name}
                    title={c.name}
                    aria-hidden={i >= marqueeClubs.length}
                    className="h-14 w-14 sm:h-16 sm:w-16 rounded-full object-cover bg-white p-0.5 ring-1 ring-white/15 shrink-0"
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-10 space-y-12">
        {/* ── Derniers résultats (ticker) ─────────────────── */}
        <section>
          <SectionTitle action={<ChampionnatLink href="/calendrier">Tout le calendrier</ChampionnatLink>}>
            Derniers Résultats
          </SectionTitle>
          {played.length === 0 ? (
            <EmptyState
              title="Aucun match joué pour le moment"
              hint="Les résultats apparaîtront ici dès la première journée."
            />
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:thin]">
              {played.slice(0, 8).map(({ m, champ }) => (
                <div key={m.id} className="w-[260px] shrink-0 snap-start">
                  <GameCard match={m} championnatName={champ.name} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Prochaines affiches ─────────────────────────── */}
        {upcoming.length > 0 && (
          <section>
            <SectionTitle>Prochaines Affiches</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.slice(0, 6).map(({ m, champ }) => (
                <GameCard key={m.id} match={m} championnatName={champ.name} />
              ))}
            </div>
          </section>
        )}

        {/* ── Mini classements ────────────────────────────── */}
        {championnats.length > 0 && (
          <section>
            <SectionTitle action={<ChampionnatLink href="/classement">Classements complets</ChampionnatLink>}>
              Classements
            </SectionTitle>
            <div className="grid gap-4 lg:grid-cols-2">
              {championnats.map((c) => {
                const rows = computeStandings(c.matches).slice(0, 4)
                return (
                  <div key={c.id} className="rounded-xl border border-white/10 bg-[#122a19] overflow-hidden">
                    <div className="px-4 py-3 border-b border-white/5 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{c.name}</span>
                      {rows[0] && <ClubLogo logoUrl={c.clubs.find((cl) => cl.name === rows[0].team)?.logoUrl} name={rows[0].team} size={22} />}
                    </div>
                    {rows.length === 0 ? (
                      <p className="px-4 py-6 text-sm text-slate-500">Classement disponible dès le premier match joué.</p>
                    ) : (
                      <table className="w-full text-sm">
                        <tbody>
                          {rows.map((r, i) => {
                            const club = c.clubs.find((cl) => cl.name === r.team)
                            return (
                              <tr key={r.team} className="border-t border-white/5">
                                <td className="pl-4 pr-1 py-2 w-8 text-slate-500 font-semibold tabular-nums">{i + 1}</td>
                                <td className="py-2 pr-3">
                                  <span className="flex items-center gap-2 min-w-0">
                                    <ClubLogo logoUrl={club?.logoUrl} name={r.team} size={18} />
                                    <span className="truncate font-medium">{r.team}</span>
                                  </span>
                                </td>
                                <td className="py-2 pr-3 text-right tabular-nums text-slate-400">{r.played} j.</td>
                                <td className="py-2 pr-3 text-right tabular-nums text-slate-400 hidden xs:table-cell sm:table-cell">
                                  {r.ptsFor - r.ptsAgainst > 0 ? "+" : ""}
                                  {r.ptsFor - r.ptsAgainst}
                                </td>
                                <td className="py-2 pr-4 text-right font-extrabold tabular-nums text-emerald-400">{r.points} pts</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        )}

        {/* ── Leaders ─────────────────────────────────────── */}
        <section>
          <SectionTitle action={<ChampionnatLink href="/stats">Toutes les stats</ChampionnatLink>}>
            Meilleurs Joueurs
          </SectionTitle>
          {!hasStats ? (
            <EmptyState
              title="Statistiques bientôt disponibles"
              hint="Les moyennes individuelles apparaîtront après saisie des premières feuilles de match."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              {leaders.map((lb) => (
                <div key={lb.title} className="rounded-xl border border-white/10 bg-[#122a19] p-4">
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">{lb.title}</p>
                  <ol className="space-y-2.5">
                    {lb.top.map((a, i) => (
                      <li key={a.playerId} className="flex items-center gap-3">
                        <span className={`text-sm font-black tabular-nums w-4 ${i === 0 ? lb.color : "text-slate-600"}`}>
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold">{a.name}</span>
                          <span className="block truncate text-[11px] text-slate-500">{a.clubName}</span>
                        </span>
                        <span className={`tabular-nums text-lg font-extrabold ${i === 0 ? lb.color : "text-slate-300"}`}>
                          {lb.avg(a).toFixed(1)}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </div>
  )
}
