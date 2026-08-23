import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { User, Shield, Building2, Award, Calendar, Ruler, Weight, Download, FileText, ArrowLeft, DollarSign, CheckCircle, Clock } from "lucide-react"

export const dynamic = 'force-dynamic'

const statusLabels: Record<string, { label: string; variant: string }> = {
  draft: { label: "Brouillon", variant: "draft" },
  submitted: { label: "Soumis", variant: "submitted" },
  province_approved: { label: "Approuvé Province", variant: "province_approved" },
  linab_approved: { label: "Approuvé LINAB", variant: "linab_approved" },
  licensed: { label: "Licencié", variant: "licensed" },
  rejected: { label: "Rejeté", variant: "rejected" },
}

const paymentLabels: Record<string, { label: string; variant: string }> = {
  pending: { label: "En attente", variant: "pending" },
  paid: { label: "Payé", variant: "paid" },
  rejected: { label: "Rejeté", variant: "rejected" },
  exempted: { label: "Exempté", variant: "exempted" },
}

export default async function PlayerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const { id } = await params

  const player = await prisma.player.findUnique({
    where: { id },
    include: {
      club: { include: { province: true } },
      license: true,
    },
  })

  if (!player) return <div>Joueur introuvable</div>

  const role = session.user.role
  const statusInfo = statusLabels[player.status] || { label: player.status, variant: "default" }
  const canEdit = role === "club_admin" && player.clubId === session.user.clubId && (player.status === "draft" || player.status === "rejected")

  const backMap: Record<string, string> = {
    club_admin: "/dashboard/club/players",
    admin_technique: "/dashboard/linab/players",
    province_admin: "/dashboard/province/players",
    secretaire_general: "/dashboard/secretaire",
    president_linab: "/dashboard/directeur",
    vice_president: "/dashboard/directeur",
    secretaire_general_adjoint: "/dashboard/secretaire",
    treasurer: "/dashboard/treasurer/players",
    treasurer_adjoint: "/dashboard/treasurer/players",
    communication: "/dashboard/communication",
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 min-w-0">
          <Link href={backMap[role] || "/dashboard"} className="text-gray-400 hover:text-gray-600">
            <ArrowLeft className="h-5 w-5 shrink-0" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 truncate">{player.firstName} {player.lastName}</h1>
            <div className="text-sm text-gray-500 truncate">{player.immatriculation} — <Badge variant={statusInfo.variant as any}>{statusInfo.label}</Badge></div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canEdit && (
            <Link href={`/dashboard/club/players/${player.id}/edit`}>
              <Button size="sm" variant="outline">
                <FileText className="h-4 w-4 mr-1" />
                Modifier
              </Button>
            </Link>
          )}
          {player.bordereauUrl && (
            <a href={`/api/players/${player.id}/bordereau`} target="_blank">
              <Button size="sm" variant="outline">
                <Download className="h-4 w-4 mr-1" />
                Bordereau
              </Button>
            </a>
          )}
          {player.status === "licensed" && player.license?.pdfUrl && (
            <a href={`/api/players/${player.id}/license-pdf`} target="_blank">
              <Button size="sm">
                <Download className="h-4 w-4 mr-1" />
                Licence PDF
              </Button>
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Photo */}
        <Card>
          <CardContent className="p-6 flex flex-col items-center">
            <div className="w-48 h-56 rounded-xl overflow-hidden border-2 border-gray-200 mb-4 bg-gray-50">
              {player.photoUrl ? (
                <img src={player.photoUrl} alt="Photo" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <User className="h-12 w-12" />
                </div>
              )}
            </div>
            <div className="text-center">
              <div className="font-semibold text-gray-800">{player.firstName} {player.lastName}</div>
              <div className="text-sm text-gray-500">{player.nationality}</div>
            </div>
          </CardContent>
        </Card>

        {/* Info */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Informations personnelles</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-400">Prénom</span>
                <p className="font-medium">{player.firstName}</p>
              </div>
              <div>
                <span className="text-gray-400">Nom</span>
                <p className="font-medium">{player.lastName}</p>
              </div>
              <div>
                <span className="text-gray-400">Date de naissance</span>
                <p className="font-medium">{new Date(player.dateOfBirth).toLocaleDateString("fr-FR")}</p>
              </div>
              <div>
                <span className="text-gray-400">Nationalité</span>
                <p className="font-medium">{player.nationality}</p>
              </div>
              <div>
                <span className="text-gray-400">Taille</span>
                <p className="font-medium">{player.height ? `${player.height} cm` : "—"}</p>
              </div>
              <div>
                <span className="text-gray-400">Poids</span>
                <p className="font-medium">{player.weight ? `${player.weight} kg` : "—"}</p>
              </div>
              <div>
                <span className="text-gray-400">Email</span>
                <p className="font-medium">{player.email || "—"}</p>
              </div>
              <div>
                <span className="text-gray-400">Téléphone</span>
                <p className="font-medium">{player.phone || "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Club & License */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Building2 className="h-4 w-4 text-gray-400" />
              Club
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-gray-400">Club</span>
              <p className="font-medium">{player.club.name}</p>
            </div>
            <div>
              <span className="text-gray-400">Ligue Provinciale</span>
              <p className="font-medium">{player.club.province.name}</p>
            </div>
            <div>
              <span className="text-gray-400">Catégorie</span>
              <p className="font-medium">{player.category || "—"}</p>
            </div>
            <div>
              <span className="text-gray-400">Poste</span>
              <p className="font-medium">{player.position || "—"}</p>
            </div>
            {player.qualificationDate && (
              <div>
                <span className="text-gray-400">Date de qualification</span>
                <p className="font-medium">{new Date(player.qualificationDate).toLocaleDateString("fr-FR")}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* License Info */}
        {player.license && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                Licence
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div>
                <span className="text-gray-400">Numéro</span>
                <p className="font-medium">{player.license.number}</p>
              </div>
              <div>
                <span className="text-gray-400">Délivrée le</span>
                <p className="font-medium">{new Date(player.license.issuedAt).toLocaleDateString("fr-FR")}</p>
              </div>
              <div>
                <span className="text-gray-400">Expire le</span>
                <p className="font-medium">{new Date(player.license.expiresAt).toLocaleDateString("fr-FR")}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Payment Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-rose-500" />
              Paiement
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div>
              <span className="text-gray-400">Statut du paiement</span>
              <p className="mt-0.5">
                <Badge variant={(paymentLabels[player.paymentStatus]?.variant || "default") as any}>
                  {paymentLabels[player.paymentStatus]?.label || player.paymentStatus}
                </Badge>
              </p>
            </div>
            {player.sentToLinabAt && (
              <div>
                <span className="text-gray-400">Envoyé à LINAB le</span>
                <p className="font-medium">{new Date(player.sentToLinabAt).toLocaleDateString("fr-FR")}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Documents */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-400" />
              Documents
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {player.identityDoc ? (
              <a href={player.identityDoc} target="_blank" className="flex items-center gap-2 text-blue-600 hover:underline">
                <FileText className="h-4 w-4" />
                Pièce d'identité
              </a>
            ) : (
              <p className="text-gray-400">Aucun document</p>
            )}
            {player.birthCert && (
              <a href={player.birthCert} target="_blank" className="flex items-center gap-2 text-blue-600 hover:underline">
                <FileText className="h-4 w-4" />
                Acte de naissance
              </a>
            )}
          </CardContent>
        </Card>

        {/* Audit trail — who acted at each step (survives title removal / account deletion) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-500" />
              Historique des interventions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {[
              ["Dossier créé par", player.createdByName],
              ["Soumis par", player.submittedByName],
              ["Approuvé par la ligue provinciale", player.provinceApprovedByName],
              ["Transmis au trésorier par", player.forwardedByName],
              ["Paiement validé par", player.paymentByName],
              ["Licence délivrée par", player.licensedByName],
            ].map(([label, actor]) => (
              <div key={label} className="flex justify-between gap-4">
                <span className="text-gray-400">{label}</span>
                {actor ? <p className="font-medium text-right">{actor}</p> : <p className="text-gray-300 italic">—</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
