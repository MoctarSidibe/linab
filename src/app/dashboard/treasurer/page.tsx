import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RecentActivity } from "@/components/recent-activity"
import { NameBadge, NameBadgeRow } from "@/components/name-badge"
import { PendingTasksCards } from "@/components/pending-tasks-cards"
import { getPendingTasks } from "@/lib/tasks"
import { Users, DollarSign, CheckCircle, Clock } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function TreasurerDashboard() {
  const session = await auth()

  const forwardedBase = { forwardedToTreasurerAt: { not: null } }

  const [submittedCount, pendingPayment, paidCount, totalClubs] = await Promise.all([
    prisma.player.count({ where: forwardedBase }),
    prisma.player.count({ where: { ...forwardedBase, paymentStatus: "pending" } }),
    prisma.player.count({ where: { ...forwardedBase, paymentStatus: "paid" } }),
    prisma.club.count(),
  ])
  const pendingTasks = await getPendingTasks(session?.user)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-rose-700">Tableau de Bord Trésorier</h1>
        <p className="text-gray-500">Toutes les provinces</p>
        {session?.user?.name && (
          <NameBadgeRow label="Titulaire :">
            <NameBadge name={session.user.name} tone="rose" />
          </NameBadgeRow>
        )}
      </div>

      <PendingTasksCards tasks={pendingTasks} />

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Clubs</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{totalClubs}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Dossiers soumis</CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">{submittedCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">En attente de paiement</CardTitle>
            <DollarSign className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold text-red-700">{pendingPayment}</span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Paiements validés</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold text-green-700">{paidCount}</span>
          </CardContent>
        </Card>
      </div>

      <RecentActivity />
    </div>
  )
}