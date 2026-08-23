/**
 * Génère les cahiers de recettes DOCX par rôle :
 * - GUIDE_ADMIN_CLUB_LINAB.docx
 * - GUIDE_ADMIN_PROVINCE_LINAB.docx
 * - GUIDE_TRESORIER_LINAB.docx
 * - GUIDE_SECRETAIRE_GENERAL_LINAB.docx
 * - GUIDE_PRESIDENT_LINAB.docx
 *
 * Usage : npx tsx scripts/generate-role-guides.ts
 */
import { Paragraph, TextRun, PageBreak, AlignmentType, BorderStyle } from "docx"
import * as path from "path"
import {
  h1, h2, body, lead, bullet, step, note, spacer, dataTable,
  coverChildren, buildGuide, type Block,
} from "./guide-lib"
import { clubGuide, provinceGuide, treasurerGuide } from "./role-guides-a"
import { sgGuide, presidentGuide } from "./role-guides-b"
import type { RoleGuideConfig } from "./role-guides-types"

const OUT_DIR = process.cwd()

// ────────────────────────── Briques communes ──────────────────────────

function toc(items: string[]): Block[] {
  return [
    h1("Sommaire"),
    ...items.map((t) => {
      const isSub = t.startsWith("     ")
      return new Paragraph({
        spacing: { after: isSub ? 30 : 70 },
        indent: isSub ? { left: 400 } : undefined,
        children: [new TextRun({ text: t.trim(), size: isSub ? 20 : 22, bold: !isSub, color: !isSub ? "1a5632" : "555555" })],
      })
    }),
  ]
}

function pageBreak(): Block {
  return new Paragraph({ children: [new PageBreak()] })
}

function annexeSupport(roleName: string): Block[] {
  return [
    h1("Annexe — Bonnes pratiques & contacts"),
    bullet("Un compte = une personne. Ne partagez jamais vos identifiants."),
    bullet("En cas de doute sur un dossier, contactez l'Admin Technique en citant l'immatriculation du dossier."),
    bullet("Déconnectez-vous après chaque session sur un ordinateur partagé."),
    spacer(),
    body(`Besoin d'aide ? Contactez le support technique en précisant votre rôle (${roleName}) et le numéro d'immatriculation du dossier concerné.`, { bold: true }),
    bullet("Email : ombiasasdirection@gmail.com"),
    bullet("Tél : +241 74 38 76 35 / +241 62 00 00 99"),
    spacer(200),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 300, after: 200 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
      },
      children: [new TextRun({ text: "LINAB — Administrer simplement, licencier rapidement.", bold: true, size: 22, color: "1a5632" })],
    }),
  ]
}

function buildRoleChildren(cfg: RoleGuideConfig): Block[][] {
  const intro: Block[] = [
    h1("1. Votre rôle en un coup d'œil"),
    lead("Mission :", cfg.mission),
    h2("Votre périmètre"),
    ...cfg.perimetre.map((p) => bullet(p)),
    h2("Ce que vous ne pouvez PAS faire"),
    ...cfg.interdits.map((p) => bullet(p)),
    spacer(),
    note("info", "Ces limites ne sont pas un simple réglage d'affichage : elles sont vérifiées côté serveur à chaque action. Elles garantissent que chaque dossier est contrôlé par le bon acteur, au bon moment."),
    pageBreak(),
  ]

  const circuit: Block[] = [
    h1("2. Le parcours d'une licence — où intervenez-vous"),
    body(cfg.circuitIntro),
    ...cfg.circuitSteps.map((s, i) =>
      s.mine ? step(i + 1, `**➤ ${s.text}**`) : step(i + 1, s.text)
    ),
    spacer(),
    ...(cfg.circuitNote ? [note(cfg.circuitNote.kind, cfg.circuitNote.text)] : []),
    pageBreak(),
  ]

  const connexion: Block[] = [
    h1("3. Se connecter"),
    step(1, "Ouvrez la plateforme et cliquez sur **Back-office Linab** (pied de page du site public) ou allez directement sur **/login**."),
    step(2, "Saisissez l'adresse e-mail communiquée lors de la création de votre compte, puis votre mot de passe."),
    step(3, "Vous arrivez directement sur **votre tableau de bord**. Les menus affichés correspondent exactement à vos droits."),
    spacer(),
    bullet("Votre mot de passe est stocké chiffré : personne ne peut le lire, pas même l'administrateur."),
    bullet("Mot de passe perdu ? Demandez à l'Admin Technique de générer un nouveau mot de passe provisoire."),
    bullet("Sur un ordinateur partagé, pensez à **vous déconnecter** en fin de session."),
    pageBreak(),
  ]

  return [
    coverChildren({ titleLines: cfg.titleLines, subtitle: cfg.subtitle }),
    toc([
      "1. Votre rôle en un coup d'œil",
      "2. Le parcours d'une licence",
      "3. Se connecter",
      "4. Vos pages, une par une",
      "5. Scénarios pratiques",
      "6. Questions fréquentes",
      "7. Glossaire express",
      "Annexe — Contacts & bonnes pratiques",
    ]),
    [pageBreak()],
    intro,
    circuit,
    connexion,
    [h1("4. Vos pages, une par une"), ...cfg.pages],
    [pageBreak()],
    [h1("5. Scénarios pratiques"), ...cfg.scenarios],
    [pageBreak()],
    [h1("6. Questions fréquentes"), ...cfg.faq],
    [pageBreak()],
    [
      h1("7. Glossaire express"),
      body("Les termes essentiels de votre quotidien sur la plateforme."),
      dataTable(["Terme", "Définition"], [2900, 6600], cfg.glossaire),
    ],
    [pageBreak()],
    annexeSupport(cfg.roleName),
  ]
}

async function main() {
  const guides: RoleGuideConfig[] = [clubGuide, provinceGuide, treasurerGuide, sgGuide, presidentGuide]
  for (const cfg of guides) {
    await buildGuide(path.join(OUT_DIR, cfg.file), buildRoleChildren(cfg))
  }
  console.log("✅ 5 cahiers de recettes générés.")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
