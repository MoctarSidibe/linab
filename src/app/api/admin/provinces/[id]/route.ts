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

    const existing = await prisma.province.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: "Ligue provinciale introuvable" }, { status: 404 })
    }

    if (body.gCode) {
      const duplicate = await prisma.province.findFirst({
        where: { gCode: body.gCode, NOT: { id } },
      })
      if (duplicate) {
        return NextResponse.json({
          error: `Le code ${body.gCode} est déjà attribué à ${duplicate.name}`,
        }, { status: 409 })
      }
    }

    // Pending-work guard: cannot swap/remove the president while dossiers
    // are waiting for THIS league's approval (status "submitted").
    if (body.presidentId !== undefined && body.presidentId !== existing.presidentId && existing.presidentId) {
      const pending = await prisma.player.count({
        where: { club: { provinceId: id }, status: "submitted" },
      })
      if (pending > 0) {
        return NextResponse.json({
          error: `Impossible de changer le président : la ligue « ${existing.name} » a ${pending} dossier(s) en attente d'approbation provinciale. Traitez-les d'abord.`,
        }, { status: 409 })
      }
    }

    let presidentId: string | null | undefined
    if (body.presidentId !== undefined) {
      if (body.presidentId) {
        const president = await prisma.user.findUnique({ where: { id: body.presidentId } })
        if (!president) {
          return NextResponse.json({ error: "Utilisateur président introuvable" }, { status: 400 })
        }
        const elsewhere = await prisma.province.findFirst({
          where: { presidentId: body.presidentId, NOT: { id } },
          select: { name: true },
        })
        if (elsewhere) {
          return NextResponse.json({
            error: `${president.name} est déjà président de la ligue provinciale « ${elsewhere.name} ». Retirez-le d'abord de ce titre.`,
          }, { status: 409 })
        }
        presidentId = body.presidentId
      } else {
        presidentId = null
      }
    }

    const province = await prisma.province.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.gCode !== undefined && { gCode: body.gCode || null }),
        ...(body.description !== undefined && { description: body.description || null }),
        ...(body.logoUrl !== undefined && { logoUrl: body.logoUrl || null }),
        ...(presidentId !== undefined && { presidentId }),
      },
    })

    return NextResponse.json(province)
  } catch (error) {
    console.error("Update province error:", error)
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

    const province = await prisma.province.findUnique({
      where: { id },
      include: { _count: { select: { clubs: true, users: true } } },
    })
    if (!province) {
      return NextResponse.json({ error: "Ligue provinciale introuvable" }, { status: 404 })
    }

    // Referential integrity guards — never hard-delete attached data
    if (province._count.users > 0) {
      return NextResponse.json({
        error: `Suppression impossible : ${province._count.users} utilisateur(s) sont rattaché(s) à cette ligue provinciale. Réaffectez-les d'abord.`,
      }, { status: 409 })
    }
    if (province._count.clubs > 0) {
      return NextResponse.json({
        error: `Suppression impossible : ${province._count.clubs} club(s) existent dans cette ligue provinciale. Supprimez-les d'abord.`,
      }, { status: 409 })
    }

    await prisma.province.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete province error:", error)
    return NextResponse.json({ error: "Erreur lors de la suppression" }, { status: 500 })
  }
}
