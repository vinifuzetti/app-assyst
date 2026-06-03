import { auth } from "@/auth"
import { redirect } from "next/navigation"

export async function requireRole(role: string) {
  const session = await auth()
  if (!session) redirect("/")
  if (!session.roles?.includes(role)) redirect("/unauthorized")
  return session
}
