"use client"

import { cn } from "@/lib/utils"

const roleConfig: Record<string, { label: string; color: string }> = {
  admin_technique:              { label: "Admin Technique",         color: "bg-indigo-100 text-indigo-700" },
  secretaire_general:           { label: "Secrétaire Général",      color: "bg-teal-100 text-teal-700" },
  president_linab:              { label: "Président LINAB",         color: "bg-amber-100 text-amber-700" },
  vice_president:               { label: "Vice-Président",          color: "bg-orange-100 text-orange-700" },
  secretaire_general_adjoint:   { label: "SG Adjoint",              color: "bg-teal-50 text-teal-600" },
  treasurer:                    { label: "Trésorier",               color: "bg-rose-100 text-rose-700" },
  treasurer_adjoint:            { label: "Trésorier Adjoint",       color: "bg-rose-50 text-rose-600" },
  province_admin:               { label: "Admin Ligue Provinciale", color: "bg-purple-100 text-purple-700" },
  club_admin:                   { label: "Admin Club",              color: "bg-blue-100 text-blue-700" },
  communication:                { label: "Communication",           color: "bg-sky-100 text-sky-700" },
}

interface RoleBadgeProps {
  role: string
  className?: string
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const config = roleConfig[role] || { label: role, color: "bg-gray-100 text-gray-700" }

  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium", config.color, className)}>
      {config.label}
    </span>
  )
}
