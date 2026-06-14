"use client"

import { X } from "lucide-react"

interface Player {
  id: string
  firstName: string
  lastName: string
  immatriculation?: string | null
  dateOfBirth: string
  nationality: string
  category?: string | null
  position?: string | null
  photoUrl?: string | null
  club: { name: string; province: { name: string } }
}

interface Props {
  player: Player | null
  open: boolean
  onClose: () => void
  onConfirm: () => void
  loading?: boolean
}

export function LicensePreviewModal({ player, open, onClose, onConfirm, loading }: Props) {
  if (!open || !player) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-700">
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-lg font-bold text-gray-800 mb-4">Aperçu de la Licence</h2>

        {/* License Card Preview */}
        <div
          className="relative w-full overflow-hidden rounded-xl shadow-lg border mx-auto"
          style={{
            aspectRatio: "600 / 400",
            background: "linear-gradient(135deg, #008000 0%, #FFD700 40%, #0033CC 70%, #1a4a8a 100%)",
          }}
        >
          {/* Watermark logo */}
          <div className="absolute inset-0 flex items-center justify-center opacity-[0.08] pointer-events-none">
            <div className="w-48 h-48 rounded-full bg-white" />
          </div>

          {/* Top-left logo */}
          <div className="absolute top-3 left-4 w-14 h-14 rounded-full bg-white/20 flex items-center justify-center text-white text-xs font-bold">
            LOGO
          </div>

          {/* Title */}
          <div className="absolute top-3 left-20">
            <div className="text-white font-bold text-sm">LICENCE OFFICIELLE</div>
            <div className="text-white/80 text-[10px]">FAGABAB - LINAB</div>
          </div>

          {/* Photo */}
          <div className="absolute top-14 left-4 w-[100px] h-[130px] rounded-lg overflow-hidden border-2 border-white">
            {player.photoUrl ? (
              <img src={player.photoUrl} alt="" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-white/20 flex items-center justify-center text-white/60 text-[10px]">PHOTO</div>
            )}
          </div>

          {/* Data fields */}
          <div className="absolute top-14 left-[125px] right-4 space-y-[3px]">
            {[
              { label: "NOM", value: player.lastName.toUpperCase() },
              { label: "PRENOM", value: player.firstName },
              { label: "IMMATRICULATION", value: player.immatriculation || "N/A" },
              { label: "DATE NAISSANCE", value: new Date(player.dateOfBirth).toLocaleDateString("fr-FR") },
              { label: "NATIONALITE", value: player.nationality },
              { label: "CATEGORIE", value: player.category || "N/A" },
              { label: "POSTE", value: player.position || "N/A" },
              { label: "CLUB", value: player.club.name },
            ].map((field) => (
              <div key={field.label} className="bg-white/15 rounded px-2 py-[2px] flex justify-between">
                <span className="text-[8px] text-white/70 uppercase tracking-wider">{field.label}</span>
                <span className="text-[10px] text-white font-semibold">{field.value}</span>
              </div>
            ))}
          </div>

          {/* License number & dates */}
          <div className="absolute bottom-8 left-4">
            <div className="text-[9px] text-white font-bold">
              Licence N°: {player.immatriculation ? `${player.immatriculation}-LIC` : "_____"}
            </div>
            <div className="text-[7px] text-white/70">
              Valable du: {new Date().toLocaleDateString("fr-FR")} au:{" "}
              {new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toLocaleDateString("fr-FR")}
            </div>
          </div>

          {/* QR code placeholder */}
          <div className="absolute bottom-3 right-3 w-[60px] h-[60px] bg-white/20 rounded flex items-center justify-center text-white/50 text-[6px] text-center leading-tight">
            QR
            <br />
            CODE
          </div>

          {/* Footer date */}
          <div className="absolute bottom-3 left-4 text-[6px] text-white/60">
            Emis le: {new Date().toLocaleDateString("fr-FR")}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="px-6 py-2 text-sm text-white bg-amber-600 rounded-lg hover:bg-amber-700 disabled:opacity-50"
          >
            {loading ? "Délivrance..." : "Confirmer la Délivrance"}
          </button>
        </div>
      </div>
    </div>
  )
}
