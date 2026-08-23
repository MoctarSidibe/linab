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
import { Search, User, Download, DollarSign, CheckCircle, XCircle } from "lucide-react"

interface Player {
  id: string
  immatriculation: string | null
  firstName: string
  lastName: string
  dateOfBirth: string | Date
  nationality: string
  category: string | null
  status: string
  paymentStatus: string
  bordereauUrl: string | null
  sentToLinabAt: string | Date | null
  forwardedToTreasurerAt: string | Date | null
  club: {
    name: string
    province: { name: string }
  }
}

interface TreasurerPlayersTableProps {
  players: Player[]
  userRole?: string
}

const paymentLabels: Record<string, { label: string; variant: string }> = {
  pending: { label: "En attente", variant: "pending" },
  paid: { label: "Payé", variant: "paid" },
  rejected: { label: "Rejeté", variant: "rejected" },
  exempted: { label: "Exempté", variant: "exempted" },
}

export function TreasurerPlayersTable({ players, userRole }: TreasurerPlayersTableProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [search, setSearch] = useState("")
  const [paymentFilter, setPaymentFilter] = useState("all")
  const [loadingPay, setLoadingPay] = useState<string | null>(null)
  const isReadOnly = userRole === "treasurer_adjoint"

  const filtered = players.filter((p) => {
    const nameMatch = `${p.firstName} ${p.lastName}`.toLowerCase().includes(search.toLowerCase())
    const payMatch = paymentFilter === "all" || p.paymentStatus === paymentFilter
    return nameMatch && payMatch
  })

  async function updatePaymentStatus(playerId: string, paymentStatus: string) {
    setLoadingPay(playerId)
    try {
      const res = await fetch(`/api/players/${playerId}/payment-status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus }),
      })
      if (!res.ok) {
        const data = await res.json()
        addToast(data.error || "Erreur", "error")
      } else {
        addToast("Statut de paiement mis à jour", "success")
      }
      router.refresh()
    } catch {
      addToast("Erreur lors de la mise à jour", "error")
    } finally {
      setLoadingPay(null)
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
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="w-full sm:w-[200px]">
              <SelectValue placeholder="Tous les paiements" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les paiements</SelectItem>
              <SelectItem value="pending">En attente</SelectItem>
              <SelectItem value="paid">Payé</SelectItem>
              <SelectItem value="rejected">Rejeté</SelectItem>
              <SelectItem value="exempted">Exempté</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="overflow-x-auto">
        <table className="w-full text-sm [&_td]:align-middle [&_th]:align-middle">
          <thead>
            <tr className="border-b border-gray-200 text-left">
              <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Joueur</th>
              <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider hidden md:table-cell">Club</th>
              <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider hidden sm:table-cell">Catégorie</th>
              <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Paiement</th>
              <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider min-w-[300px]">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-gray-400">
                  <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  Aucun dossier trouvé
                </td>
              </tr>
            ) : (
              filtered.map((player) => {
                const ps = paymentLabels[player.paymentStatus] || { label: player.paymentStatus, variant: "default" }

                return (
                  <tr key={player.id} className="border-b border-gray-100 hover:bg-gray-50/60 transition-colors">
                    <td className="py-2 px-3">
                      <div className="font-medium text-gray-800 text-xs">
                        {player.firstName} {player.lastName}
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono">{player.immatriculation || "—"}</div>
                    </td>
                    <td className="py-2 px-3 text-gray-500 text-xs max-w-[160px] truncate hidden md:table-cell">{player.club.name}</td>
                    <td className="py-2 px-3 text-gray-500 text-xs hidden sm:table-cell">{player.category || "—"}</td>
                    <td className="py-2 px-3">
                      <Badge variant={ps.variant as any} className="text-[10px] px-1.5 py-0.5">{ps.label}</Badge>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex gap-1.5 items-center flex-wrap">
                        {/* Payment status actions */}
                        {!isReadOnly && player.paymentStatus !== "paid" && player.paymentStatus !== "exempted" && (
                          <>
                            <Button
                              size="sm"
                              className="h-7 text-xs px-2"
                              onClick={() => updatePaymentStatus(player.id, "paid")}
                              disabled={loadingPay === player.id}
                            >
                              <CheckCircle className="h-3 w-3 mr-0.5" />
                              Marquer Payé
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs px-2"
                              onClick={() => updatePaymentStatus(player.id, "rejected")}
                              disabled={loadingPay === player.id}
                            >
                              <XCircle className="h-3 w-3 mr-0.5" />
                              Rejeter
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs px-2"
                              onClick={() => updatePaymentStatus(player.id, "exempted")}
                              disabled={loadingPay === player.id}
                            >
                              <DollarSign className="h-3 w-3 mr-0.5" />
                              Exempter
                            </Button>
                          </>
                        )}

                        {player.sentToLinabAt && (
                          <span className="text-xs text-blue-600 flex items-center gap-1">
                            <CheckCircle className="h-3 w-3" />
                            Transmis par LINAB
                          </span>
                        )}

                        {/* Bordereau download */}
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
              {filtered.length} dossier{filtered.length > 1 ? "s" : ""}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}