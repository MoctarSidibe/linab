import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"
import { createClubWithGeneratedCode } from "@/lib/club-code"

export async function POST(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { name, provinceId, championnatId } = await req.json()

    if (!name || !provinceId) {
      return NextResponse.json({ error: "Champs obligatoires manquants" }, { status: 400 })
    }

    // Code is always generated server-side (format G1-EST-001), never taken from client
    const club = await createClubWithGeneratedCode({ name, provinceId, championnatId: championnatId || null })

    return NextResponse.json(club)
  } catch (error) {
    if (error instanceof Error && error.message === "Province introuvable") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }
    console.error("Create club error:", error)
    return NextResponse.json({ error: "Erreur lors de la création" }, { status: 500 })
  }
}
