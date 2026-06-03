import { auth, signOut } from "@/auth"
import Link from "next/link"

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  const isAdmin = session?.roles?.includes("admin")
  const initials = session?.user?.name
    ? session.user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?"

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-60 bg-slate-800 text-slate-100 flex flex-col flex-shrink-0">
        {/* App name */}
        <div className="h-16 flex items-center px-5 border-b border-slate-700">
          <span className="text-lg font-semibold text-white">🤖 Assistente</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1">
          <Link
            href="/dashboard"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-slate-200 hover:bg-slate-700 transition-colors text-sm font-medium"
          >
            <span>📊</span> Dashboard
          </Link>
          <Link
            href="/estudos"
            className="flex items-center gap-3 px-3 py-2 rounded-md text-slate-200 hover:bg-slate-700 transition-colors text-sm font-medium"
          >
            <span>📚</span> Estudos
          </Link>

          {/* Módulos futuros */}
          <div className="flex items-center gap-3 px-3 py-2 rounded-md text-slate-500 text-sm cursor-not-allowed select-none">
            <span>💰</span>
            <span>Gastos</span>
            <span className="ml-auto text-xs bg-slate-700 px-1.5 py-0.5 rounded">em breve</span>
          </div>
          <div className="flex items-center gap-3 px-3 py-2 rounded-md text-slate-500 text-sm cursor-not-allowed select-none">
            <span>🏃</span>
            <span>Atividade</span>
            <span className="ml-auto text-xs bg-slate-700 px-1.5 py-0.5 rounded">em breve</span>
          </div>

          {/* Admin — apenas para role admin */}
          {isAdmin && (
            <>
              <div className="border-t border-slate-700 my-2" />
              <Link
                href="/admin"
                className="flex items-center gap-3 px-3 py-2 rounded-md text-slate-400 hover:bg-slate-700 transition-colors text-sm"
              >
                <span>🔒</span> Admin
              </Link>
            </>
          )}
        </nav>

        {/* Perfil + logout */}
        <div className="p-3 border-t border-slate-700">
          <div className="flex items-center gap-3 px-2 py-2 mb-1">
            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">{session?.user?.name}</p>
              <p className="text-xs text-slate-400 truncate">{session?.user?.email}</p>
            </div>
          </div>
          <form
            action={async () => {
              "use server"
              await signOut({ redirectTo: "/" })
            }}
          >
            <button
              type="submit"
              className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-md text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors text-sm"
            >
              <span>↩</span> Sair
            </button>
          </form>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="flex-1 min-w-0 overflow-auto">
        {children}
      </div>
    </div>
  )
}
