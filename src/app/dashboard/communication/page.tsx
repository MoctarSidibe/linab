import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Radio } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function CommunicationDashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-sky-700">Communication</h1>
        <p className="text-gray-500">Espace de communication</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg text-sky-700 flex items-center gap-2">
            <Radio className="h-5 w-5" />
            Bientôt disponible
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-500">
            Cet espace est en cours de développement. Les fonctionnalités de communication seront bientôt accessibles.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
