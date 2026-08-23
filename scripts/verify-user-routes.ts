import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import { resolveEntityLinks } from "../src/lib/user-assignment"

async function main() {
  const email = "test-audit@linab.ga"
  await prisma.user.deleteMany({ where: { email } })

  const club = await prisma.club.findFirst({ include: { province: true } })
  if (!club?.province) throw new Error("No club with province in DB")
  const province = club.province

  // 1. Create like POST does
  const user = await prisma.user.create({
    data: { email, name: "Audit Test", role: "club_admin", password: "x", clubId: club.id },
  })
  console.log("1. created:", user.role, "clubId set:", user.clubId === club.id)

  // 2. Role switch club_admin -> province_admin must clear clubId and set provinceId
  const a1 = await resolveEntityLinks("province_admin", province.id)
  if (!a1.ok) throw new Error(a1.error)
  const u2 = await prisma.user.update({ where: { id: user.id }, data: { role: "province_admin", ...a1.links } })
  console.log("2. after role switch: clubId=", u2.clubId, "provinceId=", u2.provinceId === province.id)

  // 3. Invalid role rejected
  const a2 = await resolveEntityLinks("hacker_role")
  console.log("3. invalid role rejected:", !a2.ok, a2.ok ? "" : `(${a2.error})`)

  // 4. Nonexistent entity rejected
  const a3 = await resolveEntityLinks("club_admin", "nonexistent-id-123")
  console.log("4. bad entityId rejected:", !a3.ok, a3.ok ? "" : `(${a3.error})`)

  // 5. Ligue role without entity is allowed (links all null)
  const a4 = await resolveEntityLinks("treasurer")
  console.log("5. treasurer no-entity ok:", a4.ok && a4.links.clubId === null && a4.links.provinceId === null)

  // 6. Delete — no FK constraints point to User
  await prisma.user.delete({ where: { id: user.id } })
  const gone = await prisma.user.findUnique({ where: { email } })
  console.log("6. deleted, still exists:", gone !== null)
}

main()
  .catch((e) => { console.error("FAILED:", e); process.exitCode = 1 })
  .finally(() => prisma.$disconnect())
