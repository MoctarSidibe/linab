import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RecentActivity } from "@/components/recent-activity"
import { Users, Shield } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function ProvinceDashboard() {
  const session = await auth()
  const provinceId = session?.user?.provinceId

  if (!provinceId) return <div>Province non trouvée</div>

  const province = await prisma.province.findUnique({
    where: { id: provinceId },
    include: {
      clubs: true,
    },
  })

  const clubIds = province?.clubs.map((c) => c.id) || []

  const [playerCount, submittedCount, pendingReview] = clubIds.length > 0
    ? await Promise.all([
        prisma.player.count({ where: { clubId: { in: clubIds } } }),
        prisma.player.count({ where: { clubId: { in: clubIds }, status: "submitted" } }),
        prisma.player.count({ where: { clubId: { in: clubIds }, status: "province_approved" } }),
      ])
    : [0, 0, 0]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-purple-700">Tableau de Bord Provincial</h1>
        <p className="text-gray-500">{province?.name}</p>
      </div>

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
            <CardTitle className="text-sm font-medium text-gray-500">Joueurs totaux</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700">{playerCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">En attente de validation</CardTitle>
            <Users className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-700">{submittedCount}</div>
            <p className="text-xs text-gray-500 mt-1">{pendingReview} déjà approuvés</p>
          </CardContent>
        </Card>
      </div>

      <RecentActivity provinceId={provinceId} />
    </div>
  )
}
