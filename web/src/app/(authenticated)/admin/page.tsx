import { requireRole } from "@/lib/auth-helpers"

export default async function AdminPage() {
  const session = await requireRole("admin")

  return (
    <main>
      <h1>Área Admin</h1>
      <p>Logado como: {session.user?.email}</p>
      <p>Roles: {session.roles?.join(", ")}</p>
    </main>
  )
}
