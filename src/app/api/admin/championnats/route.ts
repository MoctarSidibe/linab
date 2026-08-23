import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { name, gender, saisonId } = await req.json()

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: "Le nom du championnat est obligatoire" }, { status: 400 })
    }
    if (gender !== "HOMME" && gender !== "FEMME") {
      return NextResponse.json({ error: "Veuillez choisir la catégorie : Masculin ou Féminin" }, { status: 400 })
    }
    if (saisonId) {
      const saison = await prisma.saison.findUnique({ where: { id: saisonId } })
      if (!saison) {
        return NextResponse.json({ error: "Saison introuvable" }, { status: 404 })
      }
    }

    const existing = await prisma.championnat.findUnique({ where: { name } })
    if (existing) {
      return NextResponse.json({ error: `Un championnat nommé « ${name} » existe déjà` }, { status: 409 })
    }

    const championnat = await prisma.championnat.create({
      data: { name: String(name).trim(), gender, ...(saisonId ? { saisonId } : {}) },
    })

    return NextResponse.json(championnat)
  } catch (error) {
    console.error("Create championnat error:", error)
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 })
  }
}
