import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RecentActivity } from "@/components/recent-activity"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Users, Plus, FileText, CheckCircle2 } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function ClubDashboard() {
  const session = await auth()
  const clubId = session?.user?.clubId

  if (!clubId) return <div>Club non trouvé</div>

  const club = await prisma.club.findUnique({
    where: { id: clubId },
    include: { province: true },
  })

  const [totalPlayers, draftCount, submittedCount, approvedCount] = await Promise.all([
    prisma.player.count({ where: { clubId } }),
    prisma.player.count({ where: { clubId, status: "draft" } }),
    prisma.player.count({ where: { clubId, status: "submitted" } }),
    prisma.player.count({ where: { clubId, status: { in: ["province_approved", "linab_approved", "licensed"] } } }),
  ])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-blue-700">Mon Club</h1>
        <p className="text-gray-500">{club?.name} — {club?.province.name}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Effectif total</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{totalPlayers}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Brouillons</CardTitle>
            <FileText className="h-4 w-4 text-gray-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-700">{draftCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Soumis</CardTitle>
            <FileText className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-700">{submittedCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Approuvés</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-700">{approvedCount}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-4">
        <Link href="/dashboard/club/players/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un Joueur
          </Button>
        </Link>
        <Link href="/dashboard/club/players">
          <Button variant="outline">
            <Users className="mr-2 h-4 w-4" />
            Voir mes joueurs
          </Button>
        </Link>
      </div>

      <RecentActivity clubId={clubId} />
    </div>
  )
}
