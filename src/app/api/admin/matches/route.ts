import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { NextResponse } from "next/server"
import { revalidatePublicPages } from "@/lib/public-revalidate"

const PLACEHOLDERS = ["1er", "2ème", "3ème", "4ème", "Vainqueur 1", "Vainqueur 2"]

async function resolveTeam(
  championnatId: string,
  clubId: unknown,
  placeholder: unknown,
  label: string,
): Promise<{ name: string; clubId: string | null }> {
  if (clubId) {
    const club = await prisma.club.findUnique({ where: { id: String(clubId) } })
    if (!club) throw new Error(`${label} : club introuvable`)
    if (club.championnatId !== championnatId) {
      throw new Error(`${label} : « ${club.name} » n'est pas inscrit dans ce championnat`)
    }
    return { name: club.name, clubId: club.id }
  }
  if (placeholder !== undefined && placeholder !== null && placeholder !== "") {
    const ph = String(placeholder)
    if (!PLACEHOLDERS.includes(ph)) throw new Error(`${label} : équipe à déterminer invalide`)
    return { name: ph, clubId: null }
  }
  throw new Error(`${label} : sélectionnez une équipe`)
}

function normalizeHeure(raw: unknown): string | null {
  const h = typeof raw === "string" ? raw.trim() : ""
  if (!h) return null
  // Native time picker sends "HH:MM" — store as "HHhMM" like the imported calendars
  if (/^\d{1,2}:\d{2}$/.test(h)) {
    const [hh, mm] = h.split(":")
    return `${hh.padStart(2, "0")}H${mm}`
  }
  if (/^\d{1,2}H\d{2}$/.test(h)) {
    const [hh, mm] = h.split("H")
    return `${hh.padStart(2, "0")}H${mm}`
  }
  throw new Error("Heure invalide")
}

export async function GET(req: Request) {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
  }
  const { searchParams } = new URL(req.url)
  const championnatId = searchParams.get("championnatId")

  const matches = await prisma.match.findMany({
    where: championnatId ? { championnatId } : undefined,
    orderBy: [{ date: "asc" }, { numero: "asc" }],
  })

  return NextResponse.json(matches)
}

export async function POST(req: Request) {
  const session = await auth()
  if (!(await can(session?.user, "calendar.manage"))) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const body = await req.json()
    const { championnatId, journee, phase, date, lieu, clubAId, clubBId, placeholderA, placeholderB } = body

    if (!championnatId || !date) {
      return NextResponse.json({ error: "Championnat et date sont obligatoires" }, { status: 400 })
    }
    const parsedDate = new Date(`${date}T00:00:00.000Z`)
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: "Date invalide" }, { status: 400 })
    }

    const championnat = await prisma.championnat.findUnique({
      where: { id: championnatId },
      include: { _count: { select: { matches: true } } },
    })
    if (!championnat) {
      return NextResponse.json({ error: "Championnat introuvable" }, { status: 404 })
    }

    let teamA: { name: string; clubId: string | null }
    let teamB: { name: string; clubId: string | null }
    try {
      teamA = await resolveTeam(championnatId, clubAId, placeholderA, "Équipe A")
      teamB = await resolveTeam(championnatId, clubBId, placeholderB, "Équipe B")
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Équipes invalides" }, { status: 400 })
    }
    if (teamA.name === teamB.name) {
      return NextResponse.json({ error: "Les deux équipes doivent être différentes" }, { status: 400 })
    }

    // Auto numero: highest existing number in this championnat + 1
    const last = await prisma.match.findFirst({
      where: { championnatId },
      orderBy: { numero: "desc" },
      select: { numero: true },
    })
    const numero = (last?.numero ?? 0) + 1

    let heure: string | null
    try {
      heure = normalizeHeure(body.heure)
    } catch (err) {
      return NextResponse.json({ error: err instanceof Error ? err.message : "Heure invalide" }, { status: 400 })
    }

    const match = await prisma.match.create({
      data: {
        championnatId,
        numero,
        journee: journee || null,
        phase: phase || null,
        date: parsedDate,
        heure,
        lieu: lieu || null,
        equipeA: teamA.name,
        equipeB: teamB.name,
        clubAId: teamA.clubId,
        clubBId: teamB.clubId,
      },
    })

    revalidatePublicPages()
    return NextResponse.json(match, { status: 201 })
  } catch (error) {
    console.error("Create match error:", error)
    return NextResponse.json({ error: "Erreur lors de la création du match" }, { status: 500 })
  }
}
