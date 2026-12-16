import { useMemo } from 'react'
import { PROBLEMAS, QUESTOES } from '../data/carregar'
import { TEMAS } from '../data/temas'
import { diasAte, inicioDoDia } from '../lib/datas'
import { contarHoje } from '../lib/fila'
import { configEfetiva, recomendarNovos } from '../lib/recomendacao'
import { retaFinalAtiva } from '../lib/retaFinal'
import { dominado } from '../lib/srs'
import { navegar } from '../rotas'
import { diarioDeHoje, useLoja } from '../state/loja'
import { Barra, Cabecalho, Contadores, Icone } from '../components/ui'

export default function Inicio() {
  const { dados, agora } = useLoja()
  const { cards, config } = dados
  const diario = diarioDeHoje(dados, agora)
  const rec = recomendarNovos(QUESTOES, cards, config, diario, agora)
  const cfgDia = configEfetiva(config, rec)
  const hoje = contarHoje({ questoes: QUESTOES, cards, cfg: cfgDia, diario, agora, temas: config.temasEstudo })
  const totalHoje = hoje.novos + hoje.aprendendo + hoje.revisar
  const dias = diasAte(config.dataProva, agora)

  const progresso = useMemo(() => {
    let vistos = 0, dom = 0, erradas = 0
    for (const q of QUESTOES) {
      const e = cards[q.id]
      if (e && e.acertos + e.erros > 0) vistos++
      if (dominado(e)) dom++
      if (e && e.erros > 0) erradas++
    }
    return { vistos, dom, erradas }
  }, [cards])

  const porTema = useMemo(
    () =>
      TEMAS.map((t) => {
        const qs = QUESTOES.filter((q) => q.tema === t.id)
        let ac = 0, er = 0, vistos = 0
        for (const q of qs) {
          const e = cards[q.id]
          if (!e) continue
          ac += e.acertos
          er += e.erros
          if (e.acertos + e.erros > 0) vistos++
        }
        return { ...t, total: qs.length, vistos, taxa: ac + er ? ac / (ac + er) : null }
      }).filter((t) => t.total > 0),
    [cards],
  )

  const inicioHoje = inicioDoDia(agora, config.horaVirada)
  const respondidasHoje = dados.registros.filter((r) => r.em >= inicioHoje).length

  return (
    <>
      <Cabecalho titulo="Arrais Flashcards" />
      <main className="pagina">
        {dados.sessao && !dados.sessao.terminada && (
          <button className="aviso aviso-acao" onClick={() => navegar('/sessao')}>
            <Icone nome="pausa" />
            <span>
              {dados.sessao.tipo === 'prova' ? 'Prova' : 'Treino'} em andamento ({dados.sessao.itens.filter((i) => i.escolhida !== undefined).length}/
              {dados.sessao.itens.length}). <b>Continuar</b>
            </span>
          </button>
        )}

        {dias !== null && (
          <section className="faixa-prova">
            <span>{dias > 1 ? `Faltam ${dias} dias para a prova` : dias === 1 ? 'A prova é amanhã!' : dias === 0 ? 'A prova é hoje. Boa sorte! ⚓' : 'Prova já realizada'}</span>
          </section>
        )}

        <section className="painel destaque">
          <div className="painel-linha">
            <div>
              <h2>Estudo de hoje</h2>
              <p className="sutil">{respondidasHoje} respostas hoje</p>
            </div>
            <Contadores {...hoje} />
          </div>
          <button className="btn btn-primario btn-grande" onClick={() => navegar('/estudar')}>
            {totalHoje > 0 ? 'Estudar agora' : 'Ver estudo de hoje'}
          </button>
          {retaFinalAtiva(config, agora) ? (
            <p className="meta-dia">
              🔥 <b>Modo reta final</b>: revisões vencidas misturadas com as questões que você mais erra e menos viu. Sem limite de novos.
            </p>
          ) : rec && rec.faltam > 0 && (
            <p className="meta-dia">
              Meta de hoje: <b>{Math.min(diario.novos, cfgDia.novosPorDia)}/{cfgDia.novosPorDia}</b> novos
              {config.novosAuto ? (
                <> · recomendado para ver as {rec.faltam} questões que faltam em {rec.dias} {rec.dias === 1 ? 'dia' : 'dias'}</>
              ) : (
                <> · você escolheu {config.novosPorDia}/dia; o recomendado é {rec.porDia}/dia</>
              )}
            </p>
          )}
          <p className="legenda">
            <span className="c-novo">●</span> novos <span className="c-aprend">●</span> aprendendo <span className="c-rev">●</span> revisar
          </p>
        </section>

        <section className="grade-2">
          <button className="atalho" onClick={() => navegar('/prova')}>
            <span className="atalho-emoji">📝</span>
            <b>Prova real</b>
            <small>{config.provaQuestoes} questões · {config.provaMinutos / 60}h</small>
          </button>
          <button className="atalho" onClick={() => navegar('/treino')}>
            <span className="atalho-emoji">🎯</span>
            <b>Treino</b>
            <small>Escolha quantidade e temas</small>
          </button>
          <button className="atalho" onClick={() => navegar('/treino?origem=erradas')} disabled={!progresso.erradas}>
            <span className="atalho-emoji">🔁</span>
            <b>Revisar erros</b>
            <small>{progresso.erradas} questões</small>
          </button>
          <button className="atalho" onClick={() => navegar('/questoes')}>
            <span className="atalho-emoji">📚</span>
            <b>Questões</b>
            <small>{QUESTOES.length} no banco</small>
          </button>
          <button className="atalho" onClick={() => navegar('/resumos')}>
            <span className="atalho-emoji">📐</span>
            <b>Resumos visuais</b>
            <small>Bóias, luzes, espias…</small>
          </button>
        </section>

        <section className="painel">
          <h2>Seu progresso</h2>
          <div className="numeros">
            <div><b>{progresso.vistos}</b><small>vistas</small></div>
            <div><b>{progresso.dom}</b><small>dominadas</small></div>
            <div><b>{QUESTOES.length}</b><small>total</small></div>
          </div>
          <Barra valor={progresso.vistos} total={QUESTOES.length} />
          <ul className="temas-lista">
            {porTema.map((t) => (
              <li key={t.id}>
                <span className="ponto" style={{ background: t.cor }} />
                <span className="tl-nome">{t.nome}</span>
                <span className="tl-num">{t.vistos}/{t.total}</span>
                <span className={`tl-taxa ${t.taxa === null ? '' : t.taxa >= 0.7 ? 'bom' : t.taxa >= 0.5 ? 'medio' : 'ruim'}`}>
                  {t.taxa === null ? '—' : `${Math.round(t.taxa * 100)}%`}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {PROBLEMAS.length > 0 && (
          <section className="aviso aviso-erro">
            {PROBLEMAS.length} questão(ões) com erro no JSON foram ignoradas. Veja em Ajustes.
          </section>
        )}
      </main>
    </>
  )
}
