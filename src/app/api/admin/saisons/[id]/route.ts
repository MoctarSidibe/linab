import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

// Set a season as the current (active) one — deactivates all others
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await req.json()

    if (body.active !== true) {
      return NextResponse.json(
        { error: "Seule l'activation est possible — créez ou activez une autre saison pour changer" },
        { status: 400 },
      )
    }

    const saison = await prisma.saison.findUnique({ where: { id } })
    if (!saison) {
      return NextResponse.json({ error: "Saison introuvable" }, { status: 404 })
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.saison.updateMany({ data: { active: false } })
      return tx.saison.update({ where: { id }, data: { active: true } })
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error("Activate saison error:", error)
    return NextResponse.json({ error: "Erreur lors du changement de saison actuelle" }, { status: 500 })
  }
}
