import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"
import bcrypt from "bcryptjs"
import { NextResponse } from "next/server"

function generatePassword(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
  let password = ""
  for (let i = 0; i < 8; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
}

export async function POST(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "super_admin") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { email, name, role, entityId } = await req.json()

    if (!email || !name || !role) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 400 })
    }

    const plainPassword = generatePassword()
    const hashedPassword = await bcrypt.hash(plainPassword, 12)

    const userData: Record<string, unknown> = {
      email,
      password: hashedPassword,
      name,
      role,
    }

    if (role === "province_admin" && entityId) {
      userData.provinceId = entityId
    } else if (role === "club_admin" && entityId) {
      userData.clubId = entityId
    } else if (role === "federation_admin" && entityId) {
      userData.federationId = entityId
    } else if (role === "linab_admin" && entityId) {
      userData.ligueId = entityId
    }

    const user = await prisma.user.create({ data: userData as any })

    await logActivity(
      "create_user",
      `Utilisateur cree: ${user.name} (${user.email}) — ${role}`,
      "User",
      user.id,
      session.user.id || undefined,
      session.user.email || undefined,
    )

    return NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      password: plainPassword,
    })
  } catch (error) {
    console.error("Create user error:", error)
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 })
  }
}
