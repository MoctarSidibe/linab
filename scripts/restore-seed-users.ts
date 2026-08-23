import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import crypto from "crypto"

async function main() {
  const pwd = await prisma.user.findFirstOrThrow({ where: { role: "club_admin" }, select: { password: true } })

  const club = await prisma.club.findFirstOrThrow({ where: { code: { endsWith: "002" }, province: { gCode: "G1" } } })
  const restored: string[] = []

  if (!(await prisma.user.findFirst({ where: { clubId: club.id } }))) {
    await prisma.user.create({
      data: {
        id: crypto.randomUUID(),
        email: `admin@${club.code.toLowerCase().replaceAll("_", ".")}.club.ga`,
        password: pwd.password,
        name: `Admin ${club.name}`,
        role: "club_admin",
        clubId: club.id,
      },
    })
    restored.push(`admin@${club.code.toLowerCase().replaceAll("_", ".")}.club.ga`)
  }

  if (!(await prisma.user.findFirst({ where: { role: "province_admin", provinceId: club.provinceId } }))) {
    await prisma.user.create({
      data: {
        id: crypto.randomUUID(),
        email: "admin@est.province.ga",
        password: pwd.password,
        name: "Admin Province de l'Estuaire",
        role: "province_admin",
        provinceId: club.provinceId!,
      },
    })
    restored.push("admin@est.province.ga")
  }

  console.log(restored.length ? "restored: " + restored.join(", ") : "nothing to restore")
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
