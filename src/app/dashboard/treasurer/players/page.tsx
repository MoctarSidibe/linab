import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"
import { TreasurerPlayersTable } from "@/components/treasurer-players-table"

export const dynamic = "force-dynamic"

export default async function TreasurerPlayersPage() {
  const session = await auth()
  const userRole = session?.user?.role as string

  const players = await prisma.player.findMany({
    where: { forwardedToTreasurerAt: { not: null } },
    include: {
      club: { include: { province: true } },
      license: true,
    },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-rose-700">Validation des Paiements</h1>
        <p className="text-gray-500">Toutes les provinces</p>
      </div>

      <TreasurerPlayersTable players={players} userRole={userRole} />
    </div>
  )
}