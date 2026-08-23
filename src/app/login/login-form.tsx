"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { Eye, EyeOff } from "lucide-react"
import type { LoginClub } from "./page"

export function LoginForm({ clubs }: { clubs: LoginClub[] }) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError("Email ou mot de passe incorrect")
        setLoading(false)
        return
      }

      router.push("/dashboard")
      router.refresh()
    } catch {
      setError("Une erreur est survenue")
      setLoading(false)
    }
  }

  // Repeat the club set until one "half" is wide enough to cover any screen,
  // then mirror it: translateX(-50%) always lands on an identical frame,
  // so the loop never shows an end or a blank gap.
  const ITEM_PX = 104 // 56px logo + 48px gap
  const reps = Math.max(2, Math.ceil(1800 / Math.max(clubs.length * ITEM_PX, 1)))
  const half = Array.from({ length: reps }).flatMap(() => clubs)
  const loop = [...half, ...half]

  return (
    <div className="relative h-dvh overflow-hidden flex flex-col bg-gradient-to-br from-[#0d1f12] via-[#1a5632] to-[#0d1f12]">
      <div className="fixed inset-0 bg-[url('/basketball-pattern.svg')] opacity-5 pointer-events-none" />

      <div className="relative flex-1 min-h-0 flex items-center justify-center px-4 pt-3">
        <div className="w-full max-w-[15.5rem] text-center">
          <img src="/linab-logo.png" alt="LINAB" className="w-20 h-20 sm:w-24 sm:h-24 mx-auto mb-3 rounded-full border-4 border-white/20 shadow-2xl object-cover" />
          <h1 className="text-xl sm:text-2xl font-bold text-white leading-tight">LINAB</h1>
          <p className="text-xs sm:text-sm text-white/70 whitespace-nowrap w-max mx-auto">Ligue Nationale de Basketball du Gabon</p>
          <span className="inline-block mt-2 mb-4 px-3 py-0.5 rounded-full bg-white/15 border border-white/20 text-white/85 text-[11px] font-semibold tracking-widest uppercase">
            Back-office
          </span>

          <form onSubmit={handleSubmit} className="space-y-2 bg-white/10 backdrop-blur rounded-xl p-3 shadow-2xl border border-white/10 text-left">
            <div className="space-y-1">
              <Label htmlFor="email" className="text-white/90 text-xs">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="votre@email.ga"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="h-8 bg-white/10 border-white/20 text-sm text-white placeholder:text-white/40"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="password" className="text-white/90 text-xs">Mot de passe</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="h-8 pr-10 bg-white/10 border-white/20 text-sm text-white placeholder:text-white/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="text-xs text-red-300 bg-red-950/50 rounded-md p-2 text-center">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full h-8 bg-white text-[#1a5632] hover:bg-white/90 font-bold text-sm" disabled={loading}>
              {loading ? "Connexion..." : "Se connecter"}
            </Button>
          </form>
        </div>
      </div>

      {clubs.length > 0 && (
        <div className="relative shrink-0 pb-5 overflow-hidden pointer-events-none [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
          <div className="flex w-max items-center gap-12 animate-marquee">
            {loop.map((c, i) => (
              <img
                key={`${c.key}-${i}`}
                src={c.logoUrl || "/linab-logo.png"}
                alt={c.name}
                title={c.name}
                aria-hidden={i >= half.length}
                className="h-14 w-14 rounded-full object-cover bg-white p-0.5 ring-1 ring-white/15 shrink-0"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
