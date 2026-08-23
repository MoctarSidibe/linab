"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { ROLE_LABELS, type RoleKey, type PermissionDef } from "@/lib/permissions-catalog"
import {
  ShieldCheck,
  ShieldAlert,
  Check,
  RotateCcw,
} from "lucide-react"

interface Props {
  roles: { key: string }[]
  permissions: PermissionDef[]
  initialMatrix: Record<string, Record<string, boolean>>
}

const SHORT_LABELS: Partial<Record<RoleKey, string>> = {
  admin_technique: "Admin Tech.",
  secretaire_general: "Séc. Gén.",
  president_linab: "Président",
  province_admin: "Province",
  club_admin: "Club",
  treasurer: "Trésorier",
  vice_president: "V-P",
  secretaire_general_adjoint: "SG Adj.",
  treasurer_adjoint: "Trés. Adj.",
  communication: "Comm.",
}

export function PermissionsClient({ roles, permissions, initialMatrix }: Props) {
  const router = useRouter()
  const [matrix, setMatrix] = useState(initialMatrix)
  const [savedFlash, setSavedFlash] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()

  const dirtyCells = useMemo(() => {
    const out: Array<{ role: string; permissionKey: string; granted: boolean }> = []
    for (const role of Object.keys(matrix)) {
      for (const key of Object.keys(matrix[role] ?? {})) {
        if (matrix[role][key] !== (initialMatrix[role]?.[key] ?? false)) {
          out.push({ role, permissionKey: key, granted: matrix[role][key] })
        }
      }
    }
    return out
  }, [matrix, initialMatrix])

  const domains = useMemo(() => {
    const seen = new Map<string, PermissionDef[]>()
    for (const p of permissions) {
      if (!seen.has(p.domain)) seen.set(p.domain, [])
      seen.get(p.domain)!.push(p)
    }
    return Array.from(seen.entries())
  }, [permissions])

  function toggle(role: string, permissionKey: string) {
    setMatrix((m) => ({
      ...m,
      [role]: { ...m[role], [permissionKey]: !m[role]?.[permissionKey] },
    }))
    setError(null)
  }

  function reset() {
    setMatrix(JSON.parse(JSON.stringify(initialMatrix)))
    setError(null)
  }

  async function save() {
    if (dirtyCells.length === 0) return
    setError(null)
    startSaving(async () => {
      try {
        const res = await fetch("/api/admin/permissions", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ grants: dirtyCells }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || "Erreur")
        router.refresh()
        setSavedFlash(true)
        setTimeout(() => setSavedFlash(false), 2500)
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur lors de la sauvegarde")
      }
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 justify-between bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          {error ? (
            <>
              <ShieldAlert className="h-5 w-5 text-red-500" />
              <span className="text-red-600 font-medium">{error}</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <span>
                {dirtyCells.length > 0
                  ? `${dirtyCells.length} modification(s) non enregistrée(s)`
                  : "Aucune modification en attente"}
              </span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={reset}
            disabled={dirtyCells.length === 0 || isSaving}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            Annuler
          </button>
          <button
            onClick={save}
            disabled={dirtyCells.length === 0 || isSaving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {isSaving ? "Enregistrement…" : savedFlash ? (
              <>
                <Check className="h-4 w-4" /> Enregistré
              </>
            ) : "Enregistrer"}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[1100px]">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="sticky left-0 z-10 bg-gray-50 text-left px-4 py-3 font-semibold text-gray-700 w-[280px]">
                  Permission
                </th>
                {roles.map(({ key }) => (
                  <th key={key} className="px-2 py-3 font-semibold text-gray-700 whitespace-nowrap" title={ROLE_LABELS[key as RoleKey]}>
                    {SHORT_LABELS[key as RoleKey] ?? key}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {domains.map(([domain, defs]) => (
                <DomainRows
                  key={domain}
                  domain={domain}
                  defs={defs}
                  roles={roles.map((r) => r.key)}
                  matrix={matrix}
                  onToggle={toggle}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function DomainRows({
  domain,
  defs,
  roles,
  matrix,
  onToggle,
}: {
  domain: string
  defs: PermissionDef[]
  roles: string[]
  matrix: Record<string, Record<string, boolean>>
  onToggle: (role: string, permissionKey: string) => void
}) {
  return (
    <>
      <tr className="border-b border-gray-100 bg-emerald-50/60">
        <td
          colSpan={roles.length + 1}
          className="sticky left-0 px-4 py-2 text-xs font-bold uppercase tracking-wide text-emerald-800"
        >
          {domain}
        </td>
      </tr>
      {defs.map((def) => (
        <tr key={def.key} className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/60">
          <td className="sticky left-0 z-10 bg-white px-4 py-2.5">
            <div className="font-medium text-gray-800">{def.label}</div>
            <div className="text-xs text-gray-400 font-mono">{def.key}</div>
          </td>
          {roles.map((role) => (
            <td key={role} className="px-2 py-2.5 text-center">
              <input
                type="checkbox"
                checked={!!matrix[role]?.[def.key]}
                onChange={() => onToggle(role, def.key)}
                className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                aria-label={`${def.label} — ${ROLE_LABELS[role as RoleKey] ?? role}`}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
