import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { NextResponse } from "next/server"
import { revalidatePublicPages } from "@/lib/public-revalidate"

// FIBA-style per-player stat line. All fields optional.
const INT_FIELDS = [
  "minutes",
  "twoMade", "twoAtt", "threeMade", "threeAtt", "ftMade", "ftAtt",
  "orb", "drb", "ast", "stl", "blk", "tov", "fouls",
] as const

type LineData = Partial<Record<(typeof INT_FIELDS)[number], number | null>> & { started?: boolean | null }

type IncomingLine = { playerId?: unknown } & Record<string, unknown>

function parseLine(raw: Record<string, unknown>): LineData {
  const data: LineData = {}
  for (const field of INT_FIELDS) {
    const v = raw[field]
    if (v === undefined) continue
    if (v === null || v === "") {
      data[field] = null
    } else {
      const n = Number(v)
      if (!Number.isInteger(n) || n < 0) throw new Error("Les statistiques doivent être des entiers positifs")
      data[field] = n
    }
  }
  if (raw.started !== undefined && raw.started !== null && raw.started !== "") data.started = Boolean(raw.started)
  return data
}

function validatePairs(d: LineData): string | null {
  if (d.twoMade != null && d.twoAtt != null && d.twoMade > d.twoAtt) return "T2 marqués > tentés"
  if (d.threeMade != null && d.threeAtt != null && d.threeMade > d.threeAtt) return "T3 marqués > tentés"
  if (d.ftMade != null && d.ftAtt != null && d.ftMade > d.ftAtt) return "LF marqués > tentés"
  return null
}

async function loadMatch(id: string) {
  return prisma.match.findUnique({
    where: { id },
    include: { clubA: { select: { id: true, name: true } }, clubB: { select: { id: true, name: true } } },
  })
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!(await can(session?.user, "stats.edit"))) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  const { id } = await params
  const lines = await prisma.playerMatchStats.findMany({
    where: { matchId: id },
    include: { player: { select: { id: true, firstName: true, lastName: true, position: true, clubId: true } } },
    orderBy: [{ minutes: "desc" }, { id: "asc" }],
  })
  return NextResponse.json(lines)
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!(await can(session?.user, "stats.edit"))) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params
    const match = await loadMatch(id)
    if (!match) {
      return NextResponse.json({ error: "Match introuvable" }, { status: 404 })
    }
    if (!match.clubAId || !match.clubBId) {
      return NextResponse.json(
        { error: "Les stats joueurs nécessitent deux clubs réels (pas d'équipes à déterminer)." },
        { status: 400 },
      )
    }
    if (match.clubAId === match.clubBId) {
      return NextResponse.json({ error: "Les deux équipes doivent être différentes" }, { status: 400 })
    }

    const body = await req.json()
    const incoming: unknown[] = Array.isArray(body?.lines) ? body.lines : []
    if (incoming.length > 40) {
      return NextResponse.json({ error: "Maximum 40 lignes de stats par match" }, { status: 400 })
    }

    // Validate all lines before touching the database
    const prepared: { playerId: string; data: LineData }[] = []
    const seenPlayers = new Set<string>()
    for (const raw of incoming as IncomingLine[]) {
      const playerId = typeof raw.playerId === "string" ? raw.playerId : ""
      if (!playerId) return NextResponse.json({ error: "Chaque ligne doit référencer un joueur" }, { status: 400 })
      if (seenPlayers.has(playerId)) {
        return NextResponse.json({ error: "Un joueur ne peut avoir qu'une seule ligne de stats" }, { status: 400 })
      }
      seenPlayers.add(playerId)

      const data = parseLine(raw)
      const pairError = validatePairs(data)
      if (pairError) {
        return NextResponse.json({ error: `${pairError}` }, { status: 400 })
      }
      prepared.push({ playerId, data })
    }

    // Every player must belong to one of the two linked clubs and be licensed
    const clubIds = [match.clubAId, match.clubBId]
    const players = await prisma.player.findMany({
      where: { id: { in: [...seenPlayers] } },
      select: { id: true, clubId: true, status: true },
    })
    for (const p of players) {
      if (!clubIds.includes(p.clubId)) {
        return NextResponse.json({ error: `Un joueur sélectionné n'appartient à aucun des deux clubs` }, { status: 400 })
      }
      if (p.status !== "licensed") {
        return NextResponse.json({ error: `Un joueur sélectionné n'a pas de licence valide` }, { status: 400 })
      }
    }

    // Replace-all keeps the sheet idempotent and lets the client simply omit removed lines
    await prisma.$transaction([
      prisma.playerMatchStats.deleteMany({ where: { matchId: id } }),
      ...(prepared.length
        ? [
            prisma.playerMatchStats.createMany({
              data: prepared.map(({ playerId, data }) => ({
                matchId: id,
                playerId,
                ...data,
              })),
            }),
          ]
        : []),
    ])
    revalidatePublicPages()

    const lines = await prisma.playerMatchStats.findMany({
      where: { matchId: id },
      include: { player: { select: { id: true, firstName: true, lastName: true, position: true, clubId: true } } },
      orderBy: [{ minutes: "desc" }, { id: "asc" }],
    })
    return NextResponse.json(lines)
  } catch (error) {
    console.error("Player stats save error:", error)
    return NextResponse.json({ error: "Erreur lors de l'enregistrement des stats joueurs" }, { status: 500 })
  }
}
