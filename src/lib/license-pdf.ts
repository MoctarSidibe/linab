import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import * as QRCode from "qrcode"
import fs from "fs/promises"
import path from "path"

// CR80 card: 85.6mm x 54mm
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

async function embedImage(pdfDoc: PDFDocument, filePath: string) {
  try {
    const bytes = await fs.readFile(filePath)
    if (filePath.endsWith(".png")) return await pdfDoc.embedPng(bytes)
    return await pdfDoc.embedJpg(bytes)
  } catch {
    return null
  }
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
    club: { name: string }
  },
  license: {
    number: string
    issuedAt: Date
    expiresAt: Date
  },
  baseUrl: string,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([WIDTH, HEIGHT])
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
  const logoImage = await embedImage(pdfDoc, logoPath)
  const linabLogo = await embedImage(pdfDoc, linabLogoPath)

  // Top bar background
  page.drawRectangle({ x: 0, y: HEIGHT - 48, width: WIDTH, height: 48, color: rgb(0, 0, 0), opacity: 0.25 })

  // LINAB logo left
  if (linabLogo) {
    const llScale = 32 / Math.max(linabLogo.width, linabLogo.height)
    page.drawImage(linabLogo, {
      x: 14, y: HEIGHT - 42,
      width: linabLogo.width * llScale,
      height: linabLogo.height * llScale,
    })
  }

  // FEGABAB logo right
  if (logoImage) {
    const flScale = 32 / Math.max(logoImage.width, logoImage.height)
    page.drawImage(logoImage, {
      x: WIDTH - 14 - logoImage.width * flScale, y: HEIGHT - 42,
      width: logoImage.width * flScale,
      height: logoImage.height * flScale,
    })
  }

  // Title
  page.drawText("LICENCE OFFICIELLE", {
    x: WIDTH / 2 - 62, y: HEIGHT - 28,
    size: 14, font: fontBold, color: rgb(1, 1, 1),
  })
  page.drawText("FEGABAB — LINAB", {
    x: WIDTH / 2 - 38, y: HEIGHT - 41,
    size: 7, font, color: rgb(0.75, 0.8, 0.75),
  })

  // === PHOTO ===
  const photoX = 22
  const photoTop = HEIGHT - 70
  const photoW = 95
  const photoH = 125

  if (player.photoUrl) {
    const photoFsPath = path.join(process.cwd(), "public", player.photoUrl.replace(/^\//, ""))
    const photoImage = await embedImage(pdfDoc, photoFsPath)
    if (photoImage) {
      page.drawImage(photoImage, {
        x: photoX + 2, y: photoTop - photoH + 2,
        width: photoW - 4, height: photoH - 4,
      })
    }
  }
  page.drawRectangle({
    x: photoX, y: photoTop - photoH,
    width: photoW, height: photoH,
    borderColor: rgb(1, 1, 1), borderWidth: 1.5,
    color: rgb(0, 0, 0), opacity: 0.1,
  })

  // === DATA FIELDS (clean 2-column) ===
  const dataX = 138
  let cy = HEIGHT - 72

  // Helper
  function drawField(label: string, value: string, labelColor: [number, number, number] = [0.6, 0.75, 0.55]) {
    page.drawText(label, { x: dataX + (cy === HEIGHT - 72 ? 0 : 0), y: cy - 7, size: 5.5, font, color: rgb(...labelColor) })
    page.drawText(value || "—", { x: dataX, y: cy - 20, size: 10, font: fontBold, color: rgb(1, 1, 1) })
  }

  function drawFieldPair(label1: string, value1: string, label2: string, value2: string) {
    page.drawText(label1, { x: dataX, y: cy - 7, size: 5.5, font, color: rgb(0.6, 0.75, 0.55) })
    page.drawText(value1 || "—", { x: dataX, y: cy - 20, size: 10, font: fontBold, color: rgb(1, 1, 1) })
    page.drawText(label2, { x: dataX + 155, y: cy - 7, size: 5.5, font, color: rgb(0.6, 0.75, 0.55) })
    page.drawText(value2 || "—", { x: dataX + 155, y: cy - 20, size: 10, font: fontBold, color: rgb(1, 1, 1) })
  }

  drawFieldPair("NOM", player.lastName.toUpperCase(), "PRÉNOM", player.firstName)
  cy -= 32

  drawFieldPair("NÉ(E) LE", player.dateOfBirth.toLocaleDateString("fr-FR"), "NATIONALITÉ", player.nationality)
  cy -= 32

  drawFieldPair("CLUB", player.club.name, "CATÉGORIE", player.category || "—")
  cy -= 32

  drawFieldPair("IMMATRICULATION", player.immatriculation || "—", "POSTE", player.position || "—")
  cy -= 32

  // === LICENSE INFO ===
  cy -= 4
  page.drawRectangle({ x: dataX, y: cy, width: WIDTH - dataX - 16, height: 0.5, color: rgb(1, 1, 1), opacity: 0.2 })

  cy -= 14
  page.drawText(`Licence N°: ${license.number}`, {
    x: dataX, y: cy, size: 9, font: fontBold, color: rgb(1, 1, 1),
  })

  cy -= 14
  page.drawText(
    `Valable du: ${license.issuedAt.toLocaleDateString("fr-FR")} au: ${license.expiresAt.toLocaleDateString("fr-FR")}`,
    { x: dataX, y: cy, size: 7, font, color: rgb(0.6, 0.7, 0.6) },
  )

  // === QR CODE ===
  try {
    const qrDataUrl = await QRCode.toDataURL(`${baseUrl}/player/${player.id}`, {
      width: 200, margin: 1,
    })
    const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64")
    const qrImage = await pdfDoc.embedPng(qrBytes)
    const qrSize = 52
    page.drawImage(qrImage, {
      x: WIDTH - qrSize - 14, y: 16,
      width: qrSize, height: qrSize,
    })
    page.drawText("Scannez pour vérifier", {
      x: WIDTH - qrSize - 22, y: 72,
      size: 5, font, color: rgb(0.55, 0.65, 0.55),
    })
  } catch {}

  // Footer
  page.drawText(`Émis le: ${license.issuedAt.toLocaleDateString("fr-FR")}`, {
    x: 22, y: 16, size: 6, font, color: rgb(0.55, 0.65, 0.55),
  })

  return await pdfDoc.save()
}
