import Link from "next/link"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d1f12] via-[#1a5632] to-[#0d1f12] flex items-center justify-center">
      <div className="text-center px-4">
        <div className="flex items-center justify-center gap-8 mb-8">
          <img
            src="/fegabo-logo.png"
            alt="FAGABAB Logo"
            className="w-36 h-36 rounded-full border-4 border-white/20 shadow-2xl object-cover"
          />
          <img
            src="/linab-logo.png"
            alt="LINAB Logo"
            className="w-36 h-36 rounded-full border-4 border-white/20 shadow-2xl object-cover"
          />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-white mb-3">
          Bienvenue sur LINAB
        </h1>
        <p className="text-lg text-white/70 mb-10">
          Ligue Nationale de Basketball du Gabon
        </p>
        <Link href="/login">
          <button className="bg-white text-[#1a5632] px-8 py-3 rounded-lg font-semibold text-lg hover:bg-white/90 transition-colors shadow-lg">
            Accéder à la plateforme
          </button>
        </Link>
      </div>
    </div>
  )
}
