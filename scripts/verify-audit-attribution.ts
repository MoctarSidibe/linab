import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import crypto from "crypto"

const BASE = "http://localhost:3000"

function makeClient() {
  const jar: string[] = []
  return async function api(path: string, init?: RequestInit) {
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
}

async function login(api: ReturnType<typeof makeClient>, email: string) {
  const csrfRes = await api("/api/auth/csrf")
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string }
  await api("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken, email, password: "admin123", callbackUrl: BASE + "/dashboard", json: "true" }),
  })
}

async function main() {
  const club = await prisma.club.findFirstOrThrow({ where: { code: { endsWith: "002" }, province: { gCode: "G1" } } })
  const pwd = await prisma.user.findFirstOrThrow({ where: { role: "club_admin" }, select: { password: true } })

  // Self-contained fixtures: throwaway actors so seed data is never consumed
  const clubAdmin = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      email: `audit-club-${Date.now()}@test.ga`,
      password: pwd.password,
      name: "Admin Club Audit",
      role: "club_admin",
      clubId: club.id,
    },
  })
  const provinceAdmin = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      email: `audit-prov-${Date.now()}@test.ga`,
      password: pwd.password,
      name: "Admin Province Audit",
      role: "province_admin",
      provinceId: club.provinceId,
    },
  })

  // 1. Club admin creates + submits a dossier
  const clubApi = makeClient()
  await login(clubApi, clubAdmin.email)
  const createRes = await clubApi("/api/players", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName: "Audit", lastName: "Test", dateOfBirth: "2004-05-05" }),
  })
  const player = (await createRes.json()) as { id: string }
  console.log("1. create dossier:", createRes.status)

  const submitRes = await clubApi(`/api/players/${player.id}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "submitted" }),
  })
  console.log("2. submit dossier:", submitRes.status)

  // 2. Province admin approves
  const provApi = makeClient()
  await login(provApi, provinceAdmin.email)
  const sendRes = await provApi(`/api/players/${player.id}/send-to-linab`, { method: "POST" })
  console.log("3. province approval:", sendRes.status)

  let p = await prisma.player.findUniqueOrThrow({ where: { id: player.id } })
  console.log("4. stamps:",
    "\n   createdByName:", p.createdByName,
    "\n   submittedByName:", p.submittedByName,
    "\n   provinceApprovedByName:", p.provinceApprovedByName)

  // 3. THE CRITICAL TEST: delete BOTH acting users entirely
  await prisma.user.delete({ where: { id: clubAdmin.id } })
  await prisma.user.delete({ where: { id: provinceAdmin.id } })
  p = await prisma.player.findUniqueOrThrow({ where: { id: player.id } })
  const intact = p.createdByName && p.submittedByName && p.provinceApprovedByName &&
    p.createdById && p.submittedById && p.provinceApprovedById
  console.log("5. after DELETING both users, dossier still records:")
  console.log("   ", p.createdByName, "/", p.submittedByName, "/", p.provinceApprovedByName)
  console.log("6. audit trail intact:", intact ? "YES" : "NO !!!")

  // Cleanup
  await prisma.player.delete({ where: { id: player.id } })
  console.log("7. cleanup done")
  void crypto
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
