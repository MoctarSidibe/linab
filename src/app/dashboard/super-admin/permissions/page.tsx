import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"
import { getPermissionMatrix } from "@/lib/permissions"
import { ROLE_ORDER, PERMISSION_CATALOG } from "@/lib/permissions-catalog"
import { PermissionsClient } from "./permissions-client"

export default async function PermissionsPage() {
  const session = await auth()
  if (session?.user?.role !== "admin_technique") {
    redirect("/dashboard")
  }

  const matrix = await getPermissionMatrix()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Permissions</h1>
        <p className="text-sm text-gray-500 mt-1">
          Matrice des rôles et permissions. Les modifications sont appliquées immédiatement
          à tous les utilisateurs du rôle concerné.
        </p>
      </div>

      <PermissionsClient
        roles={ROLE_ORDER.map((key) => ({ key }))}
        permissions={PERMISSION_CATALOG}
        initialMatrix={matrix}
      />
    </div>
  )
}
