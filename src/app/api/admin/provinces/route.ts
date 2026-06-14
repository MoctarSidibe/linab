import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import crypto from "crypto"

export async function POST(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "super_admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { name, code, ligueId } = await req.json()

    if (!name || !code || !ligueId) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 })
    }

    const existing = await prisma.province.findUnique({ where: { code } })
    if (existing) {
      return NextResponse.json({ error: "Ce code est déjà utilisé" }, { status: 400 })
    }

    const ligue = await prisma.ligue.findUnique({
      where: { id: ligueId },
      include: { federation: true },
    })
    if (!ligue) {
      return NextResponse.json({ error: "Ligue introuvable" }, { status: 404 })
    }

    const id = crypto.randomUUID()
    const province = await prisma.province.create({
      data: {
        id,
        name,
        code,
        dataKey: `${ligue.federation.id}|${ligue.id}|${id}`,
        ligueId,
      },
    })

    return NextResponse.json(province)
  } catch (error) {
    console.error("Create province error:", error)
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 })
  }
}
