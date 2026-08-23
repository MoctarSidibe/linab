import { prisma } from "@/lib/prisma"

export interface PendingTask {
  key: string
  label: string
  count: number
  href: string
}

interface TaskUser {
  role?: string | null
  clubId?: string | null
  provinceId?: string | null
  ligueId?: string | null
}

/**
 * Computes the per-role actionable queues ("notifications") server-side.
 * Scoping mirrors the player list filters in /api/players so counts always
 * match what the user actually sees.
 */
export async function getPendingTasks(user: TaskUser | null | undefined): Promise<PendingTask[]> {
  if (!user?.role) return []
  const { role, clubId, provinceId, ligueId } = user

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const base: any = {}
  if (role === "club_admin" && clubId) base.clubId = clubId
  else if (role === "province_admin" && provinceId) base.club = { provinceId }
  else if (
    (role === "secretaire_general" || role === "secretaire_general_adjoint" || role === "admin_technique") &&
    ligueId
  ) {
    base.club = { province: { ligueId } }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const count = async (extra: any) => prisma.player.count({ where: { ...base, ...extra } })

  const tasks: PendingTask[] = []

  switch (role) {
    case "club_admin": {
      const [rejected, drafts] = await Promise.all([
        count({ status: "rejected" }),
        count({ status: "draft" }),
      ])
      tasks.push(
        { key: "rejected", label: "Dossiers rejetés à corriger", href: "/dashboard/club/players", count: rejected },
        { key: "drafts", label: "Brouillons prêts à être soumis", href: "/dashboard/club/players", count: drafts },
      )
      break
    }
    case "province_admin": {
      const received = await count({ status: "submitted" })
      tasks.push({ key: "received", label: "Dossiers reçus des clubs à approuver", href: "/dashboard/province/players", count: received })
      break
    }
    case "secretaire_general":
    case "secretaire_general_adjoint": {
      const [toForward, toApprove] = await Promise.all([
        count({ status: "province_approved", forwardedToTreasurerAt: null }),
        count({ status: "province_approved", forwardedToTreasurerAt: { not: null }, paymentStatus: { in: ["paid", "exempted"] } }),
      ])
      tasks.push(
        { key: "to_forward", label: "Dossiers à transmettre au trésorier", href: "/dashboard/linab/players", count: toForward },
        { key: "to_approve", label: "Paiements validés — approbation finale en attente", href: "/dashboard/linab/players", count: toApprove },
      )
      break
    }
    case "treasurer":
    case "treasurer_adjoint": {
      const pendingPayments = await count({ forwardedToTreasurerAt: { not: null }, paymentStatus: "pending" })
      tasks.push({ key: "payments", label: "Paiements en attente de validation", href: "/dashboard/treasurer/players", count: pendingPayments })
      break
    }
    case "president_linab":
    case "vice_president": {
      const toDeliver = await count({ status: "linab_approved" })
      tasks.push({ key: "licenses", label: "Licences à délivrer", href: "/dashboard/federation/deliver", count: toDeliver })
      break
    }
    case "admin_technique": {
      const [toForward, payments, toDeliver] = await Promise.all([
        count({ status: "province_approved", forwardedToTreasurerAt: null }),
        count({ forwardedToTreasurerAt: { not: null }, paymentStatus: "pending" }),
        count({ status: "linab_approved" }),
      ])
      tasks.push(
        { key: "to_forward", label: "Dossiers à transmettre au trésorier", href: "/dashboard/linab/players", count: toForward },
        { key: "payments", label: "Paiements en attente de validation", href: "/dashboard/treasurer/players", count: payments },
        { key: "licenses", label: "Licences à délivrer", href: "/dashboard/federation/deliver", count: toDeliver },
      )
      break
    }
  }

  return tasks.filter((t) => t.count > 0)
}
