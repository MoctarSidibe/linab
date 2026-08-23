"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Award, RefreshCw, Download, QrCode } from "lucide-react"
import { useToast } from "@/components/ui/toast"

interface License {
  id: string
  number: string
  issuedAt: string
  expiresAt: string
  pdfUrl?: string | null
  player: {
    id: string
    firstName: string
    lastName: string
    club: { name: string; province: { name: string } }
  }
}

export default function FederationLicensesPage() {
  const { addToast } = useToast()
  const [licenses, setLicenses] = useState<License[]>([])
  const [loading, setLoading] = useState(true)
  const [regenerating, setRegenerating] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/admin/licenses")
      .then((r) => r.json())
      .then((data) => {
        setLicenses(Array.isArray(data) ? data : data.licenses || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  async function handleRegenerate(playerId: string) {
    setRegenerating(playerId)
    try {
      const res = await fetch(`/api/players/${playerId}/regenerate-license`, { method: "POST" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("PDF régénéré avec succès", "success")
    } catch (err: any) {
      addToast(err.message, "error")
    } finally {
      setRegenerating(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-amber-700">Licences Officielles</h1>
        <p className="text-gray-500">Toutes les licences délivrées</p>
      </div>

      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-400">Chargement...</div>
          ) : licenses.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
              Aucune licence délivrée
            </div>
          ) : (
            <div className="overflow-x-auto">
            <table className="w-full text-sm [&_td]:align-middle [&_th]:align-middle">
              <thead>
                <tr className="border-b border-gray-200 text-left">
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">N° Licence</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Joueur</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Club</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Ligue Prov.</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Délivrée le</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Expire le</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {licenses.map((license) => (
                  <tr key={license.id} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="py-2 px-3">
                      <Badge variant="licensed" className="text-[10px] px-1.5 py-0.5">{license.number}</Badge>
                    </td>
                    <td className="py-2 px-3">
                      <a href={`/dashboard/players/${license.player.id}`} className="font-medium text-blue-600 hover:text-blue-800 text-xs">
                        {license.player.firstName} {license.player.lastName}
                      </a>
                    </td>
                    <td className="py-2 px-3 text-gray-500 text-xs">{license.player.club.name}</td>
                    <td className="py-2 px-3 text-gray-500 text-xs">{license.player.club.province.name}</td>
                    <td className="py-2 px-3 text-gray-500 text-xs">
                      {new Date(license.issuedAt).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="py-2 px-3 text-gray-500 text-xs">
                      {new Date(license.expiresAt).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex gap-1.5 items-center">
                        <a
                          href={`/player/${license.player.id}`}
                          target="_blank"
                          className="inline-flex items-center text-gray-400 hover:text-gray-600"
                          title="Voir la carte joueur"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                        </a>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs px-2"
                          onClick={() => handleRegenerate(license.player.id)}
                          disabled={regenerating === license.player.id}
                        >
                          <RefreshCw className={`h-3 w-3 mr-0.5 ${regenerating === license.player.id ? "animate-spin" : ""}`} />
                          {regenerating === license.player.id ? "..." : "PDF"}
                        </Button>
                        {license.pdfUrl && (
                          <a href={`/api/players/${license.player.id}/license-pdf`} target="_blank">
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                              <Download className="h-3 w-3" />
                            </Button>
                          </a>
                        )}
                      </div>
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
