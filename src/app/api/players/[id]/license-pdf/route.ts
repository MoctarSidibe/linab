import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { generateLicensePdf } from "@/lib/license-pdf"

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      club: { include: { province: true } },
      license: true,
    },
  })

  if (!player || !player.license) {
    return NextResponse.json({ error: "Licence introuvable" }, { status: 404 })
  }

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

  return new NextResponse(Buffer.from(pdfBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="licence-${player.immatriculation || player.id}.pdf"`,
      "Cache-Control": "no-store",
    },
  })
}
