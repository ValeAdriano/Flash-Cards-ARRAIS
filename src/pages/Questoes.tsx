import { useMemo, useState } from 'react'
import { QUESTOES } from '../data/carregar'
import { TEMAS } from '../data/temas'
import { formatarIntervalo, inicioDoDia } from '../lib/datas'
import { textoFixo } from '../lib/embaralhar'
import { dominado, venceEfetivo } from '../lib/srs'
import { useLoja } from '../state/loja'
import type { Config, EstadoCard, Questao } from '../types'
import { Cabecalho, Icone, TemaChip } from '../components/ui'
import { Diagramas } from '../components/diagramas'

type FiltroEstado = 'todos' | 'novo' | 'aprendendo' | 'revisao' | 'dominado' | 'erradas' | 'marcado' | 'suspenso'

const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function rotuloEstado(e: EstadoCard | undefined, agora: number, cfg: Config): { texto: string; classe: string } {
  if (!e) return { texto: 'Novo', classe: 'e-novo' }
  if (e.suspenso) return { texto: 'Suspenso', classe: 'e-susp' }
  if (e.fase === 'novo') return { texto: 'Novo', classe: 'e-novo' }
  if (e.fase !== 'revisao') return { texto: 'Aprendendo', classe: 'e-aprend' }
  const hoje = inicioDoDia(agora, cfg.horaVirada)
  const ms = venceEfetivo(e, cfg, agora) - hoje
  return { texto: ms <= 0 ? 'Revisar hoje' : `Revisão em ${formatarIntervalo(ms)}`, classe: dominado(e) ? 'e-dom' : 'e-rev' }
}

function passa(f: FiltroEstado, e?: EstadoCard): boolean {
  switch (f) {
    case 'todos': return true
    case 'novo': return !e || (e.fase === 'novo' && !e.suspenso)
    case 'aprendendo': return !!e && (e.fase === 'aprendendo' || e.fase === 'reaprendendo')
    case 'revisao': return !!e && e.fase === 'revisao'
    case 'dominado': return dominado(e)
    case 'erradas': return !!e && e.erros > 0
    case 'marcado': return !!e?.marcado
    case 'suspenso': return !!e?.suspenso
  }
}

export default function Questoes() {
  const { dados, despachar, agora } = useLoja()
  const [busca, setBusca] = useState('')
  const [tema, setTema] = useState('')
  const [estado, setEstado] = useState<FiltroEstado>('todos')
  const [aberta, setAberta] = useState<string | null>(null)
  const [limite, setLimite] = useState(50)

  const lista = useMemo(() => {
    const b = normalizar(busca.trim())
    return QUESTOES.filter((q) => {
      if (tema && q.tema !== tema) return false
      if (!passa(estado, dados.cards[q.id])) return false
      if (!b) return true
      const texto = normalizar([q.id, q.pergunta, textoFixo(q.correta), q.explicacao, ...q.erradas.map(textoFixo)].join(' '))
      return texto.includes(b)
    })
  }, [busca, tema, estado, dados.cards])

  return (
    <>
      <Cabecalho titulo="Questões" voltar="/" />
      <main className="pagina">
        <div className="busca">
          <Icone nome="busca" />
          <input type="search" placeholder="Buscar pergunta, resposta ou id…" value={busca} onChange={(e) => { setBusca(e.target.value); setLimite(50) }} />
        </div>
        <div className="filtros">
          <select className="campo" value={tema} onChange={(e) => setTema(e.target.value)} aria-label="Tema">
            <option value="">Todos os temas</option>
            {TEMAS.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
          <select className="campo" value={estado} onChange={(e) => setEstado(e.target.value as FiltroEstado)} aria-label="Estado">
            <option value="todos">Todos os estados</option>
            <option value="novo">Novos</option>
            <option value="aprendendo">Aprendendo</option>
            <option value="revisao">Em revisão</option>
            <option value="dominado">Dominados</option>
            <option value="erradas">Com erros</option>
            <option value="marcado">Marcados ⭐</option>
            <option value="suspenso">Suspensos</option>
          </select>
        </div>
        <p className="sutil">{lista.length} questões</p>

        <ul className="lista-questoes">
          {lista.slice(0, limite).map((q) => (
            <ItemQuestao
              key={q.id}
              q={q}
              e={dados.cards[q.id]}
              aberta={aberta === q.id}
              alternar={() => setAberta(aberta === q.id ? null : q.id)}
              agora={agora}
              cfg={dados.config}
              acao={(tipo) => despachar(tipo === 'estudarAgora' ? { tipo, id: q.id, agora: Date.now() } : { tipo, id: q.id })}
            />
          ))}
        </ul>
        {lista.length > limite && (
          <button className="btn" onClick={() => setLimite((l) => l + 50)}>Mostrar mais</button>
        )}
      </main>
    </>
  )
}

function ItemQuestao({
  q, e, aberta, alternar, agora, cfg, acao,
}: {
  q: Questao
  e?: EstadoCard
  aberta: boolean
  alternar: () => void
  agora: number
  cfg: Config
  acao: (t: 'alternarMarcado' | 'alternarSuspenso' | 'reiniciarCard' | 'estudarAgora') => void
}) {
  const r = rotuloEstado(e, agora, cfg)
  const total = e ? e.acertos + e.erros : 0
  return (
    <li className={`item-q${aberta ? ' aberto' : ''}`}>
      <button className="item-q-cab" onClick={alternar} aria-expanded={aberta}>
        <span className="item-q-texto">
          {e?.marcado && '⭐ '}
          {q.pergunta}
        </span>
        <span className="item-q-meta">
          <TemaChip tema={q.tema} pequeno />
          <span className={`estado ${r.classe}`}>{r.texto}</span>
          {total > 0 && <span className="sutil">{Math.round((e!.acertos / total) * 100)}% de {total}</span>}
        </span>
      </button>
      {aberta && (
        <div className="item-q-corpo">
          <p className="resp-certa">✓ {textoFixo(q.correta)}</p>
          <ul className="resp-erradas">
            {q.erradas.map((x, i) => <li key={i}>✕ {textoFixo(x)}</li>)}
          </ul>
          <p className="fb-explicacao"><span className="fb-rot">Por quê?</span> {q.explicacao}</p>
          {q.diagrama && (
            <details className="dg-recolhido">
              <summary>📐 Ver diagrama</summary>
              <Diagramas ids={q.diagrama} />
            </details>
          )}
          <p className="sutil">
            id: <code>{q.id}</code>
            {e && e.fase !== 'novo' && <> · facilidade {Math.round(e.facilidade * 100)}% · intervalo {e.intervalo} d · lapsos {e.lapsos}</>}
          </p>
          <div className="acoes-linha">
            <button className="btn btn-p" onClick={() => acao('alternarMarcado')}>{e?.marcado ? 'Desmarcar' : '⭐ Marcar'}</button>
            <button className="btn btn-p" onClick={() => acao('alternarSuspenso')}>{e?.suspenso ? 'Reativar' : 'Suspender'}</button>
            <button className="btn btn-p" onClick={() => acao('estudarAgora')}>Estudar agora</button>
            <button className="btn btn-p" onClick={() => confirm('Reiniciar o progresso desta questão?') && acao('reiniciarCard')}>Reiniciar</button>
          </div>
        </div>
      )}
    </li>
  )
}
