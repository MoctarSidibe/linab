import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { PlayersTable } from "@/components/players-table"

export const dynamic = 'force-dynamic'

export default async function ProvincePlayersPage() {
  const session = await auth()
  const provinceId = session?.user?.provinceId

  if (!provinceId) return <div>Province non trouvée</div>

  const province = await prisma.province.findUnique({
    where: { id: provinceId },
    include: { clubs: true },
  })

  const clubIds = province?.clubs.map((c) => c.id) || []

  if (clubIds.length === 0) return <div>Aucun joueur dans cette province</div>

  const players = await prisma.player.findMany({
    where: { clubId: { in: clubIds } },
    include: {
      club: { include: { province: true } },
      license: true,
    },
    orderBy: { createdAt: "desc" },
  })

  const canApprove = session?.user?.role === "province_admin"

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-purple-700">Joueurs de la Province</h1>
        <p className="text-gray-500">{province?.name}</p>
      </div>

      <PlayersTable players={players} userRole={session?.user?.role as string} canApprove={canApprove} />
    </div>
  )
}
