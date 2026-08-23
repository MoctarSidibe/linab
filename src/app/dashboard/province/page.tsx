import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RecentActivity } from "@/components/recent-activity"
import { NameBadge, NameBadgeRow } from "@/components/name-badge"
import { PendingTasksCards } from "@/components/pending-tasks-cards"
import { getPendingTasks } from "@/lib/tasks"
import { Users, Shield, FileText, CheckCircle } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function ProvinceDashboard() {
  const session = await auth()
  const provinceId = session?.user?.provinceId

  if (!provinceId) return <div>Ligue provinciale non trouvée</div>

  const province = await prisma.province.findUnique({
    where: { id: provinceId },
    include: {
      clubs: true,
      president: { select: { name: true } },
    },
  })

  const clubIds = province?.clubs.map((c) => c.id) || []

  const [playerCount, licensedCount, activeDossiers] = clubIds.length > 0
    ? await Promise.all([
        prisma.player.count({ where: { clubId: { in: clubIds } } }),
        prisma.player.count({ where: { clubId: { in: clubIds }, status: "licensed" } }),
        prisma.player.count({ where: { clubId: { in: clubIds }, status: { notIn: ["draft", "rejected"] } } }),
      ])
    : [0, 0, 0]

  const pendingTasks = await getPendingTasks(session?.user)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-purple-700">Tableau de Bord — Ligue Provinciale</h1>
        <p className="text-gray-500">{province?.name}</p>
        <NameBadgeRow label="Président :">
          {province?.president ? (
            <NameBadge name={province.president.name} tone="purple" />
          ) : (
            <span className="text-sm text-gray-400 italic">Aucun président désigné</span>
          )}
        </NameBadgeRow>
      </div>

      <PendingTasksCards tasks={pendingTasks} />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Clubs</CardTitle>
            <Shield className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{province?.clubs.length || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Joueurs</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700">{playerCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Licenciés</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">{licensedCount}</div>
            <p className="text-xs text-gray-500 mt-1">{activeDossiers} dossiers actifs</p>
          </CardContent>
        </Card>
      </div>

      <RecentActivity provinceId={provinceId} />
    </div>
  )
}