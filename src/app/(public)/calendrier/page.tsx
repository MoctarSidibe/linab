import type { Metadata } from "next"
import { CalendrierView } from "./calendrier-view"
import { loadPublicSeason } from "@/lib/public-data"

export const revalidate = 60

export const metadata: Metadata = {
  title: "Calendrier & Résultats",
  description:
    "Tous les matchs des championnats LINAB : dates, horaires, salles, résultats et scores quart par quart.",
}

export default async function CalendrierPage() {
  const { saison, championnats } = await loadPublicSeason()
  return <CalendrierView saisonLabel={saison?.label ?? null} championnats={championnats} />
}
