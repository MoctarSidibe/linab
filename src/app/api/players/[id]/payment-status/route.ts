import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"
import { PaymentStatus } from "@/generated/prisma/client"

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  if (session.user.role !== "treasurer") {
    return NextResponse.json({ error: "Seuls les trésoriers peuvent modifier le statut de paiement" }, { status: 403 })
  }

  const { id } = await params
  const { paymentStatus } = await req.json()

  const validStatuses: PaymentStatus[] = ["pending", "paid", "rejected", "exempted"]
  if (!validStatuses.includes(paymentStatus)) {
    return NextResponse.json({ error: "Statut de paiement invalide" }, { status: 400 })
  }

  const player = await prisma.player.findUnique({
    where: { id },
    include: { club: true },
  })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })

  if (!player.forwardedToTreasurerAt) {
    return NextResponse.json({ error: "Ce dossier n'a pas encore été transmis par LINAB" }, { status: 400 })
  }

  if (player.paymentStatus === "paid" || player.paymentStatus === "exempted") {
    return NextResponse.json({ error: "Le paiement a déjà été validé" }, { status: 400 })
  }

  const updated = await prisma.player.update({
    where: { id },
    data: {
      paymentStatus: paymentStatus as PaymentStatus,
      ...(paymentStatus === "paid" || paymentStatus === "exempted") && {
        paymentById: session.user.id,
        paymentByName: session.user.name,
      },
    },
    include: {
      club: { include: { province: true } },
      license: true,
    },
  })

  const statusLabels: Record<string, string> = {
    pending: "En attente",
    paid: "Payé",
    rejected: "Rejeté",
    exempted: "Exempté",
  }

  await logActivity(
    "update_payment",
    `Paiement ${statusLabels[paymentStatus] || paymentStatus} pour ${player.firstName} ${player.lastName}`,
    "Player",
    player.id,
    session.user.id || undefined,
    session.user.email || undefined,
  )

  return NextResponse.json(updated)
}