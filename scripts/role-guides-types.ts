import type { Block, NoteKind } from "./guide-lib"

export interface RoleGuideConfig {
  file: string
  roleName: string
  titleLines: string[]
  subtitle: string
  mission: string
  perimetre: string[]
  interdits: string[]
  circuitIntro: string
  circuitSteps: { text: string; mine?: boolean }[]
  circuitNote?: { kind: NoteKind; text: string }
  /** Section 4 — description détaillée de chaque page du rôle. */
  pages: Block[]
  /** Section 5 — scénarios pratiques pas à pas (cahier de recettes). */
  scenarios: Block[]
  /** Section 6 — questions fréquentes. */
  faq: Block[]
  /** Section 7 — lignes du glossaire [terme, définition]. */
  glossaire: string[][]
}

export type { NoteKind }
