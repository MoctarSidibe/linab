import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"
import { generateLicensePdf } from "@/lib/license-pdf"
import { writeFile } from "fs/promises"
import { join } from "path"
import { PlayerStatus } from "@/generated/prisma/client"

const validTransitions: Record<string, Record<string, string[]>> = {
  club_admin: {
    draft: ["submitted"],
    rejected: ["draft"],
  },
  province_admin: {
    submitted: ["province_approved", "rejected"],
    province_approved: ["submitted"],
    linab_approved: ["submitted"],
  },
  linab_admin: {
    province_approved: ["linab_approved", "rejected"],
    linab_approved: ["province_approved"],
  },
  federation_admin: {
    linab_approved: ["licensed"],
  },
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  const { id } = await params
  const { status: newStatus } = await req.json()

  const player = await prisma.player.findUnique({
    where: { id },
    include: { club: { include: { province: true } } },
  })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })

  const role = session.user.role as string
  const currentStatus = player.status

  // Validate transition
  const allowedTransitions = validTransitions[role]
  if (!allowedTransitions || !allowedTransitions[currentStatus]?.includes(newStatus)) {
    return NextResponse.json({
      error: `Transition non autorisée de '${currentStatus}' vers '${newStatus}' pour le rôle '${role}'`,
    }, { status: 403 })
  }

  // Check ownership for province_admin
  if (role === "province_admin" && player.club.provinceId !== session.user.provinceId) {
    return NextResponse.json({ error: "Ce joueur n'est pas dans votre province" }, { status: 403 })
  }

  // Check ownership for club_admin
  if (role === "club_admin" && player.clubId !== session.user.clubId) {
    return NextResponse.json({ error: "Ce joueur n'est pas dans votre club" }, { status: 403 })
  }

  const updated = await prisma.player.update({
    where: { id },
    data: { status: newStatus as PlayerStatus },
    include: {
      club: { include: { province: true } },
      license: true,
    },
  })

  // Auto-create license when federation issues it
  if (newStatus === "licensed" && !player.licenseId) {
    const year = new Date().getFullYear()
    const count = await prisma.license.count()
    const licenseNumber = `LINAB-${year}-${String(count + 1).padStart(5, "0")}`

    const license = await prisma.license.create({
      data: {
        number: licenseNumber,
        playerId: player.id,
        issuedAt: new Date(),
        expiresAt: new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
        issuedByFederationId: session.user.federationId,
      },
    })

    await prisma.player.update({
      where: { id },
      data: { licenseId: license.id },
    })

    // Generate PDF license card
    try {
      const pdfBytes = await generateLicensePdf(
        {
          id: player.id,
          firstName: player.firstName,
          lastName: player.lastName,
          immatriculation: player.immatriculation,
          dateOfBirth: player.dateOfBirth,
          nationality: player.nationality,
          category: player.category,
          position: player.position,
          photoUrl: player.photoUrl,
          club: { name: updated.club.name },
        },
        {
          number: licenseNumber,
          issuedAt: license.issuedAt,
          expiresAt: license.expiresAt,
        },
        process.env.NEXTAUTH_URL || "http://localhost:3000",
      )

      const pdfFilename = `license-${player.immatriculation || player.id}-${Date.now()}.pdf`
      const pdfPath = join(process.cwd(), "public", "uploads", pdfFilename)
      await writeFile(pdfPath, pdfBytes)

      await prisma.license.update({
        where: { id: license.id },
        data: { pdfUrl: `/uploads/${pdfFilename}` },
      })
    } catch (err) {
      console.error("Failed to generate license PDF:", err)
    }

    await logActivity(
      "deliver_license",
      `Licence delivree a ${player.firstName} ${player.lastName}: ${licenseNumber}`,
      "License",
      license.id,
      session.user.id || undefined,
      session.user.email || undefined,
    )

    return NextResponse.json({ ...updated, license })
  }

  const statusLabels: Record<string, string> = {
    submitted: "Soumis",
    province_approved: "Approuve Province",
    linab_approved: "Approuve LINAB",
    licensed: "Licencie",
    rejected: "Rejete",
    draft: "Brouillon",
  }
  await logActivity(
    "update_status",
    `${player.firstName} ${player.lastName}: ${statusLabels[currentStatus] || currentStatus} → ${statusLabels[newStatus] || newStatus}`,
    "Player",
    player.id,
    session.user.id || undefined,
    session.user.email || undefined,
  )

  return NextResponse.json(updated)
}
