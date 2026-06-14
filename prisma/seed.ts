import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import bcrypt from "bcryptjs"
import { Role } from "../src/generated/prisma/client"

async function seed() {
  console.log("🌱 Seeding database...")

  const password = await bcrypt.hash("admin123", 12)

  // Clean existing data
  await prisma.license.deleteMany()
  await prisma.player.deleteMany()
  await prisma.user.deleteMany()
  await prisma.club.deleteMany()
  await prisma.province.deleteMany()
  await prisma.ligue.deleteMany()
  await prisma.federation.deleteMany()

  // 1. Create Federation (FAGABAB)
  const federation = await prisma.federation.create({
    data: { name: "Fédération Gabonaise de Basket-Ball", code: "FAGABAB" },
  })
  console.log(`✅ Fédération: ${federation.name}`)

  // 2. Create LINAB
  const ligue = await prisma.ligue.create({
    data: {
      name: "Ligue Nationale de Basketball du Gabon",
      code: "LINAB",
      dataKey: `${federation.id}|LINAB`,
      federationId: federation.id,
    },
  })
  console.log(`✅ Ligue: ${ligue.name}`)

  // 3. Create 9 Provinces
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

  const provinces = []
  for (const p of provincesData) {
    const province = await prisma.province.create({
      data: {
        name: p.name,
        code: p.code,
        dataKey: `${federation.id}|${ligue.id}|${p.code}`,
        ligueId: ligue.id,
      },
    })
    provinces.push(province)
    console.log(`  ✅ Province: ${province.name}`)
  }

  // 4. Create 2 clubs per province
  const clubs = []
  for (const province of provinces) {
    const shortName = province.name.split("de l")[1]?.trim() || province.name.split("de la ")[1]?.trim() || province.name.split("du ")[1]?.trim() || province.name
    for (let i = 1; i <= 2; i++) {
      const club = await prisma.club.create({
        data: {
          name: `${shortName} Basket Club ${["Elite", "Espoirs"][i - 1]}`,
          code: `${province.code}_00${i}`,
          dataKey: `${federation.id}|${ligue.id}|${province.id}|${province.code}_00${i}`,
          provinceId: province.id,
        },
      })
      clubs.push(club)
    }
  }
  console.log(`✅ ${clubs.length} clubs créés`)

  // 5. Create admin users
  const allUsers: {
    email: string
    name: string
    role: Role
    federationId?: string
    ligueId?: string
    provinceId?: string
    clubId?: string
    password: string
  }[] = [
    { email: "admin@super.ga", name: "Super Admin", role: "super_admin", password },
    { email: "admin@fagabab.ga", name: "Admin FAGABAB", role: "federation_admin", federationId: federation.id, password },
    { email: "admin@linab.ga", name: "Admin LINAB", role: "linab_admin", ligueId: ligue.id, password },
  ]

  for (const p of provinces) {
    const code = p.code.toLowerCase()
    allUsers.push({
      email: `admin@${code}.province.ga`,
      name: `Admin ${p.name}`,
      role: "province_admin" as Role,
      provinceId: p.id,
      password,
    })
  }

  for (const c of clubs) {
    const code = c.code.toLowerCase()
    allUsers.push({
      email: `admin@${code.replace(/_/g, '.')}.club.ga`,
      name: `Admin ${c.name}`,
      role: "club_admin" as Role,
      clubId: c.id,
      password,
    })
  }

  for (const u of allUsers) {
    await prisma.user.create({ data: { ...u, password } })
  }
  console.log(`✅ ${allUsers.length} utilisateurs créés (mot de passe: admin123)`)

  console.log("\n🎉 Seed terminé avec succès!")
  console.log("📧 Tous les mots de passe: admin123")
  console.log("\nComptes principaux :")
  console.log("  Super Admin:     admin@super.ga")
  console.log("  FAGABAB:         admin@fagabab.ga")
  console.log("  LINAB:           admin@linab.ga")
  console.log(`  Province (EST):  admin@est.province.ga`)
  console.log(`  Club (EST_001):  admin@est.001.club.ga`)
}

seed()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
