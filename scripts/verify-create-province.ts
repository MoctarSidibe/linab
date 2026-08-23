import "dotenv/config"
import { prisma } from "../src/lib/prisma"

const BASE = "http://localhost:3000"
const jar: string[] = []

async function api(path: string, init?: RequestInit): Promise<Response> {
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
  const admin = await prisma.user.findFirstOrThrow({ where: { role: "admin_technique" } })
  const csrfRes = await api("/api/auth/csrf")
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string }
  await api("/api/auth/callback/credentials", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ csrfToken, email: admin.email, password: "admin123", callbackUrl: BASE + "/dashboard", json: "true" }),
  })

  const ligue = await prisma.ligue.findFirstOrThrow()

  // 1. Missing ligueId -> specific message
  let res = await api("/api/admin/provinces", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Test Sans Ligue" }),
  })
  console.log("1. no ligue:", res.status, (await res.json() as { error?: string }).error)

  // 2. Create WITHOUT code -> auto-generated from name
  res = await api("/api/admin/provinces", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Province de la Nyanga", gCode: "G5", ligueId: ligue.id }),
  })
  const created = await res.json() as { id: string; code: string; name: string }
  console.log("2. create w/o code:", res.status, "-> auto code:", created.code)

  // 3. Same name again -> unique suffix
  res = await api("/api/admin/provinces", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Province de la Nyanga", ligueId: ligue.id }),
  })
  const dup = await res.json() as { id: string; code: string }
  console.log("3. duplicate name:", res.status, "-> code:", dup.code)

  // Cleanup both test provinces
  await prisma.province.deleteMany({ where: { id: { in: [created.id, dup.id].filter(Boolean) } } })
  console.log("4. cleanup done — provinces left:", await prisma.province.count())
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
