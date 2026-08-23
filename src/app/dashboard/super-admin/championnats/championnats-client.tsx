"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/toast"
import { GenderBadge, genderOptions } from "@/components/gender-badge"
import { Plus, Trophy, Pencil, Trash2, X } from "lucide-react"

interface LinkedClub {
  id: string
  name: string
  code: string
  province: { name: string }
}

interface Championnat {
  id: string
  name: string
  gender: "HOMME" | "FEMME"
  saison?: { id: string; label: string } | null
  _count: { clubs: number }
  clubs: LinkedClub[]
}

interface SaisonRow {
  id: string
  label: string
  active: boolean
}

interface AllClub {
  id: string
  name: string
  code: string
  championnatId: string | null
  province: { name: string }
}

interface Props {
  championnats: Championnat[]
  clubs: AllClub[]
  saisons: SaisonRow[]
  activeSaisonId: string | null
}

export function ChampionnatsClient({ championnats, clubs, saisons, activeSaisonId }: Props) {
  const router = useRouter()
  const { addToast } = useToast()

  // Create state
  const [name, setName] = useState("")
  const [gender, setGender] = useState("")
  const [saison, setSaison] = useState(activeSaisonId ?? "")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editGender, setEditGender] = useState("")
  const [saving, setSaving] = useState(false)

  // Per-card club assignment
  const [pickClub, setPickClub] = useState<Record<string, string>>({})

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!name.trim()) {
      setError("Le nom est obligatoire")
      return
    }
    if (gender !== "HOMME" && gender !== "FEMME") {
      setError("Veuillez choisir la catégorie : Masculin ou Féminin")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/admin/championnats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, gender, saisonId: saison || undefined }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      setName("")
      setGender("")
      addToast("Championnat créé", "success")
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue")
    } finally {
      setLoading(false)
    }
  }

  function startEdit(c: Championnat) {
    setEditingId(c.id)
    setEditName(c.name)
    setEditGender(c.gender)
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName("")
    setEditGender("")
  }

  async function saveEdit(id: string) {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/championnats/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, gender: editGender }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Championnat mis à jour", "success")
      cancelEdit()
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la mise à jour", "error")
    } finally {
      setSaving(false)
    }
  }

  async function remove(id: string, clubCount: number) {
    if (clubCount > 0 && !confirm(`Ce championnat compte ${clubCount} club(s) inscrit(s). La suppression sera bloquée. Continuer ?`)) return
    if (clubCount === 0 && !confirm("Supprimer ce championnat ?")) return
    try {
      const res = await fetch(`/api/admin/championnats/${id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Championnat supprimé", "success")
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la suppression", "error")
    }
  }

  async function assignClub(championnatId: string) {
    const clubId = pickClub[championnatId]
    if (!clubId) {
      addToast("Sélectionnez d'abord un club", "error")
      return
    }
    const selected = clubs.find((cl) => cl.id === clubId)
    if (selected && selected.championnatId === championnatId) {
      addToast(`« ${selected.name} » est déjà inscrit dans ce championnat`, "error")
      return
    }
    if (selected?.championnatId) {
      const current = championnats.find((ch) => ch.id === selected.championnatId)
      const ok = window.confirm(
        `« ${selected.name} » est actuellement inscrit dans « ${current?.name ?? "un autre championnat"} ».\nLe déplacer vers ce championnat ?`
      )
      if (!ok) return
    }
    try {
      const res = await fetch(`/api/admin/clubs/${clubId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ championnatId }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Club inscrit au championnat", "success")
      setPickClub((p) => ({ ...p, [championnatId]: "" }))
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de l'inscription", "error")
    }
  }

  async function unlinkClub(clubId: string) {
    if (!confirm("Désinscrire ce club du championnat ?")) return
    try {
      const res = await fetch(`/api/admin/clubs/${clubId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ championnatId: null }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Club désinscrit", "success")
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la désinscription", "error")
    }
  }

  return (
    <div className="space-y-6">
      {/* CREATE FORM — compact, one row on desktop */}
      <Card>
        <CardContent className="py-4">
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid gap-3 md:grid-cols-[1fr_minmax(170px,auto)_minmax(140px,auto)_auto] md:items-end">
              <div className="space-y-1">
                <Label htmlFor="name">Nom</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Championnat SEMI-PRO" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="gender">Catégorie</Label>
                <Select value={gender} onValueChange={setGender}>
                  <SelectTrigger id="gender"><SelectValue placeholder="Masculin ou Féminin" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HOMME">{genderOptions[0].label}</SelectItem>
                    <SelectItem value="FEMME">{genderOptions[1].label}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="saison">Saison</Label>
                <Select value={saison} onValueChange={setSaison}>
                  <SelectTrigger id="saison"><SelectValue placeholder="Saison" /></SelectTrigger>
                  <SelectContent>
                    {saisons.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.label}{s.active ? " (actuelle)" : ""}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={loading} className="h-9 bg-[#4f46e5] hover:bg-[#4f46e5]/90">
                <Plus className="h-4 w-4 mr-1" />
                {loading ? "Création..." : "Créer"}
              </Button>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </form>
        </CardContent>
      </Card>

      {/* LIST */}
      <div className="grid gap-4 md:grid-cols-2">
        {championnats.map((c) => (
          <Card key={c.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                {editingId === c.id ? (
                  <div className="flex-1 space-y-2">
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Nom du championnat" />
                    <Select value={editGender} onValueChange={setEditGender}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HOMME">{genderOptions[0].label}</SelectItem>
                        <SelectItem value="FEMME">{genderOptions[1].label}</SelectItem>
                      </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => saveEdit(c.id)} disabled={saving} className="bg-[#1a5632] hover:bg-[#1a5632]/90">Enregistrer</Button>
                      <Button size="sm" variant="outline" onClick={cancelEdit}>Annuler</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Trophy className={`h-4 w-4 ${c.gender === "HOMME" ? "text-blue-600" : "text-rose-600"}`} />
                        {c.name}
                      </CardTitle>
                      <span className="inline-flex flex-wrap items-center gap-1 mt-1">
                        <GenderBadge gender={c.gender} />
                        {c.saison && (
                          <span className="inline-flex items-center text-[10px] uppercase tracking-wider bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">
                            {c.saison.label}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => startEdit(c)} aria-label="Modifier">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(c.id, c._count.clubs)} aria-label="Supprimer">
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                <Select value={pickClub[c.id] || ""} onValueChange={(v) => setPickClub((p) => ({ ...p, [c.id]: v }))}>
                  <SelectTrigger className="h-9 text-sm flex-1 min-w-0"><SelectValue placeholder="Inscrire un club..." /></SelectTrigger>
                  <SelectContent>
                    {clubs.map((club) => (
                      <SelectItem key={club.id} value={club.id}>
                        {club.name} ({club.code})
                        {club.championnatId === c.id
                          ? " — déjà inscrit dans ce championnat"
                          : club.championnatId
                            ? ` — déjà inscrit dans « ${championnats.find((ch) => ch.id === club.championnatId)?.name ?? "?"} »`
                            : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="sm" variant="outline" onClick={() => assignClub(c.id)}>Inscrire</Button>
              </div>

              <p className="text-sm text-gray-600">{c._count.clubs} club(s) inscrit(s)</p>

              {c.clubs.length > 0 && (
                <ul className="space-y-1">
                  {c.clubs.map((club) => (
                    <li key={club.id} className="flex items-center justify-between gap-2 text-sm bg-gray-50 rounded px-2 py-1">
                      <span className="truncate min-w-0">
                        <span className="font-medium">{club.name}</span>{" "}
                        <span className="text-gray-400 text-xs">({club.code} · {club.province.name})</span>
                      </span>
                      <button onClick={() => unlinkClub(club.id)} className="text-gray-400 hover:text-red-600 shrink-0" aria-label={`Désinscrire ${club.name}`}>
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {championnats.length === 0 && (
        <p className="text-sm text-gray-400 italic">Aucun championnat pour le moment.</p>
      )}
    </div>
  )
}
