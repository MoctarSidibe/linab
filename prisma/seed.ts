import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import bcrypt from "bcryptjs"
import crypto from "crypto"
import { Role } from "../src/generated/prisma/client"

async function seed() {
  console.log("🌱 Seeding database...")

  const password = await bcrypt.hash("admin123", 12)

  // Clean existing data
  await prisma.activityLog.deleteMany()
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

  const provinces = []
  for (const p of provincesData) {
    const province = await prisma.province.create({
      data: {
        name: p.name,
        code: p.code,
        gCode: p.gCode,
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
      const id = crypto.randomUUID()
      const club = await prisma.club.create({
        data: {
          id,
          name: `${shortName} Basket Club ${["Elite", "Espoirs"][i - 1]}`,
          code: `${province.gCode}-${province.code}-${String(i).padStart(3, "0")}`,
          dataKey: `${federation.id}|${ligue.id}|${province.id}|${id}`,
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
    { email: "admin@linab.ga", name: "Administrateur Technique", role: "admin_technique", ligueId: ligue.id, password },
    { email: "sg@linab.ga", name: "Secrétaire Général LINAB", role: "secretaire_general", ligueId: ligue.id, password },
    { email: "president@linab.ga", name: "Président de la LINAB", role: "president_linab", ligueId: ligue.id, password },
    { email: "tresorier@linab.ga", name: "Trésorier LINAB", role: "treasurer", ligueId: ligue.id, password },
    { email: "vp@linab.ga", name: "Vice-Président LINAB", role: "vice_president", ligueId: ligue.id, password },
    { email: "sg-adjoint@linab.ga", name: "Secrétaire Général Adjoint", role: "secretaire_general_adjoint", ligueId: ligue.id, password },
    { email: "tresorier-adjoint@linab.ga", name: "Trésorier Adjoint", role: "treasurer_adjoint", ligueId: ligue.id, password },
    { email: "communication@linab.ga", name: "Communication LINAB", role: "communication", ligueId: ligue.id, password },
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
  console.log("  Admin Technique:         admin@linab.ga")
  console.log("  Secrétaire Général:      sg@linab.ga")
  console.log("  Président LINAB:         president@linab.ga")
  console.log("  Trésorier:               tresorier@linab.ga")
  console.log("  Vice-Président:          vp@linab.ga")
  console.log("  SG Adjoint:              sg-adjoint@linab.ga")
  console.log("  Trésorier Adjoint:       tresorier-adjoint@linab.ga")
  console.log("  Communication:           communication@linab.ga")
  console.log(`  Province (EST):          admin@est.province.ga`)
  console.log(`  Club (G1-EST-001):       admin@g1-est-001.club.ga`)
}

seed()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
