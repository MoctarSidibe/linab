// Pure permission metadata — safe to import from client components.
// DB-backed enforcement lives in @/lib/permissions (server only).

export const ROLE_ORDER = [
  "admin_technique",
  "secretaire_general",
  "president_linab",
  "province_admin",
  "club_admin",
  "treasurer",
  "vice_president",
  "secretaire_general_adjoint",
  "treasurer_adjoint",
  "communication",
] as const

export type RoleKey = (typeof ROLE_ORDER)[number]

export const ROLE_LABELS: Record<RoleKey, string> = {
  admin_technique: "Admin Technique",
  secretaire_general: "Secrétaire Général",
  president_linab: "Président LINAB",
  province_admin: "Admin Province",
  club_admin: "Admin Club",
  treasurer: "Trésorier",
  vice_president: "Vice-Président",
  secretaire_general_adjoint: "SG Adjoint",
  treasurer_adjoint: "Trésorier Adjoint",
  communication: "Communication",
}

export interface PermissionDef {
  key: string
  label: string
  domain: string
}

export const PERMISSION_CATALOG: PermissionDef[] = [
  // Joueurs
  { key: "players.create", label: "Créer des joueurs", domain: "Joueurs" },
  { key: "players.edit", label: "Modifier les joueurs (brouillon/rejeté)", domain: "Joueurs" },
  { key: "players.submit", label: "Soumettre un joueur à la province", domain: "Joueurs" },
  { key: "players.approve_province", label: "Approuver au niveau province / envoyer à la LINAB", domain: "Joueurs" },
  { key: "players.approve_final", label: "Validation finale après paiement", domain: "Joueurs" },
  { key: "players.reject", label: "Rejeter un dossier joueur", domain: "Joueurs" },
  { key: "players.revert", label: "Renvoyer un dossier en arrière", domain: "Joueurs" },

  // Calendrier & compétitions
  { key: "calendar.view", label: "Accéder au module Calendrier", domain: "Calendrier" },
  { key: "calendar.manage", label: "Gérer les matchs (créer / modifier / supprimer)", domain: "Calendrier" },
  { key: "scores.edit", label: "Saisir les scores et box scores", domain: "Calendrier" },
  { key: "stats.edit", label: "Saisir les statistiques joueurs", domain: "Calendrier" },

  // Paiements
  { key: "payments.update", label: "Marquer les paiements (payé / exonéré)", domain: "Paiements" },

  // Licences
  { key: "license.issue", label: "Délivrer les licences (générer le PDF)", domain: "Licences" },

  // Administration
  { key: "users.manage", label: "Gérer les utilisateurs", domain: "Administration" },
  { key: "clubs.manage", label: "Gérer les clubs, provinces et saisons", domain: "Administration" },
  { key: "permissions.manage", label: "Modifier la matrice des permissions", domain: "Administration" },
]

export const PERMISSION_DOMAINS = Array.from(
  new Set(PERMISSION_CATALOG.map((p) => p.domain)),
)

export const CATALOG_KEYS = new Set(PERMISSION_CATALOG.map((p) => p.key))

export type Matrix = Record<string, Record<string, boolean>>

function buildDefaults(): Matrix {
  const g = (keys: string[]): Record<string, boolean> =>
    Object.fromEntries([...CATALOG_KEYS].map((k) => [k, keys.includes(k)]))
  return {
    admin_technique: g(PERMISSION_CATALOG.map((p) => p.key)),
    secretaire_general: g([
      "players.approve_final", "players.reject", "players.revert",
      "calendar.view",
    ]),
    president_linab: g(["license.issue", "calendar.view"]),
    province_admin: g([
      "players.approve_province", "players.reject", "calendar.view",
    ]),
    club_admin: g([
      "players.create", "players.edit", "players.submit", "calendar.view",
    ]),
    treasurer: g(["payments.update", "calendar.view"]),
    vice_president: g(["calendar.view"]),
    secretaire_general_adjoint: g(["calendar.view"]),
    treasurer_adjoint: g(["calendar.view"]),
    communication: g([]),
  }
}

export const DEFAULT_MATRIX = buildDefaults()

export function isCalendarKey(key: string): boolean {
  return key === "calendar.view" || key === "calendar.manage" || key === "scores.edit" || key === "stats.edit"
}
