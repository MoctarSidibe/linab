import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"
import { generateBordereauPdf } from "@/lib/bordereau-pdf"
import { writeFile } from "fs/promises"
import { join } from "path"
import crypto from "crypto"

export async function GET(req: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  const { role, clubId, provinceId, ligueId } = session.user
  const url = new URL(req.url)
  const status = url.searchParams.get("status")
  const clubFilter = url.searchParams.get("clubId")

  const where: any = {}

  if (status) where.status = status
  if (clubFilter) where.clubId = clubFilter

  // Role-based filtering
  if (role === "club_admin" && clubId) {
    where.clubId = clubId
  } else if (role === "province_admin" && provinceId) {
    where.club = { provinceId }
  } else if (role === "treasurer" || role === "treasurer_adjoint") {
    where.forwardedToTreasurerAt = { not: null }
  } else if (role === "secretaire_general" || role === "secretaire_general_adjoint") {
    if (ligueId) where.club = { province: { ligueId } }
  } else if (role === "president_linab" || role === "vice_president") {
    // Can see all players for license issuance
  } else if (role === "admin_technique" && ligueId) {
    where.club = { province: { ligueId } }
  }

  const players = await prisma.player.findMany({
    where,
    include: {
      club: {
        include: { province: true },
      },
      license: true,
    },
    orderBy: { createdAt: "desc" },
  })

  return NextResponse.json(players)
}

export async function POST(req: Request) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  if (session.user.role !== "club_admin") {
    return NextResponse.json({ error: "Seuls les clubs peuvent créer des joueurs" }, { status: 403 })
  }

  try {
    const body = await req.json()
    const { firstName, lastName, dateOfBirth, nationality, category, qualificationDate, phone, email, position, height, weight, identityDoc, birthCert, photoUrl } = body

    if (!firstName || !lastName || !dateOfBirth) {
      return NextResponse.json({ error: "Prénom, nom et date de naissance obligatoires" }, { status: 400 })
    }

    const year = new Date().getFullYear().toString().slice(-2)
    const digits = crypto.randomInt(1000000000, 9999999999)
    const immatriculation = `GAB-${digits}-A${year}`

    const player = await prisma.player.create({
      data: {
        immatriculation,
        firstName,
        lastName,
        dateOfBirth: new Date(dateOfBirth),
        nationality: nationality || "Gabonaise",
        category,
        qualificationDate: qualificationDate ? new Date(qualificationDate) : new Date(),
        identityDoc: identityDoc || null,
        birthCert: birthCert || null,
        photoUrl: photoUrl || null,
        phone,
        email,
        position,
        height: height ? parseFloat(height) : null,
        weight: weight ? parseFloat(weight) : null,
        status: "draft",
        clubId: session.user.clubId!,
        createdById: session.user.id,
        createdByName: session.user.name,
      },
      include: {
        club: { include: { province: true } },
      },
    })

    await logActivity(
      "create_player",
      `Nouveau joueur: ${player.firstName} ${player.lastName} (${player.immatriculation})`,
      "Player",
      player.id,
      session.user.id || undefined,
      session.user.email || undefined,
    )

    // Auto-generate bordereau PDF
    try {
      const pdfBytes = await generateBordereauPdf(
        {
          id: player.id,
          firstName: player.firstName,
          lastName: player.lastName,
          photoUrl: player.photoUrl,
          immatriculation: player.immatriculation,
          dateOfBirth: player.dateOfBirth,
          nationality: player.nationality,
          category: player.category,
          position: player.position,
          height: player.height,
          weight: player.weight,
          phone: player.phone,
          email: player.email,
          paymentStatus: player.paymentStatus,
          club: {
            name: player.club.name,
            logoUrl: player.club.logoUrl,
            province: { name: player.club.province.name, logoUrl: player.club.province.logoUrl },
          },
        },
        process.env.NEXTAUTH_URL || "http://localhost:3000",
      )

      const pdfFilename = `bordereau-${player.immatriculation || player.id}-${Date.now()}.pdf`
      const pdfPath = join(process.cwd(), "public", "uploads", pdfFilename)
      await writeFile(pdfPath, pdfBytes)

      await prisma.player.update({
        where: { id: player.id },
        data: { bordereauUrl: `/uploads/${pdfFilename}` },
      })

      player.bordereauUrl = `/uploads/${pdfFilename}`
    } catch (err) {
      console.error("Failed to generate bordereau PDF:", err)
    }

    return NextResponse.json(player, { status: 201 })
  } catch (error) {
    console.error("Create player error:", error)
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 })
  }
}
