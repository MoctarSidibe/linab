import { prisma } from "@/lib/prisma"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Award, QrCode } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function LinabLicensesPage() {
  const licenses = await prisma.license.findMany({
    include: {
      player: {
        include: {
          club: { include: { province: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a5632]">Licences</h1>
        <p className="text-gray-500">Gestion des licences des joueurs</p>
      </div>

      <Card>
        <CardContent className="p-6">
          {licenses.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
              Aucune licence délivrée
            </div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full text-sm [&_td]:align-middle [&_th]:align-middle">
              <thead>
                <tr className="border-b border-gray-200 text-left">
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Joueur</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Club</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Ligue Prov.</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">N° Licence</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Expire le</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider w-10"></th>
                </tr>
              </thead>
              <tbody>
                {licenses.map((license) => (
                  <tr key={license.id} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="py-2 px-3">
                      <a href={`/dashboard/players/${license.player.id}`} className="font-medium text-blue-600 hover:text-blue-800 text-xs">
                        {license.player.firstName} {license.player.lastName}
                      </a>
                    </td>
                    <td className="py-2 px-3 text-gray-500 text-xs">{license.player.club.name}</td>
                    <td className="py-2 px-3 text-gray-500 text-xs">{license.player.club.province.name}</td>
                    <td className="py-2 px-3">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">{license.number}</Badge>
                    </td>
                    <td className="py-2 px-3 text-gray-500 text-xs">
                      {new Date(license.expiresAt).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="py-2 px-3">
                      <a
                        href={`/player/${license.player.id}`}
                        target="_blank"
                        className="inline-flex items-center text-gray-400 hover:text-gray-600"
                        title="Voir la carte joueur"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                      </a>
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
