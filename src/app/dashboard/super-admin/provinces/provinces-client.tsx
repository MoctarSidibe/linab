"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"

interface Ligue {
  id: string
  name: string
  code: string
  federation: { id: string; name: string }
}

interface Props {
  ligues: Ligue[]
}

export function ProvincesClient({ ligues }: Props) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [ligueId, setLigueId] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch("/api/admin/provinces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, ligueId }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }

      setName("")
      setCode("")
      setLigueId("")
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue")
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(provinceId: string) {
    if (!confirm("Supprimer cette province ? Tous les clubs et joueurs associés seront également supprimés.")) return

    try {
      const res = await fetch(`/api/admin/provinces/${provinceId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Erreur lors de la suppression")
      router.refresh()
    } catch {
      alert("Erreur lors de la suppression")
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-[#4f46e5]">
            <Plus className="h-5 w-5 inline mr-2" />
            Ajouter une Province
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="name">Nom</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Estuaire" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ex: ES" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ligue">Ligue</Label>
                <Select value={ligueId} onValueChange={setLigueId} required>
                  <SelectTrigger><SelectValue placeholder="Sélectionner une ligue" /></SelectTrigger>
                  <SelectContent>
                    {ligues.map((l) => (
                      <SelectItem key={l.id} value={l.id}>{l.name} ({l.federation.name})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={loading} className="bg-[#4f46e5] hover:bg-[#4f46e5]/90">
              {loading ? "Création..." : "Créer la Province"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
