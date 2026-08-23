import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  if (session.user.role !== "province_admin") {
    return NextResponse.json({ error: "Seules les provinces peuvent envoyer des dossiers au Secrétaire Général" }, { status: 403 })
  }

  const { id } = await params

  const player = await prisma.player.findUnique({
    where: { id },
    include: { club: true },
  })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })

  if (session.user.provinceId && player.club.provinceId !== session.user.provinceId) {
    return NextResponse.json({ error: "Ce joueur n'est pas dans votre province" }, { status: 403 })
  }

  if (player.status !== "submitted") {
    return NextResponse.json({ error: "Le joueur doit d'abord être soumis par le club" }, { status: 400 })
  }

  if (player.sentToLinabAt) {
    return NextResponse.json({ error: "Déjà envoyé au Secrétaire Général" }, { status: 400 })
  }

  const updated = await prisma.player.update({
    where: { id },
    data: {
      sentToLinabAt: new Date(),
      status: "province_approved",
      provinceApprovedById: session.user.id,
      provinceApprovedByName: session.user.name,
    },
    include: {
      club: { include: { province: true } },
      license: true,
    },
  })

  await logActivity(
    "send_to_linab",
    `Dossier envoyé au SG par la province: ${player.firstName} ${player.lastName} (${player.immatriculation})`,
    "Player",
    player.id,
    session.user.id || undefined,
    session.user.email || undefined,
  )

  return NextResponse.json(updated)
}