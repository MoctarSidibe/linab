import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import * as QRCode from "qrcode"
import fs from "fs/promises"
import path from "path"

const WIDTH = 600
const HEIGHT = 400

function hexToRgb(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255
  return rgb(r, g, b)
}

const GREEN = hexToRgb("#008000")
const YELLOW = hexToRgb("#FFD700")
const BLUE = hexToRgb("#0033CC")

async function embedImage(pdfDoc: PDFDocument, filePath: string) {
  try {
    const bytes = await fs.readFile(filePath)
    if (filePath.endsWith(".png")) return await pdfDoc.embedPng(bytes)
    return await pdfDoc.embedJpg(bytes)
  } catch {
    return null
  }
}

function drawGradient(page: any) {
  const bands = 80
  const bh = HEIGHT / bands
  for (let i = 0; i < bands; i++) {
    const t = i / bands
    let r: number, g: number, b: number
    if (t < 0.4) {
      const t2 = t / 0.4
      r = 0 + t2 * (1 - 0)
      g = 0.5 + t2 * (0.84 - 0.5)
      b = 0.05 + t2 * (0 - 0.05)
    } else if (t < 0.7) {
      const t2 = (t - 0.4) / 0.3
      r = 1 - t2 * (1 - 0)
      g = 0.84 - t2 * (0.84 - 0.4)
      b = 0 - t2 * (0 - 0.3)
    } else {
      const t2 = (t - 0.7) / 0.3
      r = 0 + t2 * (0.2 - 0)
      g = 0.4 + t2 * (0.6 - 0.4)
      b = 0.3 + t2 * (0.8 - 0.3)
    }
    page.drawRectangle({
      x: 0,
      y: HEIGHT - (i + 1) * bh,
      width: WIDTH,
      height: bh + 1,
      color: rgb(r, g, b),
    })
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

  drawGradient(page)

  const logoPath = path.join(process.cwd(), "public", "fegabo-logo.png")
  const logoImage = await embedImage(pdfDoc, logoPath)

  // Watermark logo at center (large, low opacity)
  if (logoImage) {
    const scale = 220 / Math.max(logoImage.width, logoImage.height)
    const lw = logoImage.width * scale
    const lh = logoImage.height * scale
    page.drawImage(logoImage, {
      x: (WIDTH - lw) / 2,
      y: (HEIGHT - lh) / 2,
      width: lw,
      height: lh,
      opacity: 0.12,
    })
  }

  // Big logo at top left
  if (logoImage) {
    const scale = 70 / Math.max(logoImage.width, logoImage.height)
    const lw = logoImage.width * scale
    const lh = logoImage.height * scale
    page.drawImage(logoImage, {
      x: 20,
      y: HEIGHT - lh - 15,
      width: lw,
      height: lh,
    })
  }

  // Card title
  page.drawText("LICENCE OFFICIELLE", {
    x: 100,
    y: HEIGHT - 30,
    size: 14,
    font: fontBold,
    color: rgb(1, 1, 1),
  })
  page.drawText("FAGABAB - LINAB", {
    x: 100,
    y: HEIGHT - 48,
    size: 10,
    font,
    color: rgb(0.9, 0.9, 0.9),
  })

  // Player photo (demi carte photo area)
  if (player.photoUrl) {
    const photoPath = path.join(process.cwd(), "public", player.photoUrl.replace(/^\//, ""))
    const photoImage = await embedImage(pdfDoc, photoPath)
    if (photoImage) {
      const pw = 110
      const ph = 140
      page.drawImage(photoImage, {
        x: 30,
        y: HEIGHT - 200,
        width: pw,
        height: ph,
      })
      // Photo border
      page.drawRectangle({
        x: 28,
        y: HEIGHT - 202,
        width: 114,
        height: 144,
        borderColor: rgb(1, 1, 1),
        borderWidth: 2,
      })
    }
  }

  // Photo placeholder area
  if (!player.photoUrl) {
    page.drawRectangle({
      x: 28,
      y: HEIGHT - 202,
      width: 114,
      height: 144,
      borderColor: rgb(1, 1, 1),
      borderWidth: 2,
    })
    page.drawText("PHOTO", {
      x: 50,
      y: HEIGHT - 130,
      size: 12,
      font,
      color: rgb(1, 1, 1),
    })
  }

  // Player data (right side)
  let dataY = HEIGHT - 75
  const dataX = 170
  const lineH = 20

  const dataFields = [
    { label: "NOM", value: player.lastName.toUpperCase() },
    { label: "PRENOM", value: player.firstName },
    { label: "IMMATRICULATION", value: player.immatriculation || "N/A" },
    { label: "DATE DE NAISSANCE", value: player.dateOfBirth.toLocaleDateString("fr-FR") },
    { label: "NATIONALITE", value: player.nationality },
    { label: "CATEGORIE", value: player.category || "N/A" },
    { label: "POSTE", value: player.position || "N/A" },
    { label: "CLUB", value: player.club.name },
  ]

  for (const field of dataFields) {
    page.drawRectangle({
      x: dataX - 5,
      y: dataY - 3,
      width: 400,
      height: 18,
      color: rgb(1, 1, 1),
      opacity: 0.15,
    })
    page.drawText(field.label, {
      x: dataX,
      y: dataY,
      size: 7,
      font,
      color: rgb(0.9, 0.9, 0.9),
    })
    page.drawText(field.value, {
      x: dataX + 120,
      y: dataY,
      size: 10,
      font: fontBold,
      color: rgb(1, 1, 1),
    })
    dataY -= lineH
  }

  // License info
  dataY -= 8
  page.drawText(`Licence N°: ${license.number}`, {
    x: dataX,
    y: dataY,
    size: 9,
    font: fontBold,
    color: rgb(1, 1, 1),
  })
  dataY -= 16
  page.drawText(`Valable du: ${license.issuedAt.toLocaleDateString("fr-FR")} au: ${license.expiresAt.toLocaleDateString("fr-FR")}`, {
    x: dataX,
    y: dataY,
    size: 8,
    font,
    color: rgb(0.9, 0.9, 0.9),
  })

  // QR Code
  try {
    const qrDataUrl = await QRCode.toDataURL(`${baseUrl}/player/${player.id}`, {
      width: 200,
      margin: 1,
    })
    const qrBytes = Buffer.from(qrDataUrl.split(",")[1], "base64")
    const qrImage = await pdfDoc.embedPng(qrBytes)
    const qrSize = 70
    page.drawImage(qrImage, {
      x: WIDTH - qrSize - 25,
      y: 25,
      width: qrSize,
      height: qrSize,
    })
    page.drawText("Scannez pour voir", {
      x: WIDTH - qrSize - 22,
      y: 18,
      size: 6,
      font,
      color: rgb(1, 1, 1),
    })
  } catch {
    // QR code failed, skip
  }

  // Footer
  page.drawText(`Emis le: ${license.issuedAt.toLocaleDateString("fr-FR")}`, {
    x: 30,
    y: 18,
    size: 7,
    font,
    color: rgb(0.8, 0.8, 0.8),
  })

  return await pdfDoc.save()
}
