import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Clock, UserPlus, FileText, Award, ArrowRight, Trash2, DollarSign } from "lucide-react"

const actionIcons: Record<string, any> = {
  create_player: FileText,
  update_status: ArrowRight,
  deliver_license: Award,
  create_user: UserPlus,
  edit_player: FileText,
  delete_player: Trash2,
  update_payment: DollarSign,
  send_to_linab: ArrowRight,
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
}

function ActivityFallback({ message }: { message: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Activite Recente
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

export async function RecentActivity({ limit = 10, clubId, provinceId }: { limit?: number; clubId?: string; provinceId?: string }) {
  let activities: any[] = []
  try {
    if (clubId) {
      activities = await prisma.$queryRawUnsafe<Record<string, any>[]>(
        `SELECT a.id, a.action, a.detail, a.entity, a."entityId", a."userId", a."userEmail", a."createdAt"
         FROM "ActivityLog" a
         LEFT JOIN "Player" p ON a.entity = 'Player' AND a."entityId" = p.id
         WHERE p."clubId" = $1 OR a."userId" IN (SELECT id FROM "User" WHERE "clubId" = $1)
         ORDER BY a."createdAt" DESC LIMIT $2`,
        clubId,
        limit,
      )
    } else if (provinceId) {
      activities = await prisma.$queryRawUnsafe<Record<string, any>[]>(
        `SELECT a.id, a.action, a.detail, a.entity, a."entityId", a."userId", a."userEmail", a."createdAt"
         FROM "ActivityLog" a
         LEFT JOIN "Player" p ON a.entity = 'Player' AND a."entityId" = p.id
         LEFT JOIN "Club" cl ON p."clubId" = cl.id
         WHERE cl."provinceId" = $1 OR a."userId" IN (SELECT id FROM "User" WHERE "provinceId" = $1)
         ORDER BY a."createdAt" DESC LIMIT $2`,
        provinceId,
        limit,
      )
    } else {
      activities = await prisma.$queryRawUnsafe<Record<string, any>[]>(
        'SELECT id, action, detail, entity, "entityId", "userId", "userEmail", "createdAt" FROM "ActivityLog" ORDER BY "createdAt" DESC LIMIT $1',
        limit,
      )
    }
  } catch (e) {
    console.error("Failed to load activities:", e)
  }

  if (!activities || activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Activite Recente</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-400 text-center py-8">Aucune activite pour le moment</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Clock className="h-4 w-4" />
          Activite Recente
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((a) => {
            const Icon = actionIcons[a.action] || Clock
            const color = actionColors[a.action] || "text-gray-600 bg-gray-100"
            return (
              <div key={a.id} className="flex items-start gap-3">
                <div className={`p-1.5 rounded-full ${color} shrink-0 mt-0.5`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700">{a.detail}</p>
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
