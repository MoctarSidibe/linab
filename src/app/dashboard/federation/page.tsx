import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Award } from "lucide-react"
import { RecentActivity } from "@/components/recent-activity"

export const dynamic = 'force-dynamic'

export default async function FederationDashboard() {
  const session = await auth()

  const [licenseCount, playerCount] = await Promise.all([
    prisma.license.count(),
    prisma.player.count({ where: { status: "licensed" } }),
  ])

  const recentLicenses = await prisma.license.findMany({
    take: 10,
    orderBy: { createdAt: "desc" },
    include: { player: true },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-amber-700">Fédération Gabonaise de Basket-Ball</h1>
        <p className="text-gray-500">Tableau de bord des licences officielles</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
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
                  <span className="text-[#1a5632]">{license.number}</span>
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
