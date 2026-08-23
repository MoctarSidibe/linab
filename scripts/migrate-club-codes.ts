import "dotenv/config"
import { prisma } from "../src/lib/prisma"

// One-off migration: rewrites every club code to {gCode}-{provinceCode}-{NNN}
// (e.g. G1-EST-001) and fixes dataKey to end with the club id.
// Run with: npx tsx scripts/migrate-club-codes.ts

async function migrate() {
  const provinces = await prisma.province.findMany({
    include: { ligue: true, clubs: { orderBy: { code: "asc" } } },
  })

  let changed = 0

  for (const province of provinces) {
    const prefix = `${province.gCode || province.code}-${province.code}`

    // Phase 1: park all codes on unique temp values so renumbering never collides
    for (const club of province.clubs) {
      if (club.code !== `MIGR-${club.id}`) {
        await prisma.club.update({ where: { id: club.id }, data: { code: `MIGR-${club.id}` } })
      }
    }

    // Phase 2: assign final sequential codes
    for (let i = 0; i < province.clubs.length; i++) {
      const club = province.clubs[i]
      const code = `${prefix}-${String(i + 1).padStart(3, "0")}`
      const dataKey = `${province.ligue.federationId}|${province.ligueId}|${province.id}|${club.id}`
      if (club.code !== code || club.dataKey !== dataKey) {
        await prisma.club.update({ where: { id: club.id }, data: { code, dataKey } })
        console.log(`  ${province.code}: ${club.name}: ${club.code} -> ${code}`)
        changed++
      }
    }
  }

  console.log(changed === 0 ? "\n✅ All club codes already up to date" : `\n✅ ${changed} club(s) mis à jour`)
}

migrate()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
