import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Building2, Shield, Award, Clock, CheckCircle, DollarSign } from "lucide-react"
import { RecentActivity } from "@/components/recent-activity"
import { LigueLogoCard } from "@/components/ligue-logo-card"
import { NameBadge, NameBadgeRow } from "@/components/name-badge"
import { PendingTasksCards } from "@/components/pending-tasks-cards"
import { getPendingTasks } from "@/lib/tasks"

export const dynamic = 'force-dynamic'

export default async function LinabDashboard() {
  const session = await auth()

  const ligue = session?.user?.ligueId
    ? await prisma.ligue.findUnique({
        where: { id: session.user.ligueId },
        select: { name: true, logoUrl: true },
      })
    : null

  const [playerCount, provinceCount, clubCount, licenseCount, totalSubmitted, nouveauxDossiers, attenteTresorier, pretValidation, dossiersClubs, approbationFinale] = await Promise.all([
    prisma.player.count(),
    prisma.province.count(),
    prisma.club.count(),
    prisma.license.count(),
    prisma.player.count({ where: { status: { not: "draft" } } }),
    // Dossiers transmis par les ligues provinciales, en attente de transfert au trésorier.
    // NB: send-to-linab passe le statut à "province_approved" — filtrer sur "submitted"
    // ici donnait toujours 0.
    prisma.player.count({ where: { status: "province_approved", forwardedToTreasurerAt: null } }),
    prisma.player.count({ where: { forwardedToTreasurerAt: { not: null }, paymentStatus: { notIn: ["paid", "exempted"] } } }),
    prisma.player.count({ where: { forwardedToTreasurerAt: { not: null }, paymentStatus: { in: ["paid", "exempted"] }, status: { not: "linab_approved" } } }),
    prisma.player.count({ where: { status: "submitted" } }),
    prisma.player.count({ where: { status: "linab_approved" } }),
  ])
  const pendingTasks = await getPendingTasks(session?.user)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a5632]">Tableau de Bord LINAB</h1>
        <p className="text-gray-500">Administration technique</p>
        {session?.user?.name && (
          <NameBadgeRow label="Connecté :">
            <NameBadge name={session.user.name} tone="green" />
          </NameBadgeRow>
        )}
      </div>

      <PendingTasksCards tasks={pendingTasks} />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Joueurs</CardTitle>
            <Users className="h-4 w-4 text-[#1a5632]" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-[#1a5632]">{playerCount}</div>
            <p className="text-xs text-gray-500 mt-1">{totalSubmitted} soumis</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Ligues Provinciales</CardTitle>
            <Building2 className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700">{provinceCount}</div>
            <p className="text-xs text-gray-500 mt-1">9 ligues provinciales</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Clubs</CardTitle>
            <Shield className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{clubCount}</div>
            <p className="text-xs text-gray-500 mt-1">Dans toutes les provinces</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Licences</CardTitle>
            <Award className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">{licenseCount}</div>
            <p className="text-xs text-gray-500 mt-1">Délivrées</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-blue-700 flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Nouveaux des clubs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-700">{nouveauxDossiers}</div>
            <p className="text-sm text-gray-500 mt-1">Dossiers envoyés par les clubs, à transmettre au trésorier</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-amber-700 flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Chez le trésorier
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-amber-700">{attenteTresorier}</div>
            <p className="text-sm text-gray-500 mt-1">Dossiers transmis au trésorier, en attente de paiement</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-green-700 flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Prêts à valider
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-700">{pretValidation}</div>
            <p className="text-sm text-gray-500 mt-1">Paiement confirmé, en attente de votre approbation</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-[#1a5632]">Flux de données</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { step: "Clubs → Ligues Provinciales", action: "Soumission des dossiers", count: dossiersClubs },
              { step: "Ligues Provinciales → Secrétariat Général", action: "Transmission au SG", count: nouveauxDossiers },
              { step: "Secrétariat Général → Trésorier", action: "Contrôle du paiement", count: attenteTresorier },
              { step: "Secrétariat Général → Président", action: "Approbation finale", count: approbationFinale },
              { step: "Président → Fédération", action: "Délivrance des licences", count: licenseCount },
            ].map((item) => (
              <div key={item.step} className="flex items-center justify-between text-sm gap-3">
                <span className="text-gray-600">{item.step}</span>
                <span className="flex items-center gap-3 shrink-0">
                  <span className="text-gray-400 text-xs hidden md:inline">{item.action}</span>
                  <span className="text-[#1a5632] font-bold min-w-[1.5rem] text-right">{item.count}</span>
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <LigueLogoCard ligueName={ligue?.name ?? "LINAB"} ligueLogoUrl={ligue?.logoUrl ?? null} />

      <RecentActivity />
    </div>
  )
}