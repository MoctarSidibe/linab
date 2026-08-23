"use client"

import { useState } from "react"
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
import { Search, CheckCircle, XCircle, ArrowUpRight, User, Download, Pencil, Trash2, FileText, QrCode, Send } from "lucide-react"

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
  paymentStatus: string
  bordereauUrl: string | null
  sentToLinabAt: string | Date | null
  forwardedToTreasurerAt: string | Date | null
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
}

const readOnlyRoles = ["vice_president", "secretaire_general_adjoint", "treasurer_adjoint"]

const statusLabels: Record<string, { label: string; variant: string }> = {
  draft: { label: "Brouillon", variant: "draft" },
  submitted: { label: "Soumis", variant: "submitted" },
  province_approved: { label: "Approuvé Province", variant: "province_approved" },
  linab_approved: { label: "Approuvé LINAB", variant: "linab_approved" },
  licensed: { label: "Licencié", variant: "licensed" },
  rejected: { label: "Rejeté", variant: "rejected" },
}

export function PlayersTable({ players, userRole }: PlayersTableProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [loading, setLoading] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  const filtered = players.filter((p) => {
    const nameMatch = `${p.firstName} ${p.lastName}`.toLowerCase().includes(search.toLowerCase())
    const statusMatch = statusFilter === "all" || p.status === statusFilter
    return nameMatch && statusMatch
  })

  async function sendToLinab(playerId: string) {
    setLoading(playerId)
    try {
      const res = await fetch(`/api/players/${playerId}/send-to-linab`, {
        method: "POST",
      })
      if (!res.ok) {
        const data = await res.json()
        addToast(data.error || "Erreur", "error")
      } else {
        addToast("Dossier envoyé à l'administration LINAB", "success")
      }
      router.refresh()
    } catch {
      addToast("Erreur lors de l'envoi", "error")
    } finally {
      setLoading(null)
    }
  }

  async function forwardToTreasurer(playerId: string) {
    setLoading(playerId)
    try {
      const res = await fetch(`/api/players/${playerId}/forward-to-treasurer`, {
        method: "POST",
      })
      if (!res.ok) {
        const data = await res.json()
        addToast(data.error || "Erreur", "error")
      } else {
        addToast("Dossier transmis au trésorier", "success")
      }
      router.refresh()
    } catch {
      addToast("Erreur lors de la transmission", "error")
    } finally {
      setLoading(null)
    }
  }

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

  const getActionsWithSend = (player: Player) => {
    const status = player.status
    const actions: { label: string; onClick: () => void; variant?: "outline" | "default" }[] = []

    // Read-only roles cannot perform any actions
    if (readOnlyRoles.includes(userRole)) return actions

    if (userRole === "club_admin" && status === "draft") {
      actions.push({ label: "Soumettre", onClick: () => updateStatus(player.id, "submitted"), variant: "default" })
    }

    if (userRole === "club_admin" && status === "rejected") {
      actions.push({ label: "Reprendre", onClick: () => updateStatus(player.id, "draft"), variant: "outline" })
    }

    if (userRole === "province_admin" && status === "submitted" && !player.sentToLinabAt) {
      actions.push({ label: "Envoyer au SG", onClick: () => sendToLinab(player.id), variant: "default" })
    }

    if (userRole === "secretaire_general" && status === "province_approved") {
      if (!player.forwardedToTreasurerAt) {
        actions.push({ label: "Transmettre au trésorier", onClick: () => forwardToTreasurer(player.id), variant: "default" })
      } else if (player.paymentStatus === "paid" || player.paymentStatus === "exempted") {
        actions.push({ label: "Approuver", onClick: () => updateStatus(player.id, "linab_approved"), variant: "default" })
        actions.push({ label: "Rejeter", onClick: () => updateStatus(player.id, "rejected"), variant: "outline" })
      }
    }

    if (userRole === "secretaire_general" && status === "linab_approved") {
      actions.push({ label: "Retourner", onClick: () => updateStatus(player.id, "province_approved"), variant: "outline" })
    }

    if (userRole === "president_linab" && status === "linab_approved") {
      actions.push({ label: "Délivrer Licence", onClick: () => updateStatus(player.id, "licensed"), variant: "default" })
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
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row gap-4 mb-4">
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
            <SelectTrigger className="w-full sm:w-[180px]">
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

          <div className="overflow-x-auto">
          <table className="w-full text-sm [&_td]:align-middle [&_th]:align-middle">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider w-[140px]">Immatriculation</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider w-[180px]">Joueur</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider w-[160px] hidden md:table-cell">Club</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider w-[150px] hidden lg:table-cell">Ligue Prov.</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider w-[120px] hidden sm:table-cell">Catégorie</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider w-[130px]">Statut</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider min-w-[200px]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    Aucun joueur trouvé
                  </td>
                </tr>
              ) : (
                filtered.map((player) => {
                  const s = statusLabels[player.status] || { label: player.status, variant: "default" }
                  const actions = getActionsWithSend(player)

                  return (
                    <tr key={player.id} className="border-b border-gray-100 hover:bg-gray-50/60 transition-colors">
                      <td className="py-2 px-3 font-mono text-xs text-gray-500">
                        <a
                          href={`/player/${player.id}`}
                          target="_blank"
                          className="text-blue-600 hover:underline"
                        >
                          {player.immatriculation || "—"}
                        </a>
                      </td>
                      <td className="py-2 px-3 max-w-[180px]">
                        <a href={`/dashboard/players/${player.id}`} className="font-medium text-blue-600 hover:text-blue-800 truncate block text-xs">
                          {player.firstName} {player.lastName}
                        </a>
                        <div className="text-[11px] text-gray-400 truncate">{player.nationality}</div>
                      </td>
                      <td className="py-2 px-3 text-gray-500 text-xs max-w-[160px] truncate hidden md:table-cell">{player.club.name}</td>
                      <td className="py-2 px-3 text-gray-500 text-xs max-w-[150px] truncate hidden lg:table-cell">{player.club.province.name}</td>
                      <td className="py-2 px-3 text-gray-500 text-xs hidden sm:table-cell">{player.category || "—"}</td>
                      <td className="py-2 px-3">
                        <Badge variant={s.variant as any} className="text-[10px] px-1.5 py-0.5">{s.label}</Badge>
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex gap-1.5 whitespace-nowrap items-center">
                          <a
                            href={`/player/${player.id}`}
                            target="_blank"
                            className="inline-flex items-center text-gray-400 hover:text-gray-600"
                            title="Voir la carte joueur"
                          >
                            <QrCode className="h-3.5 w-3.5" />
                          </a>
                          {actions.map((action) => (
                            <Button
                              key={action.label}
                              size="sm"
                              className="h-7 text-xs px-2"
                              variant={action.variant === "outline" ? "outline" : "default"}
                              onClick={action.onClick}
                              disabled={loading === player.id}
                            >
                              {loading === player.id ? (
                                "..."
                              ) : action.label.includes("Rejeter") ? (
                                <XCircle className="h-3 w-3 mr-0.5" />
                              ) : action.label.includes("Approuver") || action.label.includes("Délivrer") ? (
                                <CheckCircle className="h-3 w-3 mr-0.5" />
                              ) : (
                                <ArrowUpRight className="h-3 w-3 mr-0.5" />
                              )}
                              {action.label}
                            </Button>
                          ))}
                          {player.sentToLinabAt && !player.forwardedToTreasurerAt && (userRole === "province_admin" || userRole === "club_admin") && (
                            <span className="text-xs text-blue-600 flex items-center gap-1">
                              <Send className="h-3 w-3" />
                              Envoyé au SG
                            </span>
                          )}
                          {player.forwardedToTreasurerAt && (userRole === "secretaire_general" || userRole === "secretaire_general_adjoint") && (
                            <span className="text-xs text-amber-600 flex items-center gap-1">
                              <Send className="h-3 w-3" />
                              Transmis au trésorier
                            </span>
                          )}
                          {player.bordereauUrl && (
                            <a
                              href={`/api/players/${player.id}/bordereau`}
                              target="_blank"
                              className="inline-flex items-center gap-0.5 text-[11px] text-blue-600 hover:underline"
                            >
                              <Download className="h-3 w-3" />
                              Bordereau
                            </a>
                          )}
                          {player.status === "licensed" && player.license?.pdfUrl && (
                            <a
                              href={`/api/players/${player.id}/license-pdf`}
                              target="_blank"
                              className="inline-flex items-center gap-0.5 text-[11px] text-green-600 hover:underline"
                            >
                              <Download className="h-3 w-3" />
                              PDF
                            </a>
                          )}
                          {userRole === "club_admin" && (player.status === "draft" || player.status === "rejected") && (
                            <>
                              <a
                                href={`/dashboard/club/players/${player.id}/edit`}
                                className="inline-flex items-center gap-0.5 text-[11px] text-blue-600 hover:underline"
                              >
                                <Pencil className="h-3 w-3" />
                                Editer
                              </a>
                              <button
                                onClick={() => handleDelete(player.id)}
                                disabled={deleting === player.id}
                                className="inline-flex items-center gap-0.5 text-[11px] text-red-600 hover:underline"
                              >
                                <Trash2 className="h-3 w-3" />
                                {deleting === player.id ? "..." : "Suppr."}
                              </button>
                            </>
                          )}
                          {actions.length === 0 && player.status !== "licensed" && !player.sentToLinabAt && !player.forwardedToTreasurerAt && (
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
        {filtered.length > 0 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-400">
              {filtered.length} joueur{filtered.length > 1 ? "s" : ""}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
