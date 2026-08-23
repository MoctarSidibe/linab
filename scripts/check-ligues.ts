import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const ligues = await prisma.ligue.findMany({ select: { id: true, name: true, federationId: true } })
  console.log("ligues:", JSON.stringify(ligues))
  const feds = await prisma.federation.findMany({ select: { id: true, name: true } })
  console.log("federations:", JSON.stringify(feds))
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
