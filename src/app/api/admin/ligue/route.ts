import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function PATCH(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { logoUrl } = await req.json()

    if (!session.user.ligueId) {
      return NextResponse.json({ error: "Aucune ligue associée" }, { status: 400 })
    }

    const ligue = await prisma.ligue.update({
      where: { id: session.user.ligueId },
      data: { logoUrl: logoUrl || null },
    })

    return NextResponse.json(ligue)
  } catch (error) {
    console.error("Update ligue logo error:", error)
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 })
  }
}
