// Fuzzy team-name matching for imported calendars.
// Imported match sheets often spell club names differently than the club registry
// («MANDJI JOKERS» vs «MANDJI DJOKERS», «GALAXIE» vs «GALAXY», «NEW ANGEL» vs «NEW-ANGEL»).

function norm(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .trim()
}

function lev(a: string, b: string): number {
  if (a === b) return 0
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > 2) return 99
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[n]
}

function tokenDist(a: string, b: string): number {
  if (a === b) return 0
  if (a.length >= 4 && b.length >= 4 && (a.includes(b) || b.includes(a))) return 0.5
  const d = lev(a, b)
  if (d === 1 && Math.min(a.length, b.length) >= 4) return d
  if (d === 2 && Math.min(a.length, b.length) >= 6) return d
  return 99
}

/**
 * Returns the candidate name that best matches `team`, or null when no confident
 * match exists. Every word of the team name must match some word of the candidate,
 * so «MANDJI JOKERS» cannot wrongly match «STADE MANDJI». Prefer candidates scoped
 * to the same championnat to avoid gendered-team ambiguity.
 */
export function findClubMatch(team: string, candidates: string[]): string | null {
  const tn = norm(team)
  if (!tn) return null

  const exact = candidates.find((c) => norm(c) === tn)
  if (exact) return exact

  const tToks = tn.split(" ").filter(Boolean)
  let best: { name: string; worst: number; tokDiff: number } | null = null

  for (const cand of candidates) {
    const cn = norm(cand)
    if (!cn || cn === tn) continue
    const cToks = cn.split(" ").filter(Boolean)

    let worst = 0
    let ok = true
    for (const tk of tToks) {
      let bd = 99
      for (const ck of cToks) bd = Math.min(bd, tokenDist(tk, ck))
      if (bd >= 99) {
        ok = false
        break
      }
      worst = Math.max(worst, bd)
    }
    if (!ok) continue

    const tokDiff = Math.abs(tToks.length - cToks.length)
    if (!best || worst < best.worst || (worst === best.worst && tokDiff < best.tokDiff)) {
      best = { name: cand, worst, tokDiff }
    }
  }

  return best?.name ?? null
}
