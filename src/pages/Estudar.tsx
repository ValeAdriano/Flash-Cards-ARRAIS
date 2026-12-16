import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QUESTAO_POR_ID, QUESTOES } from '../data/carregar'
import { TEMAS } from '../data/temas'
import { formatarIntervalo } from '../lib/datas'
import { montarAlternativas } from '../lib/embaralhar'
import { sacolaDoEstudo } from '../lib/aleatoriedade'
import { contarHoje, proximoCard } from '../lib/fila'
import { configEfetiva, recomendarNovos } from '../lib/recomendacao'
import { retaFinalAtiva } from '../lib/retaFinal'
import { estadoNovo, previsaoBotoes } from '../lib/srs'
import { navegar } from '../rotas'
import { diarioDeHoje, useLoja } from '../state/loja'
import type { AlternativaExibida, Nota } from '../types'
import { CartaoQuestao } from '../components/CartaoQuestao'
import { Cabecalho, Contadores, Icone, Vazio } from '../components/ui'

interface Atual {
  id: string
  alternativas: AlternativaExibida[]
  inicio: number
}

const ROTULO_FASE = { novo: 'Novo', aprendendo: 'Aprendendo', reaprendendo: 'Reaprendendo', revisao: 'Revisão' }

export default function Estudar() {
  const { dados, despachar, podeDesfazer, agora } = useLoja()
  const { cards, config } = dados
  const diario = diarioDeHoje(dados, agora)
  const [atual, setAtual] = useState<Atual | null>(null)
  const [escolhida, setEscolhida] = useState<number | undefined>()
  const [mostrarTemas, setMostrarTemas] = useState(false)
  const [buscando, setBuscando] = useState(true)
  const ultimoId = useRef<string | undefined>(undefined)

  const cfgDia = configEfetiva(config, recomendarNovos(QUESTOES, cards, config, diario, agora))
  const entrada = { questoes: QUESTOES, cards, cfg: cfgDia, diario, agora: Date.now(), temas: config.temasEstudo }
  const contagem = contarHoje({ ...entrada, agora })

  const carregarProximo = useCallback(() => {
    const prox = proximoCard({ ...entrada, agora: Date.now() }, undefined, ultimoId.current)
    if (prox.id) {
      const q = QUESTAO_POR_ID.get(prox.id)!
      setAtual({ id: prox.id, alternativas: montarAlternativas(q, undefined, sacolaDoEstudo), inicio: Date.now() })
    } else setAtual(null)
    setEscolhida(undefined)
    setBuscando(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, config, cfgDia.novosPorDia, diario.novos, diario.revisoes])

  // Busca o próximo card quando não há nenhum na tela (início, após responder, ao mudar filtros, ou quando vence um em aprendizado).
  useEffect(() => {
    if (!atual) carregarProximo()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atual, cards, config.temasEstudo, agora])

  const questao = atual ? QUESTAO_POR_ID.get(atual.id) : undefined
  const revelado = escolhida !== undefined
  const acertou = revelado && atual ? atual.alternativas[escolhida!].correta : false
  const estado = atual ? cards[atual.id] ?? estadoNovo(0, config) : undefined
  const previsao = useMemo(() => (estado ? previsaoBotoes(estado, Date.now(), config) : null), [estado, config])

  const avaliar = useCallback(
    (nota: Nota) => {
      if (!atual || escolhida === undefined) return
      const certa = atual.alternativas[escolhida].correta
      const n: Nota = certa ? nota : 1
      // "Chutei" (nota 1 numa resposta certa) conta como erro: a questão ainda não está sabida.
      const sabia = certa && n !== 1
      ultimoId.current = atual.id
      despachar({ tipo: 'responder', id: atual.id, nota: n, acertou: sabia, ms: Date.now() - atual.inicio, modo: 'estudo', contarLimite: true, agora: Date.now() })
      setAtual(null)
    },
    [atual, escolhida, despachar],
  )

  const desfazer = () => {
    despachar({ tipo: 'desfazer' })
    setAtual(null)
    ultimoId.current = undefined
  }

  // Atalhos de teclado (computador).
  useEffect(() => {
    const f = (ev: KeyboardEvent) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        if (podeDesfazer) {
          ev.preventDefault()
          desfazer()
        }
        return
      }
      if (!atual) return
      const n = Number(ev.key)
      if (!revelado && n >= 1 && n <= atual.alternativas.length) setEscolhida(n - 1)
      else if (revelado) {
        if (!acertou && (ev.key === ' ' || ev.key === 'Enter' || ev.key === '1')) avaliar(1)
        else if (acertou && n >= 1 && n <= 4) avaliar(n as Nota)
        else if (acertou && (ev.key === ' ' || ev.key === 'Enter')) avaliar(3)
      }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  })

  const filtroAtivo = config.temasEstudo.length > 0
  const alternarTema = (id: string) => {
    const set = new Set(config.temasEstudo)
    if (set.has(id)) set.delete(id)
    else set.add(id)
    despachar({ tipo: 'config', parcial: { temasEstudo: [...set] } })
    setAtual(null)
  }

  const cabecalho = (
    <Cabecalho
      titulo="Estudar"
      voltar="/"
      direita={
        <>
          <button className="icone-btn" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" disabled={!podeDesfazer} onClick={desfazer}>
            <Icone nome="desfazer" />
          </button>
          <button className={`icone-btn${filtroAtivo ? ' ativo' : ''}`} aria-label="Filtrar temas" onClick={() => setMostrarTemas((v) => !v)}>
            <Icone nome="lista" />
          </button>
        </>
      }
    />
  )

  const painelTemas = mostrarTemas && (
    <div className="painel painel-temas">
      <div className="painel-linha">
        <b>Estudar só estes temas</b>
        <button className="link" onClick={() => { despachar({ tipo: 'config', parcial: { temasEstudo: [] } }); setAtual(null) }}>
          Todos
        </button>
      </div>
      <div className="chips-sel">
        {TEMAS.map((t) => (
          <button
            key={t.id}
            className={`chip-sel${config.temasEstudo.includes(t.id) ? ' on' : ''}`}
            style={{ ['--cor' as string]: t.cor }}
            onClick={() => alternarTema(t.id)}
          >
            {t.nome}
          </button>
        ))}
      </div>
      <p className="sutil">{filtroAtivo ? 'Filtro ativo.' : 'Nenhum filtro: todos os temas.'}</p>
    </div>
  )

  if (buscando && !atual) return cabecalho

  if (!atual || !questao) {
    const prox = proximoCard({ ...entrada, agora: Date.now() })
    return (
      <>
        {cabecalho}
        <main className="pagina">
          {painelTemas}
          <Vazio
            titulo="Parabéns! Você terminou por hoje."
            texto={
              prox.proximoEm
                ? `Ainda há cards em aprendizado: o próximo volta em ${formatarIntervalo(prox.proximoEm - Date.now())}. Deixe esta tela aberta ou volte depois.`
                : 'Volte amanhã para as revisões. Se quiser continuar agora:'
            }
          >
            <div className="pilha">
              <button className="btn btn-primario" onClick={() => { despachar({ tipo: 'ampliarNovosHoje', qtd: 10, agora: Date.now() }); setAtual(null) }}>
                +10 cards novos hoje
              </button>
              <button className="btn" onClick={() => navegar('/treino')}>Fazer um treino</button>
              <button className="btn" onClick={() => navegar('/prova')}>Fazer a prova real</button>
            </div>
          </Vazio>
        </main>
      </>
    )
  }

  const botoes: { nota: Nota; rotulo: string; classe: string }[] = [
    { nota: 1, rotulo: 'Chutei', classe: 'b-errei' },
    { nota: 2, rotulo: 'Difícil', classe: 'b-dificil' },
    { nota: 3, rotulo: 'Bom', classe: 'b-bom' },
    { nota: 4, rotulo: 'Fácil', classe: 'b-facil' },
  ]

  return (
    <>
      {cabecalho}
      <main className="pagina pagina-estudo">
        {painelTemas}
        <div className="estudo-topo">
          <Contadores {...contagem} />
          <div className="estudo-acoes">
            <button
              className={`icone-btn${estado?.marcado ? ' marcado' : ''}`}
              aria-label={estado?.marcado ? 'Desmarcar' : 'Marcar'}
              title="Marcar com estrela"
              onClick={() => despachar({ tipo: 'alternarMarcado', id: atual.id })}
            >
              <Icone nome="estrela" cheio={estado?.marcado} />
            </button>
            <button
              className="icone-btn"
              aria-label="Suspender card"
              title="Suspender (não aparece mais até reativar)"
              onClick={() => {
                if (confirm('Suspender este card? Ele não aparecerá mais até você reativá-lo em Questões.')) {
                  despachar({ tipo: 'alternarSuspenso', id: atual.id })
                  setAtual(null)
                }
              }}
            >
              <Icone nome="pausa" />
            </button>
          </div>
        </div>

        {retaFinalAtiva(config, agora) && (
          <p className="faixa-reta">
            🔥 <b>Reta final:</b> revisões misturadas com as que você mais erra e menos viu
            {estado && estado.acertos + estado.erros > 0
              ? ` · esta: ${estado.acertos} acerto(s), ${estado.erros} erro(s)${estado.ultimaCerta && (estado.ultimoMs ?? 0) > 20_000 ? ', último acerto lento' : ''}`
              : ' · esta: nunca vista'}
          </p>
        )}
        <CartaoQuestao
          questao={questao}
          alternativas={atual.alternativas}
          escolhida={escolhida}
          revelado={revelado}
          aoEscolher={setEscolhida}
          rotulo={estado ? ROTULO_FASE[estado.fase] : undefined}
        />
      </main>

      {revelado && previsao && (
        <div className="rodape-acoes">
          {acertou ? (
            <div className="botoes-nota">
              {botoes.map((b) => (
                <button key={b.nota} className={`btn-nota ${b.classe}`} onClick={() => avaliar(b.nota)}>
                  <small>{formatarIntervalo(previsao[b.nota])}</small>
                  <span>{b.rotulo}</span>
                </button>
              ))}
            </div>
          ) : (
            <button className="btn btn-grande b-errei-cheio" onClick={() => avaliar(1)}>
              Continuar <small>· volta em {formatarIntervalo(previsao[1])}</small>
            </button>
          )}
          {acertou && <p className="dica-botoes">Acertou no chute ou ficou em dúvida? Toque em "Chutei": a questão volta logo.</p>}
        </div>
      )}
    </>
  )
}
