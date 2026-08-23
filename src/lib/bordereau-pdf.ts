import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import * as QRCode from "qrcode"
import fs from "fs/promises"
import path from "path"

const PAGE_WIDTH = 595
const PAGE_HEIGHT = 842

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  return rgb(r, g, b)
}

const GREEN = hexToRgb("#1a5632")
const GOLD = hexToRgb("#d4a017")
const LIGHT_GREEN = hexToRgb("#e8f0e8")

async function embedImage(pdfDoc: PDFDocument, filePath: string) {
  try {
    const bytes = await fs.readFile(filePath)
    if (filePath.endsWith(".png")) return await pdfDoc.embedPng(bytes)
    return await pdfDoc.embedJpg(bytes)
  } catch {
    return null
  }
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
}

export async function generateBordereauPdf(
  player: {
    id: string
    firstName: string
    lastName: string
    immatriculation?: string | null
    dateOfBirth: Date
    nationality: string
    category?: string | null
    position?: string | null
    height?: number | null
    weight?: number | null
    phone?: string | null
    email?: string | null
    club: { name: string; province: { name: string } }
  },
  baseUrl: string,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const logoPath = path.join(process.cwd(), "public", "fegabo-logo.png")
  const linabLogoPath = path.join(process.cwd(), "public", "linab-logo.png")
  const logoImage = await embedImage(pdfDoc, logoPath)
  const linabLogo = await embedImage(pdfDoc, linabLogoPath)

  let y = PAGE_HEIGHT - 40

  // Header bar
  page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 60, width: PAGE_WIDTH, height: 60, color: GREEN })

  // Logos
  if (linabLogo) {
    const ls = 28 / Math.max(linabLogo.width, linabLogo.height)
    page.drawImage(linabLogo, { x: 20, y: PAGE_HEIGHT - 52, width: linabLogo.width * ls, height: linabLogo.height * ls })
  }
  if (logoImage) {
    const fs2 = 28 / Math.max(logoImage.width, logoImage.height)
    page.drawImage(logoImage, { x: PAGE_WIDTH - 20 - logoImage.width * fs2, y: PAGE_HEIGHT - 52, width: logoImage.width * fs2, height: logoImage.height * fs2 })
  }

  page.drawText("FEGABAB — LINAB", { x: PAGE_WIDTH / 2 - 45, y: PAGE_HEIGHT - 42, size: 10, font, color: rgb(1, 1, 1) })
  page.drawText("BORDEREAU D'INSCRIPTION", { x: PAGE_WIDTH / 2 - 75, y: PAGE_HEIGHT - 26, size: 16, font: fontBold, color: rgb(1, 1, 1) })

  y = PAGE_HEIGHT - 90

  // Reference
  page.drawRectangle({ x: 40, y: y - 6, width: PAGE_WIDTH - 80, height: 24, color: LIGHT_GREEN })
  page.drawText(`N° Immatriculation: ${player.immatriculation || "En attente"}`, { x: 50, y: y - 2, size: 10, font: fontBold, color: GREEN })
  page.drawText(`Date d'émission: ${formatDate(new Date())}`, { x: 370, y: y - 2, size: 9, font, color: GREEN })
  y -= 40

  // Gold separator
  page.drawRectangle({ x: 40, y, width: PAGE_WIDTH - 80, height: 2, color: GOLD })
  y -= 20

  // Section: Player Info
  page.drawText("INFORMATIONS DU JOUEUR", { x: 40, y, size: 12, font: fontBold, color: GREEN })
  y -= 20

  const fields: { label: string; value: string }[] = [
    { label: "Nom", value: player.lastName.toUpperCase() },
    { label: "Prénom", value: player.firstName },
    { label: "Date de naissance", value: formatDate(player.dateOfBirth) },
    { label: "Nationalité", value: player.nationality },
    { label: "Catégorie", value: player.category || "—" },
    { label: "Poste", value: player.position || "—" },
    { label: "Taille", value: player.height ? `${player.height} cm` : "—" },
    { label: "Poids", value: player.weight ? `${player.weight} kg` : "—" },
    { label: "Téléphone", value: player.phone || "—" },
    { label: "Email", value: player.email || "—" },
  ]

  for (const f of fields) {
    page.drawText(f.label + ":", { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
    page.drawText(f.value, { x: 200, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1) })
    y -= 16
  }

  y -= 8

  // Club info
  page.drawRectangle({ x: 40, y, width: PAGE_WIDTH - 80, height: 2, color: GOLD })
  y -= 18
  page.drawText("CLUB", { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
  page.drawText(player.club.name, { x: 200, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1) })
  y -= 16
  page.drawText("Province:", { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
  page.drawText(player.club.province.name, { x: 200, y, size: 10, font, color: rgb(0.1, 0.1, 0.1) })
  y -= 30

  // Payment Status Box
  page.drawRectangle({ x: 40, y, width: PAGE_WIDTH - 80, height: 40, color: LIGHT_GREEN })
  page.drawRectangle({ x: 40, y, width: PAGE_WIDTH - 80, height: 40, borderColor: GREEN, borderWidth: 1 })
  page.drawText("STATUT DU PAIEMENT", { x: 50, y: y + 16, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
  page.drawText("EN ATTENTE", { x: 200, y: y + 14, size: 12, font: fontBold, color: GREEN })
  y -= 55

  // QR Code
  try {
    const qrDataUrl = await QRCode.toDataURL(`${baseUrl}/player/${player.id}`, { width: 200, margin: 1 })
    const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64")
    const qrImage = await pdfDoc.embedPng(qrBytes)
    page.drawImage(qrImage, { x: PAGE_WIDTH - 90, y: y - 30, width: 50, height: 50 })
  } catch {}

  // Footer
  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: 30, color: GREEN })
  page.drawText("Document généré automatiquement par le système LINAB", {
    x: 40, y: 10, size: 8, font, color: rgb(0.8, 0.9, 0.8),
  })
  page.drawText(`Réf: ${player.immatriculation || player.id}`, {
    x: PAGE_WIDTH - 150, y: 10, size: 8, font, color: rgb(0.8, 0.9, 0.8),
  })

  return await pdfDoc.save()
}

export async function generateBordereauPdfForPlayer(
  playerId: string,
  baseUrl: string,
): Promise<Uint8Array> {
  const { prisma } = await import("@/lib/prisma")
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: { club: { include: { province: true } } },
  })
  if (!player) throw new Error("Player not found")
  return generateBordereauPdf(
    {
      id: player.id,
      firstName: player.firstName,
      lastName: player.lastName,
      immatriculation: player.immatriculation,
      dateOfBirth: player.dateOfBirth,
      nationality: player.nationality,
      category: player.category,
      position: player.position,
      height: player.height,
      weight: player.weight,
      phone: player.phone,
      email: player.email,
      club: { name: player.club.name, province: { name: player.club.province.name } },
    },
    baseUrl,
  )
}