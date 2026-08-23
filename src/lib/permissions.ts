import { prisma } from "@/lib/prisma"
import {
  ROLE_ORDER,
  PERMISSION_CATALOG,
  CATALOG_KEYS,
  isCalendarKey,
  type Matrix,
} from "@/lib/permissions-catalog"

// ───────────────────────── DB access + cache ─────────────────────────

let cache: { data: Matrix; at: number } | null = null
const TTL_MS = 60_000

export function invalidatePermissionCache() {
  cache = null
}

/** Full role→permission→granted map (cached ~60s). */
export async function getPermissionMatrix(): Promise<Matrix> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.data
  const rows = await prisma.rolePermission.findMany({
    select: { role: true, permissionKey: true, granted: true },
  })
  const map: Matrix = {}
  for (const role of ROLE_ORDER) map[role] = {}
  for (const def of PERMISSION_CATALOG) for (const role of ROLE_ORDER) map[role][def.key] = false
  for (const r of rows) {
    if (!map[r.role]) continue
    if (!CATALOG_KEYS.has(r.permissionKey)) continue
    map[r.role][r.permissionKey] = r.granted
  }
  cache = { data: map, at: Date.now() }
  return map
}

interface PrincipalLike {
  role?: string | null
  canManageCalendar?: boolean | null
}

/**
 * Central authorization check. The matrix is the source of truth;
 * the per-user `canManageCalendar` flag remains honored as a legacy
 * override for calendar-domain permissions.
 */
export async function can(user: PrincipalLike | null | undefined, permissionKey: string): Promise<boolean> {
  if (!user?.role) return false
  if (!CATALOG_KEYS.has(permissionKey)) return false
  if (user.canManageCalendar && isCalendarKey(permissionKey)) return true
  const matrix = await getPermissionMatrix()
  return matrix[user.role]?.[permissionKey] ?? false
}
