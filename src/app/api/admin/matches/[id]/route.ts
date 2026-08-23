import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { can } from "@/lib/permissions"
import { NextResponse } from "next/server"
import { revalidatePublicPages } from "@/lib/public-revalidate"

// Score-entry permission holders may only touch these fields
const SCORE_FIELDS = ["scoreA", "scoreB", "vainqueur"] as const

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  const [fullManage, scoreEntry] = await Promise.all([
    can(session?.user, "calendar.manage"),
    can(session?.user, "scores.edit"),
  ])
  if (!fullManage && !scoreEntry) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await req.json()

    if (!fullManage) {
      // Restrict score-entry users to score fields only
      const forbidden = Object.keys(body).filter((k) => !SCORE_FIELDS.includes(k as never))
      if (forbidden.length > 0) {
        return NextResponse.json(
          { error: `Vous pouvez uniquement saisir les scores (${forbidden.join(", ")} non autorisé).` },
          { status: 403 },
        )
      }
    }

    const existing = await prisma.match.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Match introuvable" }, { status: 404 })
    }

    const data: Record<string, unknown> = {}
    if (body.numero !== undefined) data.numero = body.numero ? Number(body.numero) : null
    if (body.journee !== undefined) data.journee = body.journee || null
    if (body.phase !== undefined) data.phase = body.phase || null
    if (body.date !== undefined) {
      const parsedDate = new Date(`${body.date}T00:00:00.000Z`)
      if (isNaN(parsedDate.getTime())) {
        return NextResponse.json({ error: "Date invalide" }, { status: 400 })
      }
      data.date = parsedDate
    }
    if (body.heure !== undefined) data.heure = body.heure || null
    if (body.lieu !== undefined) data.lieu = body.lieu || null
    if (body.equipeA !== undefined) {
      data.equipeA = body.equipeA
      // Keep the real-club link in sync with the team name
      const club = await prisma.club.findFirst({ where: { name: body.equipeA }, select: { id: true } })
      data.clubAId = body.clubAId !== undefined ? body.clubAId || null : club?.id ?? null
    }
    if (body.equipeB !== undefined) {
      data.equipeB = body.equipeB
      const club = await prisma.club.findFirst({ where: { name: body.equipeB }, select: { id: true } })
      data.clubBId = body.clubBId !== undefined ? body.clubBId || null : club?.id ?? null
    }
    if (body.objectif !== undefined) data.objectif = body.objectif || null

    // Scores + auto-vainqueur: winner derived from scores unless explicitly overridden
    const scoreA = body.scoreA !== undefined ? (body.scoreA === null || body.scoreA === "" ? null : Number(body.scoreA)) : existing.scoreA
    const scoreB = body.scoreB !== undefined ? (body.scoreB === null || body.scoreB === "" ? null : Number(body.scoreB)) : existing.scoreB
    data.scoreA = scoreA
    data.scoreB = scoreB
    if (body.vainqueur !== undefined) {
      data.vainqueur = body.vainqueur || null
    } else if (scoreA != null && scoreB != null && scoreA !== scoreB) {
      data.vainqueur = scoreA > scoreB ? existing.equipeA : existing.equipeB
    } else if (scoreA != null && scoreB != null && scoreA === scoreB) {
      data.vainqueur = "Match nul"
    } else {
      data.vainqueur = null
    }

    // Keep team names consistent with a previously computed winner when renaming teams
    if (data.vainqueur === existing.equipeA && body.equipeA) data.vainqueur = body.equipeA
    if (data.vainqueur === existing.equipeB && body.equipeB) data.vainqueur = body.equipeB

    const match = await prisma.match.update({ where: { id }, data })
    revalidatePublicPages()
    return NextResponse.json(match)
  } catch (error) {
    console.error("Update match error:", error)
    return NextResponse.json({ error: "Erreur lors de la mise à jour du match" }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth()
  if (!(await can(session?.user, "calendar.manage"))) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params
    const existing = await prisma.match.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Match introuvable" }, { status: 404 })
    }
    await prisma.match.delete({ where: { id } })
    revalidatePublicPages()
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete match error:", error)
    return NextResponse.json({ error: "Erreur lors de la suppression du match" }, { status: 500 })
  }
}
