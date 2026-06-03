import { auth } from "@/auth"

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"]
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]

// Mock: programação da semana atual
const programacaoSemana = [
  { dia: "Segunda", data: "02/jun", itens: ["Módulo 1 — Introdução", "Leitura: cap. 1"] },
  { dia: "Terça",   data: "03/jun", itens: ["Módulo 2 — Fundamentos"] },
  { dia: "Quarta",  data: "04/jun", itens: ["Exercícios práticos", "Leitura complementar"] },
  { dia: "Quinta",  data: "05/jun", itens: ["Módulo 3 — Aprofundamento"] },
  { dia: "Sexta",   data: "06/jun", itens: ["Revisão semanal", "Próximos passos"] },
]

export default async function DashboardPage() {
  const session = await auth()
  const primeiroNome = session?.user?.name?.split(" ")[0] ?? "você"

  const hoje = new Date()
  const diaSemana = DIAS[hoje.getDay()]
  const dataFormatada = `${diaSemana}, ${hoje.getDate()} de ${MESES[hoje.getMonth()]}`

  return (
    <main className="p-6 max-w-4xl">
      {/* Saudação */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">Olá, {primeiroNome} 👋</h1>
        <p className="text-gray-500 text-sm mt-1">{dataFormatada}. O que vamos fazer hoje?</p>
      </div>

      {/* Programação da semana */}
      <section className="mb-8">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
          Esta semana — Estudos
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {programacaoSemana.map((d) => {
            const isHoje = d.dia === diaSemana
            return (
              <div
                key={d.dia}
                className={`rounded-xl border p-3 ${
                  isHoje
                    ? "bg-indigo-50 border-indigo-200 ring-1 ring-indigo-300"
                    : "bg-white border-gray-200"
                }`}
              >
                <p className={`text-xs font-semibold mb-0.5 ${isHoje ? "text-indigo-600" : "text-gray-400"}`}>
                  {d.dia}
                </p>
                <p className="text-xs text-gray-400 mb-2">{d.data}</p>
                <ul className="space-y-1">
                  {d.itens.map((item) => (
                    <li key={item} className="text-xs text-gray-700 leading-snug">
                      · {item}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      {/* Módulos */}
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
          Módulos
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Ativo: Estudos */}
          <a
            href="/estudos"
            className="block rounded-xl border border-indigo-200 bg-white p-5 hover:shadow-md transition-shadow"
          >
            <div className="text-2xl mb-3">📚</div>
            <h3 className="font-semibold text-gray-800">Estudos</h3>
            <p className="text-sm text-gray-500 mt-1">Programação semanal e materiais do curso</p>
            <p className="text-xs text-indigo-600 mt-4 font-medium">Ver detalhes →</p>
          </a>

          {/* Em breve: Gastos */}
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-5 opacity-50 cursor-not-allowed">
            <div className="text-2xl mb-3">💰</div>
            <h3 className="font-semibold text-gray-500">Gastos</h3>
            <p className="text-sm text-gray-400 mt-1">Controle de despesas pessoais</p>
            <p className="text-xs text-gray-400 mt-4">Em breve</p>
          </div>

          {/* Em breve: Atividade */}
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-5 opacity-50 cursor-not-allowed">
            <div className="text-2xl mb-3">🏃</div>
            <h3 className="font-semibold text-gray-500">Atividade Física</h3>
            <p className="text-sm text-gray-400 mt-1">Registro de treinos e metas</p>
            <p className="text-xs text-gray-400 mt-4">Em breve</p>
          </div>
        </div>
      </section>
    </main>
  )
}
