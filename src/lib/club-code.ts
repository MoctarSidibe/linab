import { prisma } from "./prisma"
import crypto from "crypto"

// Club code format: {gCode}-{provinceCode}-{NNN} e.g. G1-EST-001
const SEQUENCE_SUFFIX = /-(\d+)$/

export function formatClubCode(prefix: string, sequence: number) {
  return `${prefix}-${String(sequence).padStart(3, "0")}`
}

export function clubCodePrefix(gCode: string | null, provinceCode: string) {
  return `${gCode || provinceCode}-${provinceCode}`
}

async function nextSequence(provinceId: string) {
  const clubs = await prisma.club.findMany({
    where: { provinceId },
    select: { code: true },
  })
  let max = 0
  for (const { code } of clubs) {
    const match = SEQUENCE_SUFFIX.exec(code)
    if (match) max = Math.max(max, Number(match[1]))
  }
  return max + 1
}

export async function generateClubCode(provinceId: string): Promise<string> {
  const province = await prisma.province.findUnique({ where: { id: provinceId } })
  if (!province) throw new Error("Province introuvable")

  const prefix = clubCodePrefix(province.gCode, province.code)
  let sequence = await nextSequence(provinceId)

  // Codes are unique across all clubs — skip any already taken
  for (; await prisma.club.findUnique({ where: { code: formatClubCode(prefix, sequence) } }); sequence++);

  return formatClubCode(prefix, sequence)
}

export async function createClubWithGeneratedCode(input: { name: string; provinceId: string; championnatId?: string | null }) {
  const province = await prisma.province.findUnique({
    where: { id: input.provinceId },
    include: { ligue: { include: { federation: true } } },
  })
  if (!province) throw new Error("Province introuvable")

  let championnatId: string | null = null
  if (input.championnatId) {
    const championnat = await prisma.championnat.findUnique({ where: { id: input.championnatId } })
    if (!championnat) throw new Error("Championnat introuvable")
    championnatId = championnat.id
  }

  const prefix = clubCodePrefix(province.gCode, province.code)
  const startSequence = await nextSequence(province.id)

  for (let attempt = 0; attempt < 100; attempt++) {
    const code = formatClubCode(prefix, startSequence + attempt)
    const id = crypto.randomUUID()
    try {
      return await prisma.club.create({
        data: {
          id,
          name: input.name,
          code,
          dataKey: `${province.ligue.federation.id}|${province.ligue.id}|${province.id}|${id}`,
          provinceId: province.id,
          championnatId,
        },
      })
    } catch (e) {
      // P2002: unique constraint violated — code taken concurrently, bump and retry
      if ((e as { code?: string })?.code === "P2002") continue
      throw e
    }
  }
  throw new Error("Impossible de générer un code de club unique")
}
