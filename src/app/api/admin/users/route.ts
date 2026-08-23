import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"
import { resolveEntityLinks } from "@/lib/user-assignment"
import bcrypt from "bcryptjs"
import { NextResponse } from "next/server"
import { Role } from "@/generated/prisma/client"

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
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { email, name, role, entityId } = await req.json()

    if (!email || !name || !role) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 })
    }

    // Login lowercases the input — normalize at creation or the account can never log in
    const normalizedEmail = String(email).trim().toLowerCase()

    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
      return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 400 })
    }

    const assignment = await resolveEntityLinks(role, entityId)
    if (!assignment.ok) {
      return NextResponse.json({ error: assignment.error }, { status: 400 })
    }

    const plainPassword = generatePassword()
    const hashedPassword = await bcrypt.hash(plainPassword, 12)

    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        name,
        role: role as Role,
        password: hashedPassword,
        ...assignment.links,
      },
    })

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
