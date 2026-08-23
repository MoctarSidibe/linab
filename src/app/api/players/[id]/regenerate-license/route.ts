import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { generateLicensePdf } from "@/lib/license-pdf"
import { writeFile } from "fs/promises"
import { join } from "path"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  const { id } = await params

  const player = await prisma.player.findUnique({
    where: { id },
    include: { club: { include: { province: true } }, license: true },
  })

  if (!player) return NextResponse.json({ error: "Joueur introuvable" }, { status: 404 })
  if (!player.license) return NextResponse.json({ error: "Aucune licence trouvée" }, { status: 400 })

  if (session.user.role !== "president_linab") {
    return NextResponse.json({ error: "Seul le Président de la LINAB peut régénérer les licences" }, { status: 403 })
  }

  try {
    const saison =
      (await prisma.saison.findFirst({ where: { active: true }, select: { label: true } })) ??
      (await prisma.saison.findFirst({ orderBy: { label: "desc" }, select: { label: true } }))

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
        club: { name: player.club.name, logoUrl: player.club.logoUrl },
        league: player.club.province
          ? { name: player.club.province.name, logoUrl: player.club.province.logoUrl }
          : null,
      },
      {
        number: player.license.number,
        issuedAt: player.license.issuedAt,
        expiresAt: player.license.expiresAt,
      },
      process.env.NEXTAUTH_URL || "http://localhost:3000",
      saison?.label ?? null,
    )

    const pdfFilename = `license-${player.immatriculation || player.id}-${Date.now()}.pdf`
    const pdfPath = join(process.cwd(), "public", "uploads", pdfFilename)
    await writeFile(pdfPath, pdfBytes)

    await prisma.license.update({
      where: { id: player.license.id },
      data: { pdfUrl: `/uploads/${pdfFilename}` },
    })

    return NextResponse.json({ success: true, pdfUrl: `/uploads/${pdfFilename}` })
  } catch (err) {
    console.error("Failed to regenerate license PDF:", err)
    return NextResponse.json({ error: "Erreur lors de la régénération du PDF" }, { status: 500 })
  }
}
