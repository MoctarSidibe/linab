"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"

interface Province {
  id: string
  name: string
  code: string
}

interface Props {
  provinces: Province[]
}

export function ClubsClient({ provinces }: Props) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [provinceId, setProvinceId] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch("/api/admin/clubs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, provinceId }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }

      setName("")
      setCode("")
      setProvinceId("")
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue")
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(clubId: string) {
    if (!confirm("Supprimer ce club ? Tous les joueurs associés seront également supprimés.")) return

    try {
      const res = await fetch(`/api/admin/clubs/${clubId}`, { method: "DELETE" })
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
            Ajouter un Club
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="name">Nom</Label>
                <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: BC Libreville" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <Input id="code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ex: BCL" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="province">Province</Label>
                <Select value={provinceId} onValueChange={setProvinceId} required>
                  <SelectTrigger><SelectValue placeholder="Sélectionner une province" /></SelectTrigger>
                  <SelectContent>
                    {provinces.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name} ({p.code})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" disabled={loading} className="bg-[#4f46e5] hover:bg-[#4f46e5]/90">
              {loading ? "Création..." : "Créer le Club"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
