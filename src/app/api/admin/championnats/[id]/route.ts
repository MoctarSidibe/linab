import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await req.json()

    const existing = await prisma.championnat.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Championnat introuvable" }, { status: 404 })
    }

    if (body.name !== undefined) {
      if (!String(body.name).trim()) {
        return NextResponse.json({ error: "Le nom ne peut pas être vide" }, { status: 400 })
      }
      const duplicate = await prisma.championnat.findFirst({
        where: { name: body.name, NOT: { id } },
      })
      if (duplicate) {
        return NextResponse.json({
          error: `Un championnat nommé « ${body.name} » existe déjà`,
        }, { status: 409 })
      }
    }

    if (body.gender !== undefined && body.gender !== "HOMME" && body.gender !== "FEMME") {
      return NextResponse.json({ error: "Catégorie invalide (Homme ou Femme)" }, { status: 400 })
    }

    const championnat = await prisma.championnat.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: String(body.name).trim() }),
        ...(body.gender !== undefined && { gender: body.gender }),
      },
    })

    return NextResponse.json(championnat)
  } catch (error) {
    console.error("Update championnat error:", error)
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params

    const championnat = await prisma.championnat.findUnique({
      where: { id },
      include: { _count: { select: { clubs: true } } },
    })
    if (!championnat) {
      return NextResponse.json({ error: "Championnat introuvable" }, { status: 404 })
    }

    // Referential integrity guard — never silently unlink competition history
    if (championnat._count.clubs > 0) {
      return NextResponse.json({
        error: `Suppression impossible : ${championnat._count.clubs} club(s) sont inscrit(s) à ce championnat. Désinscrivez-les d'abord.`,
      }, { status: 409 })
    }

    await prisma.championnat.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete championnat error:", error)
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 })
  }
}
