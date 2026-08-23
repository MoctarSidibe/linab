import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Medal } from "lucide-react"

export default async function SuperAdminTournoisPage() {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") redirect("/dashboard")

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#4f46e5]">Super Admin - Tournois</h1>
        <p className="text-gray-500">Gestion des tournois</p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <Medal className="h-12 w-12 text-gray-300 mb-4" />
          <p className="text-lg font-medium text-gray-500">Module Tournois à venir</p>
          <p className="text-sm text-gray-400 mt-1">
            La création et la gestion des tournois seront disponibles prochainement.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
