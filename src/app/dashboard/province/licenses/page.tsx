import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Award } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function ProvinceLicensesPage() {
  const session = await auth()
  const provinceId = session?.user?.provinceId

  if (!provinceId) return <div>Province non trouvée</div>

  const province = await prisma.province.findUnique({
    where: { id: provinceId },
    include: { clubs: true },
  })

  const clubIds = province?.clubs.map((c) => c.id) || []

  if (clubIds.length === 0) return <div>Aucune licence dans cette province</div>

  const licenses = await prisma.license.findMany({
    where: { player: { clubId: { in: clubIds } } },
    include: {
      player: { include: { club: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-purple-700">Licences</h1>
        <p className="text-gray-500">{province?.name}</p>
      </div>

      <Card>
        <CardContent className="p-6">
          {licenses.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
              Aucune licence dans cette province
            </div>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 font-medium text-gray-500">Joueur</th>
                    <th className="pb-3 font-medium text-gray-500">Club</th>
                    <th className="pb-3 font-medium text-gray-500">Licence</th>
                    <th className="pb-3 font-medium text-gray-500">Expire le</th>
                  </tr>
                </thead>
                <tbody>
                  {licenses.map((license) => (
                    <tr key={license.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 font-medium">
                        {license.player.firstName} {license.player.lastName}
                      </td>
                      <td className="py-3 text-gray-600">{license.player.club.name}</td>
                      <td className="py-3">
                        <Badge variant="licensed">{license.number}</Badge>
                      </td>
                      <td className="py-3 text-gray-600">
                        {new Date(license.expiresAt).toLocaleDateString("fr-FR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
