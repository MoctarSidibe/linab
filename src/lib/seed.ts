import { prisma } from "./prisma"
import bcrypt from "bcryptjs"
import crypto from "crypto"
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
    { name: "Province de l'Estuaire", code: "EST", gCode: "G1" },
    { name: "Province du Haut-Ogooué", code: "HAU", gCode: "G2" },
    { name: "Province de la Ngounié", code: "NGO", gCode: "G4" },
    { name: "Province de la Nyanga", code: "NYA", gCode: "G5" },
    { name: "Province de l'Ogooué-Ivindo", code: "OGI", gCode: "G6" },
    { name: "Province de l'Ogooué-Lolo", code: "OGL", gCode: "G7" },
    { name: "Province de l'Ogooué-Maritime", code: "OGM", gCode: "G8" },
    { name: "Province du Woleu-Ntem", code: "WOL", gCode: "G9" },
    { name: "Province du Moyen-Ogooué", code: "MOY", gCode: "G3" },
  ]

  for (const p of provincesData) {
    const province = await prisma.province.upsert({
      where: { code: p.code },
      update: { gCode: p.gCode },
      create: {
        name: p.name,
        code: p.code,
        gCode: p.gCode,
        dataKey: `${federation.id}|${ligue.id}|${p.code}`,
        ligueId: ligue.id,
      },
    })

    await prisma.club.upsert({
      where: { code: `${p.gCode}-${p.code}-001` },
      update: {},
      create: {
        name: `${p.name.split("de ")[1] || p.name} Basket Club`,
        code: `${p.gCode}-${p.code}-001`,
        dataKey: `${federation.id}|${ligue.id}|${province.id}|${crypto.randomUUID()}`,
        provinceId: province.id,
      },
    })
  }

  const users: SeedUser[] = [
    { email: "admin@linab.ga", name: "Administrateur Technique", role: "admin_technique", ligueId: ligue.id },
    { email: "sg@linab.ga", name: "Secrétaire Général LINAB", role: "secretaire_general", ligueId: ligue.id },
    { email: "president@linab.ga", name: "Président de la LINAB", role: "president_linab", ligueId: ligue.id },
    { email: "tresorier@linab.ga", name: "Trésorier LINAB", role: "treasurer", ligueId: ligue.id },
    { email: "vp@linab.ga", name: "Vice-Président LINAB", role: "vice_president", ligueId: ligue.id },
    { email: "sg-adjoint@linab.ga", name: "Secrétaire Général Adjoint", role: "secretaire_general_adjoint", ligueId: ligue.id },
    { email: "tresorier-adjoint@linab.ga", name: "Trésorier Adjoint", role: "treasurer_adjoint", ligueId: ligue.id },
    { email: "communication@linab.ga", name: "Communication LINAB", role: "communication", ligueId: ligue.id },
  ]

  const provinces = await prisma.province.findMany()
  for (const p of provinces) {
    const code = p.code.toLowerCase()
    users.push({ email: `admin@${code}.province.ga`, name: `Admin ${p.name}`, role: "province_admin" as Role, provinceId: p.id })
    users.push({ email: `tresorier@${code}.province.ga`, name: `Trésorier ${p.name}`, role: "treasurer" as Role, provinceId: p.id })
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
