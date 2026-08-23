import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const semiPro = await prisma.championnat.upsert({
    where: { name: "Championnat SEMI-PRO" },
    update: {},
    create: { name: "Championnat SEMI-PRO", gender: "HOMME" },
  })
  const elite = await prisma.championnat.upsert({
    where: { name: "Championnat ELITE FEMININ" },
    update: {},
    create: { name: "Championnat ELITE FEMININ", gender: "FEMME" },
  })
  console.log("seeded:", semiPro.name, `(${semiPro.gender})`, "|", elite.name, `(${elite.gender})`)
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
