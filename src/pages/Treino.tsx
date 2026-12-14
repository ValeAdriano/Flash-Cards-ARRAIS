import { useMemo, useState } from 'react'
import { QUESTAO_POR_ID, QUESTOES } from '../data/carregar'
import { TEMAS, temaPorId } from '../data/temas'
import { filtrarOrigem, montarTreino, planejarTreino } from '../lib/distribuicao'
import { montarAlternativas } from '../lib/embaralhar'
import { criarSacola } from '../lib/aleatoriedade'
import { navegar } from '../rotas'
import { useLoja } from '../state/loja'
import type { Distribuicao, Origem, Sessao } from '../types'
import { Barra, Cabecalho, Segmentado } from '../components/ui'

const QTDS = [10, 20, 40, 60]

export function criarSessao(ids: string[], tipo: Sessao['tipo'], atualizarSRS: boolean, limiteMs?: number): Sessao {
  const sacola = criarSacola() // resposta certa distribuída por igual entre A–E nesta sessão
  return {
    tipo,
    inicio: Date.now(),
    limiteMs,
    atual: 0,
    atualizarSRS,
    terminada: false,
    itens: ids.map((id) => ({ id, alternativas: montarAlternativas(QUESTAO_POR_ID.get(id)!, undefined, sacola) })),
  }
}

export default function Treino({ params }: { params: URLSearchParams }) {
  const { dados, despachar } = useLoja()
  const { cards } = dados
  const [quantidade, setQuantidade] = useState(20)
  const [personalizada, setPersonalizada] = useState('')
  const [temas, setTemas] = useState<string[]>(() => TEMAS.map((t) => t.id))
  const [distribuicao, setDistribuicao] = useState<Distribuicao>('proporcional')
  const [origem, setOrigem] = useState<Origem>(() => (params.get('origem') as Origem) || 'todas')
  const [atualizarSRS, setAtualizarSRS] = useState(true)

  const contagemOrigem = useMemo(() => {
    const r = {} as Record<Origem, number>
    for (const o of ['todas', 'novas', 'erradas', 'marcadas'] as Origem[]) r[o] = filtrarOrigem(QUESTOES, cards, o).length
    return r
  }, [cards])

  const porTemaDisponivel = useMemo(() => {
    const m: Record<string, number> = {}
    for (const q of filtrarOrigem(QUESTOES, cards, origem)) m[q.tema] = (m[q.tema] ?? 0) + 1
    return m
  }, [cards, origem])

  const qtdFinal = quantidade === -1 ? 9999 : quantidade === 0 ? Number(personalizada) || 0 : quantidade
  const plano = useMemo(
    () => planejarTreino(QUESTOES, cards, { quantidade: qtdFinal, temas, distribuicao, origem }),
    [cards, qtdFinal, temas, distribuicao, origem],
  )
  const totalPlano = Object.values(plano.porTema).reduce((s, n) => s + n, 0)

  const alternar = (id: string) => setTemas((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]))

  const comecar = () => {
    const ids = montarTreino(QUESTOES, cards, { quantidade: qtdFinal, temas, distribuicao, origem })
    if (!ids.length) return
    if (dados.sessao && !dados.sessao.terminada && !confirm('Existe uma sessão em andamento. Descartar e começar outra?')) return
    despachar({ tipo: 'sessao', sessao: criarSessao(ids, 'treino', atualizarSRS) })
    navegar('/sessao')
  }

  return (
    <>
      <Cabecalho titulo="Treino personalizado" voltar="/" />
      <main className="pagina">
        <section className="painel">
          <h2>1. Quantas questões?</h2>
          <div className="chips-sel">
            {QTDS.map((n) => (
              <button key={n} className={`chip-sel${quantidade === n ? ' on' : ''}`} onClick={() => setQuantidade(n)}>
                {n}
              </button>
            ))}
            <button className={`chip-sel${quantidade === -1 ? ' on' : ''}`} onClick={() => setQuantidade(-1)}>
              Todas
            </button>
            <button className={`chip-sel${quantidade === 0 ? ' on' : ''}`} onClick={() => setQuantidade(0)}>
              Outro
            </button>
          </div>
          {quantidade === 0 && (
            <input
              className="campo"
              type="number"
              inputMode="numeric"
              min={1}
              placeholder="Digite a quantidade"
              value={personalizada}
              onChange={(e) => setPersonalizada(e.target.value)}
              autoFocus
            />
          )}
        </section>

        <section className="painel">
          <div className="painel-linha">
            <h2>2. Quais temas?</h2>
            <button className="link" onClick={() => setTemas(temas.length === TEMAS.length ? [] : TEMAS.map((t) => t.id))}>
              {temas.length === TEMAS.length ? 'Nenhum' : 'Todos'}
            </button>
          </div>
          <div className="chips-sel">
            {TEMAS.map((t) => (
              <button
                key={t.id}
                className={`chip-sel${temas.includes(t.id) ? ' on' : ''}`}
                style={{ ['--cor' as string]: t.cor }}
                onClick={() => alternar(t.id)}
              >
                {t.nome} <small>{porTemaDisponivel[t.id] ?? 0}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="painel">
          <h2>3. Como distribuir entre os temas?</h2>
          <Segmentado
            valor={distribuicao}
            aoMudar={setDistribuicao}
            opcoes={[
              { v: 'proporcional', rotulo: 'Proporcional', dica: 'como na prova' },
              { v: 'igual', rotulo: 'Igual', dica: 'mesmo nº por tema' },
              { v: 'erros', rotulo: 'Focar erros', dica: 'onde você erra' },
            ]}
          />
        </section>

        <section className="painel">
          <h2>4. Quais questões?</h2>
          <Segmentado
            valor={origem}
            aoMudar={setOrigem}
            opcoes={[
              { v: 'todas', rotulo: 'Todas', dica: String(contagemOrigem.todas) },
              { v: 'novas', rotulo: 'Não vistas', dica: String(contagemOrigem.novas) },
              { v: 'erradas', rotulo: 'Que errei', dica: String(contagemOrigem.erradas) },
              { v: 'marcadas', rotulo: 'Marcadas', dica: String(contagemOrigem.marcadas) },
            ]}
          />
          <label className="interruptor">
            <input type="checkbox" checked={atualizarSRS} onChange={(e) => setAtualizarSRS(e.target.checked)} />
            <span>
              Atualizar a repetição espaçada
              <small>Acerto conta como "Bom" e erro como "Errei" no estudo diário.</small>
            </span>
          </label>
        </section>

        <section className="painel">
          <h2>Prévia: {totalPlano} questões</h2>
          {totalPlano === 0 ? (
            <p className="sutil">Nenhuma questão com esses filtros.</p>
          ) : (
            <ul className="previa">
              {Object.entries(plano.porTema)
                .filter(([, n]) => n > 0)
                .sort((a, b) => b[1] - a[1])
                .map(([t, n]) => (
                  <li key={t}>
                    <span className="tl-nome">{temaPorId(t).nome}</span>
                    <Barra valor={n} total={totalPlano} cor={temaPorId(t).cor} />
                    <b>{n}</b>
                  </li>
                ))}
            </ul>
          )}
        </section>
      </main>
      <div className="rodape-acoes">
        <button className="btn btn-primario btn-grande" disabled={totalPlano === 0} onClick={comecar}>
          Começar treino ({totalPlano})
        </button>
      </div>
    </>
  )
}
