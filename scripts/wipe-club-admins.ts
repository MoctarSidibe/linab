import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const count = await prisma.user.count({ where: { role: "club_admin" } })
  console.log(`Found ${count} club_admin user(s)`)

  if (count === 0) {
    console.log("Nothing to delete.")
    return
  }

  // Safety check: refuse if any still attached to a club
  const attached = await prisma.user.count({ where: { role: "club_admin", clubId: { not: null } } })
  if (attached > 0) {
    console.log(`ABORT: ${attached} club_admin user(s) are still attached to a club.`)
    return
  }

  const res = await prisma.user.deleteMany({ where: { role: "club_admin" } })
  console.log(`Deleted ${res.count} club_admin user(s).`)

  const remaining = await prisma.user.groupBy({ by: ["role"], _count: true })
  console.log("Remaining users by role:", JSON.stringify(remaining))
}

main().finally(() => prisma.$disconnect())
