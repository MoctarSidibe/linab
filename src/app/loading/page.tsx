export default function LoadingPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f6f0]">
      <div className="text-center">
        <div className="w-12 h-12 rounded-full border-4 border-[#1a5632]/20 border-t-[#1a5632] animate-spin mx-auto mb-4" />
        <p className="text-gray-500">Chargement...</p>
      </div>
    </div>
  )
}
