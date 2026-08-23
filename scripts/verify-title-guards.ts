import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import crypto from "crypto"

const BASE = "http://localhost:3000"
let cookieJar: string[] = []

function extractCookies(res: Response) {
  const setCookies = res.headers.getSetCookie?.() ?? []
  for (const sc of setCookies) {
    const [pair] = sc.split(";")
    const name = pair.split("=")[0]
    cookieJar = cookieJar.filter((c) => !c.startsWith(name + "="))
    cookieJar.push(pair)
  }
}

async function api(path: string, init?: RequestInit) {
  const res = await fetch(BASE + path, {
    ...init,
    headers: { ...(init?.headers ?? {}), Cookie: cookieJar.join("; ") },
    redirect: "manual",
  })
  extractCookies(res)
  return res
}

async function main() {
  // Login as admin_technique
  const csrfRes = await api("/api/auth/csrf")
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string }
  await api("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken, email: "admin@linab.ga", password: "admin123", callbackUrl: BASE + "/dashboard", json: "true" }),
  })

  const province = await prisma.province.findFirstOrThrow({ where: { gCode: "G1" } })
  const [clubA, clubB] = await prisma.club.findMany({ where: { provinceId: province.id }, orderBy: { code: "asc" } })
  const otherProvince = await prisma.province.findFirstOrThrow({ where: { gCode: "G2" } })
  const userA = await prisma.user.findFirstOrThrow({ where: { role: "province_admin" } })
  const userB = await prisma.user.findFirstOrThrow({ where: { role: "club_admin", id: { not: userA.id } } })

  // 1. Double-assign same league president -> 409
  let res = await api(`/api/admin/provinces/${province.id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: userA.id }),
  })
  console.log("1. assign A to G1:", res.status)
  res = await api(`/api/admin/provinces/${otherProvince.id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: userA.id }),
  })
  console.log("2. assign same A to G2:", res.status, res.status === 409 ? "(409 blocked)" : "!!! NOT BLOCKED")

  // 3. Same club president twice -> 409
  res = await api(`/api/admin/clubs/${clubA.id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: userB.id }),
  })
  console.log("3. assign B president of clubA:", res.status)
  res = await api(`/api/admin/clubs/${clubB.id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: userB.id }),
  })
  console.log("4. assign same B president of clubB:", res.status, res.status === 409 ? "(409 blocked)" : "!!! NOT BLOCKED")

  // 5. Same coach twice -> 409
  res = await api(`/api/admin/clubs/${clubA.id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ coachId: userA.id }),
  })
  console.log("5. assign A coach of clubA:", res.status)
  res = await api(`/api/admin/clubs/${clubB.id}`, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ coachId: userA.id }),
  })
  console.log("6. assign same A coach of clubB:", res.status, res.status === 409 ? "(409 blocked)" : "!!! NOT BLOCKED")

  // 7. DELETE a titled user -> 409 with clear message
  const throwaway = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      email: `throwaway-${Date.now()}@test.ga`,
      password: "x".repeat(60),
      name: "Titre Test",
      role: "club_admin",
      clubId: clubB.id,
    },
  })
  await prisma.club.update({ where: { id: clubA.id }, data: { coachId: throwaway.id } })
  res = await api(`/api/admin/users/${throwaway.id}`, { method: "DELETE" })
  const body7 = (await res.json()) as { error?: string }
  console.log("7. delete titled user:", res.status, res.status === 409 ? `(409: ${body7.error?.slice(0, 80)}...)` : "!!! NOT BLOCKED")

  // 8. Revoke title then delete -> succeeds
  await prisma.club.update({ where: { id: clubA.id }, data: { coachId: null } })
  res = await api(`/api/admin/users/${throwaway.id}`, { method: "DELETE" })
  console.log("8. delete after revoking title:", res.status)

  // Cleanup: clear all titles set during test
  await prisma.province.update({ where: { id: province.id }, data: { presidentId: null } })
  await prisma.club.update({ where: { id: clubA.id }, data: { presidentId: null, coachId: null } })
  console.log("9. cleanup done")
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
