import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const before = {
    licenses: await prisma.license.count(),
    players: await prisma.player.count(),
    clubs: await prisma.club.count(),
    provinces: await prisma.province.count(),
    provinceAdmins: await prisma.user.count({ where: { role: "province_admin" } }),
  }
  console.log("BEFORE:", JSON.stringify(before))

  // 1. Licenses belong to players — go first
  const lic = await prisma.license.deleteMany({})
  console.log("1. licenses deleted:", lic.count)

  // 2. Dossiers
  const ply = await prisma.player.deleteMany({})
  console.log("2. dossiers (players) deleted:", ply.count)

  // 3. Detach every surviving user from clubs/provinces (club_admins stay, detached)
  const det = await prisma.user.updateMany({
    where: { OR: [{ clubId: { not: null } }, { provinceId: { not: null } }] },
    data: { clubId: null, provinceId: null },
  })
  console.log("3. users detached from club/province:", det.count)

  // 4. Provincial-level accounts wiped
  const pa = await prisma.user.deleteMany({ where: { role: "province_admin" } })
  console.log("4. province_admin users deleted:", pa.count)

  // 5. Clubs then leagues provinciales
  const clb = await prisma.club.deleteMany({})
  console.log("5. clubs deleted:", clb.count)
  const prv = await prisma.province.deleteMany({})
  console.log("6. leagues provinciales deleted:", prv.count)

  const remaining = await prisma.user.groupBy({ by: ["role"], _count: true, orderBy: { role: "asc" } })
  console.log("\nREMAINING USERS:")
  for (const r of remaining) console.log(`   ${r.role}: ${r._count}`)
  console.log("clubs:", await prisma.club.count(), "| provinces:", await prisma.province.count(), "| players:", await prisma.player.count())
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
