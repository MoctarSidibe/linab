import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"
import { resolveEntityLinks } from "@/lib/user-assignment"
import { NextResponse } from "next/server"
import { Role } from "@/generated/prisma/client"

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

    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 })
    }

    const name = body.name !== undefined ? String(body.name).trim() : undefined
    if (name === "") {
      return NextResponse.json({ error: "Le nom ne peut pas être vide" }, { status: 400 })
    }

    let roleChanged = false
    let links: { provinceId: string | null; clubId: string | null; ligueId: string | null } | undefined

    if (body.role !== undefined && body.role !== user.role) {
      // Never allow an admin to strip their own admin role (self-lockout)
      if (id === session.user.id) {
        return NextResponse.json({ error: "Vous ne pouvez pas modifier votre propre rôle" }, { status: 403 })
      }
      const assignment = await resolveEntityLinks(body.role, body.entityId)
      if (!assignment.ok) {
        return NextResponse.json({ error: assignment.error }, { status: 400 })
      }
      roleChanged = true
      links = assignment.links
    } else if (body.entityId !== undefined) {
      // Reassignment within the current role — still fully validated,
      // and all previous entity links are cleared then re-set.
      const assignment = await resolveEntityLinks(user.role, body.entityId)
      if (!assignment.ok) {
        return NextResponse.json({ error: assignment.error }, { status: 400 })
      }
      links = assignment.links
    }

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(roleChanged && { role: body.role as Role }),
        ...(links && links),
        ...(body.canManageCalendar !== undefined && { canManageCalendar: Boolean(body.canManageCalendar) }),
      },
    })

    await logActivity(
      "update_user",
      `Utilisateur modifie: ${updated.name} (${updated.email})${body.canManageCalendar !== undefined ? ` — permission calendrier: ${updated.canManageCalendar ? "accordee" : "retiree"}` : ""}`,
      "User",
      updated.id,
      session.user.id || undefined,
      session.user.email || undefined,
    )

    return NextResponse.json({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      canManageCalendar: updated.canManageCalendar,
      provinceId: updated.provinceId,
      clubId: updated.clubId,
      ligueId: updated.ligueId,
    })
  } catch (error) {
    console.error("Update user error:", error)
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

    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) {
      return NextResponse.json({ error: "Utilisateur introuvable" }, { status: 404 })
    }

    if (id === session.user.id) {
      return NextResponse.json({ error: "Vous ne pouvez pas supprimer votre propre compte" }, { status: 403 })
    }

    // Referential integrity guards — a user holding an organizational title
    // cannot be deleted until the title is revoked (set back to "— Aucun —").
    const [presidedProvince, presidedClub, coachedClub] = await Promise.all([
      prisma.province.findFirst({ where: { presidentId: id }, select: { id: true, name: true } }),
      prisma.club.findFirst({ where: { presidentId: id }, select: { id: true, name: true } }),
      prisma.club.findFirst({ where: { coachId: id }, select: { id: true, name: true } }),
    ])

    const blockers: string[] = []
    if (presidedProvince) {
      const pending = await prisma.player.count({
        where: { club: { provinceId: presidedProvince.id }, status: "submitted" },
      })
      blockers.push(
        pending > 0
          ? `Président de la ligue provinciale « ${presidedProvince.name} » (${pending} dossier(s) en attente d'approbation)`
          : `Président de la ligue provinciale « ${presidedProvince.name} »`
      )
    }
    for (const [label, club] of [["Président du club", presidedClub], ["Entraîneur du club", coachedClub]] as const) {
      if (!club) continue
      const pending = await prisma.player.count({
        where: { clubId: club.id, status: { notIn: ["licensed", "rejected"] } },
      })
      blockers.push(
        pending > 0
          ? `${label} « ${club.name} » (${pending} dossier(s) en cours de traitement)`
          : `${label} « ${club.name} »`
      )
    }
    if (blockers.length > 0) {
      return NextResponse.json({
        error: `Suppression impossible : cet utilisateur est ${blockers.join(" et ")}. Retirez d'abord ce(s) titre(s) (option « — Aucun — ») puis réessayez.`,
      }, { status: 409 })
    }

    // ActivityLog.userId is a plain string (no FK), so audit history survives deletion.
    await prisma.user.delete({ where: { id } })

    await logActivity(
      "delete_user",
      `Utilisateur supprime: ${user.name} (${user.email})`,
      "User",
      user.id,
      session.user.id || undefined,
      session.user.email || undefined,
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete user error:", error)
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 })
  }
}
