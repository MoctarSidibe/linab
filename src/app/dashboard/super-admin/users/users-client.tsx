"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/components/ui/toast"
import { Plus, UserCheck, X, Key, Eye, Pencil, Trash2 } from "lucide-react"
import { RoleBadge } from "@/components/role-badge"
import { roleLabels } from "@/lib/role-labels"

interface Province {
  id: string; name: string; code: string
}
interface Club {
  id: string; name: string; code: string
}
interface Ligue {
  id: string; name: string; code: string
}
interface Federation {
  id: string; name: string; code: string
}

interface User {
  id: string
  email: string
  name: string
  role: string
  province: Province | null
  club: Club | null
  ligue: Ligue | null
  federation: Federation | null
}

interface Props {
  users: User[]
  provinces: Province[]
  clubs: Club[]
  ligues: Ligue[]
  currentUserId: string
}

function getEntityName(user: User): string {
  if (user.province) return user.province.name
  if (user.club) return user.club.name
  if (user.ligue) return user.ligue.name
  if (user.federation) return user.federation.name
  if (user.role === "admin_technique") return "LINAB"
  return "—"
}

function getEntityType(user: User): string {
  if (user.province) return "Province"
  if (user.club) return "Club"
  if (user.ligue) return "Ligue"
  if (user.federation) return "Fédération"
  return "—"
}

export function UsersClient({ users, provinces, clubs, ligues, currentUserId }: Props) {
  const router = useRouter()
  const { addToast } = useToast()
  const [showForm, setShowForm] = useState(false)
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [role, setRole] = useState("")
  const [entityId, setEntityId] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [credentialModal, setCredentialModal] = useState<{ email: string; password: string } | null>(null)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [resetLoading, setResetLoading] = useState(false)
  const [resetResult, setResetResult] = useState<{ email: string; password: string } | null>(null)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [editName, setEditName] = useState("")
  const [editRole, setEditRole] = useState("")
  const [editEntityId, setEditEntityId] = useState("")
  const [editLoading, setEditLoading] = useState(false)
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null)

  function resetForm() {
    setEmail("")
    setName("")
    setRole("")
    setEntityId("")
    setError("")
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError("")

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, role, entityId }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }

      const data = await res.json()
      setCredentialModal({ email: data.email, password: data.password })
      addToast("Utilisateur créé avec succès", "success")
      resetForm()
      setShowForm(false)
      router.refresh()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue")
      addToast(err instanceof Error ? err.message : "Erreur", "error")
    } finally {
      setLoading(false)
    }
  }

  async function handleResetPassword(userId: string) {
    setResetLoading(true)
    setResetResult(null)

    try {
      const res = await fetch(`/api/admin/users/${userId}/reset-password`, { method: "POST" })
      if (!res.ok) throw new Error("Erreur")
      const data = await res.json()
      setResetResult({ email: data.email, password: data.password })
      addToast("Mot de passe réinitialisé", "success")
    } catch {
      setResetResult(null)
      addToast("Erreur lors de la réinitialisation", "error")
    } finally {
      setResetLoading(false)
    }
  }

  function openEdit(user: User) {
    setSelectedUser(null)
    setResetResult(null)
    setEditingUser(user)
    setEditName(user.name)
    setEditRole(user.role)
    setEditEntityId(user.province?.id || user.club?.id || user.ligue?.id || "")
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingUser) return
    setEditLoading(true)

    try {
      const res = await fetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName, role: editRole, entityId: editEntityId || null }),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Utilisateur modifié avec succès", "success")
      setEditingUser(null)
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur", "error")
    } finally {
      setEditLoading(false)
    }
  }

  async function handleDeleteUser(user: User) {
    if (!confirm(`Supprimer le compte de ${user.name} (${user.email}) ? Cette action est irréversible.`)) return
    setDeletingUserId(user.id)

    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Erreur")
      }
      addToast("Utilisateur supprimé", "success")
      router.refresh()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : "Erreur lors de la suppression", "error")
    } finally {
      setDeletingUserId(null)
    }
  }

  function renderEntitySelector(roleValue: string, entityIdValue: string, onEntityChange: (v: string) => void) {
    if (roleValue === "province_admin") {
      return (
        <Select value={entityIdValue} onValueChange={onEntityChange} required>
          <SelectTrigger><SelectValue placeholder="Sélectionner une province" /></SelectTrigger>
          <SelectContent>
            {provinces.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name} ({p.code})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }
    if (roleValue === "club_admin") {
      return (
        <Select value={entityIdValue} onValueChange={onEntityChange} required>
          <SelectTrigger><SelectValue placeholder="Sélectionner un club" /></SelectTrigger>
          <SelectContent>
            {clubs.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name} ({c.code})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }
    if (roleValue === "secretaire_general" || roleValue === "secretaire_general_adjoint" || roleValue === "president_linab" || roleValue === "vice_president" || roleValue === "treasurer" || roleValue === "treasurer_adjoint" || roleValue === "communication") {
      return (
        <Select value={entityIdValue} onValueChange={onEntityChange} required>
          <SelectTrigger><SelectValue placeholder="Sélectionner une ligue" /></SelectTrigger>
          <SelectContent>
            {ligues.map((l) => (
              <SelectItem key={l.id} value={l.id}>{l.name} ({l.code})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }
    if (roleValue === "admin_technique") {
      return (
        <Select value={entityIdValue} onValueChange={onEntityChange}>
          <SelectTrigger><SelectValue placeholder="Sélectionner une ligue (optionnel)" /></SelectTrigger>
          <SelectContent>
            {ligues.map((l) => (
              <SelectItem key={l.id} value={l.id}>{l.name} ({l.code})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    }
    return null
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg text-[#4f46e5]">Liste des Utilisateurs</CardTitle>
          <Button onClick={() => setShowForm(!showForm)} className="bg-[#4f46e5] hover:bg-[#4f46e5]/90">
            <Plus className="h-4 w-4 mr-1" />
            Créer un Utilisateur
          </Button>
        </CardHeader>
        <CardContent>
          {showForm && (
            <div className="mb-6 p-4 border border-indigo-200 rounded-lg bg-indigo-50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-[#4f46e5]">Nouvel Utilisateur</h3>
                <Button variant="ghost" size="sm" onClick={() => { setShowForm(false); resetForm() }}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="exemple@email.com" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Nom</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom complet" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Rôle</Label>
                    <Select value={role} onValueChange={(v) => { setRole(v); setEntityId("") }} required>
                      <SelectTrigger><SelectValue placeholder="Sélectionner un rôle" /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(roleLabels).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  {role && (
                    <div className="space-y-2">
                      <Label>Entité associée</Label>
                      {renderEntitySelector(role, entityId, setEntityId)}
                    </div>
                  )}
                </div>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <Button type="submit" disabled={loading} className="bg-[#4f46e5] hover:bg-[#4f46e5]/90">
                  {loading ? "Création..." : "Créer l'Utilisateur"}
                </Button>
              </form>
            </div>
          )}

          <div className="overflow-x-auto">
          <table className="w-full text-sm [&_td]:align-middle [&_th]:align-middle">
            <thead>
              <tr className="border-b border-gray-200 text-left">
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Email</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Nom</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Rôle</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Entité</th>
                <th className="pb-2 px-3 font-medium text-gray-400 text-xs uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="border-b border-gray-100 hover:bg-gray-50/60 cursor-pointer"
                  onClick={() => { setSelectedUser(user); setResetResult(null) }}
                >
                  <td className="py-2 px-3 text-xs text-gray-600">{user.email}</td>
                  <td className="py-2 px-3 text-xs font-medium text-gray-800">{user.name}</td>
                  <td className="py-2 px-3">
                    <RoleBadge role={user.role} />
                  </td>
                  <td className="py-2 px-3 text-xs text-gray-500">{getEntityName(user)}</td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        title="Voir les détails"
                        onClick={(e) => { e.stopPropagation(); setSelectedUser(user); setResetResult(null) }}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0"
                        title="Modifier"
                        onClick={(e) => { e.stopPropagation(); openEdit(user) }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 text-[#4f46e5] hover:text-[#4f46e5] hover:bg-indigo-50"
                        title="Regénérer le mot de passe"
                        disabled={resetLoading}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (!confirm(`Regénérer le mot de passe de ${user.name} (${user.email}) ? L'ancien mot de passe deviendra invalide.`)) return
                          setSelectedUser(user)
                          setResetResult(null)
                          handleResetPassword(user.id)
                        }}
                      >
                        <Key className="h-3.5 w-3.5" />
                      </Button>
                      {user.id !== currentUserId && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                          title="Supprimer"
                          disabled={deletingUserId === user.id}
                          onClick={(e) => { e.stopPropagation(); handleDeleteUser(user) }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </CardContent>
      </Card>

      {credentialModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle className="text-lg text-[#4f46e5]">Identifiants de Connexion</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-gray-600">
                Les identifiants ci-dessous ne seront plus affichés. Veuillez les partager avec l&apos;utilisateur.
              </p>
              <div className="p-3 bg-indigo-50 rounded-md space-y-2">
                <div className="text-sm">
                  <span className="font-medium">Email: </span>
                  <span>{credentialModal.email}</span>
                </div>
                <div className="text-sm">
                  <span className="font-medium">Mot de passe: </span>
                  <span className="font-mono font-bold text-[#4f46e5]">{credentialModal.password}</span>
                </div>
              </div>
              <Button
                className="w-full bg-[#4f46e5] hover:bg-[#4f46e5]/90"
                onClick={() => setCredentialModal(null)}
              >
                <UserCheck className="h-4 w-4 mr-1" />
                J&apos;ai noté les identifiants
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg text-[#4f46e5]">Détails de l&apos;Utilisateur</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => { setSelectedUser(null); setResetResult(null) }}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 bg-indigo-50 rounded-md space-y-2">
                <div className="text-sm"><span className="font-medium">Email: </span>{selectedUser.email}</div>
                <div className="text-sm"><span className="font-medium">Nom: </span>{selectedUser.name}</div>
                <div className="text-sm">
                  <span className="font-medium">Rôle: </span>
                  <Badge variant="secondary" className="text-xs">{roleLabels[selectedUser.role] || selectedUser.role}</Badge>
                </div>
                <div className="text-sm">
                  <span className="font-medium">Entité: </span>
                  {getEntityName(selectedUser)} ({getEntityType(selectedUser)})
                </div>
              </div>

              {resetResult ? (
                <div className="p-3 bg-green-50 border border-green-200 rounded-md space-y-2">
                  <p className="text-sm font-medium text-green-800">Nouveau mot de passe généré</p>
                  <div className="text-sm"><span className="font-medium">Email: </span>{resetResult.email}</div>
                  <div className="text-sm">
                    <span className="font-medium">Mot de passe: </span>
                    <span className="font-mono font-bold text-[#4f46e5]">{resetResult.password}</span>
                  </div>
                </div>
              ) : (
                <Button
                  className="w-full bg-[#4f46e5] hover:bg-[#4f46e5]/90"
                  onClick={() => handleResetPassword(selectedUser.id)}
                  disabled={resetLoading}
                >
                  <Key className="h-4 w-4 mr-1" />
                  {resetLoading ? "Génération..." : "Regénérer le mot de passe"}
                </Button>
              )}

              <Button
                variant="outline"
                className="w-full"
                onClick={() => { setSelectedUser(null); setResetResult(null) }}
              >
                Fermer
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {editingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="w-full max-w-md mx-4 max-h-[90vh] overflow-y-auto">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg text-[#4f46e5]">Modifier l&apos;Utilisateur</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setEditingUser(null)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="p-3 bg-indigo-50 rounded-md text-sm">
                  <span className="font-medium">Email: </span>{editingUser.email}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Nom</Label>
                  <Input id="edit-name" value={editName} onChange={(e) => setEditName(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-role">Rôle</Label>
                  {editingUser.id === currentUserId ? (
                    <div className="space-y-1">
                      <Input id="edit-role" value={roleLabels[editRole] || editRole} disabled />
                      <p className="text-xs text-gray-500">Vous ne pouvez pas modifier votre propre rôle.</p>
                    </div>
                  ) : (
                    <Select value={editRole} onValueChange={(v) => { setEditRole(v); setEditEntityId("") }}>
                      <SelectTrigger id="edit-role"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(roleLabels).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                {editRole && (
                  <div className="space-y-2">
                    <Label>Entité associée</Label>
                    {renderEntitySelector(editRole, editEntityId, setEditEntityId)}
                  </div>
                )}
                <div className="flex gap-2 pt-2">
                  <Button
                    type="submit"
                    disabled={editLoading}
                    className="flex-1 bg-[#4f46e5] hover:bg-[#4f46e5]/90"
                  >
                    {editLoading ? "Enregistrement..." : "Enregistrer"}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setEditingUser(null)}>
                    Annuler
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}
