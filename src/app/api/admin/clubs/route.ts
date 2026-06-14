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
    const { name, code, provinceId } = await req.json()

    if (!name || !code || !provinceId) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 })
    }

    const existing = await prisma.club.findUnique({ where: { code } })
    if (existing) {
      return NextResponse.json({ error: "Ce code est déjà utilisé" }, { status: 400 })
    }

    const province = await prisma.province.findUnique({
      where: { id: provinceId },
      include: { ligue: { include: { federation: true } } },
    })
    if (!province) {
      return NextResponse.json({ error: "Province introuvable" }, { status: 404 })
    }

    const id = crypto.randomUUID()
    const club = await prisma.club.create({
      data: {
        id,
        name,
        code,
        dataKey: `${province.ligue.federation.id}|${province.ligue.id}|${province.id}|${id}`,
        provinceId,
      },
    })

    return NextResponse.json(club)
  } catch (error) {
    console.error("Create club error:", error)
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 })
  }
}
