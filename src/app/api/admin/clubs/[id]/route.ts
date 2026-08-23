import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await req.json()
    const { presidentName, coachName, logoUrl, name: newName, presidentId: newPresidentId, coachId: newCoachId, championnatId: newChampionnatId } = body

    const existing = await prisma.club.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Club introuvable" }, { status: 404 })
    }

    let presidentId: string | null | undefined
    if (newPresidentId !== undefined) {
      if (newPresidentId) {
        const president = await prisma.user.findUnique({ where: { id: newPresidentId } })
        if (!president) {
          return NextResponse.json({ error: "Utilisateur président introuvable" }, { status: 400 })
        }
        const elsewhere = await prisma.club.findFirst({
          where: { presidentId: newPresidentId, NOT: { id } },
          select: { name: true },
        })
        if (elsewhere) {
          return NextResponse.json({
            error: `${president.name} est déjà président du club « ${elsewhere.name} ». Retirez-le d'abord de ce titre.`,
          }, { status: 409 })
        }
        presidentId = newPresidentId
      } else {
        presidentId = null
      }
    }

    let coachId: string | null | undefined
    if (newCoachId !== undefined) {
      if (newCoachId) {
        const coach = await prisma.user.findUnique({ where: { id: newCoachId } })
        if (!coach) {
          return NextResponse.json({ error: "Utilisateur entraîneur introuvable" }, { status: 400 })
        }
        const elsewhere = await prisma.club.findFirst({
          where: { coachId: newCoachId, NOT: { id } },
          select: { name: true },
        })
        if (elsewhere) {
          return NextResponse.json({
            error: `${coach.name} est déjà entraîneur du club « ${elsewhere.name} ». Retirez-le d'abord de ce titre.`,
          }, { status: 409 })
        }
        coachId = newCoachId
      } else {
        coachId = null
      }
    }

    let championnatId: string | null | undefined
    if (newChampionnatId !== undefined) {
      if (newChampionnatId) {
        const championnat = await prisma.championnat.findUnique({ where: { id: newChampionnatId } })
        if (!championnat) {
          return NextResponse.json({ error: "Championnat introuvable" }, { status: 400 })
        }
        championnatId = newChampionnatId
      } else {
        championnatId = null
      }
    }

    // Pending-work guard: cannot swap/remove a titled member while the club
    // still has unfinished dossiers (anything not licensed/rejected).
    const presidentChanging = presidentId !== undefined && presidentId !== existing.presidentId && existing.presidentId
    const coachChanging = coachId !== undefined && coachId !== existing.coachId && existing.coachId
    if (presidentChanging || coachChanging) {
      const pending = await prisma.player.count({
        where: { clubId: id, status: { notIn: ["licensed", "rejected"] } },
      })
      if (pending > 0) {
        return NextResponse.json({
          error: `Impossible de modifier le titre : le club « ${existing.name} » a ${pending} dossier(s) en cours de traitement. Terminez-les d'abord.`,
        }, { status: 409 })
      }
    }

    const club = await prisma.club.update({
      where: { id },
      data: {
        ...(newName !== undefined && { name: String(newName).trim() || existing.name }),
        ...(presidentName !== undefined && { presidentName: presidentName || null }),
        ...(coachName !== undefined && { coachName: coachName || null }),
        ...(logoUrl !== undefined && { logoUrl: logoUrl || null }),
        ...(presidentId !== undefined && { presidentId }),
        ...(coachId !== undefined && { coachId }),
        ...(championnatId !== undefined && { championnatId }),
      },
    })

    return NextResponse.json(club)
  } catch (error) {
    console.error("Update club error:", error)
    return NextResponse.json({ error: "Erreur lors de la mise à jour" }, { status: 500 })
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  try {
    const { id } = await params

    const club = await prisma.club.findUnique({
      where: { id },
      include: { _count: { select: { users: true, players: true } } },
    })
    if (!club) {
      return NextResponse.json({ error: "Club introuvable" }, { status: 404 })
    }

    // Referential integrity guards — never hard-delete attached data
    const titles = [club.presidentId && "Président", club.coachId && "Entraîneur"].filter(Boolean)
    if (titles.length > 0) {
      return NextResponse.json({
        error: `Suppression impossible : ce club a un(e) ${titles.join(" et un(e) ")} désigné(e). Retirez d'abord le(s) titre(s).`,
      }, { status: 409 })
    }
    if (club._count.users > 0) {
      return NextResponse.json({
        error: `Suppression impossible : ${club._count.users} utilisateur(s) sont rattaché(s) à ce club. Réaffectez-les d'abord.`,
      }, { status: 409 })
    }
    if (club._count.players > 0) {
      return NextResponse.json({
        error: `Suppression impossible : ${club._count.players} joueur(s) existent dans ce club. Supprimez ou transférez leurs dossiers d'abord.`,
      }, { status: 409 })
    }

    await prisma.club.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete club error:", error)
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 })
  }
}
