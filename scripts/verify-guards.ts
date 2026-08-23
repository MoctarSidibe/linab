import "dotenv/config"
import { prisma } from "../src/lib/prisma"

async function main() {
  const clubs = await prisma.club.findMany({
    include: { _count: { select: { users: true, players: true } } },
  })
  const blockedClubs = clubs.filter((c) => c._count.users > 0 || c._count.players > 0)
  console.log(`Clubs total=${clubs.length} — deletion would be BLOCKED for ${blockedClubs.length}`)

  const provinces = await prisma.province.findMany({
    include: { _count: { select: { clubs: true, users: true } } },
  })
  const blockedProvinces = provinces.filter((p) => p._count.clubs > 0 || p._count.users > 0)
  console.log(`Provinces total=${provinces.length} — deletion would be BLOCKED for ${blockedProvinces.length}`)

  const upperEmails = await prisma.user.findMany({
    where: { email: { not: { equals: prisma.user.fields.email } } },
  })
  void upperEmails
  const allUsers = await prisma.user.findMany({ select: { email: true } })
  const nonLower = allUsers.filter((u) => u.email !== u.email.toLowerCase())
  console.log(`Users with non-lowercase emails (would fail login): ${nonLower.length}`)
  nonLower.forEach((u) => console.log("  -", u.email))

  const gCodes = await prisma.province.findMany({
    where: { gCode: { not: null } },
    select: { gCode: true, name: true },
  })
  const seen = new Set<string>()
  const dups: string[] = []
  for (const p of gCodes) {
    if (p.gCode && seen.has(p.gCode)) dups.push(p.gCode)
    if (p.gCode) seen.add(p.gCode)
  }
  console.log(`Duplicate G-codes among provinces: ${dups.length ? dups.join(",") : "none"}`)
}

main().finally(() => prisma.$disconnect())
