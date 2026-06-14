import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { PlayersTable } from "@/components/players-table"

export const dynamic = 'force-dynamic'

export default async function LinabPlayersPage() {
  const session = await auth()

  const players = await prisma.player.findMany({
    include: {
      club: { include: { province: true } },
      license: true,
    },
    orderBy: { createdAt: "desc" },
  })

  const canApprove = session?.user?.role === "linab_admin" || session?.user?.role === "super_admin"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1a5632]">Tous les Joueurs</h1>
        <p className="text-gray-500">Gestion centralisée de tous les joueurs du Gabon</p>
      </div>

      <PlayersTable players={players} userRole={session?.user?.role as string} canApprove={canApprove} />
    </div>
  )
}
