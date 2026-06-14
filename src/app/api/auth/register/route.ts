import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
  try {
    const { email, password, name, role, entityCode } = await req.json()

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: "Cet email est déjà utilisé" }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    let userData: any = {
      email,
      password: hashedPassword,
      name,
      role,
    }

    // Link user to entity based on role and entityCode
    if (role === "federation_admin" && entityCode) {
      const federation = await prisma.federation.findUnique({ where: { code: entityCode } })
      if (!federation) return NextResponse.json({ error: "Fédération introuvable" }, { status: 404 })
      userData.federationId = federation.id
    }

    if (role === "linab_admin" && entityCode) {
      const ligue = await prisma.ligue.findUnique({ where: { code: entityCode } })
      if (!ligue) return NextResponse.json({ error: "Ligue introuvable" }, { status: 404 })
      userData.ligueId = ligue.id
    }

    if (role === "province_admin" && entityCode) {
      const province = await prisma.province.findUnique({ where: { code: entityCode } })
      if (!province) return NextResponse.json({ error: "Province introuvable" }, { status: 404 })
      userData.provinceId = province.id
    }

    if (role === "club_admin" && entityCode) {
      const club = await prisma.club.findUnique({ where: { code: entityCode } })
      if (!club) return NextResponse.json({ error: "Club introuvable" }, { status: 404 })
      userData.clubId = club.id
    }

    const user = await prisma.user.create({ data: userData })

    return NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    })
  } catch (error) {
    console.error("Registration error:", error)
    return NextResponse.json({ error: "Erreur lors de l'inscription" }, { status: 500 })
  }
}
