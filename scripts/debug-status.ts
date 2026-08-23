import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import crypto from "crypto"

const BASE = "http://localhost:3000"
const jar: string[] = []

async function api(path: string, init?: RequestInit) {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { ...(init?.headers ?? {}), Cookie: jar.join("; ") },
    redirect: "manual",
  })
  for (const sc of res.headers.getSetCookie?.() ?? []) {
    const [pair] = sc.split(";")
    const name = pair.split("=")[0]
    const idx = jar.findIndex((c) => c.startsWith(name + "="))
    if (idx >= 0) jar[idx] = pair; else jar.push(pair)
  }
  return res
}

async function main() {
  const clubAdmin = await prisma.user.findFirstOrThrow({ where: { role: "club_admin", club: { province: { gCode: "G1" } } } })
  console.log("using:", clubAdmin.email)

  const csrfRes = await api("/api/auth/csrf")
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string }
  await api("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken, email: clubAdmin.email, password: "admin123", callbackUrl: BASE + "/dashboard", json: "true" }),
  })

  // Create directly in DB to isolate the PATCH behavior
  const club = await prisma.club.findFirstOrThrow({ where: { id: clubAdmin.clubId! } })
  const player = await prisma.player.create({
    data: {
      id: crypto.randomUUID(),
      firstName: "Debug", lastName: "Status",
      dateOfBirth: new Date("2003-01-01"),
      status: "draft",
      clubId: club.id,
    },
  })
  console.log("created in DB:", player.id, "status:", player.status)

  const res = await api(`/api/players/${player.id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "submitted" }),
  })
  const text = await res.text()
  console.log("PATCH status:", res.status)
  console.log("body:", text.slice(0, 500))

  // Cleanup
  await prisma.player.delete({ where: { id: player.id } })
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
