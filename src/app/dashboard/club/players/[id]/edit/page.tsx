"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ArrowLeft, Save, Upload, Loader2 } from "lucide-react"
import { useToast } from "@/components/ui/toast"
import Link from "next/link"

const positions = [
  { value: "Meneur", label: "Meneur (PG)" },
  { value: "Arriere", label: "Arriere (SG)" },
  { value: "Ailier", label: "Ailier (SF)" },
  { value: "Ailier-fort", label: "Ailier-fort (PF)" },
  { value: "Pivot", label: "Pivot (C)" },
]

const categories = ["Senior", "Junior U20", "Cadet U18", "Minime U16", "Poussin U14"]

async function uploadFile(file: File): Promise<string> {
  const fd = new FormData()
  fd.append("file", file)
  const res = await fetch("/api/upload", { method: "POST", body: fd })
  if (!res.ok) throw new Error("Erreur upload")
  const data = await res.json()
  return data.url
}

export default function EditPlayerPage() {
  const router = useRouter()
  const params = useParams()
  const { addToast } = useToast()
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState("")
  const [identityDoc, setIdentityDoc] = useState<File | null>(null)
  const [birthCert, setBirthCert] = useState<File | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    nationality: "Gabonaise",
    category: "",
    qualificationDate: "",
    phone: "",
    email: "",
    position: "",
    height: "",
    weight: "",
  })

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/players/${params.id}`)
        if (!res.ok) throw new Error("Joueur introuvable")
        const p = await res.json()
        setForm({
          firstName: p.firstName,
          lastName: p.lastName,
          dateOfBirth: p.dateOfBirth ? p.dateOfBirth.split("T")[0] : "",
          nationality: p.nationality,
          category: p.category || "",
          qualificationDate: p.qualificationDate ? p.qualificationDate.split("T")[0] : "",
          phone: p.phone || "",
          email: p.email || "",
          position: p.position || "",
          height: p.height?.toString() || "",
          weight: p.weight?.toString() || "",
        })
      } catch (err: any) {
        addToast(err.message, "error")
        router.push("/dashboard/club/players")
      } finally {
        setFetching(false)
      }
    }
    load()
  }, [params.id, router, addToast])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const [identityDocUrl, birthCertUrl, photoUrl] = await Promise.all([
        identityDoc ? uploadFile(identityDoc) : Promise.resolve(undefined),
        birthCert ? uploadFile(birthCert) : Promise.resolve(undefined),
        photo ? uploadFile(photo) : Promise.resolve(undefined),
      ])

      const body: Record<string, any> = { ...form }
      if (identityDocUrl) body.identityDoc = identityDocUrl
      if (birthCertUrl) body.birthCert = birthCertUrl
      if (photoUrl) body.photoUrl = photoUrl

      const res = await fetch(`/api/players/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }

      addToast("Joueur modifié avec succès", "success")
      router.push("/dashboard/club/players")
      router.refresh()
    } catch (err: any) {
      addToast(err.message, "error")
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (fetching) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/club/players">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-blue-700">Modifier le Joueur</h1>
          <p className="text-gray-500">{form.firstName} {form.lastName}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informations personnelles</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prenom *</Label>
                <Input id="firstName" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nom *</Label>
                <Input id="lastName" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date de naissance *</Label>
                <Input id="dateOfBirth" type="date" required value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nationality">Nationalite</Label>
                <Input id="nationality" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="category">Categorie</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selectionner une categorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="position">Poste</Label>
                <Select value={form.position} onValueChange={(v) => setForm({ ...form, position: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selectionner un poste" />
                  </SelectTrigger>
                  <SelectContent>
                    {positions.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="qualificationDate">Date de qualification</Label>
              <Input id="qualificationDate" type="date" value={form.qualificationDate} onChange={(e) => setForm({ ...form, qualificationDate: e.target.value })} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Telephone</Label>
                <Input id="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="height">Taille (cm)</Label>
                <Input id="height" type="number" placeholder="185" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weight">Poids (kg)</Label>
                <Input id="weight" type="number" placeholder="80" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} />
              </div>
            </div>

            <CardTitle className="text-lg pt-4">Photo & Documents</CardTitle>

            <div className="space-y-2">
              <Label htmlFor="photo">Photo d'identite</Label>
              <div className="flex items-center gap-2">
                <Input id="photo" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className="text-sm file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700" />
                {photo && <Upload className="h-4 w-4 text-green-600 shrink-0" />}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="identityDoc">Piece d'identite</Label>
                <div className="flex items-center gap-2">
                  <Input id="identityDoc" type="file" accept="image/*,.pdf" onChange={(e) => setIdentityDoc(e.target.files?.[0] || null)} className="text-sm file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700" />
                  {identityDoc && <Upload className="h-4 w-4 text-green-600 shrink-0" />}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="birthCert">Acte de naissance</Label>
                <div className="flex items-center gap-2">
                  <Input id="birthCert" type="file" accept="image/*,.pdf" onChange={(e) => setBirthCert(e.target.files?.[0] || null)} className="text-sm file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700" />
                  {birthCert && <Upload className="h-4 w-4 text-green-600 shrink-0" />}
                </div>
              </div>
            </div>

            {error && <div className="text-sm text-red-600 bg-red-50 rounded-md p-3">{error}</div>}

            <div className="flex gap-3 pt-4">
              <Button type="submit" disabled={loading}>
                <Save className="mr-2 h-4 w-4" />
                {loading ? "Enregistrement..." : "Enregistrer les modifications"}
              </Button>
              <Link href="/dashboard/club/players">
                <Button type="button" variant="outline">Annuler</Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
