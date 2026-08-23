import "dotenv/config"
import { prisma } from "../src/lib/prisma"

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
  // 0. Pick fixtures
  const province = await prisma.province.findFirstOrThrow({ where: { gCode: "G1" } })
  const club = await prisma.club.findFirstOrThrow({ where: { provinceId: province.id } })
  const userA = await prisma.user.findFirstOrThrow({ where: { role: "province_admin" } })
  const userB = await prisma.user.findFirstOrThrow({ where: { role: "club_admin", id: { not: userA.id } } })

  // 1. Login as admin_technique via NextAuth credentials flow
  const csrfRes = await api("/api/auth/csrf")
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string }
  const login = await api("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken, email: "admin@linab.ga", password: "admin123", callbackUrl: BASE + "/dashboard", json: "true" }),
  })
  console.log("1. login:", login.status, login.headers.get("location")?.includes("dashboard") ? "(redirected to dashboard)" : "")
  if (!cookieJar.some((c) => c.startsWith("authjs.session-token"))) throw new Error("no session cookie")

  // 2. ASSIGN league president over HTTP
  let res = await api(`/api/admin/provinces/${province.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: userA.id }),
  })
  console.log("2. assign league president:", res.status)

  // 3. UNASSIGN (explicit null) over HTTP
  res = await api(`/api/admin/provinces/${province.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: null }),
  })
  const provAfter = (await res.json()) as { presidentId: string | null }
  console.log("3. unassign league president:", res.status, "| presidentId now:", provAfter.presidentId)

  // 4. Club: assign president + coach, then clear both in one call
  res = await api(`/api/admin/clubs/${club.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: userB.id, coachId: userA.id }),
  })
  console.log("4. assign club president+coach:", res.status)
  res = await api(`/api/admin/clubs/${club.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ presidentId: null, coachId: null }),
  })
  const clubAfter = (await res.json()) as { presidentId: string | null; coachId: string | null }
  console.log("5. unassign both:", res.status, "| presidentId:", clubAfter.presidentId, "| coachId:", clubAfter.coachId)

  // 6. DB truth check
  const [pFinal, cFinal] = await Promise.all([
    prisma.province.findUniqueOrThrow({ where: { id: province.id } }),
    prisma.club.findUniqueOrThrow({ where: { id: club.id } }),
  ])
  console.log("6. DB clean:", pFinal.presidentId === null && cFinal.presidentId === null && cFinal.coachId === null ? "YES" : "NO")

  void userB
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
