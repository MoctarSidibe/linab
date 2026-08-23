"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/components/ui/toast"
import { Upload } from "lucide-react"
import { EntityLogo } from "@/components/entity-logo"

interface LigueLogoCardProps {
  ligueName: string
  ligueLogoUrl: string | null
}

export function LigueLogoCard({ ligueName, ligueLogoUrl }: LigueLogoCardProps) {
  const router = useRouter()
  const { addToast } = useToast()
  const [uploading, setUploading] = useState(false)

  async function handleLogoUpload(file: File) {
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData })
      if (!uploadRes.ok) throw new Error("Upload failed")
      const { url } = await uploadRes.json()

      const res = await fetch("/api/admin/ligue", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logoUrl: url }),
      })
      if (!res.ok) throw new Error("Erreur")
      addToast("Logo de la ligue mis à jour", "success")
      router.refresh()
    } catch {
      addToast("Erreur lors de l'upload du logo", "error")
    } finally {
      setUploading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg text-[#1a5632] flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Logo de la Ligue (LINAB)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-6">
          <input
            type="file"
            id="ligue-logo"
            className="hidden"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) handleLogoUpload(file)
            }}
          />
          <button
            className="relative group"
            onClick={() => document.getElementById("ligue-logo")?.click()}
            disabled={uploading}
          >
            <EntityLogo src={ligueLogoUrl} alt={ligueName} size="lg" />
            <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
              <Upload className="h-5 w-5 text-white" />
            </div>
          </button>
          <div>
            <p className="text-sm font-medium text-gray-700">{ligueName}</p>
            <p className="text-xs text-gray-400">
              {uploading ? "Upload en cours..." : "Cliquez sur le logo pour le modifier"}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Ce logo apparaît partout dans le système comme logo par défaut.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
