import sharp from "sharp"
import fs from "fs/promises"

const SRC = "public/fegabo-logo.png"
const OUT = "public/fegabo-logo-transparent.png"

const { data, info } = await sharp(SRC)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true })

const out = Buffer.from(data)
for (let i = 0; i < out.length; i += 4) {
  const r = out[i]
  const g = out[i + 1]
  const b = out[i + 2]
  if (r > 235 && g > 235 && b > 235) {
    out[i + 3] = 0
  } else if (r > 210 && g > 210 && b > 210) {
    const lum = (r + g + b) / 3
    out[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (240 - lum) / 30)))
  }
}

await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } })
  .png()
  .toFile(OUT)

const meta = await sharp(OUT).metadata()
console.log(`OK ${meta.width}x${meta.height} -> ${OUT}`)
