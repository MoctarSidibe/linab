import { prisma } from "@/lib/prisma"

export const LIGUE_ROLES = [
  "secretaire_general",
  "secretaire_general_adjoint",
  "president_linab",
  "vice_president",
  "treasurer",
  "treasurer_adjoint",
  "admin_technique",
  "communication",
] as const

export interface EntityLinks {
  provinceId: string | null
  clubId: string | null
  ligueId: string | null
}

export type EntityLinksResult =
  | { ok: true; links: EntityLinks }
  | { ok: false; error: string }

/**
 * Validates a role + entityId pair and resolves the entity FK links to store.
 * Always returns all three FK fields (null when unused) so callers can safely
 * overwrite previous assignments when a user's role or entity changes.
 */
export async function resolveEntityLinks(
  role: string,
  entityId?: string | null,
): Promise<EntityLinksResult> {
  const links: EntityLinks = { provinceId: null, clubId: null, ligueId: null }

  if (role === "province_admin") {
    if (!entityId) return { ok: false, error: "Une ligue provinciale est requise pour ce rôle" }
    const province = await prisma.province.findUnique({ where: { id: entityId } })
    if (!province) return { ok: false, error: "Ligue provinciale introuvable" }
    links.provinceId = entityId
  } else if (role === "club_admin") {
    if (!entityId) return { ok: false, error: "Un club est requis pour ce rôle" }
    const club = await prisma.club.findUnique({ where: { id: entityId } })
    if (!club) return { ok: false, error: "Club introuvable" }
    links.clubId = entityId
  } else if ((LIGUE_ROLES as readonly string[]).includes(role)) {
    if (entityId) {
      const ligue = await prisma.ligue.findUnique({ where: { id: entityId } })
      if (!ligue) return { ok: false, error: "Ligue introuvable" }
      links.ligueId = entityId
    }
  } else {
    return { ok: false, error: "Rôle invalide" }
  }

  return { ok: true, links }
}
