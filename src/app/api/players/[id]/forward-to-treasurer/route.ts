import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  if (session.user.role !== "secretaire_general") {
    return NextResponse.json({ error: "Seul le Secrétaire Général peut transmettre au trésorier" }, { status: 403 })
  }

  const { id } = await params

  const player = await prisma.player.findUnique({
    where: { id },
    include: { club: true },
  })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })

  if (!player.sentToLinabAt) {
    return NextResponse.json({ error: "Le dossier n'a pas encore été envoyé par la province" }, { status: 400 })
  }

  if (player.forwardedToTreasurerAt) {
    return NextResponse.json({ error: "Déjà transmis au trésorier" }, { status: 400 })
  }

  const updated = await prisma.player.update({
    where: { id },
    data: {
      forwardedToTreasurerAt: new Date(),
      forwardedById: session.user.id,
      forwardedByName: session.user.name,
    },
    include: {
      club: { include: { province: true } },
      license: true,
    },
  })

  await logActivity(
    "forward_to_treasurer",
    `Dossier transmis au trésorier par le SG: ${player.firstName} ${player.lastName} (${player.immatriculation})`,
    "Player",
    player.id,
    session.user.id || undefined,
    session.user.email || undefined,
  )

  return NextResponse.json(updated)
}