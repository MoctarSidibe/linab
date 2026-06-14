"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

import { Eye, EyeOff } from "lucide-react"

export default function LoginPage() {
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

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0d1f12] via-[#1a5632] to-[#0d1f12] p-4">
      <div className="fixed inset-0 bg-[url('/basketball-pattern.svg')] opacity-5 pointer-events-none" />

      <div className="w-full max-w-md text-center">
        <img src="/linab-logo.png" alt="LINAB" className="w-48 h-48 mx-auto mb-6 rounded-full border-4 border-white/20 shadow-2xl object-cover" />
        <h1 className="text-3xl font-bold text-white mb-1">LINAB</h1>
        <p className="text-white/70 mb-8">Ligue Nationale de Basketball du Gabon</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2 text-left">
            <Label htmlFor="email" className="text-white/90">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="votre@email.ga"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
            />
          </div>

          <div className="space-y-2 text-left">
            <Label htmlFor="password" className="text-white/90">Mot de passe</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-white/10 border-white/20 text-white placeholder:text-white/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="text-sm text-red-300 bg-red-950/50 rounded-md p-3 text-center">
              {error}
            </div>
          )}

          <Button type="submit" className="w-full bg-white text-[#1a5632] hover:bg-white/90 font-bold" disabled={loading}>
            {loading ? "Connexion..." : "Se connecter"}
          </Button>
        </form>

        <div className="mt-6 p-3 bg-white/10 backdrop-blur rounded-lg text-xs text-white/70">
          <p className="font-medium mb-1">Comptes de démo :</p>
          <p>Admin LINAB : admin@linab.ga / admin123</p>
          <p>Admin Province : admin@est.province.ga / admin123</p>
            <p>Admin Club : admin@est.001.club.ga / admin123</p>
            <p>Admin FAGABAB : admin@fagabab.ga / admin123</p>
          <p>Super Admin : admin@super.ga / admin123</p>
        </div>
      </div>
    </div>
  )
}
