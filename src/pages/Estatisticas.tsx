import { useMemo } from 'react'
import { QUESTAO_POR_ID, QUESTOES } from '../data/carregar'
import { TEMAS } from '../data/temas'
import { DIA, chaveDia, formatarDuracao, inicioDiaMais, inicioDoDia } from '../lib/datas'
import { dominado, venceEfetivo } from '../lib/srs'
import { useLoja } from '../state/loja'
import { Barra, Cabecalho } from '../components/ui'

export default function Estatisticas() {
  const { dados, agora } = useLoja()
  const { cards, registros, historico, config } = dados
  const hv = config.horaVirada

  const st = useMemo(() => {
    const ini = inicioDoDia(agora, hv)
    const hoje = registros.filter((r) => r.em >= ini)
    const acertosHoje = hoje.filter((r) => r.acertou).length
    const tempoHoje = hoje.reduce((s, r) => s + Math.min(r.ms, 120_000), 0)

    // Sequência de dias seguidos com estudo.
    const dias = new Set(registros.map((r) => chaveDia(r.em, hv)))
    let seq = 0
    for (let i = dias.has(chaveDia(agora, hv)) ? 0 : 1; ; i++) {
      if (dias.has(chaveDia(inicioDiaMais(agora, hv, -i) + 1000, hv))) seq++
      else break
    }

    // Últimos 14 dias.
    const ult14 = [...Array(14)].map((_, k) => {
      const i = 13 - k
      const a = inicioDiaMais(agora, hv, -i)
      const b = a + DIA
      const doDia = registros.filter((r) => r.em >= a && r.em < b)
      return { rot: new Date(a).toLocaleDateString('pt-BR', { day: '2-digit' }), n: doDia.length, ok: doDia.filter((r) => r.acertou).length }
    })

    // Previsão dos próximos 7 dias.
    const prev = [...Array(7)].map((_, i) => {
      const a = inicioDiaMais(agora, hv, i)
      const b = a + DIA
      const n = Object.entries(cards).filter(([id, c]) => {
        if (!QUESTAO_POR_ID.has(id) || c.suspenso || c.fase === 'novo') return false
        const v = venceEfetivo(c, config, agora)
        return i === 0 ? v < b : v >= a && v < b
      }).length
      return { rot: i === 0 ? 'Hoje' : new Date(a).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), n }
    })

    const fases = { novo: 0, aprendendo: 0, revisao: 0, dominado: 0, suspenso: 0 }
    for (const q of QUESTOES) {
      const c = cards[q.id]
      if (c?.suspenso) fases.suspenso++
      else if (!c || c.fase === 'novo') fases.novo++
      else if (c.fase !== 'revisao') fases.aprendendo++
      else if (dominado(c)) fases.dominado++
      else fases.revisao++
    }

    const porTema = TEMAS.map((t) => {
      const qs = QUESTOES.filter((q) => q.tema === t.id)
      let ac = 0, er = 0, vistos = 0, dom = 0
      for (const q of qs) {
        const c = cards[q.id]
        if (!c) continue
        ac += c.acertos
        er += c.erros
        if (c.acertos + c.erros) vistos++
        if (dominado(c)) dom++
      }
      return { ...t, total: qs.length, vistos, dom, taxa: ac + er ? ac / (ac + er) : null }
    }).filter((t) => t.total)

    const totalResp = registros.length
    const totalOk = registros.filter((r) => r.acertou).length
    return { hoje: hoje.length, acertosHoje, tempoHoje, seq, ult14, prev, fases, porTema, totalResp, totalOk }
  }, [cards, registros, agora, hv, config])

  const max14 = Math.max(1, ...st.ult14.map((d) => d.n))
  const maxPrev = Math.max(1, ...st.prev.map((d) => d.n))

  return (
    <>
      <Cabecalho titulo="Estatísticas" />
      <main className="pagina">
        <section className="painel">
          <h2>Hoje</h2>
          <div className="numeros">
            <div><b>{st.hoje}</b><small>respostas</small></div>
            <div><b>{st.hoje ? Math.round((st.acertosHoje / st.hoje) * 100) : 0}%</b><small>acerto</small></div>
            <div><b>{formatarDuracao(st.tempoHoje)}</b><small>tempo</small></div>
            <div><b>{st.seq}🔥</b><small>dias seguidos</small></div>
          </div>
        </section>

        <section className="painel">
          <h2>Cards</h2>
          <div className="fases">
            <span className="f-novo"><b>{st.fases.novo}</b> novos</span>
            <span className="f-aprend"><b>{st.fases.aprendendo}</b> aprendendo</span>
            <span className="f-rev"><b>{st.fases.revisao}</b> em revisão</span>
            <span className="f-dom"><b>{st.fases.dominado}</b> dominados</span>
            {st.fases.suspenso > 0 && <span className="f-susp"><b>{st.fases.suspenso}</b> suspensos</span>}
          </div>
          <div className="barra-empilhada">
            {(['novo', 'aprendendo', 'revisao', 'dominado'] as const).map((f) => (
              <div key={f} className={`f-${f === 'revisao' ? 'rev' : f === 'aprendendo' ? 'aprend' : f === 'dominado' ? 'dom' : 'novo'}`} style={{ flex: st.fases[f] }} />
            ))}
          </div>
          <p className="sutil">Dominado = em revisão com intervalo de 21 dias ou mais. Total de respostas: {st.totalResp} ({st.totalResp ? Math.round((st.totalOk / st.totalResp) * 100) : 0}% de acerto).</p>
        </section>

        <section className="painel">
          <h2>Acerto por tema</h2>
          <p className="sutil">Do pior para o melhor: foque nos primeiros.</p>
          <ul className="previa">
            {[...st.porTema]
              .sort((a, b) => (a.taxa ?? 2) - (b.taxa ?? 2))
              .map((t) => (
                <li key={t.id}>
                  <span className="tl-nome">{t.nome}</span>
                  <Barra valor={t.taxa === null ? 0 : t.taxa * 100} total={100} cor={t.taxa === null ? undefined : t.taxa >= 0.7 ? 'var(--verde)' : t.taxa >= 0.5 ? 'var(--amarelo)' : 'var(--vermelho)'} />
                  <b>{t.taxa === null ? '—' : `${Math.round(t.taxa * 100)}%`}</b>
                  <small className="sutil">{t.vistos}/{t.total} vistas</small>
                </li>
              ))}
          </ul>
        </section>

        <section className="painel">
          <h2>Últimos 14 dias</h2>
          <div className="grafico">
            {st.ult14.map((d, i) => (
              <div key={i} className="g-col" title={`${d.n} respostas, ${d.ok} certas`}>
                <div className="g-barra" style={{ height: `${(d.n / max14) * 100}%` }}>
                  <div className="g-ok" style={{ height: d.n ? `${(d.ok / d.n) * 100}%` : 0 }} />
                </div>
                <small>{d.rot}</small>
              </div>
            ))}
          </div>
          <p className="legenda"><span className="c-rev">■</span> certas <span className="sutil">■</span> erradas</p>
        </section>

        <section className="painel">
          <h2>Revisões previstas</h2>
          <div className="grafico">
            {st.prev.map((d, i) => (
              <div key={i} className="g-col">
                <span className="g-num">{d.n}</span>
                <div className="g-barra g-prev" style={{ height: `${(d.n / maxPrev) * 100}%` }} />
                <small>{d.rot}</small>
              </div>
            ))}
          </div>
        </section>

        {historico.length > 0 && (
          <section className="painel">
            <h2>Provas e treinos</h2>
            <ul className="historico">
              {[...historico].reverse().slice(0, 15).map((h) => (
                <li key={h.em}>
                  <span>{h.tipo === 'prova' ? '📝 Prova' : '🎯 Treino'} · {new Date(h.em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                  <span>{h.acertos}/{h.total}</span>
                  <b className={h.tipo === 'prova' ? (h.aprovado ? 'ok' : 'nok') : ''}>{h.nota.toFixed(1).replace('.', ',')}</b>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  )
}
