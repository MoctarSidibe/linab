import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import { findClubMatch } from "../src/lib/team-match"

async function main() {
  const clubs = await prisma.club.findMany({ select: { id: true, name: true, championnatId: true } })
  const matches = await prisma.match.findMany({
    where: { OR: [{ clubAId: null }, { clubBId: null }] },
    select: { id: true, numero: true, championnatId: true, equipeA: true, equipeB: true, clubAId: true, clubBId: true },
  })

  let linkedA = 0
  let linkedB = 0
  const skipped: string[] = []

  for (const m of matches) {
    const champClubs = clubs.filter((c) => c.championnatId === m.championnatId)
    const data: { clubAId?: string; clubBId?: string } = {}

    if (!m.clubAId && m.equipeA !== m.equipeB) {
      const hit = findClubMatch(m.equipeA, champClubs.map((c) => c.name))
      const club = hit && champClubs.find((c) => c.name === hit)
      if (club) {
        data.clubAId = club.id
        linkedA++
        console.log(`A «${m.equipeA}» → ${club.name}`)
      } else {
        skipped.push(`#${m.numero ?? "?"} A «${m.equipeA}»`)
      }
    }
    if (!m.clubBId && m.equipeA !== m.equipeB) {
      const hit = findClubMatch(m.equipeB, champClubs.map((c) => c.name))
      const club = hit && champClubs.find((c) => c.name === hit)
      if (club) {
        data.clubBId = club.id
        linkedB++
        console.log(`B «${m.equipeB}» → ${club.name}`)
      } else {
        skipped.push(`#${m.numero ?? "?"} B «${m.equipeB}»`)
      }
    }

    if (Object.keys(data).length > 0) {
      await prisma.match.update({ where: { id: m.id }, data })
    }
  }

  console.log(`\nLinked ${linkedA} A-sides and ${linkedB} B-sides.`)
  if (skipped.length > 0) {
    console.log(`Skipped (placeholders or no confident match):`)
    for (const s of skipped) console.log(`  ${s}`)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
