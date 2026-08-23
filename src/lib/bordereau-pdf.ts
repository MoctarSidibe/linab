import { PDFDocument, rgb, StandardFonts, pushGraphicsState, popGraphicsState, moveTo, appendBezierCurve, closePath, clip, endPath } from "pdf-lib"
import type { PDFFont, PDFImage, PDFPage } from "pdf-lib"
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

/** Embeds a local public asset (e.g. "/uploads/x.jpg", "/provinces/y.png") if it is a supported image. */
async function embedPublicImage(pdfDoc: PDFDocument, url?: string | null) {
  if (!url || !url.startsWith("/") || url.startsWith("//")) return null
  const ext = path.extname(url.split("?")[0]).toLowerCase()
  if (![".png", ".jpg", ".jpeg"].includes(ext)) return null
  return embedImage(pdfDoc, path.join(process.cwd(), "public", url))
}

/** Draws an image cropped to a circle (optionally with a ring), like the login page logos. */
function drawCircularLogo(page: PDFPage, img: PDFImage, centerX: number, centerY: number, diameter: number, ringColor?: ReturnType<typeof rgb>) {
  if (ringColor) page.drawCircle({ x: centerX, y: centerY, size: diameter / 2 + 1.5, color: ringColor })
  const r = diameter / 2
  const k = r * 0.5523
  page.pushOperators(
    pushGraphicsState(),
    moveTo(centerX + r, centerY),
    appendBezierCurve(centerX + r, centerY + k, centerX + k, centerY + r, centerX, centerY + r),
    appendBezierCurve(centerX - k, centerY + r, centerX - r, centerY + k, centerX - r, centerY),
    appendBezierCurve(centerX - r, centerY - k, centerX - k, centerY - r, centerX, centerY - r),
    appendBezierCurve(centerX + k, centerY - r, centerX + r, centerY - k, centerX + r, centerY),
    closePath(),
    clip(),
    endPath(),
  )
  const s = Math.max(diameter / img.width, diameter / img.height)
  const w = img.width * s
  const h = img.height * s
  page.drawImage(img, { x: centerX - w / 2, y: centerY - h / 2, width: w, height: h })
  page.pushOperators(popGraphicsState())
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })
}

export async function generateBordereauPdf(
  player: {
    id: string
    firstName: string
    lastName: string
    photoUrl?: string | null
    immatriculation?: string | null
    dateOfBirth: Date
    nationality: string
    category?: string | null
    position?: string | null
    height?: number | null
    weight?: number | null
    phone?: string | null
    email?: string | null
    paymentStatus?: string | null
    club: { name: string; logoUrl?: string | null; province: { name: string; logoUrl?: string | null } }
  },
  baseUrl: string,
  officials?: {
    leaguePresident?: string | null
    coach?: string | null
    secretaireGeneral?: string | null
    presidentLinab?: string | null
  },
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT])
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const linabLogoPath = path.join(process.cwd(), "public", "linab-logo.png")
  const fegaboLogoPath = path.join(process.cwd(), "public", "fegabo-logo.png")
  const ffLogoPath = path.join(process.cwd(), "public", "ff.png")
  const linabLogo = await embedImage(pdfDoc, linabLogoPath)
  const fegaboLogo = await embedImage(pdfDoc, fegaboLogoPath)
  const ffLogo = await embedImage(pdfDoc, ffLogoPath)

  // Logos du club et de la ligue provinciale
  const clubLogo = await embedPublicImage(pdfDoc, player.club.logoUrl)
  const leagueLogo = await embedPublicImage(pdfDoc, player.club.province.logoUrl)

  // Photo du joueur (uploads locaux uniquement)
  let photoImage: Awaited<ReturnType<typeof embedImage>> = null
  if (player.photoUrl && player.photoUrl.startsWith("/uploads/")) {
    const ext = path.extname(player.photoUrl).toLowerCase()
    if (ext === ".png" || ext === ".jpg" || ext === ".jpeg") {
      photoImage = await embedImage(pdfDoc, path.join(process.cwd(), "public", player.photoUrl))
    }
  }

  let y = PAGE_HEIGHT - 40

  // Header bar — logo LINAB circulaire en haut à gauche uniquement
  page.drawRectangle({ x: 0, y: PAGE_HEIGHT - 60, width: PAGE_WIDTH, height: 60, color: GREEN })

  if (linabLogo) {
    drawCircularLogo(page, linabLogo, 42, PAGE_HEIGHT - 30, 44, rgb(1, 1, 1))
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

  // Cadre photo du joueur (aligné avec les champs, à droite)
  const PHOTO_W = 105
  const PHOTO_H = 130
  const PHOTO_X = PAGE_WIDTH - 40 - PHOTO_W
  const PHOTO_Y = y - PHOTO_H + 8
  page.drawRectangle({ x: PHOTO_X, y: PHOTO_Y, width: PHOTO_W, height: PHOTO_H, color: rgb(1, 1, 1) })
  page.drawRectangle({ x: PHOTO_X, y: PHOTO_Y, width: PHOTO_W, height: PHOTO_H, borderColor: GREEN, borderWidth: 1 })
  if (photoImage) {
    const ps = Math.min(PHOTO_W / photoImage.width, PHOTO_H / photoImage.height)
    const pw = photoImage.width * ps
    const ph = photoImage.height * ps
    page.drawImage(photoImage, { x: PHOTO_X + (PHOTO_W - pw) / 2, y: PHOTO_Y + (PHOTO_H - ph) / 2, width: pw, height: ph })
  } else {
    page.drawText("PHOTO", { x: PHOTO_X + PHOTO_W / 2 - 18, y: PHOTO_Y + PHOTO_H / 2 - 4, size: 9, font, color: rgb(0.7, 0.7, 0.7) })
  }

  for (const f of fields) {
    page.drawText(f.label + ":", { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
    page.drawText(f.value, { x: 200, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1), maxWidth: 240 })
    y -= 16
  }

  y -= 8

  // Club & Ligue Provinciale — grands logos circulaires alignés sur chaque ligne.
  // Géométrie sans chevauchement : le séparateur doré, la ligne suivante et la
  // bande paiement sont espacées en fonction du rayon des logos (r = 24).
  const LOGO_R = 24
  page.drawRectangle({ x: 40, y, width: PAGE_WIDTH - 80, height: 2, color: GOLD })
  y -= 34
  page.drawText("Club:", { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
  page.drawText(player.club.name, { x: 200, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1) })
  if (clubLogo) {
    const nameW = fontBold.widthOfTextAtSize(player.club.name, 10)
    drawCircularLogo(page, clubLogo, Math.min(200 + nameW + 30, PAGE_WIDTH - 60), y + 5, LOGO_R * 2)
  }
  y -= 52
  page.drawText("Ligue provinciale:", { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
  page.drawText(player.club.province.name, { x: 200, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1) })
  if (leagueLogo) {
    const provW = fontBold.widthOfTextAtSize(player.club.province.name, 10)
    drawCircularLogo(page, leagueLogo, Math.min(200 + provW + 30, PAGE_WIDTH - 60), y + 5, LOGO_R * 2)
  }
  // Bas du logo ligue : y + 5 - 24 = y - 19 ; haut de la bande paiement : y - 66 + 40 = y - 26.
  y -= 66

  // Payment Status Box — reflète le statut réel (mis à jour par le trésorier)
  const pay = player.paymentStatus ?? "pending"
  const payValue =
    pay === "paid" ? "PAYÉ" :
    pay === "exempted" ? "EXEMPTÉ" :
    pay === "rejected" ? "REJETÉ" : "EN ATTENTE"
  const payColor = pay === "paid" || pay === "exempted" ? GREEN : rgb(0.72, 0.45, 0.05)
  const payTitle =
    pay === "paid" ? "PAIEMENT CONFIRMÉ" :
    pay === "exempted" ? "STATUT DU PAIEMENT" : "STATUT DU PAIEMENT"

  page.drawRectangle({ x: 40, y, width: PAGE_WIDTH - 80, height: 40, color: LIGHT_GREEN })
  page.drawRectangle({ x: 40, y, width: PAGE_WIDTH - 80, height: 40, borderColor: GREEN, borderWidth: 1 })
  page.drawText(payTitle, { x: 50, y: y + 16, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
  page.drawText(payValue, { x: 200, y: y + 14, size: 12, font: fontBold, color: payColor })
  y -= 55

  // Responsables
  const officialsRows = [
    { label: "Président de la Ligue Provinciale:", value: officials?.leaguePresident },
    { label: "Entraîneur:", value: officials?.coach },
    { label: "Secrétaire Général LINAB:", value: officials?.secretaireGeneral },
  ].filter((r) => !!r.value)

  if (officials?.presidentLinab || officialsRows.length > 0) {
    page.drawText("RESPONSABLES", { x: 40, y, size: 12, font: fontBold, color: GREEN })
    y -= 22

    for (const r of officialsRows) {
      page.drawText(r.label, { x: 50, y, size: 9, font, color: rgb(0.35, 0.35, 0.35) })
      page.drawText(r.value!, { x: 200, y, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.1), maxWidth: 300 })
      y -= 20
    }

    // Président LINAB — ligne mise en évidence : étoile dorée "chef" + bande verte à bord doré
    if (officials?.presidentLinab) {
      y -= 8
      page.drawRectangle({ x: 40, y: y - 6, width: PAGE_WIDTH - 80, height: 24, color: LIGHT_GREEN, borderColor: GOLD, borderWidth: 1 })
      // Étoile à 5 branches dessinée en SVG (pdf-lib inverse l'axe Y des paths SVG)
      const star =
        "M 0 -7 L -1.71 -2.35 L -6.66 -2.16 L -2.76 0.9 L -4.11 5.66 L 0 2.9 L 4.11 5.66 L 2.76 0.9 L 6.66 2.16 L 1.71 2.35 Z"
      page.drawSvgPath(star, { x: 60, y: y + 6, color: GOLD, borderColor: GOLD, borderWidth: 1 })
      page.drawText("Président de la LINAB:", { x: 80, y, size: 9, font: fontBold, color: GREEN })
      page.drawText(officials.presidentLinab, { x: 210, y, size: 11, font: fontBold, color: GREEN })
      y -= 36
    }
  }

  // QR Code — grand (80px, scannable)
  try {
    const qrDataUrl = await QRCode.toDataURL(`${baseUrl}/player/${player.id}`, { width: 300, margin: 1 })
    const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64")
    const qrImage = await pdfDoc.embedPng(qrBytes)
    const QR_X = PAGE_WIDTH - 104
    const QR_Y = Math.max(y - 84, 52)
    page.drawImage(qrImage, { x: QR_X, y: QR_Y, width: 80, height: 80 })
  } catch {}

  // Footer — logos FEGABAB + FF à droite
  page.drawRectangle({ x: 0, y: 0, width: PAGE_WIDTH, height: 30, color: GREEN })
  page.drawText("Document généré automatiquement par le système LINAB", {
    x: 40, y: 10, size: 8, font, color: rgb(0.8, 0.9, 0.8),
  })

  let fx = PAGE_WIDTH - 20
  if (ffLogo) {
    const ffs = 26 / ffLogo.height
    const fw = ffLogo.width * ffs
    fx -= fw
    page.drawImage(ffLogo, { x: fx, y: (30 - 26) / 2, width: fw, height: 26 })
    fx -= 10
  }
  if (fegaboLogo) {
    drawCircularLogo(page, fegaboLogo, fx - 12, 15, 24)
    fx -= 32
  }
  page.drawText(`Réf: ${player.immatriculation || player.id}`, {
    x: Math.max(fx - 130, 260), y: 10, size: 8, font, color: rgb(0.8, 0.9, 0.8),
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
    include: {
      club: {
        include: {
          province: { include: { president: { select: { name: true } } } },
          coach: { select: { name: true } },
        },
      },
    },
  })
  if (!player) throw new Error("Player not found")

  const [sg, president] = await Promise.all([
    prisma.user.findFirst({ where: { role: "secretaire_general" }, select: { name: true } }),
    prisma.user.findFirst({ where: { role: "president_linab" }, select: { name: true } }),
  ])

  return generateBordereauPdf(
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
    baseUrl,
    {
      leaguePresident: player.club.province.president?.name,
      coach: player.club.coach?.name,
      secretaireGeneral: sg?.name,
      presidentLinab: president?.name,
    },
  )
}