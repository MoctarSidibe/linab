import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { PlayersTable } from "@/components/players-table"

export const dynamic = "force-dynamic"

export default async function FederationPlayersPage() {
  const session = await auth()

  const players = await prisma.player.findMany({
    include: {
      club: { include: { province: true } },
      license: true,
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-amber-700">Joueurs</h1>
        <p className="text-gray-500">Tous les joueurs en attente de licence</p>
      </div>

      <PlayersTable players={players} userRole={session?.user?.role as string} />
    </div>
  )
}
