import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 })
  }
  const saisons = await prisma.saison.findMany({
    orderBy: { label: "desc" },
  })
  return NextResponse.json(saisons)
}

export async function POST(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const body = await req.json()
    const label = typeof body.label === "string" ? body.label.trim() : ""
    if (!/^\d{4}-\d{4}$/.test(label)) {
      return NextResponse.json(
        { error: "Format de saison invalide — utilisez le format AAAA-AAAA (ex : 2026-2027)" },
        { status: 400 },
      )
    }
    const [start, end] = label.split("-").map(Number)
    if (end !== start + 1) {
      return NextResponse.json({ error: "La saison doit être sur deux années consécutives (ex : 2026-2027)" }, { status: 400 })
    }

    const existing = await prisma.saison.findUnique({ where: { label } })
    if (existing) {
      return NextResponse.json({ error: `La saison « ${label} » existe déjà` }, { status: 409 })
    }

    // Creation never changes the active season — use PATCH to switch
    const saison = await prisma.saison.create({ data: { label, active: false } })

    return NextResponse.json(saison, { status: 201 })
  } catch (error) {
    console.error("Create saison error:", error)
    return NextResponse.json({ error: "Erreur lors de la création de la saison" }, { status: 500 })
  }
}
