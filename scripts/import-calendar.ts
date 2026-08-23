import "dotenv/config"
import { prisma } from "../src/lib/prisma"

// Transcribed faithfully from logos/CALENDRIER SEMIPRO LINAB 2025-2026  1.pdf
// and logos/CALENDRIER ELITE FEMININ 2025-2026 1.pdf
type Row = [heure: string, equipeA: string, equipeB: string, objectif?: string]
type Entry = {
  phase: string
  journee: string | null
  date: string // YYYY-MM-DD
  lieu: string
  numero: number
  heure: string
  equipeA: string
  equipeB: string
  objectif?: string
}

const SEMI_PRO_NAME = "Championnat SEMI-PRO"
const ELITE_NAME = "Championnat ELITE FEMININ"

function fenetre(
  phase: string,
  journees: Array<{ journee: string; date: string; games: Row[] }>,
  startNumero: number,
  lieu = "LIBREVILLE",
): Entry[] {
  const out: Entry[] = []
  let n = startNumero
  for (const j of journees) {
    for (const g of j.games) {
      out.push({
        phase,
        journee: j.journee,
        date: j.date,
        lieu,
        numero: n++,
        heure: g[0],
        equipeA: g[1],
        equipeB: g[2],
        objectif: g[3],
      })
    }
  }
  return out
}

function playoff(
  phase: string,
  rows: Array<{ match: string; date: string; heure: string; a: string; b: string }>,
  startNumero: number,
): Entry[] {
  return rows.map((r, i) => ({
    phase,
    journee: r.match,
    date: r.date,
    lieu: phase.includes("Finale") ? "LIBREVILLE" : "PORT-GENTIL",
    numero: startNumero + i,
    heure: r.heure,
    equipeA: r.a,
    equipeB: r.b,
  }))
}

const SEMI_PRO: Entry[] = [
  ...fenetre("Fenêtre 1 & 2", [
    { journee: "1ère journée", date: "2026-09-05", games: [["12H00", "EZANGA", "ESPOIR", "BAL 2027"], ["14H00", "STADE MANDJI", "MANGA"], ["18H00", "OWENDO 7.0", "NEW ANGEL"], ["20H00", "MANDJI JOKERS", "NABA"]] },
    { journee: "2ème journée", date: "2026-09-06", games: [["12H00", "NEW ANGEL", "MANDJI JOKERS"], ["14H00", "NABA", "STADE MANDJI"], ["16H00", "ESPOIR", "OWENDO 7.0"], ["20H00", "MANGA", "EZANGA"]] },
    { journee: "3ème journée", date: "2026-09-07", games: [["12H00", "OWENDO 7.0", "MANGA"], ["16H00", "EZANGA", "NABA"], ["18H00", "STADE MANDJI", "NEW ANGEL"], ["20H00", "MANDJI JOKERS", "ESPOIR"]] },
    { journee: "4ème journée", date: "2026-09-08", games: [["12H00", "NABA", "OWENDO 7.0"], ["14H00", "NEW ANGEL", "EZANGA"], ["16H00", "ESPOIR", "STADE MANDJI"], ["18H00", "MANGA", "MANDJI JOKERS"]] },
    // PAUSE 09/09/2026
    { journee: "5ème journée", date: "2026-09-10", games: [["12H00", "STADE MANDJI", "EZANGA"], ["14H00", "ESPOIR", "NEW ANGEL"], ["18H00", "MANDJI JOKERS", "OWENDO 7.0"], ["20H00", "MANGA", "NABA"]] },
    { journee: "6ème journée", date: "2026-09-11", games: [["12H00", "NEW ANGEL", "MANGA"], ["14H00", "EZANGA", "MANDJI JOKERS"], ["16H00", "NABA", "ESPOIR"], ["20H00", "OWENDO 7.0", "STADE MANDJI"]] },
    { journee: "7ème journée", date: "2026-09-12", games: [["12H00", "ESPOIR", "MANGA"], ["16H00", "OWENDO 7.0", "EZANGA"], ["18H00", "NABA", "NEW ANGEL"], ["20H00", "MANDJI JOKERS", "STADE MANDJI"]] },
  ], 1),
  ...fenetre("Fenêtre 3 & 4", [
    { journee: "8ème journée", date: "2026-09-14", games: [["12H00", "STADE MANDJI", "MANDJI JOKERS", "BAL 2027"], ["14H00", "NEW ANGEL", "NABA"], ["18H00", "EZANGA", "OWENDO 7.0"], ["20H00", "MANGA", "ESPOIR"]] },
    { journee: "9ème journée", date: "2026-09-15", games: [["12H00", "STADE MANDJI", "OWENDO 7.0"], ["14H00", "ESPOIR", "NABA"], ["16H00", "MANDJI JOKERS", "EZANGA"], ["20H00", "MANGA", "NEW ANGEL"]] },
    { journee: "10ème journée", date: "2026-09-16", games: [["12H00", "NABA", "MANGA"], ["16H00", "OWENDO 7.0", "MANDJI JOKERS"], ["18H00", "NEW ANGEL", "ESPOIR"], ["20H00", "EZANGA", "STADE MANDJI"]] },
    { journee: "11ème journée", date: "2026-09-17", games: [["12H00", "MANDJI JOKERS", "MANGA"], ["14H00", "STADE MANDJI", "ESPOIR"], ["16H00", "EZANGA", "NEW ANGEL"], ["18H00", "OWENDO 7.0", "NABA"]] },
    // PAUSE 18/09/2026
    { journee: "12ème journée", date: "2026-09-19", games: [["12H00", "ESPOIR", "MANDJI JOKERS"], ["14H00", "NEW ANGEL", "STADE MANDJI"], ["18H00", "NABA", "EZANGA"], ["20H00", "MANGA", "OWENDO 7.0"]] },
    { journee: "13ème journée", date: "2026-09-20", games: [["12H00", "EZANGA", "MANGA"], ["14H00", "OWENDO 7.0", "ESPOIR"], ["16H00", "STADE MANDJI", "NABA"], ["20H00", "MANDJI JOKERS", "NEW ANGEL"]] },
    { journee: "14ème journée", date: "2026-09-21", games: [["12H00", "NABA", "MANDJI JOKERS"], ["16H00", "NEW ANGEL", "OWENDO 7.0"], ["18H00", "MANGA", "STADE MANDJI"], ["20H00", "ESPOIR", "EZANGA"]] },
  ], 29),
  ...playoff("Play-off — Demi-finales (au meilleur des 3)", [
    { match: "Match 1", date: "2026-10-01", heure: "16H00", a: "1er", b: "4ème" },
    { match: "Match 1", date: "2026-10-01", heure: "18H00", a: "2ème", b: "3ème" },
    { match: "Match 2", date: "2026-10-02", heure: "16H00", a: "3ème", b: "2ème" },
    { match: "Match 2", date: "2026-10-02", heure: "18H00", a: "4ème", b: "1er" },
    { match: "Match 3", date: "2026-10-03", heure: "16H00", a: "1er", b: "4ème" },
    { match: "Match 3", date: "2026-10-03", heure: "18H00", a: "2ème", b: "3ème" },
  ], 57),
  ...playoff("Play-off — Finale (au meilleur des 3)", [
    { match: "Match 1", date: "2026-10-08", heure: "18H00", a: "Vainqueur 1", b: "Vainqueur 2" },
    { match: "Match 2", date: "2026-10-09", heure: "18H00", a: "Vainqueur 2", b: "Vainqueur 1" },
    { match: "Match 3", date: "2026-10-10", heure: "18H00", a: "Vainqueur 1", b: "Vainqueur 2" },
  ], 63),
]

const ELITE: Entry[] = [
  ...fenetre("Fenêtre 1 & 2", [
    { journee: "1ère journée", date: "2026-09-05", games: [["16H00", "GALAXIE", "CHARBO SQUAD", "WBAL 2026"]] },
    { journee: "2ème journée", date: "2026-09-06", games: [["18H00", "MANDJI JOKERS", "GALAXIE"]] },
    { journee: "3ème journée", date: "2026-09-07", games: [["14H00", "CHARBO SQUAD", "MANDJI JOKERS"]] },
    // PAUSE 08-09/09/2026
    { journee: "4ème journée", date: "2026-09-10", games: [["16H00", "CHARBO SQUAD", "GALAXIE"]] },
    { journee: "5ème journée", date: "2026-09-11", games: [["18H00", "GALAXIE", "MANDJI JOKERS"]] },
    { journee: "6ème journée", date: "2026-09-12", games: [["14H00", "MANDJI JOKERS", "CHARBO SQUAD"]] },
  ], 1),
  ...fenetre("Fenêtre 3 & 4", [
    { journee: "7ème journée", date: "2026-08-14", games: [["16H00", "GALAXIE", "CHARBO SQUAD", "WBAL 2026"]] },
    { journee: "8ème journée", date: "2026-08-15", games: [["18H00", "MANDJI JOKERS", "GALAXIE"]] },
    { journee: "9ème journée", date: "2026-08-16", games: [["14H00", "CHARBO SQUAD", "MANDJI JOKERS"]] },
    { journee: "10ème journée", date: "2026-09-19", games: [["16H00", "CHARBO SQUAD", "GALAXIE"]] },
    { journee: "11ème journée", date: "2026-09-20", games: [["18H00", "GALAXIE", "MANDJI JOKERS"]] },
    { journee: "12ème journée", date: "2026-09-21", games: [["14H00", "MANDJI JOKERS", "CHARBO SQUAD"]] },
  ], 7),
  ...playoff("Play-off — Finale", [
    { match: "Finale", date: "2026-10-09", heure: "16H00", a: "1er", b: "2ème", },
  ], 13),
]

async function main() {
  const targets: Array<{ name: string; entries: Entry[] }> = [
    { name: SEMI_PRO_NAME, entries: SEMI_PRO },
    { name: ELITE_NAME, entries: ELITE },
  ]

  for (const t of targets) {
    const champ = await prisma.championnat.findUnique({ where: { name: t.name } })
    if (!champ) throw new Error(`Championnat introuvable : ${t.name}`)

    // Idempotent re-import: wipe this championnat's matches first
    await prisma.match.deleteMany({ where: { championnatId: champ.id } })

    for (const m of t.entries) {
      await prisma.match.create({
        data: {
          championnatId: champ.id,
          numero: m.numero,
          journee: m.journee,
          phase: m.phase,
          date: new Date(`${m.date}T00:00:00.000Z`),
          heure: m.heure,
          lieu: m.lieu,
          equipeA: m.equipeA,
          equipeB: m.equipeB,
          objectif: m.objectif ?? null,
        },
      })
    }
    console.log(`${t.name}: ${t.entries.length} match(s) importé(s)`)
  }

  const total = await prisma.match.count()
  console.log(`Total matchs en base : ${total}`)
}

main().finally(() => prisma.$disconnect())
