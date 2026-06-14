import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Building2, Shield, Award } from "lucide-react"
import { RecentActivity } from "@/components/recent-activity"

export const dynamic = 'force-dynamic'

export default async function LinabDashboard() {
  const session = await auth()

  const [playerCount, provinceCount, clubCount, licenseCount] = await Promise.all([
    prisma.player.count(),
    prisma.province.count(),
    prisma.club.count(),
    prisma.license.count(),
  ])

  const pendingReview = await prisma.player.count({ where: { status: "province_approved" } })
  const totalSubmitted = await prisma.player.count({ where: { status: { not: "draft" } } })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a5632]">Tableau de Bord LINAB</h1>
        <p className="text-gray-500">Bienvenue, {session?.user?.name}</p>
      </div>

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
            <CardTitle className="text-sm font-medium text-gray-500">Provinces</CardTitle>
            <Building2 className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-700">{provinceCount}</div>
            <p className="text-xs text-gray-500 mt-1">9 provinces</p>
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

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-[#1a5632]">Joueurs en attente de validation</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#1a5632]">{pendingReview}</div>
            <p className="text-sm text-gray-500 mt-1">Joueurs approuvés par les provinces, en attente de votre validation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg text-[#1a5632]">Flux de données</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: "Clubs → Provinces", value: "Soumission des joueurs" },
                { label: "Provinces → LINAB", value: "Validation provinciale" },
                { label: "LINAB → Fédération", value: "Licences officielles" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">{item.label}</span>
                  <span className="text-[#1a5632] font-medium">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <RecentActivity />
    </div>
  )
}
