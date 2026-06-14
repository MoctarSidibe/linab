import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  const { id } = await params

  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      club: { include: { province: true } },
      license: true,
    },
  })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })

  return NextResponse.json(player)
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  const { id } = await params
  const player = await prisma.player.findUnique({ where: { id } })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })

  if (session.user.role === "club_admin" && player.clubId !== session.user.clubId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  if (session.user.role === "club_admin" && player.status !== "draft") {
    return NextResponse.json({ error: "Impossible de modifier un joueur déjà soumis" }, { status: 400 })
  }

  const body = await req.json()
  const updated = await prisma.player.update({
    where: { id },
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
      nationality: body.nationality,
      category: body.category,
      qualificationDate: body.qualificationDate ? new Date(body.qualificationDate) : null,
      phone: body.phone,
      email: body.email,
      position: body.position,
      height: body.height ? parseFloat(body.height) : null,
      weight: body.weight ? parseFloat(body.weight) : null,
      photoUrl: body.photoUrl,
      identityDoc: body.identityDoc,
      birthCert: body.birthCert,
    },
    include: {
      club: { include: { province: true } },
    },
  })

  await logActivity(
    "edit_player",
    `Joueur modifie: ${updated.firstName} ${updated.lastName}`,
    "Player",
    updated.id,
    session.user.id || undefined,
    session.user.email || undefined,
  )

  return NextResponse.json(updated)
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  const { id } = await params
  const player = await prisma.player.findUnique({ where: { id } })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })

  if (session.user.role !== "club_admin") {
    return NextResponse.json({ error: "Seuls les clubs peuvent supprimer des joueurs" }, { status: 403 })
  }

  if (player.clubId !== session.user.clubId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  if (player.status !== "draft" && player.status !== "rejected") {
    return NextResponse.json({ error: "Impossible de supprimer un joueur déjà soumis" }, { status: 400 })
  }

  await prisma.player.delete({ where: { id } })

  await logActivity(
    "delete_player",
    `Joueur supprime: ${player.firstName} ${player.lastName}`,
    "Player",
    id,
    session.user.id || undefined,
    session.user.email || undefined,
  )

  return NextResponse.json({ success: true })
}
