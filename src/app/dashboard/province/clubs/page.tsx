import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Shield, Users } from "lucide-react"
import { EntityLogo } from "@/components/entity-logo"

export const dynamic = 'force-dynamic'

export default async function ProvinceClubsPage() {
  const session = await auth()
  const provinceId = session?.user?.provinceId

  if (!provinceId) return <div>Ligue provinciale non trouvée</div>

  const province = await prisma.province.findUnique({
    where: { id: provinceId },
    include: {
      clubs: {
        include: {
          _count: { select: { players: true } },
        },
      },
    },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-purple-700">Clubs de la Ligue Provinciale</h1>
        <p className="text-gray-500">{province?.name}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {province?.clubs.map((club) => (
          <Card key={club.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center gap-3">
              {club.logoUrl ? (
                <EntityLogo src={club.logoUrl} alt={club.name} size="xs" />
              ) : (
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <Shield className="h-5 w-5 text-blue-600" />
                </div>
              )}
              <div>
                <CardTitle className="text-base">{club.name}</CardTitle>
                <p className="text-xs text-gray-400">Code: {club.code}</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Users className="h-4 w-4" />
                <span>{club._count.players} joueurs</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
