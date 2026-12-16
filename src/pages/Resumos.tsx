import { useMemo, useState } from 'react'
import { Cabecalho } from '../components/ui'
import { DIAGRAMAS } from '../components/diagramas'
import { QUESTOES } from '../data/carregar'

/** Galeria de resumos visuais: todos os diagramas, com quantas questões usam cada um. */
export default function Resumos() {
  const [aberto, setAberto] = useState<string | null>(null)
  const uso = useMemo(() => {
    const m: Record<string, number> = {}
    for (const q of QUESTOES) {
      const ids = Array.isArray(q.diagrama) ? q.diagrama : q.diagrama ? [q.diagrama] : []
      for (const id of ids) m[id] = (m[id] ?? 0) + 1
    }
    return m
  }, [])
  return (
    <>
      <Cabecalho titulo="Resumos visuais" voltar="/" />
      <main className="pagina">
        <p className="sutil">
          Diagramas que aparecem na explicação das questões. Toque para abrir — bom para revisar antes da prova.
        </p>
        <ul className="lista-resumos">
          {Object.entries(DIAGRAMAS).map(([id, { titulo, Componente }]) => (
            <li key={id} className="painel resumo">
              <button className="resumo-cab" aria-expanded={aberto === id} onClick={() => setAberto(aberto === id ? null : id)}>
                <b>📐 {titulo}</b>
                <small className="sutil">{uso[id] ?? 0} questões</small>
              </button>
              {aberto === id && (
                <div className="dg">
                  <Componente />
                </div>
              )}
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
