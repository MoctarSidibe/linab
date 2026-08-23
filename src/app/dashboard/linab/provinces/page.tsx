import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Building2, Shield, Users } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function LinabProvincesPage() {
  const provinces = await prisma.province.findMany({
    include: {
      _count: { select: { clubs: true } },
      clubs: {
        include: { _count: { select: { players: true } } },
      },
    },
    orderBy: { name: "asc" },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a5632]">Ligues Provinciales</h1>
        <p className="text-gray-500">Gestion des ligues provinciales du Gabon</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {provinces.map((province) => {
          const totalPlayers = province.clubs.reduce((sum, c) => sum + c._count.players, 0)
          return (
            <Card key={province.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                  <Building2 className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-base">{province.name}</CardTitle>
                  <p className="text-xs text-gray-400">Code: {province.code}</p>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 text-sm text-gray-600">
                  <span className="flex items-center gap-1">
                    <Shield className="h-3 w-3" /> {province._count.clubs} clubs
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" /> {totalPlayers} joueurs
                  </span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
