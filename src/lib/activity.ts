import { prisma } from "./prisma"
import crypto from "crypto"

export async function logActivity(
  action: string,
  detail: string,
  entity: string,
  entityId?: string,
  userId?: string,
  userEmail?: string,
) {
  try {
    await prisma.$executeRawUnsafe(
      'INSERT INTO "ActivityLog" (id, action, detail, entity, "entityId", "userId", "userEmail", "createdAt") VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())',
      crypto.randomUUID(),
      action,
      detail,
      entity,
      entityId || null,
      userId || null,
      userEmail || null,
    )
  } catch (e) {
    console.error("Failed to log activity:", e)
  }
}
