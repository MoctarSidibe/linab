import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, DollarSign, CheckCircle, Clock, Send } from "lucide-react"
import { RecentActivity } from "@/components/recent-activity"
import { NameBadge, NameBadgeRow } from "@/components/name-badge"
import { PendingTasksCards } from "@/components/pending-tasks-cards"
import { getPendingTasks } from "@/lib/tasks"

export const dynamic = 'force-dynamic'

export default async function SecretaireDashboard() {
  const session = await auth()

  const dossiersProvince = await prisma.player.count({
    where: { status: "province_approved", forwardedToTreasurerAt: null },
  })

  const attenteTresorier = await prisma.player.count({
    where: { forwardedToTreasurerAt: { not: null }, paymentStatus: { notIn: ["paid", "exempted"] } },
  })

  const pretValidation = await prisma.player.count({
    where: { forwardedToTreasurerAt: { not: null }, paymentStatus: { in: ["paid", "exempted"] }, status: { not: "linab_approved" } },
  })

  const totalActifs = await prisma.player.count({
    where: { status: { notIn: ["draft", "licensed", "rejected"] } },
  })

  const approbationFinale = await prisma.player.count({
    where: { status: "linab_approved" },
  })

  const licensedCount = await prisma.player.count({
    where: { status: "licensed" },
  })

  const pendingTasks = await getPendingTasks(session?.user)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-teal-700">Secrétaire Général</h1>
        <p className="text-gray-500">Suivi et validation des dossiers joueurs</p>
        {session?.user?.name && (
          <NameBadgeRow label="Titulaire :">
            <NameBadge name={session.user.name} tone="teal" />
          </NameBadgeRow>
        )}
      </div>

      <PendingTasksCards tasks={pendingTasks} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Dossiers des provinces</CardTitle>
            <Send className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700">{dossiersProvince}</div>
            <p className="text-xs text-gray-500 mt-1">À transmettre au trésorier</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Chez le trésorier</CardTitle>
            <DollarSign className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">{attenteTresorier}</div>
            <p className="text-xs text-gray-500 mt-1">En attente de paiement</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Prêts à valider</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">{pretValidation}</div>
            <p className="text-xs text-gray-500 mt-1">Paiement confirmé</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Dossiers actifs</CardTitle>
            <Users className="h-4 w-4 text-teal-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-teal-700">{totalActifs}</div>
            <p className="text-xs text-gray-500 mt-1">En cours de traitement</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-teal-700">Circuit de validation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { step: "Ligue Provinciale → Secrétaire Général", action: "Transmission du dossier", count: dossiersProvince },
              { step: "Secrétaire Général → Trésorier", action: "Demande de paiement", count: attenteTresorier },
              { step: "Trésorier → Secrétaire Général", action: "Validation du paiement", count: pretValidation },
              { step: "Secrétaire Général → Président de la LINAB", action: "Approbation finale", count: approbationFinale },
              { step: "Président → Fédération", action: "Délivrance des licences", count: licensedCount },
            ].map((item) => (
              <div key={item.step} className="flex items-center justify-between text-sm gap-3">
                <span className="text-gray-600">{item.step}</span>
                <span className="flex items-center gap-3 shrink-0">
                  <span className="text-gray-400 text-xs hidden md:inline">{item.action}</span>
                  <span className="text-teal-700 font-bold min-w-[1.5rem] text-right">{item.count}</span>
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <RecentActivity />
    </div>
  )
}
