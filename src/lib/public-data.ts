import { prisma } from "@/lib/prisma"

// Server-side data loading for the public site. Read-only, no PII:
// only names, logos, scores, standings math and aggregated stat lines.

const clubSelect = { id: true, name: true, logoUrl: true } as const

export interface PublicClub {
  id: string
  name: string
  logoUrl: string | null
}

export interface PublicPlayerLite {
  id: string
  firstName: string
  lastName: string
  clubId: string
}

export interface PublicStatLine {
  id: string
  playerId: string
  minutes: number | null
  started: boolean | null
  twoMade: number | null; twoAtt: number | null
  threeMade: number | null; threeAtt: number | null
  ftMade: number | null; ftAtt: number | null
  orb: number | null; drb: number | null
  ast: number | null; stl: number | null; blk: number | null
  tov: number | null; fouls: number | null
  player: PublicPlayerLite
}

export interface PublicBoxScore {
  id: string
  matchId: string
  q1A: number | null; q2A: number | null; q3A: number | null; q4A: number | null
  q1B: number | null; q2B: number | null; q3B: number | null; q4B: number | null
  twoMadeA: number | null; twoAttA: number | null; threeMadeA: number | null; threeAttA: number | null
  ftMadeA: number | null; ftAttA: number | null
  twoMadeB: number | null; twoAttB: number | null; threeMadeB: number | null; threeAttB: number | null
  ftMadeB: number | null; ftAttB: number | null
  orbA: number | null; drbA: number | null; orbB: number | null; drbB: number | null
  astA: number | null; stlA: number | null; blkA: number | null; tovA: number | null; foulsA: number | null
  astB: number | null; stlB: number | null; blkB: number | null; tovB: number | null; foulsB: number | null
}

export interface PublicMatch {
  id: string
  numero: number | null
  journee: string | null
  phase: string | null
  date: Date
  heure: string | null
  lieu: string | null
  equipeA: string
  equipeB: string
  scoreA: number | null
  scoreB: number | null
  vainqueur: string | null
  objectif: string | null
  clubAId: string | null
  clubBId: string | null
  clubA: PublicClub | null
  clubB: PublicClub | null
  stats: PublicBoxScore | null
  playerStats: PublicStatLine[]
}

export interface PublicChampionnat {
  id: string
  name: string
  gender: "M" | "F"
  matches: PublicMatch[]
  clubs: PublicClub[]
}

async function getActiveSaison() {
  return (
    (await prisma.saison.findFirst({ where: { active: true }, orderBy: { createdAt: "desc" } })) ??
    (await prisma.saison.findFirst({ orderBy: { createdAt: "desc" } }))
  )
}

export async function loadProvinces() {
  const rows = await prisma.province.findMany({
    select: { name: true, code: true, gCode: true, logoUrl: true, description: true },
  })
  return rows.sort((a, b) => (a.gCode ?? a.code).localeCompare(b.gCode ?? b.code))
}

export async function loadPublicSeason(): Promise<{
  saison: { id: string; label: string; active: boolean } | null
  championnats: PublicChampionnat[]
}> {
  const saison = await getActiveSaison()
  const rows = await prisma.championnat.findMany({
    where: saison ? { saisonId: saison.id } : undefined,
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      name: true,
      gender: true,
      clubs: { select: clubSelect },
      matches: {
        orderBy: [{ date: "asc" }, { heure: "asc" }],
        select: {
          id: true,
          numero: true,
          journee: true,
          phase: true,
          date: true,
          heure: true,
          lieu: true,
          equipeA: true,
          equipeB: true,
          scoreA: true,
          scoreB: true,
          vainqueur: true,
          objectif: true,
          clubAId: true,
          clubBId: true,
          clubA: { select: clubSelect },
          clubB: { select: clubSelect },
          stats: {
            select: {
              id: true, matchId: true,
              q1A: true, q2A: true, q3A: true, q4A: true,
              q1B: true, q2B: true, q3B: true, q4B: true,
              twoMadeA: true, twoAttA: true, threeMadeA: true, threeAttA: true, ftMadeA: true, ftAttA: true,
              twoMadeB: true, twoAttB: true, threeMadeB: true, threeAttB: true, ftMadeB: true, ftAttB: true,
              orbA: true, drbA: true, orbB: true, drbB: true,
              astA: true, stlA: true, blkA: true, tovA: true, foulsA: true,
              astB: true, stlB: true, blkB: true, tovB: true, foulsB: true,
            },
          },
          playerStats: {
            select: {
              id: true, playerId: true,
              minutes: true, started: true,
              twoMade: true, twoAtt: true, threeMade: true, threeAtt: true, ftMade: true, ftAtt: true,
              orb: true, drb: true, ast: true, stl: true, blk: true, tov: true, fouls: true,
              player: { select: { id: true, firstName: true, lastName: true, clubId: true } },
            },
            orderBy: [{ minutes: "desc" }, { id: "asc" }],
          },
        },
      },
    },
  })
  return {
    saison: saison ? { id: saison.id, label: saison.label, active: saison.active } : null,
    championnats: rows.map((c) => ({
      id: c.id,
      name: c.name,
      gender: c.gender as "M" | "F",
      matches: c.matches,
      clubs: c.clubs,
    })),
  }
}
