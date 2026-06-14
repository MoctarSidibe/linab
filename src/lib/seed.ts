import { prisma } from "./prisma"
import bcrypt from "bcryptjs"
import { Role } from "@/generated/prisma/client"

type SeedUser = {
  email: string
  name: string
  role: Role
  federationId?: string
  ligueId?: string
  provinceId?: string
  clubId?: string
}

export async function seed() {
  const password = await bcrypt.hash("admin123", 12)

  const federation = await prisma.federation.upsert({
    where: { code: "FAGABAB" },
    update: {},
    create: { name: "Fédération Gabonaise de Basket-Ball", code: "FAGABAB" },
  })

  const ligue = await prisma.ligue.upsert({
    where: { code: "LINAB" },
    update: {},
    create: {
      name: "Ligue Nationale de Basketball du Gabon",
      code: "LINAB",
      dataKey: `${federation.id}|LINAB`,
      federationId: federation.id,
    },
  })

  const provincesData = [
    { name: "Province de l'Estuaire", code: "EST" },
    { name: "Province du Haut-Ogooué", code: "HAU" },
    { name: "Province de la Ngounié", code: "NGO" },
    { name: "Province de la Nyanga", code: "NYA" },
    { name: "Province de l'Ogooué-Ivindo", code: "OGI" },
    { name: "Province de l'Ogooué-Lolo", code: "OGL" },
    { name: "Province de l'Ogooué-Maritime", code: "OGM" },
    { name: "Province du Woleu-Ntem", code: "WOL" },
    { name: "Province du Moyen-Ogooué", code: "MOY" },
  ]

  for (const p of provincesData) {
    const province = await prisma.province.upsert({
      where: { code: p.code },
      update: {},
      create: {
        name: p.name,
        code: p.code,
        dataKey: `${federation.id}|${ligue.id}|${p.code}`,
        ligueId: ligue.id,
      },
    })

    await prisma.club.upsert({
      where: { code: `${p.code}_001` },
      update: {},
      create: {
        name: `${p.name.split("de ")[1] || p.name} Basket Club`,
        code: `${p.code}_001`,
        dataKey: `${federation.id}|${ligue.id}|${province.id}|${p.code}_001`,
        provinceId: province.id,
      },
    })
  }

  const users: SeedUser[] = [
    { email: "admin@fagabab.ga", name: "Admin FAGABAB", role: "federation_admin", federationId: federation.id },
    { email: "admin@linab.ga", name: "Admin LINAB", role: "linab_admin", ligueId: ligue.id },
    { email: "admin@super.ga", name: "Super Admin", role: "super_admin" },
  ]

  const provinces = await prisma.province.findMany()
  for (const p of provinces) {
    const code = p.code.toLowerCase()
    users.push({ email: `admin@${code}.province.ga`, name: `Admin ${p.name}`, role: "province_admin" as Role, provinceId: p.id })
  }

  const clubs = await prisma.club.findMany()
  for (const c of clubs) {
    const code = c.code.toLowerCase()
    users.push({ email: `admin@${code.replace(/_/g, '.')}.club.ga`, name: `Admin ${c.name}`, role: "club_admin" as Role, clubId: c.id })
  }

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, password },
    })
  }

  console.log("✅ Seed completed successfully")
  console.log("📧 All users password: admin123")
}
