import { PDFDocument, rgb, StandardFonts, pushGraphicsState, popGraphicsState, moveTo, lineTo, appendBezierCurve, closePath, clip, endPath, scale } from "pdf-lib"
import type { PDFImage, PDFPage } from "pdf-lib"
import * as QRCode from "qrcode"
import fs from "fs/promises"
import path from "path"

// CR80 card LANDSCAPE : 85.6mm x 53.98mm (dessin en unités 634x400, mis à l'échelle à l'impression)
const WIDTH = 634
const HEIGHT = 400

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  return rgb(r, g, b)
}

const GREEN_DARK = { r: 0.039, g: 0.302, b: 0.145 }
const GREEN_MID = { r: 0.051, g: 0.369, b: 0.180 }
const GREEN_DARK_RAW = rgb(GREEN_DARK.r, GREEN_DARK.g, GREEN_DARK.b)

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

/** Draws an image cropped to a circle (optionally with a ring), comme sur le bordereau. */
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

export async function generateLicensePdf(
  player: {
    id: string
    firstName: string
    lastName: string
    immatriculation?: string | null
    dateOfBirth: Date
    nationality: string
    category?: string | null
    position?: string | null
    photoUrl?: string | null
    club: { name: string; logoUrl?: string | null }
    league?: { name: string; logoUrl?: string | null } | null
  },
  license: {
    number: string
    issuedAt: Date
    expiresAt: Date
  },
  baseUrl: string,
  seasonLabel?: string | null,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  // Page aux dimensions CR80 paysage exactes ; tout le dessin se fait dans le
  // repère 634×400 via une matrice de mise à l'échelle globale (transform unique).
  const CR80_W = (85.6 / 25.4) * 72
  const CR80_H = (53.98 / 25.4) * 72
  const page = pdfDoc.addPage([CR80_W, CR80_H])
  const sx = CR80_W / WIDTH
  const sy = CR80_H / HEIGHT
  page.pushOperators(
    pushGraphicsState(),
    scale(sx, sy),
  )
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  // Dark green background
  const bands = 80
  const bh = HEIGHT / bands
  for (let i = 0; i < bands; i++) {
    const t = i / bands
    const r = GREEN_DARK.r + t * (GREEN_MID.r - GREEN_DARK.r)
    const g = GREEN_DARK.g + t * (GREEN_MID.g - GREEN_DARK.g)
    const b = GREEN_DARK.b + t * (GREEN_MID.b - GREEN_DARK.b)
    page.drawRectangle({
      x: 0, y: HEIGHT - (i + 1) * bh,
      width: WIDTH, height: bh + 1,
      color: rgb(r, g, b),
    })
  }

  // Gold accent line at the very top
  const GOLD = hexToRgb("#d4a017")
  page.drawRectangle({ x: 0, y: HEIGHT - 3, width: WIDTH, height: 3, color: GOLD })

  // Load logos
  const logoPath = path.join(process.cwd(), "public", "fegabo-logo.png")
  const linabLogoPath = path.join(process.cwd(), "public", "linab-logo.png")
  const ffLogoPath = path.join(process.cwd(), "public", "ff.png")
  const logoImage = await embedImage(pdfDoc, logoPath)
  const linabLogo = await embedImage(pdfDoc, linabLogoPath)
  const ffLogo = await embedImage(pdfDoc, ffLogoPath)

  // Logos du club et de la ligue (rangée du QR code)
  const clubLogo = await embedPublicImage(pdfDoc, player.club.logoUrl)
  const leagueLogo = await embedPublicImage(pdfDoc, player.league?.logoUrl)

  // Top bar background
  page.drawRectangle({ x: 0, y: HEIGHT - 48, width: WIDTH, height: 48, color: rgb(0, 0, 0), opacity: 0.25 })

  // LINAB logo left — cercle avec liseré blanc (corrigé, plus de carré blanc)
  if (linabLogo) {
    drawCircularLogo(page, linabLogo, 34, HEIGHT - 24, 36, rgb(1, 1, 1))
  }

  // FEGABAB logo right — cercle
  if (logoImage) {
    drawCircularLogo(page, logoImage, WIDTH - 34, HEIGHT - 24, 32)
  }
  // FF wordmark juste à gauche du FEGABAB
  if (ffLogo) {
    const ffScale = 20 / ffLogo.height
    const ffW = ffLogo.width * ffScale
    page.drawImage(ffLogo, { x: WIDTH - 64 - ffW, y: HEIGHT - 34, width: ffW, height: 20 })
  }

  // Title
  const titleText = "LICENCE OFFICIELLE"
  page.drawText(titleText, {
    x: WIDTH / 2 - fontBold.widthOfTextAtSize(titleText, 13) / 2,
    y: HEIGHT - 21,
    size: 13, font: fontBold, color: rgb(1, 1, 1),
  })
  const subtitleText = "LIGUE NATIONALE DE BASKETBALL"
  page.drawText(subtitleText, {
    x: WIDTH / 2 - font.widthOfTextAtSize(subtitleText, 6.5) / 2,
    y: HEIGHT - 34,
    size: 6.5, font, color: rgb(0.75, 0.8, 0.75),
  })

  // Saison — badge doré sous l'en-tête
  if (seasonLabel) {
    const seasonText = `SAISON ${seasonLabel}`
    const stw = fontBold.widthOfTextAtSize(seasonText, 8)
    const badgeW = stw + 18
    page.drawRectangle({
      x: WIDTH / 2 - badgeW / 2, y: HEIGHT - 64,
      width: badgeW, height: 14,
      color: GOLD, borderColor: rgb(1, 1, 1), borderWidth: 0.75,
    })
    page.drawText(seasonText, {
      x: WIDTH / 2 - stw / 2, y: HEIGHT - 60,
      size: 8, font: fontBold, color: GREEN_DARK_RAW,
    })
  }

  // === PHOTO ===
  const photoX = 22
  const photoTop = HEIGHT - 76
  const photoW = 120
  const photoH = 190

  if (player.photoUrl) {
    const photoFsPath = path.join(process.cwd(), "public", player.photoUrl.replace(/^\//, ""))
    const photoImage = await embedImage(pdfDoc, photoFsPath)
    if (photoImage) {
      // Cover-crop : remplit le cadre sans déformer la photo (comme sur le bordereau)
      const fx = photoX + 2
      const fy = photoTop - photoH + 2
      const fw = photoW - 4
      const fh = photoH - 4
      const s = Math.max(fw / photoImage.width, fh / photoImage.height)
      const pw = photoImage.width * s
      const ph = photoImage.height * s
      page.pushOperators(
        pushGraphicsState(),
        moveTo(fx, fy),
        lineTo(fx + fw, fy),
        lineTo(fx + fw, fy + fh),
        lineTo(fx, fy + fh),
        closePath(),
        clip(),
        endPath(),
      )
      page.drawImage(photoImage, {
        x: fx + (fw - pw) / 2,
        y: fy + (fh - ph) / 2,
        width: pw,
        height: ph,
      })
      page.pushOperators(popGraphicsState())
    }
  }
  page.drawRectangle({
    x: photoX, y: photoTop - photoH,
    width: photoW, height: photoH,
    borderColor: rgb(1, 1, 1), borderWidth: 1.5,
    color: rgb(0, 0, 0), opacity: 0.1,
  })

  // === DATA FIELDS — grille 3 colonnes pleine largeur ===
  const cols = [150, 325, 492]
  let cy = HEIGHT - 86

  function drawCell(label: string, value: string, x: number, opts?: { size?: number; color?: ReturnType<typeof rgb> }) {
    page.drawText(label, { x, y: cy - 7, size: 6, font, color: rgb(0.6, 0.75, 0.55) })
    page.drawText(value || "—", {
      x, y: cy - 19, size: opts?.size ?? 9, font: fontBold,
      color: opts?.color ?? rgb(1, 1, 1),
    })
  }

  drawCell("NOM", player.lastName.toUpperCase(), cols[0])
  drawCell("PRÉNOM", player.firstName, cols[1])
  drawCell("NÉ(E) LE", player.dateOfBirth.toLocaleDateString("fr-FR"), cols[2])
  cy -= 30

  drawCell("NATIONALITÉ", player.nationality, cols[0])
  drawCell("CATÉGORIE", player.category || "—", cols[1])
  drawCell("POSTE", player.position || "—", cols[2])
  cy -= 30

  drawCell("IMMATRICULATION", player.immatriculation || "—", cols[0])
  drawCell("LICENCE N°", license.number, cols[1], { size: 8.5, color: GOLD })
  drawCell(
    "VALIDITÉ",
    `Du ${license.issuedAt.toLocaleDateString("fr-FR")} au ${license.expiresAt.toLocaleDateString("fr-FR")}`,
    cols[2], { size: 6.5, color: rgb(0.75, 0.82, 0.75) },
  )

  // === CLUB & LIGUE PROVINCIALE — bandeau central pleine largeur ===
  page.drawText("CLUB", { x: 150, y: HEIGHT - 206, size: 5.5, font, color: rgb(0.6, 0.75, 0.55) })
  page.drawText(player.club.name, { x: 150, y: HEIGHT - 222, size: 11, font: fontBold, color: rgb(1, 1, 1), maxWidth: 460 })
  if (player.league) {
    page.drawText("LIGUE PROVINCIALE", { x: 150, y: HEIGHT - 250, size: 5.5, font, color: rgb(0.6, 0.75, 0.55) })
    page.drawText(player.league.name, { x: 150, y: HEIGHT - 266, size: 10, font: fontBold, color: rgb(1, 1, 1), maxWidth: 460 })
  }

  // === QR CODE + logos ligue & club — sous la photo (rail gauche) ===
  try {
    const qrDataUrl = await QRCode.toDataURL(`${baseUrl}/player/${player.id}`, {
      width: 300, margin: 1,
    })
    const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64")
    const qrImage = await pdfDoc.embedPng(qrBytes)
    const qrSize = 66
    const qrY = 30
    const rowCy = qrY + qrSize / 2
    page.drawImage(qrImage, { x: 22, y: qrY, width: qrSize, height: qrSize })
    page.drawText("Scannez pour vérifier", {
      x: 22, y: 18,
      size: 5, font, color: rgb(0.55, 0.65, 0.55),
    })
    if (clubLogo) drawCircularLogo(page, clubLogo, 112, rowCy, 42)
    if (leagueLogo) drawCircularLogo(page, leagueLogo, 158, rowCy, 36)
  } catch {}

  // Footer — coin bas-droit
  const emisText = `Émis le: ${license.issuedAt.toLocaleDateString("fr-FR")}`
  page.drawText(emisText, {
    x: WIDTH - font.widthOfTextAtSize(emisText, 6) - 22, y: 20, size: 6, font, color: rgb(0.55, 0.65, 0.55),
  })

  page.pushOperators(popGraphicsState())

  return await pdfDoc.save()
}
