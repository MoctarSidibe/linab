"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/toast"
import { CODIFICATIONS, codificationLabel } from "@/lib/codification"
import { Plus, Edit3, Trash2, Save, X, Upload, Search } from "lucide-react"
import { EntityLogo } from "@/components/entity-logo"
import { roleLabels } from "@/lib/role-labels"

interface Province {
  id: string
  name: string
  code: string
  gCode: string | null
  description: string | null
  logoUrl: string | null
  president: { id: string; name: string; role: string } | null
  ligue: { id: string; name: string; federation: { id: string; name: string } }
  _count: { clubs: number; users: number }
}

interface Ligue {
  id: string
  name: string
  code: string
  federation: { id: string; name: string }
}

interface Props {
  provinces: Province[]
  ligues: Ligue[]
  users: { id: string; name: string; role: string }[]
}

export function ProvincesClient({ provinces, ligues, users }: Props) {
  const router = useRouter()
  const { addToast } = useToast()

  // Create form
  const [name, setName] = useState("")
  const [gCode, setGCode] = useState("")
  const [ligueId, setLigueId] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editGCode, setEditGCode] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [editPresidentId, setEditPresidentId] = useState("")
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    if (!name.trim()) {
      setError("Le nom est obligatoire")
      return
    }
    if (!ligueId) {
      setError("Veuillez sélectionner la ligue de rattachement")
      return
    }
    setLoading(true)
    try {
      const res = await fetch("/api/admin/provinces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, gCode: gCode || null, ligueId }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      setName("")
      setGCode("")
      setLigueId("")
      addToast("Ligue provinciale créée", "success")
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue")
    } finally {
      setLoading(false)
    }
  }

  function startEdit(province: Province) {
    setEditingId(province.id)
    setEditName(province.name)
    setEditGCode(province.gCode || "")
    setEditDescription(province.description || "")
    setEditPresidentId(province.president?.id || "none")
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName("")
    setEditGCode("")
    setEditDescription("")
    setEditPresidentId("")
  }
  async function saveEdit(provinceId: string) {
    setSaving(true)
    try {
      const res = await fetch(`/api/admin/provinces/${provinceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, gCode: editGCode || null, description: editDescription || null, presidentId: editPresidentId && editPresidentId !== "none" ? editPresidentId : null }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Ligue provinciale mise à jour", "success")
      setEditingId(null)
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la mise à jour", "error")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(province: Province) {
    const lines = [
      `Supprimer la ligue provinciale « ${province.name} » ?`,
      ``,
      `Rattaché(s) actuellement : ${province._count.clubs} club(s), ${province._count.users} utilisateur(s).`,
      ``,
      `La suppression est bloquée tant que ces liens existent.`,
    ]
    if (!confirm(lines.join("\n"))) return
    try {
      const res = await fetch(`/api/admin/provinces/${province.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Ligue provinciale supprimée", "success")
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la suppression", "error")
    }
  }

  async function handleLogoUpload(provinceId: string, file: File) {
    setUploadingLogo(provinceId)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData })
      if (!uploadRes.ok) throw new Error("Upload failed")
      const { url } = await uploadRes.json()

      const res = await fetch(`/api/admin/provinces/${provinceId}`, {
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
      setUploadingLogo(null)
    }
  }

  // List filters
  const [search, setSearch] = useState("")
  const [filterGCode, setFilterGCode] = useState("all")

  const filteredProvinces = provinces.filter((province) => {
    const q = search.trim().toLowerCase()
    if (q && !`${province.name} ${province.code} ${province.gCode || ""}`.toLowerCase().includes(q)) return false
    if (filterGCode !== "all") {
      if (filterGCode === "NONE") {
        if (province.gCode) return false
      } else if (province.gCode !== filterGCode) {
        return false
      }
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* CREATE FORM — compact, one row on desktop */}
      <Card>
        <CardContent className="py-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-3 md:grid-cols-[1fr_minmax(200px,auto)_minmax(220px,auto)_auto] md:items-end">
              <div className="space-y-1">
                <Label htmlFor="name">Nom</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Estuaire" required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="gcode">Codification (G)</Label>
                <Select value={gCode} onValueChange={setGCode}>
                  <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                  <SelectContent>
                    {CODIFICATIONS.map((g) => (
                      <SelectItem key={g} value={g}>{codificationLabel(g)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="ligue">Ligue</Label>
                <Select value={ligueId} onValueChange={setLigueId} required>
                  <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                  <SelectContent>
                    {ligues.map((l) => (
                      <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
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

      {/* FILTER BAR */}
      <div className="flex flex-col md:flex-row gap-2 md:items-center">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, code ou codification..."
            className="pl-8 h-9"
          />
        </div>
        <Select value={filterGCode} onValueChange={setFilterGCode}>
          <SelectTrigger className="h-9 md:w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les codifications</SelectItem>
            {CODIFICATIONS.map((g) => (
              <SelectItem key={g} value={g}>{codificationLabel(g)}</SelectItem>
            ))}
            <SelectItem value="NONE">Non codifiée</SelectItem>
          </SelectContent>
        </Select>
        <span className="md:ml-auto inline-flex items-center text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#4f46e5]/10 text-[#4f46e5] border border-[#4f46e5]/20 whitespace-nowrap">
          {filteredProvinces.length} ligue(s)
        </span>
      </div>

      {/* PROVINCE CARDS — logos + gCodes + CRUD actions */}
      {filteredProvinces.length === 0 ? (
        <p className="text-sm text-gray-400 italic py-8 text-center border border-dashed rounded-md">
          Aucune ligue provinciale ne correspond aux filtres.
        </p>
      ) : (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredProvinces.map((province) => {
          const logoInputId = `logo-${province.id}`
          return (
            <Card key={province.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="flex flex-row items-center gap-3">
                <input
                  type="file"
                  id={logoInputId}
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleLogoUpload(province.id, file)
                  }}
                />
                <button
                  className="relative group"
                  onClick={() => document.getElementById(logoInputId)?.click()}
                  disabled={uploadingLogo === province.id}
                >
                  <EntityLogo
                    src={province.logoUrl}
                    alt={province.name}
                    size="md"
                    className="!w-20 !h-20"
                  />
                  <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Upload className="h-5 w-5 text-white" />
                  </div>
                </button>
                <div className="flex-1 min-w-0">
                  {editingId === province.id ? (
                    <div className="space-y-1">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-7 text-sm"
                      />
                      <Select value={editGCode} onValueChange={setEditGCode}>
                        <SelectTrigger className="h-7 text-xs"><SelectValue placeholder="G-Code" /></SelectTrigger>
                        <SelectContent>
                          {CODIFICATIONS.map((g) => (
                            <SelectItem key={g} value={g}>{codificationLabel(g)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <>
                      <CardTitle className="text-base flex items-center gap-2 flex-wrap">
                        {province.name}
                        {province.gCode && (
                          <span className="inline-flex items-center text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-600 border border-indigo-200">
                            {codificationLabel(province.gCode)}
                          </span>
                        )}
                      </CardTitle>
                    </>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {editingId === province.id ? (
                  <div className="space-y-1">
                    <Label className="text-xs text-gray-400">Description</Label>
                    <Textarea
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Description de la ligue provinciale..."
                      maxLength={500}
                      rows={3}
                      className="text-sm"
                    />
                    <p className="text-xs text-gray-400">{editDescription.length}/500</p>
                  </div>
                ) : (
                  <p className={`text-xs mb-2 line-clamp-3 whitespace-pre-line ${province.description ? "text-gray-500" : "text-gray-400 italic"}`}>
                    {province.description || "Aucune description pour le moment."}
                  </p>
                )}
                {editingId === province.id ? (
                  <div className="space-y-1 mb-2">
                    <Label className="text-xs text-gray-400">Président</Label>
                    <Select value={editPresidentId} onValueChange={setEditPresidentId}>
                      <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="— Aucun —" /></SelectTrigger>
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
                ) : (
                  <p className={`text-xs mb-2 ${province.president ? "text-gray-500" : "text-gray-400 italic"}`}>
                    Président : {province.president?.name || "Non désigné"}
                  </p>
                )}
                <div className="text-sm text-gray-600 space-y-1">
                  <p>{province._count.clubs} club(s), {province._count.users} admin(s)</p>
                </div>
                <div className="flex gap-2 mt-3">
                  {editingId === province.id ? (
                    <>
                      <Button size="sm" className="h-7 text-xs px-2 bg-green-600 hover:bg-green-700" onClick={() => saveEdit(province.id)} disabled={saving}>
                        <Save className="h-3 w-3 mr-1" />
                        {saving ? "..." : "Save"}
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs px-2" onClick={cancelEdit}>
                        <X className="h-3 w-3 mr-1" />
                        Annuler
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="outline" className="h-7 text-xs px-2" onClick={() => startEdit(province)}>
                        <Edit3 className="h-3 w-3 mr-1" />
                        Éditer
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs px-2 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleDelete(province)}>
                        <Trash2 className="h-3 w-3 mr-1" />
                        Suppr.
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
      )}
    </div>
  )
}
