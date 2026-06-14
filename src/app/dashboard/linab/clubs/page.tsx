import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Shield, Users, MapPin } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function LinabClubsPage() {
  const clubs = await prisma.club.findMany({
    include: {
      province: true,
      _count: { select: { players: true } },
    },
    orderBy: { name: "asc" },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a5632]">Clubs</h1>
        <p className="text-gray-500">Tous les clubs de basketball du Gabon</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clubs.map((club) => (
          <Card key={club.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Shield className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <CardTitle className="text-base">{club.name}</CardTitle>
                <p className="text-xs text-gray-400">Code: {club.code}</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 text-sm text-gray-600">
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {club.province.name}
                </div>
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3" /> {club._count.players} joueurs
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
