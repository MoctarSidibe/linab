import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Award, User, Shield, Hash, Calendar, MapPin, Building2, Ruler, Weight } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function PlayerPublicPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      club: {
        include: {
          province: true,
        },
      },
      license: true,
    },
  })

  if (!player) notFound()

  const fields = [
    { icon: User, label: "Nom", value: `${player.firstName} ${player.lastName}` },
    { icon: Hash, label: "Immatriculation", value: player.immatriculation || "N/A" },
    { icon: Calendar, label: "Date de naissance", value: player.dateOfBirth.toLocaleDateString("fr-FR") },
    { icon: MapPin, label: "Nationalite", value: player.nationality },
    { icon: Shield, label: "Categorie", value: player.category || "N/A" },
    { icon: Award, label: "Poste", value: player.position || "N/A" },
    { icon: Building2, label: "Club", value: player.club.name },
    { icon: Building2, label: "Province", value: player.club.province.name },
    { icon: Ruler, label: "Taille", value: player.height ? `${player.height} cm` : "N/A" },
    { icon: Weight, label: "Poids", value: player.weight ? `${player.weight} kg` : "N/A" },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-800 via-yellow-600 to-blue-800 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-2xl border-0 overflow-hidden">
        <div className="h-2 bg-gradient-to-r from-green-500 via-yellow-400 to-blue-500" />
        <div className="flex items-center justify-center gap-4 pt-4">
          <img src="/fegabo-logo.png" alt="FAGABAB Logo" className="w-16 h-16 rounded-full border-2 border-white/20 shadow object-cover" />
          <img src="/linab-logo.png" alt="LINAB Logo" className="w-16 h-16 rounded-full border-2 border-white/20 shadow object-cover" />
        </div>
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center mb-3">
            {player.photoUrl ? (
              <img
                src={player.photoUrl}
                alt="Photo"
                className="w-28 h-36 object-cover rounded-lg border-2 border-gray-200 shadow-sm"
              />
            ) : (
              <div className="w-28 h-36 bg-gray-100 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300">
                <User className="h-10 w-10 text-gray-400" />
              </div>
            )}
          </div>
          <CardTitle className="text-2xl text-green-800">
            {player.firstName} {player.lastName}
          </CardTitle>
          {player.license && (
            <div className="inline-flex items-center gap-1.5 mt-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
              <Award className="h-4 w-4" />
              Licencie
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {fields.map((f) => {
              const Icon = f.icon
              return (
                <div key={f.label} className="flex items-center gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-gray-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-400 uppercase">{f.label}</p>
                    <p className="text-gray-800 font-medium truncate">{f.value}</p>
                  </div>
                </div>
              )
            })}
          </div>

          {player.license && (
            <div className="mt-6 p-4 bg-amber-50 rounded-lg border border-amber-200">
              <p className="text-sm font-semibold text-amber-800">Licence</p>
              <p className="text-xs text-amber-600 mt-1">N° {player.license.number}</p>
              <p className="text-xs text-amber-600">
                Valable du {player.license.issuedAt.toLocaleDateString("fr-FR")} au{" "}
                {player.license.expiresAt.toLocaleDateString("fr-FR")}
              </p>
              {player.license.pdfUrl && (
                <a
                  href={player.license.pdfUrl}
                  target="_blank"
                  className="mt-2 inline-block text-xs text-blue-600 underline"
                >
                  Telecharger la licence (PDF)
                </a>
              )}
            </div>
          )}

          <p className="text-center text-[10px] text-gray-400 mt-6">
            FAGABAB - LINAB &middot; Carte de joueur
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
