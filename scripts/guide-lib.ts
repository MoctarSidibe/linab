/**
 * Bibliothèque partagée de génération des guides utilisateur LINAB (DOCX).
 * Utilisée par scripts/generate-guide.ts et scripts/generate-role-guides.ts.
 */
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  WidthType, AlignmentType, BorderStyle, Header, Footer, ImageRun,
  ShadingType, VerticalAlign, PageNumber,
} from "docx"
import * as fs from "fs"
import * as path from "path"

const GREEN = "1a5632"
const GREY = "555555"
export const LIGHT_GREEN = "E8F2EC"
export const LIGHT_YELLOW = "FFF6DE"
export const LIGHT_RED = "FDECEC"

const LOGO_LINAB = path.join(process.cwd(), "public", "linab-logo.png")
const LOGO_FEGABAB = path.join(process.cwd(), "public", "fegabo-logo.png")
const LOGO_FF = path.join(process.cwd(), "public", "ff.png")

let _bufs: { linab: Buffer; fega: Buffer; ff: Buffer } | null = null
function bufs() {
  if (!_bufs) {
    _bufs = {
      linab: fs.readFileSync(LOGO_LINAB),
      fega: fs.readFileSync(LOGO_FEGABAB),
      ff: fs.readFileSync(LOGO_FF),
    }
  }
  return _bufs
}

// ────────────────────────── Blocs de texte ──────────────────────────

export function h1(text: string) {
  return new Paragraph({
    spacing: { before: 360, after: 140 },
    shading: { type: ShadingType.CLEAR, fill: LIGHT_GREEN },
    border: { left: { style: BorderStyle.SINGLE, size: 24, color: GREEN } },
    children: [new TextRun({ text, bold: true, size: 30, color: GREEN })],
  })
}

export function h2(text: string) {
  return new Paragraph({
    spacing: { before: 260, after: 100 },
    children: [new TextRun({ text, bold: true, size: 25, color: GREEN })],
  })
}

export function h3(text: string) {
  return new Paragraph({
    spacing: { before: 180, after: 70 },
    children: [new TextRun({ text, bold: true, size: 22, color: GREY })],
  })
}

export function body(text: string, opts?: { italic?: boolean; bold?: boolean }) {
  return new Paragraph({
    spacing: { after: 90 },
    children: [new TextRun({ text, size: 21, italics: opts?.italic, bold: opts?.bold })],
  })
}

/** Paragraphe avec début en gras : lead("Accès :", " …") */
export function lead(leadText: string, rest: string) {
  return new Paragraph({
    spacing: { after: 90 },
    children: [
      new TextRun({ text: leadText + " ", bold: true, size: 21, color: GREEN }),
      new TextRun({ text: rest, size: 21 }),
    ],
  })
}

/** Supporte **gras** à l'intérieur du texte. */
export function runsFromMarkers(text: string): TextRun[] {
  const parts = text.split("**")
  return parts.map((p, i) => new TextRun({ text: p, size: 21, bold: i % 2 === 1 }))
}

export function bullet(text: string) {
  return new Paragraph({
    spacing: { after: 40 },
    indent: { left: 400, hanging: 220 },
    children: [
      new TextRun({ text: "•  ", bold: true, size: 21, color: GREEN }),
      ...runsFromMarkers(text),
    ],
  })
}

export function step(n: number, text: string) {
  return new Paragraph({
    spacing: { after: 50 },
    indent: { left: 400, hanging: 300 },
    children: [
      new TextRun({ text: `${n}. `, bold: true, size: 21, color: GREEN }),
      ...runsFromMarkers(text),
    ],
  })
}

export type NoteKind = "astuce" | "attention" | "info"

export function note(kind: NoteKind, text: string) {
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

export function spacer(after = 120) {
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

export function dataTable(headers: string[], widths: number[], rows: string[][]) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((t, i) =>
          cell(t, { bold: true, fill: GREEN, color: "FFFFFF", width: widths[i] })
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

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" }

// ────────────────────────── En-tête / pied ──────────────────────────

export function makeHeader() {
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

export function makeFooter() {
  const b = bufs()
  return new Footer({
    children: [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: "CCCCCC" },
          bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER,
          insideHorizontal: NO_BORDER, insideVertical: NO_BORDER,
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
                      new TextRun({ text: "LINAB — Cahier de recettes utilisateur", size: 16, color: "999999" }),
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
                      new ImageRun({ type: "png", data: b.fega, transformation: { width: 34, height: 34 } }),
                      new TextRun({ text: "  ", size: 16 }),
                      new ImageRun({ type: "png", data: b.ff, transformation: { width: 46, height: 33 } }),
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

// ────────────────────────── Couverture ──────────────────────────

export interface CoverConfig {
  /** Ligne(s) du titre principal, rendues en vert gras centré. */
  titleLines: string[]
  subtitle: string
  tagline?: string
}

export function coverChildren(cfg: CoverConfig) {
  const b = bufs()
  const dateStr = new Date().toLocaleDateString("fr-FR", { year: "numeric", month: "long" })
  return [
    spacer(600),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [new ImageRun({ type: "png", data: b.linab, transformation: { width: 340, height: 126 } })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: "LIGUE NATIONALE DE BASKETBALL DU GABON", bold: true, size: 26, color: GREY })],
    }),
    ...cfg.titleLines.map(
      (t, i) =>
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: i === cfg.titleLines.length - 1 ? 240 : 60 },
          children: [new TextRun({ text: t, bold: true, size: i === 0 ? 56 : 32, color: GREEN })],
        })
    ),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 500 },
      children: [new TextRun({ text: cfg.subtitle, size: 24, color: GREY })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: cfg.tagline ?? "Cahier de recettes — mode d'emploi pas à pas",
          italics: true, size: 22, color: GREEN,
        }),
      ],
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
        bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER,
        insideHorizontal: NO_BORDER, insideVertical: NO_BORDER,
      },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              width: { size: 60, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.BOTTOM,
              children: [
                new Paragraph({ children: [new TextRun({ text: "Partenaires institutionnels", size: 18, color: "888888" })] }),
              ],
            }),
            new TableCell({
              width: { size: 40, type: WidthType.PERCENTAGE },
              verticalAlign: VerticalAlign.BOTTOM,
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new ImageRun({ type: "png", data: b.fega, transformation: { width: 64, height: 64 } }),
                    new TextRun({ text: "   ", size: 20 }),
                    new ImageRun({ type: "png", data: b.ff, transformation: { width: 86, height: 61 } }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ]
}

// ────────────────────────── Document ──────────────────────────

export type Block = Paragraph | Table

export async function buildGuide(outputFile: string, sections: Block[][]) {
  const doc = new Document({
    styles: { default: { document: { run: { font: "Calibri", size: 22, color: "333333" } } } },
    sections: sections.map((children, i) =>
      i === 0
        ? { properties: {}, children }
        : {
            properties: {},
            headers: { default: makeHeader() },
            footers: { default: makeFooter() },
            children,
          }
    ),
  })
  const buffer = await Packer.toBuffer(doc)
  fs.writeFileSync(outputFile, buffer)
  console.log(`✅ Guide généré : ${outputFile}`)
}
