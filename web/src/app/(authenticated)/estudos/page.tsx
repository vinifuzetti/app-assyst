// Dados mockados — serão substituídos por persistência real em fase futura
const programacao = [
  { semana: 1, modulo: "Módulo 1", topico: "Introdução e conceitos fundamentais", status: "concluído" },
  { semana: 1, modulo: "Módulo 2", topico: "Fundamentos práticos",               status: "em andamento" },
  { semana: 2, modulo: "Módulo 3", topico: "Aprofundamento",                     status: "pendente" },
  { semana: 2, modulo: "Módulo 4", topico: "Casos de uso avançados",             status: "pendente" },
  { semana: 3, modulo: "Módulo 5", topico: "Projeto final",                      status: "pendente" },
]

const materiais = [
  { tipo: "PDF",   titulo: "Guia de introdução ao curso",  detalhe: "2,4 MB" },
  { tipo: "Link",  titulo: "Documentação oficial",         detalhe: null },
  { tipo: "PDF",   titulo: "Exercícios — Módulo 1",        detalhe: "1,1 MB" },
  { tipo: "Vídeo", titulo: "Aula 1 — Conceitos base",      detalhe: "38 min" },
]

const statusEstilo: Record<string, string> = {
  "concluído":    "bg-green-100 text-green-700",
  "em andamento": "bg-indigo-100 text-indigo-700",
  "pendente":     "bg-gray-100 text-gray-400",
}

const tipoEstilo: Record<string, string> = {
  "PDF":   "bg-red-50 text-red-600",
  "Link":  "bg-blue-50 text-blue-600",
  "Vídeo": "bg-purple-50 text-purple-600",
}

const concluidos = programacao.filter((p) => p.status === "concluído").length
const progresso = Math.round((concluidos / programacao.length) * 100)

export default function EstudosPage() {
  return (
    <main className="p-6 max-w-3xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">📚 Estudos</h1>
        <p className="text-gray-500 text-sm mt-1">
          Acompanhe seu progresso e acesse os materiais do curso
        </p>
      </div>

      {/* Card do curso */}
      <div className="bg-indigo-600 rounded-xl p-6 text-white mb-8">
        <p className="text-xs text-indigo-200 uppercase tracking-widest font-medium mb-1">Curso ativo</p>
        <h2 className="text-xl font-semibold mb-4">Meu Curso</h2>
        <div className="flex items-center gap-8 mb-4">
          <div>
            <p className="text-xs text-indigo-200">Módulos</p>
            <p className="text-2xl font-semibold">{programacao.length}</p>
          </div>
          <div>
            <p className="text-xs text-indigo-200">Concluídos</p>
            <p className="text-2xl font-semibold">{concluidos}</p>
          </div>
          <div>
            <p className="text-xs text-indigo-200">Progresso</p>
            <p className="text-2xl font-semibold">{progresso}%</p>
          </div>
        </div>
        <div className="h-1.5 bg-indigo-500 rounded-full">
          <div
            className="h-1.5 bg-white rounded-full transition-all"
            style={{ width: `${progresso}%` }}
          />
        </div>
      </div>

      {/* Programação */}
      <section className="mb-8">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
          Programação
        </h2>
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {programacao.map((item, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3">
              <span className="text-xs text-gray-400 w-16 flex-shrink-0">Semana {item.semana}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800">{item.modulo}</p>
                <p className="text-xs text-gray-500 truncate">{item.topico}</p>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${statusEstilo[item.status]}`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Materiais */}
      <section>
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
          Materiais
        </h2>
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {materiais.map((m, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3">
              <span
                className={`text-xs font-semibold px-2 py-0.5 rounded w-12 text-center flex-shrink-0 ${tipoEstilo[m.tipo] ?? "bg-gray-100 text-gray-500"}`}
              >
                {m.tipo}
              </span>
              <p className="flex-1 text-sm text-gray-800">{m.titulo}</p>
              {m.detalhe && <span className="text-xs text-gray-400">{m.detalhe}</span>}
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
