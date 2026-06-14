"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LicensePreviewModal } from "@/components/license-preview-modal"
import { useToast } from "@/components/ui/toast"
import { Search, Award, Eye, FileText, CheckCircle2, XCircle } from "lucide-react"

interface Player {
  id: string
  firstName: string
  lastName: string
  immatriculation?: string | null
  dateOfBirth: string
  nationality: string
  category?: string | null
  position?: string | null
  photoUrl?: string | null
  status: string
  club: { id: string; name: string; province: { id: string; name: string } }
  license?: { id: string; number: string; pdfUrl?: string | null } | null
}

export default function DeliverLicensesPage() {
  const router = useRouter()
  const { addToast } = useToast()
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null)
  const [issuing, setIssuing] = useState(false)

  useEffect(() => {
    fetch("/api/players?status=linab_approved")
      .then((r) => r.json())
      .then((data) => {
        setPlayers(Array.isArray(data) ? data : data.players || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const filtered = players.filter(
    (p) =>
      p.firstName.toLowerCase().includes(search.toLowerCase()) ||
      p.lastName.toLowerCase().includes(search.toLowerCase()) ||
      p.immatriculation?.toLowerCase().includes(search.toLowerCase()),
  )

  async function handleLicense(player: Player) {
    setIssuing(true)
    try {
      const res = await fetch(`/api/players/${player.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "licensed" }),
      })
      if (res.ok) {
        setPlayers((prev) => prev.filter((p) => p.id !== player.id))
        setSelectedPlayer(null)
        addToast("Licence délivrée avec succès", "success")
        router.refresh()
      } else {
        const data = await res.json()
        addToast(data.error || "Erreur lors de la délivrance", "error")
      }
    } catch {
      addToast("Erreur lors de la délivrance", "error")
    } finally {
      setIssuing(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-amber-700">Délivrance de Licences</h1>
        <p className="text-gray-500">
          Prévisualisez et délivrez les licences aux joueurs approuvés par LINAB
        </p>
      </div>

      <div className="flex gap-4 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Rechercher un joueur..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-6">
          {loading ? (
            <div className="text-center py-12 text-gray-400">Chargement...</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <Award className="h-8 w-8 mx-auto mb-2 opacity-50" />
              {search ? "Aucun joueur trouvé" : "Aucun joueur en attente de licence"}
            </div>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-3 font-medium text-gray-500">Joueur</th>
                    <th className="pb-3 font-medium text-gray-500">Immatriculation</th>
                    <th className="pb-3 font-medium text-gray-500">Club</th>
                    <th className="pb-3 font-medium text-gray-500">Province</th>
                    <th className="pb-3 font-medium text-gray-500">Catégorie</th>
                    <th className="pb-3 font-medium text-gray-500">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((player) => (
                    <tr key={player.id} className="border-b hover:bg-gray-50">
                      <td className="py-3">
                        <div className="font-medium">
                          {player.firstName} {player.lastName}
                        </div>
                        <div className="text-xs text-gray-400">{player.nationality}</div>
                      </td>
                      <td className="py-3">
                        <Badge variant="outline">{player.immatriculation || "—"}</Badge>
                      </td>
                      <td className="py-3 text-gray-600">{player.club.name}</td>
                      <td className="py-3 text-gray-600">{player.club.province.name}</td>
                      <td className="py-3 text-gray-600">{player.category || "—"}</td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setSelectedPlayer(player)}
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            Aperçu
                          </Button>
                          <Button
                            size="sm"
                            className="bg-amber-600 hover:bg-amber-700"
                            onClick={() => {
                              setSelectedPlayer(player)
                            }}
                          >
                            <Award className="h-3 w-3 mr-1" />
                            Délivrer
                          </Button>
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

      <LicensePreviewModal
        player={selectedPlayer}
        open={!!selectedPlayer}
        onClose={() => setSelectedPlayer(null)}
        onConfirm={() => selectedPlayer && handleLicense(selectedPlayer)}
        loading={issuing}
      />
    </div>
  )
}
