import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { logActivity } from "@/lib/activity"
import { NextResponse } from "next/server"
import {
  ROLE_ORDER,
  PERMISSION_CATALOG,
} from "@/lib/permissions-catalog"
import {
  getPermissionMatrix,
  invalidatePermissionCache,
} from "@/lib/permissions"
import type { Role } from "@/generated/prisma/client"

export async function GET() {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  const matrix = await getPermissionMatrix()
  return NextResponse.json({
    roles: ROLE_ORDER.map((role) => ({ key: role })),
    permissions: PERMISSION_CATALOG,
    matrix,
  })
}

interface GrantInput {
  role: string
  permissionKey: string
  granted: boolean
}

const VALID_ROLES = new Set<string>(ROLE_ORDER)
const VALID_KEYS = new Set(PERMISSION_CATALOG.map((p) => p.key))

export async function PUT(req: Request) {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    return NextResponse.json({ error: "Non autorisé" }, { status: 403 })
  }

  // The guard above is the only hardcoded permission: whoever can reach this
  // route may edit the matrix, but never lock themselves out of it.
  let grants: GrantInput[]
  try {
    const body = await req.json()
    if (!Array.isArray(body?.grants)) throw new Error("invalid")
    grants = body.grants
  } catch {
    return NextResponse.json({ error: "Payload invalide" }, { status: 400 })
  }

  const valid = grants.filter(
    (g) =>
      g &&
      VALID_ROLES.has(g.role) &&
      VALID_KEYS.has(g.permissionKey) &&
      typeof g.granted === "boolean",
  )
  if (valid.length !== grants.length) {
    return NextResponse.json({ error: "Rôle ou permission inconnu" }, { status: 400 })
  }

  // permissions.manage must stay enabled for at least one role that exists as
  // a user, otherwise nobody could ever edit the matrix again.
  if (valid.some((g) => g.permissionKey === "permissions.manage" && !g.granted)) {
    const admins = await prisma.user.findMany({
      where: { role: "admin_technique" },
      select: { role: true },
    })
    const adminRoles = new Set<string>(admins.map((a) => a.role))
    const stillEnabled = valid.filter(
      (g) => g.permissionKey === "permissions.manage" && g.granted && adminRoles.has(g.role),
    )
    if (stillEnabled.length === 0 && adminRoles.size > 0) {
      return NextResponse.json(
        { error: "Au moins un rôle actif doit conserver la gestion des permissions." },
        { status: 400 },
      )
    }
  }

  try {
    await prisma.$transaction(
      valid.map((g) =>
        prisma.rolePermission.upsert({
          where: {
            role_permissionKey: {
              role: g.role as Role,
              permissionKey: g.permissionKey,
            },
          },
          update: { granted: g.granted },
          create: { role: g.role as Role, permissionKey: g.permissionKey, granted: g.granted },
        }),
      ),
    )
    invalidatePermissionCache()

    await logActivity(
      "update_permissions",
      `${valid.length} permission(s) mise(s) à jour`,
      "RolePermission",
      undefined,
      session.user.id ?? undefined,
      session.user.email ?? undefined,
    )
  } catch (e) {
    console.error("PUT /api/admin/permissions:", e)
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 })
  }

  return NextResponse.json({ ok: true, updated: valid.length })
}
