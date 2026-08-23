import { prisma } from "@/lib/prisma"
import { LoginForm } from "./login-form"

export const dynamic = "force-dynamic"

export interface LoginClub {
  key: string
  name: string
  logoUrl: string | null
}

export default async function LoginPage() {
  let clubs: LoginClub[] = []
  try {
    const rows = await prisma.club.findMany({
      select: { name: true, logoUrl: true },
      orderBy: { name: "asc" },
    })
    const seen = new Set<string>()
    clubs = rows
      .filter((cl) => {
        const key = `${cl.name}|${cl.logoUrl ?? ""}`
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .map((cl) => ({ key: `${cl.name}|${cl.logoUrl ?? ""}`, name: cl.name, logoUrl: cl.logoUrl }))
  } catch {
    // DB unavailable — login must still render
  }

  return <LoginForm clubs={clubs} />
}
