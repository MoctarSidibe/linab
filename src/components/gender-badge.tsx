import { User } from "lucide-react"

interface GenderBadgeProps {
  gender: "HOMME" | "FEMME"
}

// Sportive naming: Masculin / Féminin with a person icon
export function GenderBadge({ gender }: GenderBadgeProps) {
  const isHomme = gender === "HOMME"
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${isHomme ? "bg-blue-100 text-blue-700" : "bg-rose-100 text-rose-700"}`}>
      <User className="h-3 w-3 shrink-0" aria-hidden="true" />
      {isHomme ? "Masculin" : "Féminin"}
    </span>
  )
}

export const genderOptions = [
  { value: "HOMME", label: "Masculin" },
  { value: "FEMME", label: "Féminin" },
] as const
