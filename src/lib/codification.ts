export const CODE_PROVINCES: Record<string, string> = {
  "G1": "Estuaire",
  "G2": "Haut-Ogooué",
  "G3": "Moyen-Ogooué",
  "G4": "Ngounié",
  "G5": "Nyanga",
  "G6": "Ogooué-Ivindo",
  "G7": "Ogooué-Lolo",
  "G8": "Ogooué-Maritime",
  "G9": "Woleu-Ntem",
}

export const CODE_LEAGUES: Record<string, string> = {
  "G1": "Ligue de Basket de l'Estuaire",
  "G2": "Ligue de Basket du Haut-Ogooué",
  "G3": "Ligue de Basket du Moyen-Ogooué",
  "G4": "Ligue de Basket de la Ngounié",
  "G5": "Ligue de Basket de la Nyanga",
  "G6": "Ligue de Basket de l'Ogooué-Ivindo",
  "G7": "Ligue de Basket de l'Ogooué-Lolo",
  "G8": "Ligue de Basket de l'Ogooué-Maritime",
  "G9": "Ligue de Basket du Woleu-Ntem",
}

export const CODIFICATIONS = Object.keys(CODE_PROVINCES)

export function codificationLabel(gCode: string | null | undefined) {
  if (!gCode) return null
  const province = CODE_PROVINCES[gCode]
  return province ? `${gCode} — ${province}` : gCode
}

export function leagueLabel(gCode: string | null | undefined) {
  if (!gCode) return null
  const league = CODE_LEAGUES[gCode]
  return league ? `${league} — ${gCode}` : gCode
}
