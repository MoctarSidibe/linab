import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Settings, Database, User, Shield } from "lucide-react"

export const dynamic = 'force-dynamic'

export default function LinabSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a5632]">Paramètres</h1>
        <p className="text-gray-500">Configuration de la plateforme LINAB</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <User className="h-5 w-5 text-green-600" />
            </div>
            <CardTitle className="text-base">Gestion des Utilisateurs</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">
              Créez et gérez les comptes administrateurs pour la plateforme. Chaque rôle
              (LINAB, Province, Club, Fédération) dispose d&apos;un accès adapté à ses besoins.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
              <Shield className="h-5 w-5 text-blue-600" />
            </div>
            <CardTitle className="text-base">Permissions & Rôles</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">
              Définissez les permissions pour chaque niveau hiérarchique :
              Club → Province → LINAB → Fédération.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
              <Database className="h-5 w-5 text-purple-600" />
            </div>
            <CardTitle className="text-base">Base de données</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">
              Statistiques et gestion de la base de données. Suivi des données
              et synchronisation avec la Fédération.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
              <Settings className="h-5 w-5 text-amber-600" />
            </div>
            <CardTitle className="text-base">Configuration Générale</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-500">
              Paramètres généraux de la plateforme : saison en cours,
              dates limites, notifications et préférences système.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
