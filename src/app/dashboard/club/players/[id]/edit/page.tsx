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
import { ArrowLeft, Save, Loader2, FileText, X, Camera } from "lucide-react"
import { useToast } from "@/components/ui/toast"
import Link from "next/link"

const positions = [
  { value: "Meneur", label: "Meneur (PG)" },
  { value: "Arriere", label: "Arriere (SG)" },
  { value: "Ailier", label: "Ailier (SF)" },
  { value: "Ailier-fort", label: "Ailier-fort (PF)" },
  { value: "Pivot", label: "Pivot (C)" },
]

const categories = ["Senior Men", "Senior Women", "Junior U20", "Cadet U18", "Minime U16", "Poussin U14"]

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
  const [existingPhoto, setExistingPhoto] = useState<string | null>(null)
  const [existingIdentityDoc, setExistingIdentityDoc] = useState<string | null>(null)
  const [existingBirthCert, setExistingBirthCert] = useState<string | null>(null)
  const [identityDoc, setIdentityDoc] = useState<File | null>(null)
  const [birthCert, setBirthCert] = useState<File | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [identityDocPreview, setIdentityDocPreview] = useState<string | null>(null)
  const [birthCertPreview, setBirthCertPreview] = useState<string | null>(null)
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
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview)
      if (identityDocPreview) URL.revokeObjectURL(identityDocPreview)
      if (birthCertPreview) URL.revokeObjectURL(birthCertPreview)
    }
  }, [photoPreview, identityDocPreview, birthCertPreview])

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
        if (p.photoUrl) setExistingPhoto(p.photoUrl)
        if (p.identityDoc) setExistingIdentityDoc(p.identityDoc)
        if (p.birthCert) setExistingBirthCert(p.birthCert)
      } catch (err: any) {
        addToast(err.message, "error")
        router.push("/dashboard/club/players")
      } finally {
        setFetching(false)
      }
    }
    load()
  }, [params.id, router, addToast])

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null
    setPhoto(file)
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(file ? URL.createObjectURL(file) : null)
    if (file) setExistingPhoto(null)
  }

  function handleIdentityDoc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null
    setIdentityDoc(file)
    if (identityDocPreview) URL.revokeObjectURL(identityDocPreview)
    setIdentityDocPreview(file ? URL.createObjectURL(file) : null)
    if (file) setExistingIdentityDoc(null)
  }

  function handleBirthCert(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null
    setBirthCert(file)
    if (birthCertPreview) URL.revokeObjectURL(birthCertPreview)
    setBirthCertPreview(file ? URL.createObjectURL(file) : null)
    if (file) setExistingBirthCert(null)
  }

  function clearPhoto() {
    setPhoto(null)
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(null)
  }

  function clearIdentityDoc() {
    setIdentityDoc(null)
    if (identityDocPreview) URL.revokeObjectURL(identityDocPreview)
    setIdentityDocPreview(null)
  }

  function clearBirthCert() {
    setBirthCert(null)
    if (birthCertPreview) URL.revokeObjectURL(birthCertPreview)
    setBirthCertPreview(null)
  }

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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">Prenom *</Label>
                <Input id="firstName" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Nom *</Label>
                <Input id="lastName" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date de naissance *</Label>
                <Input id="dateOfBirth" type="date" required value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nationality">Nationalite</Label>
                <Input id="nationality" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Telephone</Label>
                <Input id="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            <div className="space-y-3">
              <Label>Photo d'identite (demi carte photo)</Label>
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <Input
                    type="file"
                    accept="image/*"
                    onChange={handlePhoto}
                    className="text-sm file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700"
                  />
                </div>
                {photoPreview && (
                  <div className="relative shrink-0">
                    <img src={photoPreview} alt="Photo preview" className="w-20 h-24 object-cover rounded border" />
                    <button type="button" onClick={clearPhoto} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                {!photo && !photoPreview && existingPhoto && (
                  <div className="relative shrink-0">
                    <img src={existingPhoto} alt="Photo actuelle" className="w-20 h-24 object-cover rounded border" />
                    <span className="absolute -bottom-5 left-0 text-[10px] text-gray-400">Actuelle</span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Piece d'identite</Label>
                <Input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleIdentityDoc}
                  className="text-sm file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700"
                />
                {identityDocPreview && (
                  <div className="relative w-fit">
                    {identityDoc?.type.startsWith("image/") ? (
                      <img src={identityDocPreview} alt="ID preview" className="h-16 w-16 object-cover rounded border" />
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded border p-2">
                        <FileText className="h-5 w-5 text-blue-500" />
                        <span className="truncate max-w-[100px]">{identityDoc?.name}</span>
                      </div>
                    )}
                    <button type="button" onClick={clearIdentityDoc} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                {!identityDoc && !identityDocPreview && existingIdentityDoc && (
                  <div className="relative w-fit">
                    {existingIdentityDoc.match(/\.(jpg|jpeg|png|gif|webp)/i) ? (
                      <img src={existingIdentityDoc} alt="ID actuelle" className="h-16 w-16 object-cover rounded border" />
                    ) : (
                      <a href={existingIdentityDoc} target="_blank" className="flex items-center gap-2 text-sm text-blue-600 hover:underline bg-gray-50 rounded border p-2">
                        <FileText className="h-5 w-5" />
                        <span className="truncate max-w-[100px]">Piece d&apos;identite</span>
                      </a>
                    )}
                    <span className="absolute -bottom-4 left-0 text-[10px] text-gray-400">Actuel</span>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label>Acte de naissance</Label>
                <Input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleBirthCert}
                  className="text-sm file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700"
                />
                {birthCertPreview && (
                  <div className="relative w-fit">
                    {birthCert?.type.startsWith("image/") ? (
                      <img src={birthCertPreview} alt="Birth cert preview" className="h-16 w-16 object-cover rounded border" />
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50 rounded border p-2">
                        <FileText className="h-5 w-5 text-blue-500" />
                        <span className="truncate max-w-[100px]">{birthCert?.name}</span>
                      </div>
                    )}
                    <button type="button" onClick={clearBirthCert} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-0.5">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                {!birthCert && !birthCertPreview && existingBirthCert && (
                  <div className="relative w-fit">
                    {existingBirthCert.match(/\.(jpg|jpeg|png|gif|webp)/i) ? (
                      <img src={existingBirthCert} alt="Birth cert actuel" className="h-16 w-16 object-cover rounded border" />
                    ) : (
                      <a href={existingBirthCert} target="_blank" className="flex items-center gap-2 text-sm text-blue-600 hover:underline bg-gray-50 rounded border p-2">
                        <FileText className="h-5 w-5" />
                        <span className="truncate max-w-[100px]">Acte de naissance</span>
                      </a>
                    )}
                    <span className="absolute -bottom-4 left-0 text-[10px] text-gray-400">Actuel</span>
                  </div>
                )}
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
