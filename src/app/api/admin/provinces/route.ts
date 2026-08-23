import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import crypto from "crypto"

export async function POST(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { name, code: codeFromBody, ligueId, gCode, description, presidentId: presidentIdFromBody } = await req.json()

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: "Le nom de la ligue provinciale est obligatoire" }, { status: 400 })
    }
    if (!ligueId) {
      return NextResponse.json({ error: "Veuillez sélectionner la ligue de rattachement" }, { status: 400 })
    }

    // Code is auto-generated from the name when not provided
    let code: string | undefined = codeFromBody
    if (!code) {
      const slug = String(name)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase()
        .replace(/^PROVINCE\s+(DE\s+LA|DU|DE|DES|D')\s+/, "")
        .replace(/[^A-Z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 16)
      code = slug || undefined
      for (let i = 2; await prisma.province.findUnique({ where: { code: code! } }); i++) {
        code = `${slug}-${i}`
      }
    }

    const existing = await prisma.province.findUnique({ where: { code } })
    if (existing) {
      return NextResponse.json({ error: "Ce code est déjà utilisé" }, { status: 400 })
    }

    if (gCode) {
      const duplicateGCode = await prisma.province.findFirst({ where: { gCode } })
      if (duplicateGCode) {
        return NextResponse.json({
          error: `Le code ${gCode} est déjà attribué à ${duplicateGCode.name}`,
        }, { status: 409 })
      }
    }

    const ligue = await prisma.ligue.findUnique({
      where: { id: ligueId },
      include: { federation: true },
    })
    if (!ligue) {
      return NextResponse.json({ error: "Ligue introuvable" }, { status: 404 })
    }

    let presidentId: string | null = null
    if (presidentIdFromBody) {
      const president = await prisma.user.findUnique({ where: { id: presidentIdFromBody } })
      if (!president) {
        return NextResponse.json({ error: "Utilisateur président introuvable" }, { status: 400 })
      }
      const elsewhere = await prisma.province.findFirst({
        where: { presidentId: presidentIdFromBody },
        select: { name: true },
      })
      if (elsewhere) {
        return NextResponse.json({
          error: `${president.name} est déjà président de la ligue provinciale « ${elsewhere.name} ». Retirez-le d'abord de ce titre.`,
        }, { status: 409 })
      }
      presidentId = presidentIdFromBody
    }

    const id = crypto.randomUUID()
    const province = await prisma.province.create({
      data: {
        id,
        name,
        code: code!,
        gCode: gCode || null,
        description: description || null,
        dataKey: `${ligue.federation.id}|${ligue.id}|${id}`,
        ligueId,
        presidentId,
      },
    })

    return NextResponse.json(province)
  } catch (error) {
    console.error("Create province error:", error)
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 })
  }
}
