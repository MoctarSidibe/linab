// Shared competition logic — single source of truth used by BOTH the backoffice
// (calendrier module) and the public site. FIBA rules: win = 2 pts, loss = 1 pt,
// draw = 2 pts each; ties broken head-to-head first.

export interface MatchLite {
  id: string
  numero: number | null
  journee: string | null
  phase: string | null
  date: Date | string
  heure: string | null
  lieu: string | null
  equipeA: string
  equipeB: string
  scoreA: number | null
  scoreB: number | null
  vainqueur: string | null
}

export interface StandingRow {
  team: string
  played: number
  won: number
  lost: number
  drawn: number
  ptsFor: number
  ptsAgainst: number
  points: number
}

export interface TeamForm {
  last5: Array<"V" | "D" | "N">
  streak: string
}

export function isPlaceholder(team: string): boolean {
  return /^(1er|2ème|3ème|4ème|vainqueur|perdant)/i.test(team.trim())
}

export function isPlayed(m: Pick<MatchLite, "scoreA" | "scoreB">): boolean {
  return m.scoreA != null && m.scoreB != null
}

function isRegular(m: MatchLite): boolean {
  return !isPlaceholder(m.equipeA) && !isPlaceholder(m.equipeB)
}

export function playedRegularMatches(matches: MatchLite[]): MatchLite[] {
  return matches.filter((m) => isPlayed(m) && isRegular(m))
}

export function regularSeasonComplete(matches: MatchLite[]): boolean {
  return (
    matches.filter((m) => isRegular(m)).length > 0 &&
    matches.filter((m) => isRegular(m)).every(isPlayed)
  )
}

// FIBA-style tiebreaking for teams level on classification points:
// 1) head-to-head classification points among the tied group,
// 2) point difference in games among the tied group,
// 3) overall point difference, 4) total points scored.
export function breakTies<T extends StandingRow>(group: T[], playedReg: MatchLite[]): T[] {
  const ids = new Set(group.map((g) => g.team))
  const mini = new Map(group.map((g) => [g.team, { pts: 0, diff: 0 }]))
  for (const m of playedReg) {
    if (!ids.has(m.equipeA) || !ids.has(m.equipeB)) continue
    const a = mini.get(m.equipeA)!
    const b = mini.get(m.equipeB)!
    if (m.scoreA! > m.scoreB!) a.pts += 2
    else if (m.scoreA! < m.scoreB!) b.pts += 2
    else {
      a.pts += 2
      b.pts += 2
    }
    a.diff += m.scoreA! - m.scoreB!
    b.diff += m.scoreB! - m.scoreA!
  }
  return [...group].sort((x, y) => {
    const mx = mini.get(x.team)!
    const my = mini.get(y.team)!
    if (my.pts !== mx.pts) return my.pts - mx.pts
    if (my.diff !== mx.diff) return my.diff - mx.diff
    if (y.ptsFor - y.ptsAgainst - (x.ptsFor - x.ptsAgainst) !== 0) {
      return y.ptsFor - y.ptsAgainst - (x.ptsFor - x.ptsAgainst)
    }
    return y.ptsFor - x.ptsFor
  })
}

export function computeStandings(matches: MatchLite[]): StandingRow[] {
  const playedReg = playedRegularMatches(matches)
  const table = new Map<string, StandingRow>()
  for (const m of playedReg) {
    for (const [team, pf, pa] of [
      [m.equipeA, m.scoreA!, m.scoreB!],
      [m.equipeB, m.scoreB!, m.scoreA!],
    ] as const) {
      if (!table.has(team)) {
        table.set(team, { team, played: 0, won: 0, lost: 0, drawn: 0, ptsFor: 0, ptsAgainst: 0, points: 0 })
      }
      const row = table.get(team)!
      row.played++
      row.ptsFor += pf
      row.ptsAgainst += pa
      if (pf > pa) {
        row.won++
        row.points += 2
      } else if (pf < pa) {
        row.lost++
        row.points += 1
      } else {
        row.drawn++
        row.points += 2
      }
    }
  }
  const rows = Array.from(table.values()).sort(
    (a, b) => b.points - a.points || b.ptsFor - b.ptsAgainst - (a.ptsFor - a.ptsAgainst),
  )
  // Break point-ties with the head-to-head chain
  const out: StandingRow[] = []
  let i = 0
  while (i < rows.length) {
    let j = i + 1
    while (j < rows.length && rows[j].points === rows[i].points) j++
    const group = rows.slice(i, j)
    out.push(...(group.length > 1 ? breakTies(group, playedReg) : group))
    i = j
  }
  return out
}

// Chronological results per team → last 5 + current streak ("3 SV", "2 SD", "SN")
export function computeFormByTeam(matches: MatchLite[]): Map<string, TeamForm> {
  const map = new Map<string, TeamForm>()
  const chrono = [...playedRegularMatches(matches)].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
  )
  const seq = new Map<string, Array<"V" | "D" | "N">>()
  for (const m of chrono) {
    const rA: "V" | "D" | "N" = m.scoreA! > m.scoreB! ? "V" : m.scoreA! < m.scoreB! ? "D" : "N"
    const rB: "V" | "D" | "N" = rA === "V" ? "D" : rA === "D" ? "V" : "N"
    if (!seq.has(m.equipeA)) seq.set(m.equipeA, [])
    if (!seq.has(m.equipeB)) seq.set(m.equipeB, [])
    seq.get(m.equipeA)!.push(rA)
    seq.get(m.equipeB)!.push(rB)
  }
  for (const [team, results] of seq) {
    const last5 = results.slice(-5)
    const last = results[results.length - 1]
    let n = 0
    for (let i = results.length - 1; i >= 0 && results[i] === last; i--) n++
    map.set(team, {
      last5,
      streak: `${n} ${last === "V" ? "SV" : last === "D" ? "SD" : "SN"}`,
    })
  }
  return map
}

// Play-off placeholder resolution once every regular-season game has a score:
// « 1er » → standings leader with suffix, « Vainqueur 1 » → best seed, etc.
export function resolveTeamName(
  name: string,
  standings: StandingRow[],
  complete: boolean,
): string {
  if (!complete) return name
  const rankMap: Record<string, number> = { "1er": 1, "2ème": 2, "3ème": 3, "4ème": 4 }
  const rank = rankMap[name.trim()]
  if (rank && standings[rank - 1]) return `${standings[rank - 1].team} (${name.trim()})`
  if (/^vainqueur\s*1/i.test(name) && standings[0]) return `${standings[0].team} (${name.trim()})`
  if (/^vainqueur\s*2/i.test(name) && standings[1]) return `${standings[1].team} (${name.trim()})`
  return name
}

// ───────────────────────── Player stats aggregation ─────────────────────────

export interface PlayerStatLineLite {
  playerId: string
  minutes: number | null
  twoMade: number | null; twoAtt: number | null
  threeMade: number | null; threeAtt: number | null
  ftMade: number | null; ftAtt: number | null
  orb: number | null; drb: number | null
  ast: number | null; stl: number | null; blk: number | null
  tov: number | null; fouls: number | null
  player: { firstName: string; lastName: string }
}

export interface PlayerAggRow {
  playerId: string
  name: string
  position?: string | null
  clubName: string
  games: number
  minutes: number
  pts: number
  twoMade: number; twoAtt: number; threeMade: number; threeAtt: number
  ftMade: number; ftAtt: number
  reb: number; ast: number; stl: number; blk: number; tov: number; fouls: number
}

// Points are never stored — always computed as 2×T2 + 3×T3 + LF.
export function computePlayerAverages(
  matches: Array<Pick<MatchLite, "id"> & { playerStats?: PlayerStatLineLite[] }>,
  opts: { clubNameOf?: (playerId: string) => string; positionOf?: (playerId: string) => string | null } = {},
): PlayerAggRow[] {
  const n = (v: number | null | undefined) => v ?? 0
  const acc = new Map<string, PlayerAggRow>()
  for (const m of matches) {
    for (const line of m.playerStats ?? []) {
      if (!acc.has(line.playerId)) {
        acc.set(line.playerId, {
          playerId: line.playerId,
          name: `${line.player.firstName} ${line.player.lastName}`,
          clubName: opts.clubNameOf?.(line.playerId) ?? "—",
          games: 0, minutes: 0, pts: 0,
          twoMade: 0, twoAtt: 0, threeMade: 0, threeAtt: 0, ftMade: 0, ftAtt: 0,
          reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, fouls: 0,
        })
        const row = acc.get(line.playerId)!
        row.position = opts.positionOf?.(line.playerId) ?? null
      }
      const a = acc.get(line.playerId)!
      a.games++
      a.minutes += n(line.minutes)
      a.pts += 2 * n(line.twoMade) + 3 * n(line.threeMade) + n(line.ftMade)
      a.twoMade += n(line.twoMade); a.twoAtt += n(line.twoAtt)
      a.threeMade += n(line.threeMade); a.threeAtt += n(line.threeAtt)
      a.ftMade += n(line.ftMade); a.ftAtt += n(line.ftAtt)
      a.reb += n(line.orb) + n(line.drb)
      a.ast += n(line.ast); a.stl += n(line.stl); a.blk += n(line.blk)
      a.tov += n(line.tov); a.fouls += n(line.fouls)
    }
  }
  return Array.from(acc.values())
    .filter((a) => a.games > 0)
    .sort((x, y) => y.pts / y.games - x.pts / x.games || y.games - x.games)
}
