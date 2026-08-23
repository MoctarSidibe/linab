import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, HeadingLevel, PageNumber,
  Header, Footer, ImageRun, PageBreak,
} from "docx"
import * as fs from "fs"
import * as path from "path"

const OUTPUT = path.join(process.cwd(), "FACTURE_LINAB.docx")
const LOGO = path.join(process.cwd(), "public", "linab-logo.png")

const devInfo = [
  "Prestataire : Franck Therese Owoutou",
  "Email : ombiasasdirection@gmail.com",
  "Tél : +241 74 38 76 35 / +241 62 00 00 99",
]

const clientInfo = [
  "Client : Ligue Nationale de Basketball du Gabon (LINAB)",
  "Siège : Libreville, Gabon",
  "Email : admin@linab.ga",
  "Tél : [+241 XX XX XX XX]",
]

const lignes = [
  {
    description: "Application Web LINAB — Plateforme de gestion des licences et des joueurs\n(Développement sur mesure : Next.js, TypeScript, Prisma, PostgreSQL, NextAuth, Tailwind CSS)",
    qty: 1, pu: 2_150_000,
  },
  {
    description: "Module de génération automatique des licences (PDF) avec QR Code\n(pdf-lib, qrcode — impression des cartes de licence officielles)",
    qty: 1, pu: 535_000,
  },
  {
    description: "Module de gestion des paiements et bordereaux\n(Suivi des statuts de paiement, génération de bordereaux PDF)",
    qty: 1, pu: 425_000,
  },
  {
    description: "Tableaux de bord multi-rôles & rapports\n(Admin LINAB, Directeur Général, Secrétaire Général, Province, Club, Trésorier)",
    qty: 1, pu: 425_000,
  },
  {
    description: "Hébergement cloud & déploiement (1ère année)\n(Serveur dédié, base de données PostgreSQL, sauvegardes automatiques)",
    qty: 1, pu: 465_000,
  },
  {
    description: "Formation des administrateurs & support technique (1 mois)",
    qty: 1, pu: 200_000,
  },
]

const totalHT = lignes.reduce((s, l) => s + l.qty * l.pu, 0)
const totalTTC = totalHT

const numberFormat = (n: number) =>
  n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " FCFA"

function cell(text: string, opts: { bold?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; width?: number } = {}) {
  return new TableCell({
    width: opts.width ? { size: opts.width, type: WidthType.DXA } : undefined,
    children: [
      new Paragraph({
        alignment: opts.align ?? AlignmentType.LEFT,
        spacing: { before: 40, after: 40 },
        children: [new TextRun({ text, bold: opts.bold, size: 20 })],
      }),
    ],
  })
}

function heading(text: string) {
  return new Paragraph({
    spacing: { before: 300, after: 120 },
    children: [new TextRun({ text, bold: true, size: 26, color: "1a5632" })],
  })
}

function subheading(text: string) {
  return new Paragraph({
    spacing: { before: 200, after: 80 },
    children: [new TextRun({ text, bold: true, size: 22, color: "555555" })],
  })
}

function body(text: string, opts?: { italic?: boolean }) {
  return new Paragraph({
    spacing: { after: 80 },
    children: [new TextRun({ text, size: 20, italics: opts?.italic })],
  })
}

function bullet(text: string) {
  return new Paragraph({
    spacing: { after: 40 },
    indent: { left: 400 },
    children: [
      new TextRun({ text: "•  ", bold: true, size: 20, color: "1a5632" }),
      new TextRun({ text, size: 20 }),
    ],
  })
}

function spacer(halfLines = 1) {
  return new Paragraph({ spacing: { after: halfLines * 80 }, children: [] })
}

async function main() {
  const logoBuffer = fs.readFileSync(LOGO)

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 22, color: "333333" },
        },
      },
    },
    sections: [
      // ── Section 1 : Présentation (3-4 pages) ──
      {
        properties: {},
        children: [
          // Logo
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
            children: [
              new ImageRun({
                type: "png",
                data: logoBuffer,
                transformation: { width: 350, height: 130 },
              }),
            ],
          }),

          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 80 },
            children: [
              new TextRun({ text: "LIGUE NATIONALE DE BASKETBALL DU GABON", bold: true, size: 28, color: "1a5632" }),
            ],
          }),

          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 },
            children: [
              new TextRun({ text: "PRÉSENTATION DE L'APPLICATION LINAB", bold: true, size: 32, color: "1a5632" }),
            ],
          }),

          // ─────────────── Page 1 : Contexte ───────────────
          heading("1.  Qu'est-ce que LINAB ?"),

          body("LINAB (Ligue Nationale de Basketball du Gabon) est une plateforme web moderne de gestion des licences et des joueurs de basketball, conçue pour digitaliser l'intégralité du processus d'octroi des licences sportives au Gabon."),

          body("Développée avec les technologies les plus récentes (Next.js 16, TypeScript, Prisma 7, PostgreSQL), cette application sur mesure remplace les processus papier par un workflow numérique sécurisé, transparent et efficace, accessible depuis n'importe quel navigateur web."),

          heading("2.  Contexte et Problématique"),

          body("Avant LINAB, la gestion des licences de basketball au Gabon souffrait de plusieurs lacunes :"),

          bullet("Processus entièrement papier, lent et sujet aux erreurs"),
          bullet("Absence de traçabilité des dossiers des joueurs"),
          bullet("Difficulté de coordination entre les clubs, les provinces et la ligue nationale"),
          bullet("Gestion manuelle des paiements, sans suivi centralisé"),
          bullet("Délais d'obtention des licences excessivement longs"),
          bullet("Risque de falsification des documents et des licences"),

          spacer(),

          body("Ces problèmes entraînaient des retards administratifs, une charge de travail considérable pour le personnel, et une expérience frustrante pour les clubs et les joueurs. Il était devenu urgent de moderniser ce système pour accompagner le développement du basketball gabonais."),

          // ─────────────── Page 2 : Solution (page break) ───────────────
          new Paragraph({ children: [new PageBreak()] }),

          heading("3.  Solution Proposée"),

          body("LINAB est une plateforme tout-en-un qui couvre l'ensemble du cycle de vie d'un joueur, de son inscription à la délivrance de sa licence officielle. L'application repose sur un workflow structuré en étapes claires, chaque acteur ayant un rôle et des responsabilités bien définis."),

          subheading("3.1  Parcours du joueur"),

          body("Le processus se déroule en plusieurs étapes, du dépôt du dossier par le club jusqu'à l'impression de la licence par la Direction Générale :"),

          bullet("Le club crée le dossier du joueur (photo, pièces justificatives, informations)"),
          bullet("Le club soumet le dossier à sa Ligue Provinciale pour vérification"),
          bullet("La Ligue Provinciale valide et transmet le dossier au Secrétaire Général de la LINAB"),
          bullet("Le Secrétaire Général examine le dossier et le transmet au Trésorier pour validation du paiement"),
          bullet("Le Trésorier enregistre le paiement ou exempte le joueur"),
          bullet("Le Secrétaire Général valide définitivement le dossier"),
          bullet("Le Directeur Général émet et imprime la licence officielle avec un numéro unique"),
          bullet("Une carte de licence PDF avec QR Code est automatiquement générée"),

          spacer(),

          subheading("3.2  Fonctionnalités clés"),

          bullet("Gestion complète des joueurs : création, modification, suivi des statuts"),
          bullet("Workflow de validation multi-niveaux (Club → Province → SG → Trésorier → SG → DG)"),
          bullet("Génération automatique de cartes de licence officielles au format CR80 avec QR Code"),
          bullet("Génération de bordereaux d'inscription PDF"),
          bullet("Gestion des paiements : suivi des statuts (payé, rejeté, exempté)"),
          bullet("Tableaux de bord adaptés à chaque profil utilisateur"),
          bullet("Journal d'activité complet pour la traçabilité de toutes les actions"),
          bullet("Gestion hiérarchique des entités : LINAB → Province → Club"),
          bullet("Upload sécurisé des documents (photos, pièces d'identité, certificats)"),

          // ─────────────── Page 3 : Technique + Sécurité (page break) ───────────────
          new Paragraph({ children: [new PageBreak()] }),

          heading("4.  Architecture Technique"),

          body("LINAB a été développée avec une architecture moderne et robuste, garantissant performance, sécurité et évolutivité :"),

          bullet("Frontend : Next.js 16 (App Router) avec React 19 et Tailwind CSS 4"),
          bullet("Backend : API Routes Next.js (serverless, exécutées dans l'environnement Node.js)"),
          bullet("Base de données : PostgreSQL avec Prisma 7 ORM (génération de type strict)"),
          bullet("Authentification : NextAuth v5 (Credentials provider, JWT, bcrypt)"),
          bullet("Génération PDF : pdf-lib avec QR Code dynamique pour les cartes de licence"),
          bullet("Composants UI : Radix UI (Dialog, Select, Tabs, Toast) + Lucide React pour les icônes"),
          bullet("Déploiement : Conteneur Docker, sortie standalone Next.js"),

          spacer(),

          subheading("5.  Sécurité et Contrôle d'Accès"),

          body("La sécurité est au cœur de l'application LINAB. Chaque utilisateur dispose d'un accès strictement limité à ses données et fonctionnalités :"),

          bullet("Authentification par email/mot de passe avec chiffrement bcrypt"),
          bullet("Sessions JWT sécurisées avec tokens renouvelés à chaque connexion"),
          bullet("Middleware de protection au niveau du routage (edge runtime)"),
          bullet("Contrôle d'accès basé sur les rôles (RBAC) avec profils distincts"),
          bullet("Validation des autorisations côté serveur dans chaque API route"),
          bullet("Journalisation de toutes les actions avec horodatage"),

          spacer(),

          subheading("5.1  Rôles et Périmètres"),

          bullet("Administrateur LINAB : Gestion complète de la plateforme (utilisateurs, entités, configuration)"),
          bullet("Directeur Général : Impression et délivrance des licences officielles, vue sur l'ensemble des dossiers"),
          bullet("Secrétaire Général : Réception des dossiers provinciaux, transmission au trésorier, validation finale"),
          bullet("Trésorier : Validation des paiements et gestion des exonérations"),
          bullet("Province : Réception et transmission des dossiers des clubs vers le Secrétaire Général"),
          bullet("Club : Création et suivi des dossiers de ses joueurs"),

          // ─────────────── Page 4 : Bénéfices + Conclusion (page break) ───────────────
          new Paragraph({ children: [new PageBreak()] }),

          heading("6.  Bénéfices pour la LINAB"),

          body("L'adoption de LINAB apporte des avantages concrets et mesurables pour l'ensemble de l'écosystème du basketball gabonais :"),

          bullet("Gain de temps considérable : le traitement des dossiers passe de plusieurs semaines à quelques jours"),
          bullet("Transparence totale : chaque acteur peut suivre l'état d'avancement des dossiers en temps réel"),
          bullet("Réduction des erreurs : la digitalisation élimine les erreurs de saisie et les pertes de documents"),
          bullet("Sécurité renforcée : les licences avec QR Code sont infalsifiables et vérifiables instantanément"),
          bullet("Économies substantielles : réduction des coûts d'impression, de stockage et de transport"),
          bullet("Accessibilité : la plateforme est accessible 24/7 depuis n'importe quel appareil connecté"),
          bullet("Image modernisée : le Gabon se dote d'un outil à la pointe de la technologie sportive"),

          spacer(),

          heading("7.  Impact de la Transformation Numérique"),

          body("Dans un monde où la transformation numérique est devenue une nécessité pour toutes les organisations, LINAB représente bien plus qu'un simple outil de gestion. C'est un levier de modernisation pour le sport gabonais."),

body("En adoptant cette plateforme, la Ligue Nationale de Basketball du Gabon s'inscrit dans une dynamique de professionnalisation et de transparence, alignée sur les standards internationaux. Les ligues sportives du monde entier migrent vers des systèmes numériques pour gérer leurs licences, et le Gabon fait désormais partie de ce mouvement."),

body("À terme, LINAB pourra être étendu à d'autres disciplines sportives et servir de modèle pour la digitalisation administrative de l'ensemble du sport gabonais.", { italic: true }),

          spacer(),

          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 200, after: 200 },
            border: {
              top: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" },
            },
            children: [
              new TextRun({ text: "LINAB — La modernisation du basketball gabonais commence ici.", bold: true, size: 22, color: "1a5632" }),
            ],
          }),
        ],
      },

      // ── Section 2 : Facture Proforma ──
      {
        properties: {},
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: "LINAB", bold: true, size: 28, color: "1a5632" }),
                  new TextRun({ text: " — Ligue Nationale de Basketball du Gabon", size: 20, color: "666666" }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "Page ", size: 18, color: "999999" }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "999999" }),
                  new TextRun({ text: " sur ", size: 18, color: "999999" }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: "999999" }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new TextRun({ text: "FACTURE PROFORMA", bold: true, size: 36, color: "1a5632" }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
            children: [
              new TextRun({ text: "Application de Gestion des Licences — LINAB", size: 22, color: "555555" }),
            ],
          }),

          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({ text: "N° Facture : ", bold: true, size: 22 }),
              new TextRun({ text: "PRO-2026-0001", size: 22 }),
            ],
          }),
          new Paragraph({
            spacing: { after: 400 },
            children: [
              new TextRun({ text: "Date : ", bold: true, size: 22 }),
              new TextRun({ text: `Libreville, le ${new Date().toLocaleDateString("fr-FR")}`, size: 22 }),
            ],
          }),

          new Paragraph({
            spacing: { after: 100 },
            children: [new TextRun({ text: "PRESTATAIRE", bold: true, size: 22, color: "1a5632" })],
          }),
          ...devInfo.map(
            (line) =>
              new Paragraph({
                spacing: { after: 40 },
                children: [new TextRun({ text: line, size: 20 })],
              })
          ),

          new Paragraph({
            spacing: { before: 200, after: 100 },
            children: [new TextRun({ text: "CLIENT", bold: true, size: 22, color: "1a5632" })],
          }),
          ...clientInfo.map(
            (line) =>
              new Paragraph({
                spacing: { after: 40 },
                children: [new TextRun({ text: line, size: 20 })],
              })
          ),

          new Paragraph({
            spacing: { before: 400, after: 100 },
            children: [new TextRun({ text: "DÉTAIL DES PRESTATIONS", bold: true, size: 22, color: "1a5632" })],
          }),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  cell("N°", { bold: true, align: AlignmentType.CENTER, width: 600 }),
                  cell("Désignation", { bold: true, width: 7000 }),
                  cell("Qté", { bold: true, align: AlignmentType.CENTER, width: 800 }),
                  cell("Prix Unitaire", { bold: true, align: AlignmentType.RIGHT, width: 1800 }),
                  cell("Total", { bold: true, align: AlignmentType.RIGHT, width: 1800 }),
                ],
              }),
              ...lignes.map(
                (l, i) =>
                  new TableRow({
                    children: [
                      cell(String(i + 1), { align: AlignmentType.CENTER, width: 600 }),
                      cell(l.description, { width: 7000 }),
                      cell(String(l.qty), { align: AlignmentType.CENTER, width: 800 }),
                      cell(numberFormat(l.pu), { align: AlignmentType.RIGHT, width: 1800 }),
                      cell(numberFormat(l.qty * l.pu), { align: AlignmentType.RIGHT, width: 1800 }),
                    ],
                  })
              ),
            ],
          }),

          new Paragraph({ spacing: { before: 300 } }),
          new Table({
            width: { size: 50, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  cell("", { width: 7500 }),
                  cell("Total HT", { bold: true, align: AlignmentType.RIGHT, width: 2500 }),
                  cell(numberFormat(totalHT), { bold: true, align: AlignmentType.RIGHT, width: 2000 }),
                ],
              }),
              new TableRow({
                children: [
                  cell("", { width: 7500 }),
                  cell("Total", { bold: true, align: AlignmentType.RIGHT, width: 2500 }),
                  cell(numberFormat(totalTTC), { bold: true, align: AlignmentType.RIGHT, width: 2000 }),
                ],
              }),
            ],
          }),

          new Paragraph({
            spacing: { before: 400 },
            border: { top: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" } },
            children: [],
          }),

          new Paragraph({
            spacing: { before: 200, after: 60 },
            children: [new TextRun({ text: "Offre valable 30 jours.", size: 18, color: "888888" })],
          }),
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: "Merci de votre confiance.", size: 18, italics: true, color: "888888" })],
          }),
        ],
      },
    ],
  })

  const buffer = await Packer.toBuffer(doc)
  fs.writeFileSync(OUTPUT, buffer)
  console.log(`✅ Facture générée : ${OUTPUT}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
