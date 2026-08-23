import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const user = await prisma.user.findFirstOrThrow({ where: { role: "province_admin" } })
  const province = await prisma.province.findFirstOrThrow({ orderBy: { gCode: "asc" } })
  const club = await prisma.club.findFirstOrThrow({ include: { province: true }, where: { provinceId: province.id } })

  // 1. Assign league president
  await prisma.province.update({ where: { id: province.id }, data: { presidentId: user.id } })
  const p1 = await prisma.province.findUniqueOrThrow({ where: { id: province.id }, include: { president: true } })
  console.log("1. league president:", p1.president?.name)

  // 2. Same user cannot preside a second league (unique constraint)
  let blocked = false
  try {
    const other = await prisma.province.findFirstOrThrow({ where: { id: { not: province.id } } })
    await prisma.province.update({ where: { id: other.id }, data: { presidentId: user.id } })
    await prisma.province.update({ where: { id: other.id }, data: { presidentId: null } })
  } catch {
    blocked = true
  }
  console.log("2. second presidency blocked by unique constraint:", blocked)

  // 3. Assign club president + coach (different users)
  const coach = await prisma.user.findFirstOrThrow({
    where: { role: "club_admin", id: { not: user.id }, clubId: { not: null } },
  })
  await prisma.club.update({ where: { id: club.id }, data: { presidentId: user.id, coachId: coach.id } })
  const c1 = await prisma.club.findUniqueOrThrow({ where: { id: club.id }, include: { president: true, coach: true } })
  console.log("3. club president:", c1.president?.name, "| coach:", c1.coach?.name)

  // 4. Clear everything
  await prisma.club.update({ where: { id: club.id }, data: { presidentId: null, coachId: null } })
  await prisma.province.update({ where: { id: province.id }, data: { presidentId: null } })
  const p2 = await prisma.province.findUniqueOrThrow({ where: { id: province.id } })
  console.log("4. cleared:", p2.presidentId === null)
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
