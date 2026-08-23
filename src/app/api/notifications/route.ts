import { auth } from "@/lib/auth"
import { getPendingTasks } from "@/lib/tasks"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET() {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: "Non autorisé" }, { status: 401 })

  try {
    const tasks = await getPendingTasks(session.user)
    return NextResponse.json({ tasks })
  } catch (error) {
    console.error("Notifications error:", error)
    return NextResponse.json({ tasks: [] }, { status: 200 })
  }
}
