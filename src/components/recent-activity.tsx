import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, UserPlus, FileText, Award, ArrowRight, Trash2, DollarSign } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

const actionIcons: Record<string, LucideIcon> = {
  create_player: FileText,
  update_status: ArrowRight,
  deliver_license: Award,
  create_user: UserPlus,
  edit_player: FileText,
  delete_player: Trash2,
  update_payment: DollarSign,
  send_to_linab: ArrowRight,
  forward_to_treasurer: ArrowRight,
}

const actionColors: Record<string, string> = {
  create_player: "text-blue-600 bg-blue-100",
  update_status: "text-amber-600 bg-amber-100",
  deliver_license: "text-green-600 bg-green-100",
  create_user: "text-indigo-600 bg-indigo-100",
  edit_player: "text-blue-600 bg-blue-100",
  delete_player: "text-red-600 bg-red-100",
  update_payment: "text-rose-600 bg-rose-100",
  send_to_linab: "text-indigo-600 bg-indigo-100",
  forward_to_treasurer: "text-teal-600 bg-teal-100",
}

const phrases: Record<string, { pre: string; post?: string }> = {
  create_player: { pre: "a créé le dossier de" },
  edit_player: { pre: "a modifié le dossier de" },
  delete_player: { pre: "a supprimé le dossier de" },
  send_to_linab: { pre: "a envoyé le dossier de", post: "au Secrétaire Général LINAB" },
  forward_to_treasurer: { pre: "a transmis le dossier de", post: "au Trésorier LINAB" },
  update_payment: { pre: "a enregistré le paiement de" },
  update_status: { pre: "a changé le statut de" },
  deliver_license: { pre: "a délivré la licence officielle de" },
}

function ActivityFallback({ message }: { message: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Activité Récente
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-400 text-center py-8">{message}</p>
      </CardContent>
    </Card>
  )
}

function timeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000)
  if (seconds < 60) return "Il y a quelques secondes"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Il y a ${hours}h`
  const days = Math.floor(hours / 24)
  return `Il y a ${days}j`
}

interface EnrichedActivity {
  id: string
  action: string
  detail: string
  createdAt: Date | string
  actorName?: string | null
  actorEmail?: string | null
  pFirstName?: string | null
  pLastName?: string | null
  immatriculation?: string | null
  clubName?: string | null
  provinceName?: string | null
}

export async function RecentActivity({ limit = 10, clubId, provinceId }: { limit?: number; clubId?: string; provinceId?: string }) {
  let activities: EnrichedActivity[] = []
  const columns = `a.id, a.action, a.detail, a."createdAt",
       u.name AS "actorName", u.email AS "actorEmail",
       COALESCE(pd."firstName", pl."firstName") AS "pFirstName",
       COALESCE(pd."lastName", pl."lastName") AS "pLastName",
       COALESCE(pd.immatriculation, pl.immatriculation) AS immatriculation,
       cl.name AS "clubName", prov.name AS "provinceName"`
  const joins = `LEFT JOIN "User" u ON a."userId" = u.id
       LEFT JOIN "Player" pd ON a.entity = 'Player' AND a."entityId" = pd.id
       LEFT JOIN "License" lic ON a.entity = 'License' AND a."entityId" = lic.id
       LEFT JOIN "Player" pl ON lic."playerId" = pl.id
       LEFT JOIN "Club" cl ON COALESCE(pd."clubId", pl."clubId") = cl.id
       LEFT JOIN "Province" prov ON cl."provinceId" = prov.id`

  try {
    if (clubId) {
      activities = await prisma.$queryRawUnsafe<EnrichedActivity[]>(
        `SELECT ${columns}
         FROM "ActivityLog" a
         ${joins}
         WHERE pd."clubId" = $1 OR pl."clubId" = $1 OR a."userId" IN (SELECT id FROM "User" WHERE "clubId" = $1)
         ORDER BY a."createdAt" DESC LIMIT $2`,
        clubId,
        limit,
      )
    } else if (provinceId) {
      activities = await prisma.$queryRawUnsafe<EnrichedActivity[]>(
        `SELECT ${columns}
         FROM "ActivityLog" a
         ${joins}
         WHERE cl."provinceId" = $1 OR a."userId" IN (SELECT id FROM "User" WHERE "provinceId" = $1)
         ORDER BY a."createdAt" DESC LIMIT $2`,
        provinceId,
        limit,
      )
    } else {
      activities = await prisma.$queryRawUnsafe<EnrichedActivity[]>(
        `SELECT ${columns}
         FROM "ActivityLog" a
         ${joins}
         ORDER BY a."createdAt" DESC LIMIT $1`,
        limit,
      )
    }
  } catch (e) {
    console.error("Failed to load activities:", e)
  }

  if (!activities || activities.length === 0) {
    return <ActivityFallback message="Aucune activité pour le moment" />
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Activité Récente
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((a) => {
            const Icon = actionIcons[a.action] || Clock
            const color = actionColors[a.action] || "text-gray-600 bg-gray-100"
            const phrase = phrases[a.action]
            const subject = [a.pFirstName, a.pLastName].filter(Boolean).join(" ") || null
            const context = [a.clubName, !a.clubName ? a.provinceName : null].filter(Boolean).join(" · ") || null

            let main: ReactNode
            if (phrase && subject) {
              main = (
                <>
                  <span className="font-semibold text-gray-900">{a.actorName || a.actorEmail || "Système"}</span>
                  {context && <span className="text-gray-500"> · {context}</span>}
                  <span className="text-gray-700"> — {phrase.pre} </span>
                  <span className="font-semibold text-gray-900">{subject}</span>
                  {phrase.post && <span className="text-gray-700"> {phrase.post}</span>}
                </>
              )
            } else if (subject) {
              // Action connue mais joueur supprimé entre-temps : on garde au moins le détail d'origine.
              main = (
                <>
                  <span className="font-semibold text-gray-900">{a.actorName || a.actorEmail || "Système"}</span>
                  {context && <span className="text-gray-500"> · {context}</span>}
                  <span className="text-gray-700"> — {a.detail}</span>
                </>
              )
            } else {
              main = (
                <>
                  <span className="font-semibold text-gray-900">{a.actorName || a.actorEmail || "Système"}</span>
                  <span className="text-gray-700"> — {a.detail}</span>
                </>
              )
            }

            const transition =
              a.action === "update_status" && a.detail.includes("→")
                ? a.detail.split(":").slice(1).join(":").split("→").map((s) => s.trim()).filter(Boolean)
                : null

            return (
              <div key={a.id} className="flex items-start gap-3">
                <div className={`p-1.5 rounded-full ${color} shrink-0 mt-0.5`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm leading-snug">{main}</p>
                  {(transition || a.immatriculation) && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {transition && (
                        <>
                          {transition[0]} <ArrowRight className="inline h-3 w-3 mx-0.5 -mt-px" />{" "}
                          <span className="font-medium text-gray-700">{transition[transition.length - 1]}</span>
                          {a.immatriculation && <> · </>}
                        </>
                      )}
                      {a.immatriculation && <span>{a.immatriculation}</span>}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(a.createdAt).toLocaleString("fr-FR")} &middot; {timeAgo(new Date(a.createdAt))}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
