import { auth } from "@/lib/auth"
import { generateBordereauPdfForPlayer } from "@/lib/bordereau-pdf"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user) return new Response("Non autorisé", { status: 401 })

  const { id } = await params
  const baseUrl = process.env.NEXTAUTH_URL || new URL(req.url).origin

  try {
    const pdf = await generateBordereauPdfForPlayer(id, baseUrl)
    return new Response(pdf as unknown as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="bordereau.pdf"',
        "Cache-Control": "no-store",
      },
    })
  } catch (e) {
    console.error("Bordereau generation failed:", e)
    return new Response("Erreur lors de la génération du bordereau", { status: 500 })
  }
}
