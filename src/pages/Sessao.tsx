import { useCallback, useEffect, useMemo, useState } from 'react'
import { QUESTAO_POR_ID } from '../data/carregar'
import { temaPorId } from '../data/temas'
import { formatarDuracao } from '../lib/datas'
import { navegar } from '../rotas'
import { useLoja } from '../state/loja'
import type { ResultadoProva, Sessao as TSessao } from '../types'
import { CartaoQuestao } from '../components/CartaoQuestao'
import { Barra, Cabecalho, Icone, Vazio } from '../components/ui'

function calcularResultado(s: TSessao, notaMinima: number): ResultadoProva {
  const porTema: ResultadoProva['porTema'] = {}
  let acertos = 0
  for (const it of s.itens) {
    const q = QUESTAO_POR_ID.get(it.id)
    if (!q) continue
    const ok = it.escolhida !== undefined && it.alternativas[it.escolhida].correta
    if (ok) acertos++
    porTema[q.tema] ??= { total: 0, acertos: 0 }
    porTema[q.tema].total++
    if (ok) porTema[q.tema].acertos++
  }
  const total = s.itens.length
  const nota = total ? Math.round((acertos / total) * 100) / 10 : 0
  return {
    em: Date.now(),
    tipo: s.tipo,
    total,
    acertos,
    nota,
    aprovado: s.tipo === 'prova' ? nota >= notaMinima : undefined,
    porTema,
    duracaoMs: (s.fim ?? Date.now()) - s.inicio,
  }
}

export default function Sessao() {
  const { dados, despachar } = useLoja()
  const s = dados.sessao
  const [agora, setAgora] = useState(Date.now())
  const [verRevisao, setVerRevisao] = useState(false)
  const [mostrarGrade, setMostrarGrade] = useState(false)
  const [inicioQuestao, setInicioQuestao] = useState(Date.now())

  const ehProva = s?.tipo === 'prova'
  const restante = s?.limiteMs ? s.inicio + s.limiteMs - agora : undefined

  useEffect(() => {
    if (!s || s.terminada || !s.limiteMs) return
    const t = window.setInterval(() => setAgora(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [s])

  const atualizar = useCallback((nova: TSessao) => despachar({ tipo: 'sessao', sessao: nova }), [despachar])

  const finalizar = useCallback(() => {
    if (!s || s.terminada) return
    const fim: TSessao = { ...s, terminada: true, fim: Date.now() }
    // Prova: registra tudo no final. (No treino, cada resposta já foi registrada na hora.)
    if (fim.tipo === 'prova') {
      for (const it of fim.itens) {
        const ok = it.escolhida !== undefined && it.alternativas[it.escolhida].correta
        if (!ok && fim.atualizarSRS)
          despachar({ tipo: 'responder', id: it.id, nota: 1, acertou: false, ms: it.ms ?? 0, modo: 'prova', contarLimite: false, agora: Date.now() })
        else despachar({ tipo: 'registrarAcerto', id: it.id, acertou: ok, ms: it.ms ?? 0, modo: 'prova', agora: Date.now() })
      }
    }
    despachar({ tipo: 'resultado', resultado: calcularResultado(fim, dados.config.provaNotaMinima) })
    atualizar(fim)
    window.scrollTo(0, 0)
  }, [s, despachar, atualizar, dados.config.provaNotaMinima])

  // Tempo esgotado: entrega automaticamente.
  useEffect(() => {
    if (restante !== undefined && restante <= 0 && s && !s.terminada) finalizar()
  }, [restante, s, finalizar])

  useEffect(() => setInicioQuestao(Date.now()), [s?.atual])

  const resultado = useMemo(() => (s?.terminada ? calcularResultado(s, dados.config.provaNotaMinima) : null), [s, dados.config.provaNotaMinima])

  if (!s) {
    return (
      <>
        <Cabecalho titulo="Sessão" voltar="/" />
        <main className="pagina">
          <Vazio titulo="Nenhuma sessão em andamento">
            <div className="pilha">
              <button className="btn btn-primario" onClick={() => navegar('/treino')}>Novo treino</button>
              <button className="btn" onClick={() => navegar('/prova')}>Prova real</button>
            </div>
          </Vazio>
        </main>
      </>
    )
  }

  const sair = () => {
    despachar({ tipo: 'sessao', sessao: null })
    navegar('/')
  }

  // ---------- Resultado ----------
  if (s.terminada && resultado) {
    const temas = Object.entries(resultado.porTema).sort((a, b) => a[1].acertos / a[1].total - b[1].acertos / b[1].total)
    return (
      <>
        <Cabecalho titulo={ehProva ? 'Resultado da prova' : 'Resultado do treino'} />
        <main className="pagina">
          <section className={`painel resultado ${(resultado.aprovado ?? resultado.nota >= dados.config.provaNotaMinima) ? 'aprovado' : 'reprovado'}`}>
            <div className="nota-grande">{resultado.nota.toFixed(1).replace('.', ',')}</div>
            <p>
              {resultado.acertos} de {resultado.total} certas · {formatarDuracao(resultado.duracaoMs)}
            </p>
            {ehProva && <b className="selo">{resultado.aprovado ? 'APROVADO ✓' : 'REPROVADO'}</b>}
            {ehProva && <p className="sutil">Nota mínima: {dados.config.provaNotaMinima.toLocaleString('pt-BR')}</p>}
          </section>

          <section className="painel">
            <h2>Acerto por tema</h2>
            <ul className="previa">
              {temas.map(([t, v]) => (
                <li key={t}>
                  <span className="tl-nome">{temaPorId(t).nome}</span>
                  <Barra valor={v.acertos} total={v.total} cor={v.acertos / v.total >= 0.7 ? 'var(--verde)' : v.acertos / v.total >= 0.5 ? 'var(--amarelo)' : 'var(--vermelho)'} />
                  <b>{v.acertos}/{v.total}</b>
                </li>
              ))}
            </ul>
          </section>

          <div className="pilha">
            <button className="btn btn-primario" onClick={() => setVerRevisao((v) => !v)}>
              {verRevisao ? 'Esconder correção' : 'Ver correção com explicações'}
            </button>
            {resultado.acertos < resultado.total && (
              <button className="btn" onClick={() => { despachar({ tipo: 'sessao', sessao: null }); navegar('/treino?origem=erradas') }}>
                Treinar os erros
              </button>
            )}
            <button className="btn" onClick={sair}>Voltar ao início</button>
          </div>

          {verRevisao &&
            s.itens.map((it, i) => {
              const q = QUESTAO_POR_ID.get(it.id)
              if (!q) return null
              return (
                <CartaoQuestao key={it.id} questao={q} alternativas={it.alternativas} escolhida={it.escolhida} revelado rolar={false} rotulo={`Questão ${i + 1}`} />
              )
            })}
        </main>
      </>
    )
  }

  // ---------- Respondendo ----------
  const item = s.itens[s.atual]
  const questao = QUESTAO_POR_ID.get(item.id)
  const respondidas = s.itens.filter((i) => i.escolhida !== undefined).length
  const acertosAteAgora = s.itens.filter((i) => i.escolhida !== undefined && i.alternativas[i.escolhida].correta).length
  const revelado = !ehProva && item.escolhida !== undefined
  const ultima = s.atual === s.itens.length - 1

  const escolher = (alt: number) => {
    const ms = Date.now() - inicioQuestao
    const itens = s.itens.map((it, i) => (i === s.atual ? { ...it, escolhida: alt, ms } : it))
    atualizar({ ...s, itens })
    if (!ehProva) {
      const ok = item.alternativas[alt].correta
      if (s.atualizarSRS)
        despachar({ tipo: 'responder', id: item.id, nota: ok ? 3 : 1, acertou: ok, ms, modo: 'treino', contarLimite: false, agora: Date.now() })
      else despachar({ tipo: 'registrarAcerto', id: item.id, acertou: ok, ms, modo: 'treino', agora: Date.now() })
    }
  }
  const ir = (i: number) => {
    atualizar({ ...s, atual: Math.max(0, Math.min(s.itens.length - 1, i)) })
    setMostrarGrade(false)
    window.scrollTo(0, 0)
  }
  const entregar = () => {
    const faltam = s.itens.length - respondidas
    const msg = ehProva
      ? faltam > 0
        ? `Ainda faltam ${faltam} questões sem resposta. Entregar mesmo assim?`
        : 'Entregar a prova?'
      : 'Encerrar o treino agora?'
    if (confirm(msg)) finalizar()
  }

  return (
    <>
      <Cabecalho
        titulo={ehProva ? 'Prova real' : 'Treino'}
        direita={
          <>
            {restante !== undefined && (
              <span className={`cronometro${restante < 5 * 60_000 ? ' acabando' : ''}`}>
                <Icone nome="relogio" /> {formatarDuracao(restante)}
              </span>
            )}
            <button className="icone-btn" aria-label="Sair" onClick={() => navegar('/')}>
              <Icone nome="x" />
            </button>
          </>
        }
      />
      <main className="pagina pagina-estudo">
        <div className="sessao-topo">
          <button className="link" onClick={() => setMostrarGrade((v) => !v)}>
            Questão {s.atual + 1} de {s.itens.length} ▾
          </button>
          {!ehProva && <span className="sutil">{acertosAteAgora}/{respondidas} certas</span>}
          {ehProva && (
            <button
              className={`chip-sel${item.duvida ? ' on' : ''}`}
              onClick={() => atualizar({ ...s, itens: s.itens.map((it, i) => (i === s.atual ? { ...it, duvida: !it.duvida } : it)) })}
            >
              <Icone nome="bandeira" /> Dúvida
            </button>
          )}
        </div>
        <Barra valor={respondidas} total={s.itens.length} />

        {mostrarGrade && (
          <div className="grade-questoes">
            {s.itens.map((it, i) => {
              let c = 'gq'
              if (i === s.atual) c += ' atual'
              if (it.escolhida !== undefined) c += ehProva ? ' feita' : it.alternativas[it.escolhida].correta ? ' certa' : ' errada'
              if (it.duvida) c += ' duvida'
              return (
                <button key={i} className={c} onClick={() => ir(i)}>
                  {i + 1}
                </button>
              )
            })}
          </div>
        )}

        {questao && (
          <CartaoQuestao
            questao={questao}
            alternativas={item.alternativas}
            escolhida={item.escolhida}
            revelado={revelado}
            aoEscolher={revelado ? undefined : escolher}
            modoProva={ehProva}
          />
        )}
      </main>

      <div className="rodape-acoes rodape-nav">
        <button className="btn" disabled={s.atual === 0} onClick={() => ir(s.atual - 1)}>
          ‹ Anterior
        </button>
        {ultima || (ehProva && respondidas === s.itens.length) ? (
          <button className="btn btn-primario" onClick={entregar}>
            {ehProva ? 'Entregar prova' : 'Ver resultado'}
          </button>
        ) : (
          <button className={`btn${item.escolhida !== undefined ? ' btn-primario' : ''}`} onClick={() => ir(s.atual + 1)}>
            {item.escolhida === undefined ? 'Pular ›' : 'Próxima ›'}
          </button>
        )}
      </div>
    </>
  )
}
