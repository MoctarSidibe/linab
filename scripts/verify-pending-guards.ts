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

function patch(path: string, body: object) {
  return api(path, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
}

async function main() {
  const csrfRes = await api("/api/auth/csrf")
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string }
  await api("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken, email: "admin@linab.ga", password: "admin123", callbackUrl: BASE + "/dashboard", json: "true" }),
  })

  const province = await prisma.province.findFirstOrThrow({ where: { gCode: "G1" } })
  const clubA = await prisma.club.findFirstOrThrow({ where: { provinceId: province.id, code: { endsWith: "001" } } })
  const userA = await prisma.user.findFirstOrThrow({ where: { role: "province_admin" } })

  // Setup: title holders + one submitted dossier at clubA
  const throwaway = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      email: `pending-test-${Date.now()}@test.ga`,
      password: "x".repeat(60),
      name: "Test Pending",
      role: "club_admin",
      clubId: clubA.id,
    },
  })
  await prisma.province.update({ where: { id: province.id }, data: { presidentId: userA.id } })
  await prisma.club.update({ where: { id: clubA.id }, data: { presidentId: throwaway.id } })
  const player = await prisma.player.create({
    data: {
      id: crypto.randomUUID(),
      firstName: "Test",
      lastName: "Pending",
      dateOfBirth: new Date("2005-01-01"),
      status: "submitted",
      clubId: clubA.id,
    },
  })

  // 1. Club president removal blocked by submitted dossier
  let res = await patch(`/api/admin/clubs/${clubA.id}`, { presidentId: null })
  console.log("1. remove club president w/ pending:", res.status, res.status === 409 ? "(blocked)" : "!!! NOT BLOCKED")

  // 2. Re-assigning the SAME person stays allowed
  res = await patch(`/api/admin/clubs/${clubA.id}`, { presidentId: throwaway.id })
  console.log("2. re-assign same president:", res.status, res.status === 200 ? "(allowed)" : "!!! WRONGLY BLOCKED")

  // 3. League president change blocked (province has a submitted dossier in queue)
  res = await patch(`/api/admin/provinces/${province.id}`, { presidentId: null })
  console.log("3. remove league president w/ province queue:", res.status, res.status === 409 ? "(blocked)" : "!!! NOT BLOCKED")

  // 4. DELETE titled user with pending work -> names title AND count
  res = await api(`/api/admin/users/${throwaway.id}`, { method: "DELETE" })
  const b4 = (await res.json()) as { error?: string }
  console.log("4. delete titled user w/ pending:", res.status, `(${b4.error?.slice(0, 90)}...)`)

  // 5. Finish the dossier -> club unassign now works
  await prisma.player.update({ where: { id: player.id }, data: { status: "licensed" } })
  res = await patch(`/api/admin/clubs/${clubA.id}`, { presidentId: null })
  console.log("5. remove club president after licensed:", res.status, res.status === 200 ? "(works)" : "!!! STILL BLOCKED")

  // 6. Move dossier out of province queue -> league unassign now works
  const player2 = await prisma.player.create({
    data: {
      id: crypto.randomUUID(),
      firstName: "Test2", lastName: "Queue",
      dateOfBirth: new Date("2005-01-01"),
      status: "submitted",
      clubId: clubA.id,
    },
  })
  res = await patch(`/api/admin/provinces/${province.id}`, { presidentId: null })
  console.log("6. remove league president still queued:", res.status, res.status === 409 ? "(blocked)" : "!!! NOT BLOCKED")
  await prisma.player.update({ where: { id: player2.id }, data: { status: "province_approved" } })
  res = await patch(`/api/admin/provinces/${province.id}`, { presidentId: null })
  console.log("7. remove league president after approval:", res.status, res.status === 200 ? "(works)" : "!!! STILL BLOCKED")

  // Cleanup
  await prisma.player.deleteMany({ where: { id: { in: [player.id, player2.id] } } })
  await prisma.user.delete({ where: { id: throwaway.id } })
  console.log("8. cleanup done")
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
