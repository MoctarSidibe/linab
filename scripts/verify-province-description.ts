import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const province = await prisma.province.findFirstOrThrow({ orderBy: { gCode: "asc" } })
  await prisma.province.update({
    where: { id: province.id },
    data: { description: "Test description round-trip" },
  })
  const after = await prisma.province.findUniqueOrThrow({ where: { id: province.id } })
  console.log("write+read:", after.description)
  await prisma.province.update({
    where: { id: province.id },
    data: { description: null },
  })
  const cleared = await prisma.province.findUniqueOrThrow({ where: { id: province.id } })
  console.log("cleared:", cleared.description)
}

main().finally(() => prisma.$disconnect())
