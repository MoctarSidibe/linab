import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { NextResponse } from "next/server"
import { revalidatePublicPages } from "@/lib/public-revalidate"

const INT_FIELDS = [
  "q1A", "q2A", "q3A", "q4A", "q1B", "q2B", "q3B", "q4B",
  "twoMadeA", "twoAttA", "threeMadeA", "threeAttA", "ftMadeA", "ftAttA",
  "twoMadeB", "twoAttB", "threeMadeB", "threeAttB", "ftMadeB", "ftAttB",
  "orbA", "drbA", "orbB", "drbB",
  "astA", "stlA", "blkA", "tovA", "foulsA",
  "astB", "stlB", "blkB", "tovB", "foulsB",
] as const

type StatsData = Partial<Record<(typeof INT_FIELDS)[number], number | null>>

function parseStats(body: Record<string, unknown>): StatsData {
  const data: StatsData = {}
  for (const field of INT_FIELDS) {
    const raw = body[field]
    if (raw === undefined) continue
    if (raw === null || raw === "") {
      data[field] = null
    } else {
      const n = Number(raw)
      if (!Number.isInteger(n) || n < 0) {
        throw new Error(`Valeur invalide pour « ${field} » : doit être un entier positif`)
      }
      data[field] = n
    }
  }
  return data
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!(await can(session?.user, "scores.edit"))) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  const { id } = await params
  const stats = await prisma.matchStats.findUnique({ where: { matchId: id } })
  return NextResponse.json(stats)
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!(await can(session?.user, "scores.edit"))) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params
    const match = await prisma.match.findUnique({ where: { id } })
    if (!match) {
      return NextResponse.json({ error: "Match introuvable" }, { status: 404 })
    }

    const body = await req.json()
    let data: StatsData
    try {
      data = parseStats(body)
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Données invalides" }, { status: 400 })
    }

    // Made attempts must not exceed attempted ones
    for (const [made, att] of [
      ["twoMadeA", "twoAttA"], ["threeMadeA", "threeAttA"], ["ftMadeA", "ftAttA"],
      ["twoMadeB", "twoAttB"], ["threeMadeB", "threeAttB"], ["ftMadeB", "ftAttB"],
    ] as const) {
      const m = data[made] ?? (await prisma.matchStats.findUnique({ where: { matchId: id } }))?.[made] ?? null
      const a = data[att] ?? (await prisma.matchStats.findUnique({ where: { matchId: id } }))?.[att] ?? null
      if (m != null && a != null && m > a) {
        return NextResponse.json(
          { error: `Marqués > tentés détecté (${made} = ${m}, ${att} = ${a})` },
          { status: 400 },
        )
      }
    }

    const stats = await prisma.matchStats.upsert({
      where: { matchId: id },
      update: data,
      create: { matchId: id, ...data },
    })
    revalidatePublicPages()

    return NextResponse.json(stats)
  } catch (error) {
    console.error("Save match stats error:", error)
    return NextResponse.json({ error: "Erreur lors de l'enregistrement des statistiques" }, { status: 500 })
  }
}
