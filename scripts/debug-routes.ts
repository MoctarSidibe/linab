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

function tag(res: Response) {
  const ct = res.headers.get("content-type") || ""
  return `${res.status} ${ct.includes("json") ? "JSON" : "HTML"}`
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

  const fakeId = "00000000-0000-0000-0000-000000000000"
  console.log("GET    /api/players/[id]              :", tag(await api(`/api/players/${fakeId}`)))
  console.log("PATCH  /api/players/[id]/status       :", tag(await api(`/api/players/${fakeId}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" })))
  console.log("POST   /api/players/[id]/send-to-linab:", tag(await api(`/api/players/${fakeId}/send-to-linab`, { method: "POST" })))
  console.log("POST   /api/players/[id]/forward      :", tag(await api(`/api/players/${fakeId}/forward-to-treasurer`, { method: "POST" })))
  console.log("PATCH  /api/players/[id]/payment      :", tag(await api(`/api/players/${fakeId}/payment-status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: "{}" })))
  console.log("POST   /api/players/[id]/regen        :", tag(await api(`/api/players/${fakeId}/regenerate-license`, { method: "POST" })))
}

main().catch((e) => { console.error("FAILED:", e); process.exitCode = 1 }).finally(() => prisma.$disconnect())
