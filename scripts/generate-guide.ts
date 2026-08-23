/**
 * Génère GUIDE_UTILISATEUR_ADMIN_TECHNIQUE_LINAB.docx
 * Usage : npx tsx scripts/generate-guide.ts
 */
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, Header, Footer, ImageRun,
  PageBreak, ShadingType, VerticalAlign, PageNumber,
} from "docx"
import * as fs from "fs"
import * as path from "path"

const OUTPUT = path.join(process.cwd(), "GUIDE_UTILISATEUR_ADMIN_TECHNIQUE_LINAB.docx")
const LOGO_LINAB = path.join(process.cwd(), "public", "linab-logo.png")
const LOGO_FEGABAB = path.join(process.cwd(), "public", "fegabo-logo.png")
const LOGO_FF = path.join(process.cwd(), "public", "ff.png")

const GREEN = "1a5632"
const GREY = "555555"
const LIGHT_GREEN = "E8F2EC"
const LIGHT_YELLOW = "FFF6DE"
const LIGHT_RED = "FDECEC"

// ────────────────────────── Helpers ──────────────────────────

function h1(text: string) {
  return new Paragraph({
    spacing: { before: 360, after: 140 },
    shading: { type: ShadingType.CLEAR, fill: LIGHT_GREEN },
    border: { left: { style: BorderStyle.SINGLE, size: 24, color: GREEN } },
    children: [new TextRun({ text, bold: true, size: 30, color: GREEN })],
  })
}

function h2(text: string) {
  return new Paragraph({
    spacing: { before: 260, after: 100 },
    children: [new TextRun({ text, bold: true, size: 25, color: GREEN })],
  })
}

function h3(text: string) {
  return new Paragraph({
    spacing: { before: 180, after: 70 },
    children: [new TextRun({ text, bold: true, size: 22, color: GREY })],
  })
}

function body(text: string, opts?: { italic?: boolean; bold?: boolean }) {
  return new Paragraph({
    spacing: { after: 90 },
    children: [new TextRun({ text, size: 21, italics: opts?.italic, bold: opts?.bold })],
  })
}

/** Paragraphe avec début en gras : lead("Accès :", " …") */
function lead(leadText: string, rest: string) {
  return new Paragraph({
    spacing: { after: 90 },
    children: [
      new TextRun({ text: leadText + " ", bold: true, size: 21, color: GREEN }),
      new TextRun({ text: rest, size: 21 }),
    ],
  })
}

function bullet(text: string, level = 0) {
  const markers = ["•", "–", "·"]
  return new Paragraph({
    spacing: { after: 40 },
    indent: { left: 400 + level * 360 },
    children: [
      new TextRun({ text: `${markers[Math.min(level, 2)]}  `, bold: true, size: 21, color: GREEN }),
      ...runsFromMarkers(text),
    ],
  })
}

/** Supporte **gras** à l'intérieur du texte. */
function runsFromMarkers(text: string) {
  const parts = text.split("**")
  return parts.map((p, i) => new TextRun({ text: p, size: 21, bold: i % 2 === 1 }))
}

function step(n: number, text: string) {
  return new Paragraph({
    spacing: { after: 50 },
    indent: { left: 400, hanging: 300 },
    children: [
      new TextRun({ text: `${n}. `, bold: true, size: 21, color: GREEN }),
      ...runsFromMarkers(text),
    ],
  })
}

/** Encadré Astuce / Attention / Info */
function note(kind: "astuce" | "attention" | "info", text: string) {
  const conf = {
    astuce: { label: "💡 ASTUCE : ", fill: LIGHT_GREEN },
    attention: { label: "⚠️ ATTENTION : ", fill: LIGHT_YELLOW },
    info: { label: "ℹ️ INFO : ", fill: LIGHT_RED },
  }[kind]
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: conf.fill },
            margins: { top: 100, bottom: 100, left: 160, right: 160 },
            children: [
              new Paragraph({
                spacing: { before: 20, after: 20 },
                children: [
                  new TextRun({ text: conf.label, bold: true, size: 20 }),
                  ...runsFromMarkers(text),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  })
}

function spacer(after = 120) {
  return new Paragraph({ spacing: { after }, children: [] })
}

interface CellOpts {
  bold?: boolean
  align?: (typeof AlignmentType)[keyof typeof AlignmentType]
  fill?: string
  width?: number
  size?: number
  color?: string
}

function cell(text: string, opts: CellOpts = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    shading: opts.fill ? { type: ShadingType.CLEAR, fill: opts.fill } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 60, bottom: 60, left: 110, right: 110 },
    children: [
      new Paragraph({
        alignment: opts.align ?? AlignmentType.LEFT,
        spacing: { before: 20, after: 20 },
        children: [new TextRun({ text, bold: opts.bold, size: opts.size ?? 19, color: opts.color })],
      }),
    ],
  })
}

function dataTable(headers: string[], widths: number[], rows: string[][]) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((t, i) =>
          cell(t, { bold: true, fill: GREEN, color: "FFFFFF", align: AlignmentType.LEFT, width: widths[i] })
        ),
      }),
      ...rows.map(
        (r, ri) =>
          new TableRow({
            children: r.map((t, i) => cell(t, { width: widths[i], fill: ri % 2 === 1 ? "F5F8F6" : undefined })),
          })
      ),
    ],
  })
}

async function main() {
  const bufLinab = fs.readFileSync(LOGO_LINAB)
  const bufFega = fs.readFileSync(LOGO_FEGABAB)
  const bufFF = fs.readFileSync(LOGO_FF)
  const dateStr = new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long" })

  // ── Pied de page commun : titre à gauche · n° page au centre · logos à droite
  function makeFooter() {
    return new Footer({
      children: [
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 4, color: "CCCCCC" },
            bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
            left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
            right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
            insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
            insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
          },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: 55, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.BOTTOM,
                  children: [
                    new Paragraph({
                      spacing: { before: 40 },
                      children: [
                        new TextRun({ text: "LINAB — Guide Utilisateur du Tableau de Bord", size: 16, color: "999999" }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 15, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.BOTTOM,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      spacing: { before: 40 },
                      children: [
                        new TextRun({ text: "Page ", size: 16, color: "999999" }),
                        new TextRun({ children: [PageNumber.CURRENT], size: 16, color: "999999" }),
                        new TextRun({ text: "/", size: 16, color: "999999" }),
                        new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: "999999" }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: 30, type: WidthType.PERCENTAGE },
                  verticalAlign: VerticalAlign.BOTTOM,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      spacing: { before: 40 },
                      children: [
                        new ImageRun({ type: "png", data: bufFega, transformation: { width: 34, height: 34 } }),
                        new TextRun({ text: "  ", size: 16 }),
                        new ImageRun({ type: "png", data: bufFF, transformation: { width: 46, height: 33 } }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  }

  function makeHeader() {
    return new Header({
      children: [
        new Paragraph({
          alignment: AlignmentType.RIGHT,
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "DDDDDD" } },
          children: [
            new TextRun({ text: "LINAB", bold: true, size: 22, color: GREEN }),
            new TextRun({ text: " — Ligue Nationale de Basketball du Gabon", size: 18, color: "888888" }),
          ],
        }),
      ],
    })
  }

  // ────────────────────────── Contenu ──────────────────────────

  const coverChildren = [
    spacer(600),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new ImageRun({ type: "png", data: bufLinab, transformation: { width: 340, height: 126 } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: "LIGUE NATIONALE DE BASKETBALL DU GABON", bold: true, size: 26, color: GREY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: "GUIDE UTILISATEUR", bold: true, size: 56, color: GREEN })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [new TextRun({ text: "Tableau de Bord de l'Administrateur Technique", bold: true, size: 32, color: GREEN })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 500 },
      children: [new TextRun({ text: "Plateforme de gestion des licences, des compétitions et des utilisateurs", size: 24, color: GREY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: `Édition ${dateStr} — Document de référence`, italics: true, size: 20, color: "888888" })],
    }),
    spacer(2200),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
        bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        insideHorizontal: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        insideVertical: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 60, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.BOTTOM,
              children: [
                new Paragraph({
                  children: [
                    new TextRun({ text: "Partenaires institutionnels", size: 18, color: "888888" }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 40, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.BOTTOM,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new ImageRun({ type: "png", data: bufFega, transformation: { width: 64, height: 64 } }),
                    new TextRun({ text: "   ", size: 20 }),
                    new ImageRun({ type: "png", data: bufFF, transformation: { width: 86, height: 61 } }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ]

  const tocChildren: (Paragraph | Table)[] = [
    h1("Sommaire"),
    ...[
      "1. À propos de ce guide",
      "2. Comprendre le système",
      "     2.1 Organisation du basketball gabonais",
      "     2.2 Les rôles utilisateurs",
      "     2.3 Le parcours d'une licence (workflow)",
      "     2.4 Les statuts expliqués",
      "3. Se connecter en toute sécurité",
      "4. Le tableau de bord, page par page",
      "     4.1 Accueil (Dashboard)",
      "     4.2 Ligues Provinciales",
      "     4.3 Championnats",
      "     4.4 Tournois",
      "     4.5 Calendrier . Classement . Stats",
      "     4.6 Clubs",
      "     4.7 Joueurs",
      "     4.8 Licences",
      "     4.9 Utilisateurs",
      "     4.10 Permissions",
      "5. Scénarios pratiques pas à pas",
      "6. Glossaire des données",
      "7. Questions fréquentes & dépannage",
      "8. Annexe — Contacts & bonnes pratiques",
    ].map((t) => {
      const isSub = t.startsWith("     ")
      return new Paragraph({
        spacing: { after: isSub ? 30 : 70 },
        indent: isSub ? { left: 400 } : undefined,
        children: [new TextRun({ text: t.trim(), size: isSub ? 20 : 22, bold: !isSub, color: isSub ? GREY : GREEN })],
      })
    }),
  ]

  const introChildren: (Paragraph | Table)[] = [
    h1("1. À propos de ce guide"),
    body("Ce guide s'adresse à l'Administrateur Technique de la plateforme LINAB. Il explique, de manière simple et détaillée, le fonctionnement de chaque page du tableau de bord, la signification de chaque donnée affichée, les règles de validation appliquées par le système et les étapes concrètes pour réaliser chaque opération courante."),
    body("Aucune connaissance technique n'est nécessaire : chaque notion est expliquée depuis zéro. À la fin de votre lecture, vous saurez créer les comptes, organiser une saison sportive complète, suivre les dossiers de licence et administrer les droits d'accès de tous les acteurs."),
    h2("Comment lire ce guide"),
    bullet("**Encadrés ASTUCE** : recommandations pour travailler plus efficacement."),
    bullet("**Encadrés ATTENTION** : points de vigilance avant une action irréversible ou sensible."),
    bullet("**Encadrés INFO** : explications complémentaires sur le fonctionnement interne."),
    bullet("**Chemin** : Menu ▸ Sous-menu indique où cliquer dans l'application."),
    spacer(),
    note("info", "La plateforme est accessible à l'adresse indiquée par votre administrateur (par exemple http://localhost:3000 en local, ou l'adresse du serveur de production). Ce guide couvre l'espace « Back-office Linab », c'est-à-dire l'interface d'administration interne."),
  ]

  const systemeChildren: (Paragraph | Table)[] = [
    h1("2. Comprendre le système"),

    h2("2.1 Organisation du basketball gabonais"),
    body("La plateforme reproduit fidèlement la structure réelle du basketball gabonais, organisée en hiérarchie :"),
    bullet("**La Fédération** : entité mère, représente la LINAB au niveau national."),
    bullet("**La Ligue Nationale (LINAB)** : structure centrale qui pilote la plateforme."),
    bullet("**Les 9 Ligues Provinciales** : relais régionaux identifiés par un code G1 à G9."),
    bullet("**Les Clubs** : affiliés à une province et rattachés à un championnat."),
    dataTable(
      ["Code", "Ligue Provinciale", "Ville / Région"],
      [900, 4800, 3800],
      [
        ["G1", "Estuaire", "Libreville / Estuaire"],
        ["G2", "Haut-Ogooué", "Franceville"],
        ["G3", "Moyen-Ogooué", "Lambaréné"],
        ["G4", "Ngounié", "Mouila"],
        ["G5", "Nyanga", "Tchibanga"],
        ["G6", "Ogooué-Ivindo", "Makokou"],
        ["G7", "Ogooué-Lolo", "Koulamoutou"],
        ["G8", "Ogooué-Maritime", "Port-Gentil"],
        ["G9", "Woleu-Ntem", "Oyem"],
      ]
    ),
    spacer(),
    note("astuce", "Le code G1…G9 (appelé « gCode ») sert d'identifiant court de la province dans toute l'application : listes déroulantes, filtres et documents générés."),

    h2("2.2 Les rôles utilisateurs"),
    body("Chaque compte possède un rôle unique qui détermine les pages visibles et les actions autorisées. Voici les dix rôles de la plateforme :"),
    dataTable(
      ["Rôle", "Intitulé", "Périmètre", "Principales responsabilités"],
      [2100, 2100, 2000, 3300],
      [
        ["admin_technique", "Admin Technique", "National (tout)", "Configuration complète : utilisateurs, clubs, provinces, championnats, calendrier, permissions"],
        ["secretaire_general", "Secrétaire Général", "National", "Réception des dossiers validés par les provinces, transmission au Trésorier, validation finale, rejet possible"],
        ["president_linab", "Président LINAB", "National", "Délivrance officielle des licences (génération du PDF avec QR Code)"],
        ["province_admin", "Admin Province", "Clubs de sa province", "Contrôle des dossiers des clubs puis envoi à la LINAB"],
        ["club_admin", "Admin Club", "Son seul club", "Création des dossiers joueurs et soumission à la province"],
        ["treasurer", "Trésorier", "Dossiers transmis", "Enregistrement des paiements : payé ou exonéré"],
        ["vice_president", "Vice-Président", "National", "Consultation uniquement (lecture seule)"],
        ["secretaire_general_adjoint", "SG Adjoint", "National", "Consultation uniquement (assiste le Secrétaire Général)"],
        ["treasurer_adjoint", "Trésorier Adjoint", "Dossiers transmis", "Consultation uniquement (assiste le Trésorier)"],
        ["communication", "Communication", "—", "Réservé : module à venir"],
      ]
    ),
    spacer(),
    note("info", "Deux comptes peuvent porter le même rôle sans voir les mêmes données : le périmètre dépend aussi de l'entité rattachée au compte (club, province…). Un Admin Club de Libreville ne voit que les joueurs de son club."),

    h2("2.3 Le parcours d'une licence (workflow)"),
    body("Le cœur de la plateforme est le cycle de vie d'un dossier joueur. Chaque étape est réalisée par un acteur précis, et le système bloque toute action hors séquence :"),
    step(1, "**Le club crée le dossier** : informations personnelles, catégorie, poste, taille/poids, photo, pièce d'identité et acte de naissance. Un numéro d'immatriculation unique est généré automatiquement, ainsi qu'un bordereau PDF."),
    step(2, "**Le club vérifie et soumet** le dossier : il passe du statut « Brouillon » à « Soumis ». Le bordereau PDF est régénéré."),
    step(3, "**La province contrôle** le dossier (pièces, âge, club) puis clique sur « Envoyer à la LINAB ». La date d'envoi est horodatée."),
    step(4, "**Le Secrétaire Général examine** le dossier puis le transmet au Trésorier (horodatage « transmis au trésorier »)."),
    step(5, "**Le Trésorier enregistre le paiement** : il marque le dossier « Payé » ou « Exonéré » selon la situation."),
    step(6, "**Le Secrétaire Général valide définitivement** : le système exige la preuve de l'envoi à la LINAB ET la transmission au trésorier ET un paiement réglé. Sans ces trois conditions, la validation est refusée."),
    step(7, "**Le Président délivre la licence** : le statut passe à « Licencié », un numéro de licence est attribué et la carte PDF avec QR Code est générée automatiquement."),
    spacer(),
    note("attention", "Un dossier rejeté revient au statut « Brouillon » : le club peut corriger et resoumettre. Rien n'est jamais perdu — tout l'historique (qui a créé, soumis, validé, payé…) est conservé dans la fiche du joueur."),

    h2("2.4 Les statuts expliqués"),
    h3("Statut du dossier joueur"),
    dataTable(
      ["Statut", "Signification", "Prochaine action attendue"],
      [2300, 4200, 3000],
      [
        ["draft (Brouillon)", "Dossier créé mais non soumis, modifiable par le club", "Soumission par le club"],
        ["submitted (Soumis)", "En attente de contrôle par la province", "Approbation ou rejet par la province"],
        ["province_approved", "Validé par la province et envoyé à la LINAB", "Transmission au Trésorier par le SG"],
        ["linab_approved", "Validé définitivement après paiement", "Délivrance de la licence par le Président"],
        ["licensed (Licencié)", "Licence émise, carte PDF disponible", "Aucune — dossier clôturé"],
        ["rejected (Rejeté)", "Refusé à une étape ; motif visible dans la fiche", "Correction par le club puis nouvelle soumission"],
      ]
    ),
    spacer(),
    h3("Statut de paiement"),
    dataTable(
      ["Statut", "Signification"],
      [2300, 7200],
      [
        ["pending (En attente)", "Aucun paiement enregistré"],
        ["paid (Payé)", "Frais de licence réglés — justificatif contrôlé par le Trésorier"],
        ["exempted (Exonéré)", "Joueur dispensé de paiement (décision du Trésorier)"],
        ["rejected (Rejeté)", "Preuve de paiement refusée — à régulariser"],
      ]
    ),
    spacer(),
    note("info", "Un joueur ne peut être validé définitivement (linab_approved) que si son paiement est « paid » ou « exempted ». C'est une règle verrouillée côté serveur : impossible de la contourner même en manipulant l'interface."),

    h3("Numéro d'immatriculation"),
    body("À la création d'un dossier, la plateforme génère automatiquement un numéro unique au format GAB-123456789-A26 : le préfixe GAB (Gabon), neuf chiffres aléatoires, la lettre A et les deux derniers chiffres de l'année. Ce numéro suit le joueur durant toute sa carrière et figure sur le bordereau et la licence."),
    h3("Bordereau et carte de licence"),
    bullet("**Bordereau d'inscription** : PDF généré à la création du dossier et mis à jour à chaque soumission. Il récapitule les informations du joueur et servira de pièce de suivi."),
    bullet("**Carte de licence** : PDF au format carte, avec photo, numéro de licence, dates de validité et QR Code de vérification. Généré automatiquement lors du passage au statut « Licencié ». Le QR Code permet de vérifier l'authenticité de la licence en scannant simplement la carte."),
  ]

  const secuChildren: (Paragraph | Table)[] = [
    h1("3. Se connecter en toute sécurité"),
    h2("3.1 Première connexion"),
    step(1, "Ouvrez la plateforme puis cliquez sur **Back-office Linab** (pied de page du site public) ou allez directement sur **/login**."),
    step(2, "Saisissez votre adresse e-mail professionnelle et votre mot de passe."),
    step(3, "Vous êtes redirigé automatiquement vers le tableau de bord correspondant à votre rôle. L'Admin Technique arrive sur son propre espace avec la barre latérale complète."),
    h2("3.2 Règles de sécurité à connaître"),
    bullet("Les mots de passe sont **chiffrés (bcrypt)** : personne — pas même l'administrateur — ne peut les lire."),
    bullet("Votre session est protégée par un **jeton signé (JWT)** lié à votre rôle : changer de rôle impose une reconnexion."),
    bullet("Toutes les pages sensibles sont **vérifiées deux fois** : côté navigateur (menu masqué) ET côté serveur (refus si accès direct par URL)."),
    bullet("Chaque action importante (création, validation, modification de droits) est **journalisée** avec l'auteur et l'horodatage."),
    bullet("Une adresse e-mail ne peut correspondre qu'à **un seul compte** ; elle est automatiquement convertie en minuscules à la création."),
    note("astuce", "Ne partagez jamais votre mot de passe. Si un compte doit transmettre une tâche, créez un compte dédié pour la personne concernée plutôt que de prêter vos identifiants : le journal d'activité doit refléter qui a réellement agi."),
    h2("3.3 Que voit chaque rôle à la connexion ?"),
    bullet("**Club** → ses joueurs et l'ajout d'un joueur."),
    bullet("**Province** → les clubs et joueurs de sa province."),
    bullet("**Trésorier** → uniquement les dossiers transmis par le Secrétaire Général."),
    bullet("**Secrétaire Général** → les dossiers approuvés par les provinces."),
    bullet("**Président** → l'ensemble des dossiers et la délivrance des licences."),
    bullet("**Admin Technique** → toutes les pages décrites dans la section 4."),
  ]

  const pagesIntro: (Paragraph | Table)[] = [
    h1("4. Le tableau de bord, page par page"),
    body("Cette section décrit chacune des pages accessibles à l'Admin Technique via la barre latérale gauche : son objectif, son mode d'emploi détaillé, la signification des données affichées et les pièges à éviter."),
  ]

  function pageBlock(num: string, titre: string, objectif: string, acces: string, paras: (Paragraph | Table)[], extra?: { tip?: string; warn?: string }) {
    const out: (Paragraph | Table)[] = [
      h2(`${num} ${titre}`),
      lead("Objectif :", objectif),
      lead("Accès :", acces),
      ...paras,
    ]
    if (extra?.tip) out.push(note("astuce", extra.tip))
    if (extra?.warn) out.push(spacer(60), note("attention", extra.warn))
    out.push(spacer())
    return out
  }

  const pagesChildren: (Paragraph | Table)[] = [
    ...pagesIntro,

    ...pageBlock("4.1", "Accueil (Dashboard)",
      "Vue d'ensemble instantanée de l'activité nationale.",
      "Barre latérale ▸ Dashboard.",
      [
        body("La page d'accueil se compose de deux blocs :"),
        h3("Les cartes statistiques"),
        bullet("**Joueurs** : nombre total de dossiers hors brouillons, avec le nombre de dossiers « soumis » en sous-titre."),
        bullet("**Ligues Provinciales** : nombre de provinces actives (normalement 9)."),
        bullet("**Clubs** : nombre de clubs enregistrés toutes provinces confondues."),
        bullet("**Licences** : nombre de licences délivrées."),
        h3("Le pipeline de traitement"),
        body("Des compteurs suivent précisément où en sont les dossiers dans le workflow : nouveaux dossiers soumis (attente province), dossiers envoyés à la LINAB (attente transmission SG), en attente Trésorier, prêts pour validation finale et validations finales en attente de licence. Cliquez sur un compteur pour aller directement à la liste filtrée."),
        note("astuce", "Consultez cette page chaque matin : elle remplace le suivi papier et met immédiatement en évidence les goulots d'étranglement (par exemple des dossiers bloqués côté Trésorier)."),
      ]
    ),

    ...pageBlock("4.2", "Ligues Provinciales",
      "Administrer les neuf ligues provinciales : informations, logo, président.",
      "Barre latérale ▸ Ligues Provinciales.",
      [
        h3("Utilisation"),
        step(1, "La liste affiche chaque province avec son code, son libellé descriptif (« Ligue de Basket de l'Estuaire »…), son logo et son président lorsqu'il est désigné."),
        step(2, "**Créer / modifier** : complétez le nom, le code unique (ex. LIBAB), le code provincial G1-G9 et la description. Téléversez le logo officiel de la ligue (image JPG/PNG)."),
        step(3, "**Désigner un président** : sélectionnez le compte utilisateur (rôle province_admin) qui présidera la ligue. Ce lien apparaît sur la fiche et peut servir d'affichage officiel."),
        h3("Points de données"),
        dataTable(
          ["Champ", "Rôle / utilité"],
          [2800, 6700],
          [
            ["Code", "Identifiant unique de la ligue, utilisé dans les exports et les URL"],
            ["Code provincial (gCode)", "Position officielle G1 à G9 — ordre d'affichage sur le site public"],
            ["Description", "Nom complet affiché au public, ex. « Ligue de Basket du Woleu-Ntem »"],
            ["Logo", "Affiché sur la page publique « Linab » si aucun logo téléversé n'existe ; un visuel par défaut est utilisé sinon"],
            ["Président", "Compte utilisateur rattaché — purement informatif et protocolaire"],
          ]
        ),
      ],
      { warn: "Le code d'une ligue est unique et définitif : choisissez-le avec soin (convention : préfixe LI + sigle, ex. LIBABOI pour l'Ogooué-Ivindo)." }
    ),

    ...pageBlock("4.3", "Championnats",
      "Créer les compétitions de la saison, séparées par genre.",
      "Barre latérale ▸ Championnats.",
      [
        h3("Utilisation"),
        step(1, "Choisissez d'abord la **saison** de travail (ex. 2025-2026). Une seule saison est « active » à la fois : c'est celle affichée par défaut partout, y compris sur le site public."),
        step(2, "Créez un championnat : **nom unique** (ex. « Championnat National Masculin »), **genre** Homme ou Femme, et rattachement à la saison."),
        step(3, "Associez ensuite les **clubs participants** au championnat : c'est ce rattachement qui rendra les clubs sélectionnables lors de la création du calendrier."),
        h3("Bon à savoir"),
        bullet("Les championnats Hommes et Femmes sont toujours créés séparément (champ Genre obligatoire)."),
        bullet("Le classement, le calendrier et les statistiques du site public sont calculés **par championnat**, jamais globalement."),
        note("attention", "Le nom d'un championnat est unique sur toute la plateforme. Intégrez le genre et l'année dans le nom pour éviter les collisions (ex. « D1 Masculine 2025-2026 »)."),
      ]
    ),

    ...pageBlock("4.4", "Tournois",
      "Module réservé aux compétitions de type tournoi.",
      "Barre latérale ▸ Tournois.",
      [
        body("Ce module est en préparation : la page affiche actuellement un message « à venir ». Les tournois ponctuels peuvent en attendant être gérés comme des championnats classiques avec une phase dédiée (voir 4.5)."),
      ]
    ),

    ...pageBlock("4.5", "Calendrier . Classement . Stats",
      "Le module reine : construire le calendrier, saisir les résultats et publier statistiques et classements.",
      "Barre latérale ▸ Calendrier . Classement . Stats.",
      [
        lead("Sélecteur de saison :", "en haut de page, la saison détermine les championnats affichés. Tout ce que vous saisissez ci-dessous alimente automatiquement le site public (accueil, Calendrier, Classement, Statistiques) en moins d'une minute."),
        h3("a) Créer un match"),
        step(1, "Sélectionnez le championnat concerné."),
        step(2, "Cliquez sur **Nouveau match** et renseignez : numéro de rencontre, journée (ex. J1), phase (ex. Saison régulière, Demi-finale), date, heure, lieu."),
        step(3, "Choisissez les deux équipes. Pour les phases finales, vous pouvez utiliser des **places virtuelles** (« 1er de la saison régulière », « Vainqueur match 12 »…) : le nom réel sera repris automatiquement quand le club qualifié sera connu."),
        h3("b) Saisir un résultat"),
        step(1, "Ouvrez la fiche du match puis saisissez le **score final** des deux équipes."),
        step(2, "Le **vainqueur est calculé automatiquement** d'après les scores ; vous pouvez le forcer exceptionnellement (forfait, etc.). En cas d'égalité, le système enregistre « Match nul »."),
        step(3, "Complétez si possible le **score par quart-temps** (Q1 à Q4 pour chaque équipe) : il enrichit la fiche match publique."),
        h3("c) Statistiques d'équipe (box score)"),
        body("Pour chaque rencontre, vous pouvez renseigner les compteurs officiels FIBA de chaque équipe : tirs à 2 points, à 3 points et lancers francs (marqués / tentés), rebonds offensifs et défensifs, passes décisives, interceptions, contres, pertes de balle et fautes. Ces données alimentent les moyennes collectives publiées."),
        h3("d) Statistiques individuelles (feuille de match)"),
        body("Sélectionnez les joueurs **licenciés** des deux clubs et saisissez ligne par ligne : minutes jouées, titulaire ou non, tirs (2 pts, 3 pts, LF marqués/tentés), rebonds, passes, interceptions, contres, pertes, fautes. **Les points ne se saisissent jamais** : ils sont recalculés automatiquement (2 × paniers à 2 pts + 3 × paniers à 3 pts + lancers francs réussis). Une ligne par joueur et par match est admise."),
        h3("e) Classement automatique"),
        bullet("Le classement se calcule seul : **J** (joués), **V** (victoires), **D** (défaites), **N** (nuls), **PP/PC** (points pour/contre), **Diff** et **Pts** (2 pts par victoire, 1 pt par défaite)."),
        bullet("En cas d'égalité de points, les départages s'enchaînent automatiquement : confrontation directe, puis différence de points générale."),
        bullet("Seuls les matchs de **saison régulière** comptent au classement ; les phases finales n'y entrent pas."),
        bullet("La colonne **Forme** affiche les cinq derniers résultats (V/D) de chaque équipe, et les deux premiers du classement portent un marqueur de qualification."),
        note("astuce", "Saisissez les scores dès la fin des rencontres : accueil du site public, calendrier, classement et statistiques se mettent à jour automatiquement — aucune manipulation supplémentaire n'est nécessaire."),
        note("info", "La suppression d'un match est définitive et retire du même coup son classement, ses stats d'équipe et ses stats individuelles. Préférez la correction à la suppression."),
      ],
      { warn: "Les feuilles de match ne proposent que les joueurs au statut « Licencié ». Si un joueur manque dans la liste, vérifiez d'abord que sa licence a bien été délivrée." }
    ),

    ...pageBlock("4.6", "Clubs",
      "Créer et tenir à jour les clubs affiliés.",
      "Barre latérale ▸ Clubs.",
      [
        h3("Utilisation"),
        step(1, "**Créer un club** : nom, code unique (ex. SDB pour le Stade Douala Basket — convention libre mais stable), province de rattachement et championnat."),
        step(2, "**Identité du club** : téléversez le logo (affiché sur le site public, les classements et le calendrier) et renseignez les noms du président et de l'entraîneur."),
        step(3, "**Comptes liés** : associez le compte Admin Club (et éventuellement entraîneur) au club. Le responsable ne verra alors QUE son club."),
        h3("Points de données"),
        dataTable(
          ["Champ", "Rôle / utilité"],
          [2800, 6700],
          [
            ["Code club", "Identifiant unique — utilisé dans les URL et les filtres"],
            ["Province", "Détermine quel Admin Province contrôlera les dossiers du club"],
            ["Championnat", "Compétition dans laquelle évolue le club (calendrier/classement)"],
            ["Logo", "Affichage public — privilégiez un carré d'au moins 256 px"],
            ["Président / Entraîneur (comptes)", "Donnent l'accès limité au back-office du club"],
          ]
        ),
      ]
    ),

    ...pageBlock("4.7", "Joueurs",
      "Consulter et piloter tous les dossiers de licence du pays.",
      "Barre latérale ▸ Joueurs.",
      [
        h3("La liste"),
        bullet("Chaque ligne affiche : photo, nom complet, immatriculation, club, province, **statut** (pastille colorée), statut de paiement et date de création."),
        bullet("Filtres disponibles : par statut, par province, par club et recherche par nom ou immatriculation."),
        bullet("Depuis cette liste, l'Admin Technique peut ouvrir la fiche détaillée de n'importe quel dossier."),
        h3("La fiche joueur"),
        bullet("**Informations personnelles** : état civil, nationalité, catégorie (Senior, U20, U18, U16, U14…), poste (Meneur, Arrière, Ailier, Ailier-fort, Pivot), taille, poids, coordonnées."),
        bullet("**Documents** : photo d'identité, pièce d'identité, acte de naissance — consultables et téléchargeables."),
        bullet("**Suivi du workflow** : dates clés (création, soumission, envoi LINAB, transmission trésorier) et **nom de l'acteur de chaque étape**, même si son compte a été supprimé entre-temps."),
        bullet("**Actions contextuelles** : selon le stade du dossier, les boutons disponibles changent (soumettre, envoyer à la LINAB, enregistrer le paiement, valider, délivrer la licence, rejeter). Le système n'affiche que les actions licites à l'étape courante."),
        note("info", "L'Admin Technique dispose d'un pouvoir de déblocage : il peut forcer certaines transitions (notamment rejouer un statut ou délivrer directement une licence) pour résoudre les cas bloqués. Cette faculté doit rester exceptionnelle et tracée."),
        h3("Moyennes statistiques"),
        body("Dès qu'un joueur participe aux rencontres, ses moyennes (points, rebonds, passes, minutes…) sont calculées automatiquement à partir des feuilles de match et publiées dans la page Statistiques du site public."),
      ]
    ),

    ...pageBlock("4.8", "Licences",
      "Consulter le registre officiel des licences délivrées.",
      "Barre latérale ▸ Licences.",
      [
        bullet("Chaque entrée indique : **numéro de licence** (unique), joueur, club, date d'émission, date d'expiration et le **PDF officiel** téléchargeable."),
        bullet("La licence est créée automatiquement lorsque le Président délivre le dossier — il n'existe pas de création manuelle, ce qui garantit la cohérence du registre."),
        bullet("Le PDF contient le QR Code de vérification : scannez-le pour retrouver la fiche du joueur et authentifier la carte."),
        note("astuce", "Avant une compétition officielle, filtrez les licences par période d'expiration pour anticiper les renouvellements."),
      ]
    ),

    ...pageBlock("4.9", "Utilisateurs",
      "Créer les comptes de tous les acteurs et gérer leurs accès.",
      "Barre latérale ▸ Utilisateurs.",
      [
        h3("Créer un compte"),
        step(1, "Cliquez sur **Nouvel utilisateur**."),
        step(2, "Renseignez : nom complet, **adresse e-mail** (unique, convertie en minuscules) et **rôle** (voir 2.2)."),
        step(3, "Selon le rôle choisi, rattachez l'**entité** : un club pour un Admin Club, une province pour un Admin Province. Les rôles nationaux n'en nécessitent pas."),
        step(4, "Validez : la plateforme **génère un mot de passe provisoire** de 8 caractères. Communiquez-le à l'intéressé par un canal confidentiel et invitez-le à le changer."),
        h3("Gérer les comptes existants"),
        bullet("**Modification** : changez le nom, le rôle ou le rattachement — la session prend en compte le nouveau rôle à la prochaine connexion."),
        bullet("**Désactivation** : préférer la désactivation à la suppression. Un compte supprimé ne casse pas l'historique (les noms sont conservés sur les dossiers), mais il ne peut plus se connecter du tout."),
        note("attention", "Conservez toujours AU MOINS un compte Admin Technique actif. La page Permissions interdit volontairement de retirer ce droit au dernier administrateur, mais prudence reste de mise."),
      ]
    ),

    ...pageBlock("4.10", "Permissions",
      "Ajuster finement ce que chaque rôle a le droit de faire — sans toucher au code.",
      "Barre latérale ▸ Permissions.",
      [
        body("Cette page présente une **matrice** : en lignes, les permissions regroupées par domaine ; en colonnes, les dix rôles. Cochez ou décochez puis cliquez sur **Enregistrer**."),
        h3("Les domaines de permissions"),
        dataTable(
          ["Domaine", "Exemples de permissions"],
          [2600, 6900],
          [
            ["Joueurs", "Créer, modifier, soumettre, approuver au niveau province, validation finale, rejeter, renvoyer en arrière"],
            ["Calendrier", "Accéder au module, gérer les matchs, saisir les scores, saisir les statistiques joueurs"],
            ["Paiements", "Marquer un paiement payé / exonéré"],
            ["Licences", "Délivrer les licences (générer le PDF)"],
            ["Administration", "Gérer les utilisateurs, gérer clubs/provinces/saisons, modifier la matrice elle-même"],
          ]
        ),
        spacer(),
        h3("Règles de fonctionnement"),
        bullet("Les modifications s'appliquent à **tous les utilisateurs du rôle**, en quelques secondes (cache interne d'environ une minute)."),
        bullet("Chaque case cochée/décochée est enregistrée individuellement : vous pouvez annuler avant sauvegarde avec le bouton **Annuler**."),
        bullet("Le système refuse d'enregistrer une matrice où **plus aucun rôle actif** ne pourrait gérer les permissions — protection anti-blocage."),
        bullet("L'accès à la page elle-même reste réservé à l'Admin Technique, quelle que soit la matrice."),
        note("astuce", "Scénario typique : donner temporairement « Saisir les statistiques joueurs » au rôle Communication pendant un tournoi, puis le retirer après l'événement. Deux clics, effet immédiat, aucune intervention technique."),
      ]
    ),
  ]

  const scenariosChildren: (Paragraph | Table)[] = [
    h1("5. Scénarios pratiques pas à pas"),

    h2("5.1 Préparer une saison complète"),
    step(1, "**Utilisateurs** ▸ créer/vérifier les comptes Admin Province des 9 ligues."),
    step(2, "**Ligues Provinciales** ▸ vérifier codes, descriptions et logos."),
    step(3, "**Clubs** ▸ créer les clubs de la saison avec leur province, leur logo et leur Admin Club."),
    step(4, "**Championnats** ▸ créer la saison (ex. 2025-2026), la rendre active, puis créer les championnats Masculin et Féminin et y rattacher les clubs."),
    step(5, "**Calendrier** ▸ générer les rencontres journée par journée (saison régulière), puis ajouter les phases finales au fur et à mesure."),
    step(6, "Communiquer aux clubs : ils créent eux-mêmes les dossiers joueurs, le workflow fait le reste."),

    h2("5.2 Saisir une journée de championnat"),
    step(1, "**Calendrier** ▸ sélectionner la saison et le championnat."),
    step(2, "Pour chaque match joué : saisir le score final (le vainqueur se calcule seul), puis le score par quart-temps."),
    step(3, "Ouvrir la feuille de match : cocher les joueurs ayant participé et saisir leurs statistiques individuelles."),
    step(4, "Vérifier sur le site public que le classement et les meneurs de statistiques ont été mis à jour."),

    h2("5.3 Débloquer un dossier en panne"),
    step(1, "**Joueurs** ▸ filtrer sur le statut suspect (ex. « province_approved » depuis trop longtemps)."),
    step(2, "Ouvrir la fiche : consulter l'historique pour identifier **qui** doit agir et **depuis quand**."),
    step(3, "Relancer l'acteur concerné (province, SG ou Trésorier) — de préférence à travers son propre compte."),
    step(4, "En dernier recours, utiliser le pouvoir de transition forcée de l'Admin Technique, en consignant la raison dans le commentaire d'activité."),

    h2("5.4 Donner un droit temporaire"),
    step(1, "**Permissions** ▸ repérer la permission et le rôle cible dans la matrice."),
    step(2, "Cocher la case, cliquer **Enregistrer**."),
    step(3, "Après l'événement, décocher et enregistrer à nouveau — l'accès disparaît chez tous les utilisateurs du rôle en moins d'une minute."),
  ]

  const glossaireChildren: (Paragraph | Table)[] = [
    h1("6. Glossaire des données"),
    body("Retrouvez ici la signification exacte de chaque donnée manipulée dans l'application."),
    dataTable(
      ["Terme", "Définition"],
      [2900, 6600],
      [
        ["Immatriculation", "Numéro unique du dossier joueur, format GAB-123456789-A26, généré automatiquement à la création"],
        ["Statut du dossier", "Étape du workflow : draft, submitted, province_approved, linab_approved, licensed, rejected"],
        ["Statut de paiement", "pending, paid, exempted ou rejected — géré exclusivement par le Trésorier"],
        ["Bordereau", "PDF récapitulatif du dossier, généré à la création et actualisé à chaque soumission"],
        ["Numéro de licence", "Identifiant officiel unique attribué lors de la délivrance ; figure sur la carte PDF"],
        ["QR Code de licence", "Code imprimé sur la carte permettant de vérifier son authenticité en le scannant"],
        ["Envoyé à la LINAB (date)", "Horodatage de l'approbation provinciale — condition exigée pour la validation finale"],
        ["Transmis au Trésorier (date)", "Horodatage posé par le SG ; débloque la vue Trésorier pour le règlement"],
        ["Catégorie", "Tranche d'âge sportive : Senior, Junior U20, Cadet U18, Minime U16, Poussin U14"],
        ["Poste", "Position sur le terrain : Meneur, Arrière, Ailier, Ailier-fort, Pivot"],
        ["gCode", "Code officiel de province G1 à G9 (G1 = Estuaire … G9 = Woleu-Ntem)"],
        ["dataKey", "Clé technique interne d'imbrication Fédération▸Ligue▸Province▸Club — transparente pour l'utilisateur"],
        ["Saison active", "Saison affichée par défaut dans le back-office ET sur le site public"],
        ["Journée (match)", "Repère de calendrier libre (J1, J2…) utilisé pour regrouper les rencontres"],
        ["Phase (match)", "Étape de compétition : Saison régulière, Huitième, Quart, Demi-finale, Finale…"],
        ["Place virtuelle", "Équipe fictive d'un match de phase finale (« Vainqueur match 12 ») remplacée par le vrai club une fois qualifié"],
        ["Vainqueur (match)", "Calculé automatiquement au score ; forçable manuellement (forfait)"],
        ["Box score équipe", "Statistiques collectives FIBA d'un match : tirs, rebonds, passes, interceptions, contres, pertes, fautes"],
        ["Feuille de match", "Statistiques individuelles des joueurs d'un match — une ligne par joueur"],
        ["Minutes jouées", "Temps de jeu du joueur, en minutes entières, saisi sur la feuille de match"],
        ["Points (stats)", "Jamais saisis : calculés automatiquement = 2×paniers à 2 pts + 3×paniers à 3 pts + lancers francs"],
        ["Moyennes joueur", "Totaux divisés par le nombre de matchs joués, publiées sur la page Statistiques"],
        ["Journal d'activité", "Historique horodaté de toutes les actions sensibles, avec auteur et entité concernée"],
      ]
    ),
  ]

  const faqChildren: (Paragraph | Table)[] = [
    h1("7. Questions fréquentes & dépannage"),

    h3("« Je ne vois pas la page X dans mon menu »"),
    body("Votre rôle ne lui donne pas accès, ou la matrice des permissions a été modifiée. Vérifiez la page **Permissions** (section 4.10) puis reconnectez-vous."),

    h3("« Un joueur n'apparaît pas dans la feuille de match »"),
    body("Seuls les joueurs **licenciés** sont proposés. Vérifiez son statut dans la fiche joueur et faites délivrer la licence si nécessaire."),

    h3("« J'ai saisi un mauvais score »"),
    body("Rouvrez simplement le match et corrigez le score : vainqueur, classement et statistiques publiques se recalculent automatiquement."),

    h3("« Un utilisateur a perdu son mot de passe »"),
    body("Depuis **Utilisateurs**, générez-lui un nouveau mot de passe provisoire (fonction de réinitialisation) et communiquez-le lui par un canal sûr. Vous ne pouvez jamais lire l'ancien : il est chiffré."),

    h3("« Le site public n'affiche pas mes modifications »"),
    body("Les pages publiques se rafraîchissent automatiquement en environ une minute après chaque changement (scores, matchs, clubs…). Patientez puis rechargez la page."),

    h3("« Deux équipes sont à égalité au classement, qui est devant ? »"),
    body("Le départage automatique applique : 1) la confrontation directe, 2) la différence de points générale. Les critères sont figés et identiques pour tous."),

    h3("« Puis-je supprimer un club ou une province ? »"),
    body("Évitez : ces entités portent l'historique des dossiers et des matchs. Contactez le support technique si une fusion ou correction structurelle est indispensable."),

    h3("« Qui a fait telle action ? »"),
    body("Consultez le **journal d'activité** : chaque création, validation ou modification y est consignée avec son auteur et son horodatage."),
  ]

  const annexeChildren: (Paragraph | Table)[] = [
    h1("8. Annexe — Contacts & bonnes pratiques"),
    h2("Bonnes pratiques de l'Admin Technique"),
    bullet("Créez **un compte par personne**, jamais de compte partagé."),
    bullet("Opérez les changements de configuration (saisons, championnats) **hors période de compétition**."),
    bullet("Contrôlez chaque semaine le **pipeline** de la page d'accueil pour éviter l'engorgement."),
    bullet("Testez toute modification de matrice de permissions avec un compte de test avant généralisation."),
    bullet("Conservez la liste des comptes créés à jour hors plateforme (registre sécurisé)."),
    h2("Support technique"),
    body("Prestataire : Franck Therese Owoutou", { bold: true }),
    bullet("Email : ombiasasdirection@gmail.com"),
    bullet("Tél : +241 74 38 76 35 / +241 62 00 00 99"),
    spacer(),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 300, after: 200 },
      border: {
        top: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
      },
      children: [
        new TextRun({ text: "LINAB — Administrer simplement, licencier rapidement.", bold: true, size: 22, color: GREEN }),
      ],
    }),
  ]

  // ── Assemblage du document ──

  const doc = new Document({
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22, color: "333333" } },
      },
    },
    sections: [
      // Section 1 : couverture (sans en-tête ni pied)
      {
        properties: {},
        children: coverChildren,
      },
      // Section 2 : sommaire + corps (avec en-tête/pied communs)
      {
        properties: {},
        headers: { default: makeHeader() },
        footers: { default: makeFooter() },
        children: [
          ...tocChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...introChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...systemeChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...secuChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...pagesChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...scenariosChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...glossaireChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...faqChildren,
          new Paragraph({ children: [new PageBreak()] }),
          ...annexeChildren,
        ],
      },
    ],
  })

  const buffer = await Packer.toBuffer(doc)
  fs.writeFileSync(OUTPUT, buffer)
  console.log(`Guide généré : ${OUTPUT}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
