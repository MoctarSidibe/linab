"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { GenderBadge } from "@/components/gender-badge"
import { CODIFICATIONS, leagueLabel } from "@/lib/codification"
import { useToast } from "@/components/ui/toast"
import { Plus, Edit3, Trash2, Save, X, Upload, Trophy, Search } from "lucide-react"
import { EntityLogo } from "@/components/entity-logo"
import { roleLabels } from "@/lib/role-labels"

interface Club {
  id: string
  name: string
  code: string
  logoUrl: string | null
  presidentName: string | null
  coachName: string | null
  president: { id: string; name: string; role: string } | null
  coach: { id: string; name: string; role: string } | null
  championnat: { id: string; name: string; gender: "HOMME" | "FEMME" } | null
  province: { id: string; name: string; description: string | null; ligue: { name: string } }
  _count: { players: number; users: number }
}

interface Province {
  id: string
  name: string
  code: string
  gCode: string | null
  ligueId: string
}

interface Props {
  clubs: Club[]
  provinces: Province[]
  users: { id: string; name: string; role: string }[]
}

export function ClubsClient({ clubs, provinces, users }: Props) {
  const router = useRouter()
  const { addToast } = useToast()

  // List filters
  const [search, setSearch] = useState("")
  const [filterProvinceId, setFilterProvinceId] = useState("all")
  const [filterGender, setFilterGender] = useState("all")

  // Provinces sorted by codification order (G1 → G9), no-code last
  const sortedProvinces = [...provinces].sort((a, b) => {
    const ai = a.gCode ? CODIFICATIONS.indexOf(a.gCode) : CODIFICATIONS.length
    const bi = b.gCode ? CODIFICATIONS.indexOf(b.gCode) : CODIFICATIONS.length
    return ai - bi || a.name.localeCompare(b.name)
  })

  const filteredClubs = clubs.filter((club) => {
    const q = search.trim().toLowerCase()
    if (q && !`${club.name} ${club.code}`.toLowerCase().includes(q)) return false
    if (filterProvinceId !== "all" && club.province.id !== filterProvinceId) return false
    if (filterGender !== "all") {
      if (filterGender === "NONE") {
        if (club.championnat) return false
      } else if (club.championnat?.gender !== filterGender) {
        return false
      }
    }
    return true
  })

  // Create form — at TOP
  const [name, setName] = useState("")
  const [provinceId, setProvinceId] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // Read-only preview of the code the server will generate (format G1-EST-001)
  const nextCodePreview = (() => {
    const province = provinces.find((p) => p.id === provinceId)
    if (!province) return null
    const prefix = `${province.gCode || province.code}-${province.code}`
    let max = 0
    for (const club of clubs) {
      if (club.province.id !== province.id) continue
      const match = /-(\d+)$/.exec(club.code)
      if (match) max = Math.max(max, Number(match[1]))
    }
    return `${prefix}-${String(max + 1).padStart(3, "0")}`
  })()

  // Edit state — president/coach are User links ("none" = unassigned)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editPresidentId, setEditPresidentId] = useState("none")
  const [editCoachId, setEditCoachId] = useState("none")
  const [editName, setEditName] = useState("")
  const [saving, setSaving] = useState(false)
  const [uploadingLogoId, setUploadingLogoId] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      const res = await fetch("/api/admin/clubs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, provinceId }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      setName("")
      setProvinceId("")
      addToast("Club créé", "success")
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue")
    } finally {
      setLoading(false)
    }
  }

  function startEdit(club: Club) {
    setEditingId(club.id)
    setEditPresidentId(club.president?.id || "none")
    setEditCoachId(club.coach?.id || "none")
    setEditName(club.name || "")
  }

  function cancelEdit() {
    setEditingId(null)
    setEditPresidentId("none")
    setEditCoachId("none")
    setEditName("")
  }

  async function saveEdit(clubId: string) {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/clubs/${clubId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName || null,
          presidentId: editPresidentId !== "none" ? editPresidentId : null,
          coachId: editCoachId !== "none" ? editCoachId : null,
        }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Club mis à jour", "success")
      setEditingId(null)
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la mise à jour", "error")
    } finally {
      setSaving(false)
    }
  }

  async function handleLogoUpload(clubId: string, file: File) {
    setUploadingLogoId(clubId)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData })
      if (!uploadRes.ok) throw new Error("Upload failed")
      const { url } = await uploadRes.json()

      const res = await fetch(`/api/admin/clubs/${clubId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logoUrl: url }),
      })
      if (!res.ok) throw new Error("Erreur")
      addToast("Logo mis à jour", "success")
      router.refresh()
    } catch {
      addToast("Erreur lors de l'upload du logo", "error")
    } finally {
      setUploadingLogoId(null)
    }
  }

  async function handleDelete(club: Club) {
    const titled = [
      (club.president || club.presidentName) && "Président",
      (club.coach || club.coachName) && "Entraîneur",
    ].filter(Boolean)
    const lines = [
      `Supprimer le club « ${club.name} » ?`,
      ``,
      `Rattaché(s) actuellement : ${club._count.users} utilisateur(s), ${club._count.players} joueur(s).`,
      ...(titled.length > 0 ? [`⚠ Titre(s) actif(s) : ${titled.join(" + ")} — la suppression sera refusée.`] : []),
      ``,
      `La suppression est bloquée tant que ces liens existent.`,
    ]
    if (!confirm(lines.join("\n"))) return
    try {
      const res = await fetch(`/api/admin/clubs/${club.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Club supprimé", "success")
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la suppression", "error")
    }
  }

  return (
    <div className="space-y-6">
      {/* CREATE CLUB FORM — compact, one row on desktop */}
      <Card>
        <CardContent className="py-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 md:grid-cols-[1fr_minmax(150px,auto)_1.5fr_auto] md:items-end">
              <div className="space-y-1">
                <Label htmlFor="name">Nom</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: BC Libreville" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="code">Code</Label>
                <Input id="code" value={nextCodePreview || "—"} readOnly disabled placeholder="Auto-généré" className="bg-gray-50 text-gray-500 text-center font-semibold" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="province">Ligue Provinciale</Label>
                <Select value={provinceId} onValueChange={setProvinceId} required>
                  <SelectTrigger><SelectValue placeholder="Sélectionner une ligue provinciale" /></SelectTrigger>
                  <SelectContent>
                    {sortedProvinces.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{leagueLabel(p.gCode) || `${p.name} (${p.code})`}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" disabled={loading} className="bg-[#4f46e5] hover:bg-[#4f46e5]/90 h-9">
                <Plus className="h-4 w-4 mr-1" />
                {loading ? "Création..." : "Créer"}
              </Button>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
          </form>
        </CardContent>
      </Card>

      {/* FILTER BAR */}
      <div className="flex flex-col md:flex-row gap-2 md:items-center">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un club ou un code..."
            className="pl-8 h-9"
          />
        </div>
        <Select value={filterProvinceId} onValueChange={setFilterProvinceId}>
          <SelectTrigger className="h-9 md:w-64"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les ligues provinciales</SelectItem>
            {sortedProvinces.map((p) => (
              <SelectItem key={p.id} value={p.id}>{leagueLabel(p.gCode) || `${p.name} (${p.code})`}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterGender} onValueChange={setFilterGender}>
          <SelectTrigger className="h-9 md:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            <SelectItem value="HOMME">Masculin</SelectItem>
            <SelectItem value="FEMME">Féminin</SelectItem>
            <SelectItem value="NONE">Non classé</SelectItem>
          </SelectContent>
        </Select>
        <span className="md:ml-auto inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#4f46e5]/10 text-[#4f46e5] border border-[#4f46e5]/20 whitespace-nowrap">
          {filteredClubs.length} club(s)
        </span>
      </div>

      {/* Club cards */}
      {filteredClubs.length === 0 ? (
        <p className="text-sm text-gray-400 italic py-8 text-center border border-dashed rounded-md">
          Aucun club ne correspond aux filtres.
        </p>
      ) : (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredClubs.map((club) => {
          const logoInputId = `club-logo-${club.id}`
          return (
            <Card key={club.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-start gap-3">
                <input
                  type="file"
                  id={logoInputId}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleLogoUpload(club.id, file)
                  }}
                />
                <button
                  className="relative group"
                  onClick={() => document.getElementById(logoInputId)?.click()}
                  disabled={uploadingLogoId === club.id}
                >
                  <EntityLogo
                    src={club.logoUrl}
                    alt={club.name}
                    size="md"
                    className="!w-20 !h-20"
                  />
                  <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Upload className="h-4 w-4 text-white" />
                  </div>
                </button>
                <div className="flex-1 min-w-0">
                  <CardTitle className="text-base">{club.name}</CardTitle>
                  <div className="mt-0.5">
                    <span className="inline-flex items-center text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded border border-[#1a5632]/20 bg-[#1a5632]/10 text-[#1a5632]">
                      {club.code}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">{club.province.name} &mdash; {club.province.description || club.province.ligue.name}</p>
                </div>
              </CardHeader>
              <CardContent>
                {club.championnat ? (
                  <div className="space-y-1 mb-2">
                    <GenderBadge gender={club.championnat.gender} />
                    <span className="flex items-center gap-1.5 w-full text-xs font-medium px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                      <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{club.championnat.name}</span>
                    </span>
                  </div>
                ) : (
                  <div className="mb-2">
                    <span className="inline-flex items-center justify-center w-full text-xs font-medium px-2.5 py-1 rounded-full bg-gray-100 text-gray-400 border border-gray-200">
                      — Non classé —
                    </span>
                  </div>
                )}
                <div className="text-sm text-gray-600 space-y-1">
                  <p>{club._count.users} admin(s), {club._count.players} joueur(s)</p>
                  <p className={`text-xs ${club.president || club.presidentName ? "text-gray-500" : "text-gray-400 italic"}`}>
                    Président: {club.president?.name || club.presidentName || "Non désigné"}
                  </p>
                  <p className={`text-xs ${club.coach || club.coachName ? "text-gray-500" : "text-gray-400 italic"}`}>
                    Entraîneur: {club.coach?.name || club.coachName || "Non désigné"}
                  </p>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" className="h-7 text-xs px-2" onClick={() => startEdit(club)}>
                    <Edit3 className="h-3 w-3 mr-1" />
                    Éditer
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 text-xs px-2 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(club)}>
                    <Trash2 className="h-3 w-3 mr-1" />
                    Suppr.
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
      )}

      {/* Edit modal */}
      {editingId && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Modifier le Club</CardTitle>
              <Button variant="ghost" size="icon" onClick={cancelEdit}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nom du Club</Label>
                <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Nom du club" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-president">Président</Label>
                <Select value={editPresidentId} onValueChange={setEditPresidentId}>
                  <SelectTrigger id="edit-president"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Aucun —</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({roleLabels[u.role] || u.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-coach">Entraîneur Principal</Label>
                <Select value={editCoachId} onValueChange={setEditCoachId}>
                  <SelectTrigger id="edit-coach"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Aucun —</SelectItem>
                    {users.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} ({roleLabels[u.role] || u.role})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-3 pt-2">
                <Button onClick={() => saveEdit(editingId)} disabled={saving}>
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </Button>
                <Button variant="outline" onClick={cancelEdit}>Annuler</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}