import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Award } from "lucide-react"
import { RecentActivity } from "@/components/recent-activity"
import { NameBadge, NameBadgeRow } from "@/components/name-badge"
import { PendingTasksCards } from "@/components/pending-tasks-cards"
import { getPendingTasks } from "@/lib/tasks"

export const dynamic = 'force-dynamic'

export default async function DirecteurDashboard() {
  const session = await auth()

  const [licenseCount, playerCount, pendingCount] = await Promise.all([
    prisma.license.count(),
    prisma.player.count({ where: { status: "licensed" } }),
    prisma.player.count({ where: { status: "linab_approved" } }),
  ])

  const recentLicenses = await prisma.license.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    include: { player: true },
  })

  const pendingTasks = await getPendingTasks(session?.user)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-amber-700">Président de la LINAB</h1>
        <p className="text-gray-500">Délivrance des licences officielles</p>
        {session?.user?.name && (
          <NameBadgeRow label="Titulaire :">
            <NameBadge name={session.user.name} tone="amber" />
          </NameBadgeRow>
        )}
      </div>

      <PendingTasksCards tasks={pendingTasks} />

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">En attente de licence</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{pendingCount}</div>
            <p className="text-xs text-gray-500 mt-1">Joueurs approuvés par le SG</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Joueurs licenciés</CardTitle>
            <Users className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">{playerCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Licences délivrées</CardTitle>
            <Award className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">{licenseCount}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-amber-700">Dernières licences émises</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {recentLicenses.length === 0 ? (
              <p className="text-gray-500 text-sm">Aucune licence pour le moment</p>
            ) : (
              recentLicenses.map((license) => (
                <div key={license.id} className="flex justify-between items-center text-sm border-b pb-2">
                  <span className="font-medium">{license.player.firstName} {license.player.lastName}</span>
                  <span className="text-amber-700">{license.number}</span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <RecentActivity />
    </div>
  )
}
