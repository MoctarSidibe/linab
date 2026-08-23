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
  club: { name: string; logoUrl?: string | null; province: { name: string; logoUrl?: string | null } }
}

interface License {
  number: string
  issuedAt: Date
  expiresAt: Date
}

interface Props {
  player: Player | null
  license?: License | null
  open: boolean
  onClose: () => void
  onConfirm: () => void
  loading?: boolean
  seasonLabel?: string | null
}

export function LicensePreviewModal({ player, license, open, onClose, onConfirm, loading, seasonLabel }: Props) {
  if (!open || !player) return null

  const today = new Date()
  const licNumber = license?.number || player.immatriculation || "_____"
  const issuedDate = license?.issuedAt ? new Date(license.issuedAt) : today
  const expiresDate = license?.expiresAt ? new Date(license.expiresAt) : new Date(today.getFullYear() + 1, 8, 30)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 relative" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-3 right-3 text-gray-400 hover:text-gray-700 z-10">
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-lg font-bold text-gray-800 mb-4">Aperçu de la Licence</h2>

        {/* License Card Preview — CR80 */}
        <div
          className="relative w-full overflow-hidden rounded-xl shadow-lg border mx-auto"
          style={{
            aspectRatio: "634 / 400",
            background: "linear-gradient(180deg, #0a4d25 0%, #0d5e2e 100%)",
          }}
        >
          {/* Gold accent line */}
          <div className="absolute inset-x-0 top-0 h-[3px]" style={{ background: "#d4a017" }} />

          {/* Top bar */}
          <div className="absolute inset-x-0 top-0 h-[48px] bg-black/25" />

          {/* LINAB logo top-left */}
          <div className="absolute top-[8px] left-[14px] w-[32px] h-[32px] rounded-full bg-white/20 flex items-center justify-center overflow-hidden">
            <img src="/linab-logo.png" alt="LINAB" className="w-full h-full object-cover" />
          </div>

          {/* FEGABAB logo top-right + FF juste après */}
          <div className="absolute top-[8px] right-[60px] w-[32px] h-[32px] rounded-full bg-white/20 flex items-center justify-center overflow-hidden">
            <img src="/fegabo-logo.png" alt="FEGABAB" className="w-full h-full object-cover" />
          </div>
          <div className="absolute top-[7px] right-[14px] h-[34px] flex items-center">
            <img src="/ff.png?v=1" alt="FF" className="h-full w-auto object-contain" />
          </div>

          {/* Title centered */}
          <div className="absolute inset-x-0 top-[9px] text-center">
            <div className="text-white font-bold text-[14px] tracking-wide">LICENCE OFFICIELLE</div>
            <div className="text-white/80 text-[7px] tracking-wider">LIGUE NATIONALE DE BASKETBALL</div>
          </div>

          {/* Saison — badge doré mis en évidence sous le titre */}
          {seasonLabel && (
            <div className="absolute inset-x-0 top-[54px] flex justify-center">
              <div
                className="px-2.5 py-[2px] rounded-sm text-[9px] font-bold tracking-wide"
                style={{ background: "#d4a017", color: "#0a4d25", border: "1px solid rgba(255,255,255,0.85)" }}
              >
                SAISON {seasonLabel}
              </div>
            </div>
          )}

          {/* Photo left */}
          <div className="absolute top-[78px] left-[22px]">
            <div className="w-[95px] h-[125px] rounded overflow-hidden border border-white bg-black/10">
              {player.photoUrl ? (
                <img src={player.photoUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/40 text-[9px]">—</div>
              )}
            </div>
          </div>

          {/* Data fields — clean 2-column */}
          <div className="absolute top-[78px] left-[138px] right-[12px]">
            {[
              ["NOM", player.lastName.toUpperCase(), "PRÉNOM", player.firstName],
              ["NÉ(E) LE", new Date(player.dateOfBirth).toLocaleDateString("fr-FR"), "NATIONALITÉ", player.nationality],
              ["CLUB", player.club.name, "CATÉGORIE", player.category || "—"],
              ["IMMATRICULATION", player.immatriculation || "—", "POSTE", player.position || "—"],
            ].map(([l1, v1, l2, v2], i) => (
              <div key={i} className="mb-[6px]">
                <div className="flex">
                  <div className="w-[48%]">
                    <div className="text-[5.5px] text-green-300/70 uppercase tracking-wider">{l1}</div>
                    <div className="text-[10px] text-white font-bold truncate">{v1}</div>
                  </div>
                  <div className="w-[48%] ml-[4%]">
                    <div className="text-[5.5px] text-green-300/70 uppercase tracking-wider">{l2}</div>
                    <div className="text-[10px] text-white font-bold truncate">{v2}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* License info line — s'arrête avant la rangée QR/logos */}
          <div className="absolute bottom-[44px] left-[22px] right-[200px]">
            <div className="text-[9px] text-white font-bold">Licence N°: {licNumber}</div>
            <div className="text-[7px] text-green-300/70">
              Valable du: {issuedDate.toLocaleDateString("fr-FR")} au: {expiresDate.toLocaleDateString("fr-FR")}
            </div>
          </div>

          {/* QR agrandi + logos ligue & club sur la même rangée */}
          <div className="absolute bottom-[14px] right-[14px] flex items-center gap-[10px]">
            {player.club.province.logoUrl ? (
              <img
                src={player.club.province.logoUrl}
                alt=""
                className="w-[44px] h-[44px] rounded-full object-cover ring-1 ring-white/60"
              />
            ) : null}
            {player.club.logoUrl ? (
              <img
                src={player.club.logoUrl}
                alt=""
                className="w-[52px] h-[52px] rounded-full object-cover ring-1 ring-white/60"
              />
            ) : null}
            <div className="w-[68px] h-[68px] bg-white rounded flex items-center justify-center text-gray-400 text-[6px] text-center leading-tight">
              QR<br />CODE
            </div>
          </div>

          {/* Footer */}
          <div className="absolute bottom-[14px] left-[22px] text-[6px] text-green-300/60">
            Émis le: {issuedDate.toLocaleDateString("fr-FR")}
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
