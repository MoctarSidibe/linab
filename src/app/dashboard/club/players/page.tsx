import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { PlayersTable } from "@/components/players-table"

export const dynamic = 'force-dynamic'

export default async function ClubPlayersPage() {
  const session = await auth()
  const clubId = session?.user?.clubId

  if (!clubId) return <div>Club non trouvé</div>

  const players = await prisma.player.findMany({
    where: { clubId },
    include: {
      club: { include: { province: true } },
      license: true,
    },
    orderBy: { createdAt: "desc" },
  })

  const canApprove = session?.user?.role === "club_admin"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-blue-700">Mes Joueurs</h1>
        <p className="text-gray-500">Gérez l'effectif de votre club</p>
      </div>

      <PlayersTable players={players} userRole={session?.user?.role as string} canApprove={canApprove} />
    </div>
  )
}
