import "dotenv/config"
import { prisma } from "../src/lib/prisma"
import { DEFAULT_MATRIX, ROLE_ORDER, PERMISSION_CATALOG } from "../src/lib/permissions-catalog"

// Non-destructive: only creates rows for (role, permissionKey) pairs that
// don't exist yet. Existing overrides are never touched.
async function main() {
  const existing = await prisma.rolePermission.findMany({
    select: { role: true, permissionKey: true },
  })
  const seen = new Set(existing.map((r) => `${r.role}|${r.permissionKey}`))

  const toCreate: Array<{ role: string; permissionKey: string; granted: boolean }> = []
  for (const role of ROLE_ORDER) {
    for (const def of PERMISSION_CATALOG) {
      const key = `${role}|${def.key}`
      if (!seen.has(key)) {
        toCreate.push({ role, permissionKey: def.key, granted: DEFAULT_MATRIX[role]?.[def.key] ?? false })
      }
    }
  }

  if (toCreate.length === 0) {
    console.log("Role permissions déjà à jour — rien à insérer.")
  } else {
    await prisma.rolePermission.createMany({ data: toCreate as never[] })
    console.log(`Inséré ${toCreate.length} lignes de permissions par défaut.`)
  }
  await prisma.$disconnect()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
