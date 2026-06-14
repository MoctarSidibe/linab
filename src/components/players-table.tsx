"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/components/ui/toast"
import { Search, CheckCircle, XCircle, ArrowUpRight, User, Download, Pencil, Trash2 } from "lucide-react"

interface Player {
  id: string
  immatriculation: string | null
  firstName: string
  lastName: string
  dateOfBirth: string | Date
  nationality: string
  category: string | null
  qualificationDate: string | Date | null
  position: string | null
  status: string
  club: {
    name: string
    province: { name: string }
  }
  license: { number: string; pdfUrl?: string | null } | null
  photoUrl?: string | null
}

interface PlayersTableProps {
  players: Player[]
  userRole: string
  canApprove?: boolean
}

const statusLabels: Record<string, { label: string; variant: string }> = {
  draft: { label: "Brouillon", variant: "draft" },
  submitted: { label: "Soumis", variant: "submitted" },
  province_approved: { label: "Approuvé Province", variant: "province_approved" },
  linab_approved: { label: "Approuvé LINAB", variant: "linab_approved" },
  licensed: { label: "Licencié", variant: "licensed" },
  rejected: { label: "Rejeté", variant: "rejected" },
}

const PAGE_SIZE = 15

export function PlayersTable({ players, userRole, canApprove }: PlayersTableProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [loading, setLoading] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [page, setPage] = useState(0)

  const filtered = players.filter((p) => {
    const nameMatch = `${p.firstName} ${p.lastName}`.toLowerCase().includes(search.toLowerCase())
    const statusMatch = statusFilter === "all" || p.status === statusFilter
    return nameMatch && statusMatch
  })

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)

  // Reset page on filter change
  useEffect(() => { setPage(0) }, [search, statusFilter])

  async function updateStatus(playerId: string, newStatus: string) {
    setLoading(playerId)
    try {
      const res = await fetch(`/api/players/${playerId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      })
      if (!res.ok) {
        const data = await res.json()
        addToast(data.error || "Erreur", "error")
      } else {
        addToast("Statut mis à jour avec succès", "success")
      }
      router.refresh()
    } catch {
      addToast("Erreur lors de la mise à jour", "error")
    } finally {
      setLoading(null)
    }
  }

  const getActionButtons = (player: Player) => {
    const status = player.status
    const actions: { label: string; status: string; variant?: "outline" | "default" }[] = []

    if (userRole === "club_admin" && status === "draft") {
      actions.push({ label: "Soumettre", status: "submitted", variant: "default" })
    }

    if (userRole === "club_admin" && status === "rejected") {
      actions.push({ label: "Reprendre", status: "draft", variant: "outline" })
    }

    if (userRole === "province_admin" && status === "submitted") {
      actions.push({ label: "Approuver", status: "province_approved", variant: "default" })
      actions.push({ label: "Rejeter", status: "rejected", variant: "outline" })
    }

    if (userRole === "linab_admin" && status === "province_approved") {
      actions.push({ label: "Approuver", status: "linab_approved", variant: "default" })
      actions.push({ label: "Rejeter", status: "rejected", variant: "outline" })
    }

    if (userRole === "federation_admin" && status === "linab_approved") {
      actions.push({ label: "Délivrer Licence", status: "licensed", variant: "default" })
    }

    return actions
  }

  async function handleDelete(playerId: string) {
    if (!confirm("Confirmer la suppression de ce joueur ?")) return
    setDeleting(playerId)
    try {
      const res = await fetch(`/api/players/${playerId}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        addToast(data.error || "Erreur", "error")
      } else {
        addToast("Joueur supprimé avec succès", "success")
      }
      router.refresh()
    } catch {
      addToast("Erreur lors de la suppression", "error")
    } finally {
      setDeleting(null)
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Rechercher un joueur..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Tous les statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="draft">Brouillon</SelectItem>
              <SelectItem value="submitted">Soumis</SelectItem>
              <SelectItem value="province_approved">Approuvé Province</SelectItem>
              <SelectItem value="linab_approved">Approuvé LINAB</SelectItem>
              <SelectItem value="licensed">Licencié</SelectItem>
              <SelectItem value="rejected">Rejeté</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="pb-3 font-medium text-gray-500">Immatriculation</th>
                <th className="pb-3 font-medium text-gray-500">Joueur</th>
                <th className="pb-3 font-medium text-gray-500">Club</th>
                <th className="pb-3 font-medium text-gray-500">Province</th>
                <th className="pb-3 font-medium text-gray-500">Categorie</th>
                <th className="pb-3 font-medium text-gray-500">Statut</th>
                <th className="pb-3 font-medium text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    Aucun joueur trouvé
                  </td>
                </tr>
              ) : (
                paged.map((player) => {
                  const s = statusLabels[player.status] || { label: player.status, variant: "default" }
                  const actions = getActionButtons(player)

                  return (
                    <tr key={player.id} className="border-b hover:bg-gray-50 transition-colors">
                      <td className="py-3 font-mono text-xs">
                        <a
                          href={`/player/${player.id}`}
                          target="_blank"
                          className="text-blue-600 hover:underline"
                        >
                          {player.immatriculation || "—"}
                        </a>
                      </td>
                      <td className="py-3">
                        <a href={`/dashboard/players/${player.id}`} className="font-medium text-blue-600 hover:underline">
                          {player.firstName} {player.lastName}
                        </a>
                        <div className="text-xs text-gray-400">{player.nationality}</div>
                      </td>
                      <td className="py-3 text-gray-600">{player.club.name}</td>
                      <td className="py-3 text-gray-600">{player.club.province.name}</td>
                      <td className="py-3 text-gray-600">{player.category || "—"}</td>
                      <td className="py-3">
                        <Badge variant={s.variant as any}>{s.label}</Badge>
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          {canApprove &&
                            actions.map((action) => (
                              <Button
                                key={action.status}
                                size="sm"
                                variant={action.variant === "outline" ? "outline" : "default"}
                                onClick={() => updateStatus(player.id, action.status)}
                                disabled={loading === player.id}
                              >
                                {loading === player.id ? (
                                  "..."
                                ) : action.status === "rejected" ? (
                                  <XCircle className="h-3 w-3 mr-1" />
                                ) : action.status === "licensed" || action.status === "province_approved" || action.status === "linab_approved" ? (
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                ) : (
                                  <ArrowUpRight className="h-3 w-3 mr-1" />
                                )}
                                {action.label}
                              </Button>
                            ))}
                          {player.status === "licensed" && player.license?.pdfUrl && (
                            <a
                              href={player.license.pdfUrl}
                              target="_blank"
                              className="inline-flex items-center gap-1 text-xs text-green-600 hover:underline"
                            >
                              <Download className="h-3 w-3" />
                              PDF
                            </a>
                          )}
                          {userRole === "club_admin" && (player.status === "draft" || player.status === "rejected") && (
                            <>
                              <a
                                href={`/dashboard/club/players/${player.id}/edit`}
                                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline mr-2"
                              >
                                <Pencil className="h-3 w-3" />
                                Editer
                              </a>
                              <button
                                onClick={() => handleDelete(player.id)}
                                disabled={deleting === player.id}
                                className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                              >
                                <Trash2 className="h-3 w-3" />
                                {deleting === player.id ? "..." : "Suppr."}
                              </button>
                            </>
                          )}
                          {!canApprove && actions.length === 0 && player.status !== "licensed" && (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t">
            <p className="text-sm text-gray-500">
              {filtered.length} joueur{filtered.length > 1 ? "s" : ""} — Page {page + 1}/{totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Précédent
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-1 text-sm border rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
