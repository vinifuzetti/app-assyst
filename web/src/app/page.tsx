import { auth, signIn } from "@/auth"
import { redirect } from "next/navigation"

export default async function Home() {
  const session = await auth()
  if (session) redirect("/dashboard")

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="bg-white rounded-2xl border border-gray-200 p-10 w-full max-w-sm text-center shadow-sm">
        <div className="text-4xl mb-4">🤖</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-2">Assistente Pessoal</h1>
        <p className="text-sm text-gray-500 mb-8">Faça login para acessar seu assistente</p>
        <form
          action={async () => {
            "use server"
            await signIn("zitadel")
          }}
        >
          <button
            type="submit"
            className="w-full bg-indigo-600 text-white py-2.5 rounded-lg font-medium hover:bg-indigo-700 transition-colors text-sm"
          >
            Entrar com Zitadel
          </button>
        </form>
      </div>
    </main>
  )
}
