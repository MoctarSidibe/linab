"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LicensePreviewModal } from "@/components/license-preview-modal"
import { useToast } from "@/components/ui/toast"
import { Search, Award, Eye, FileText, CheckCircle2, XCircle, QrCode } from "lucide-react"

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
  club: { id: string; name: string; logoUrl?: string | null; province: { id: string; name: string; logoUrl?: string | null } }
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
  const [seasonLabel, setSeasonLabel] = useState<string | null>(null)

  useEffect(() => {
    fetch("/api/players?status=linab_approved")
      .then((r) => r.json())
      .then((data) => {
        setPlayers(Array.isArray(data) ? data : data.players || [])
        setLoading(false)
      })
      .catch(() => setLoading(false))
    fetch("/api/admin/saisons")
      .then((r) => (r.ok ? r.json() : []))
      .then((saisons: { label: string; active: boolean }[]) => {
        const active = Array.isArray(saisons) ? saisons.find((s) => s.active) ?? saisons[0] : null
        setSeasonLabel(active?.label ?? null)
      })
      .catch(() => {})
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
          Prévisualisez et délivrez les licences aux joueurs approuvés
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
            <div className="overflow-x-auto">
            <table className="w-full text-sm [&_td]:align-middle [&_th]:align-middle">
              <thead>
                <tr className="border-b border-gray-200 text-left">
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Joueur</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Immatriculation</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Club</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Ligue Prov.</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Catégorie</th>
                  <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((player) => (
                  <tr key={player.id} className="border-b border-gray-100 hover:bg-gray-50/60">
                    <td className="py-2 px-3">
                      <a href={`/dashboard/players/${player.id}`} className="font-medium text-blue-600 hover:text-blue-800 text-xs">
                        {player.firstName} {player.lastName}
                      </a>
                      <div className="text-[11px] text-gray-400">{player.nationality}</div>
                    </td>
                    <td className="py-2 px-3">
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0.5">{player.immatriculation || "—"}</Badge>
                    </td>
                    <td className="py-2 px-3 text-gray-500 text-xs">{player.club.name}</td>
                    <td className="py-2 px-3 text-gray-500 text-xs">{player.club.province.name}</td>
                    <td className="py-2 px-3 text-gray-500 text-xs">{player.category || "—"}</td>
                    <td className="py-2 px-3">
                      <div className="flex gap-1.5 items-center">
                        <a
                          href={`/player/${player.id}`}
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
                          onClick={() => setSelectedPlayer(player)}
                        >
                          <Eye className="h-3 w-3 mr-0.5" />
                          Aperçu
                        </Button>
                        <Button
                          size="sm"
                          className="bg-amber-600 hover:bg-amber-700 h-7 text-xs px-2"
                          onClick={() => setSelectedPlayer(player)}
                        >
                          <Award className="h-3 w-3 mr-0.5" />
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
        seasonLabel={seasonLabel}
      />
    </div>
  )
}
