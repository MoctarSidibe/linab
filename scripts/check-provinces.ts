import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const provinces = await prisma.province.findMany({ orderBy: { gCode: "asc" } })
  for (const p of provinces) {
    console.log(JSON.stringify({ name: p.name, code: p.code, gCode: p.gCode }))
  }
}

main().finally(() => prisma.$disconnect())
