import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { QUESTOES } from '../data/carregar'
import { VERSAO, carregarDados, dadosIniciais, salvarDados } from '../lib/armazenamento'
import { chaveDia } from '../lib/datas'
import { intercalarPorTema } from '../lib/aleatoriedade'
import { EQUIVALENCIAS } from '../data/equivalencias'
import { agendar, estadoNovo } from '../lib/srs'
import type { Config, DadosSalvos, Diario, EstadoCard, Nota, RegistroResposta, ResultadoProva, Sessao } from '../types'

type Modo = RegistroResposta['modo']

export type Acao =
  | { tipo: 'responder'; id: string; nota: Nota; acertou: boolean; ms: number; modo: Modo; contarLimite: boolean; agora: number }
  | { tipo: 'registrarAcerto'; id: string; acertou: boolean; ms: number; modo: Modo; agora: number }
  | { tipo: 'desfazer' }
  | { tipo: 'alternarMarcado'; id: string }
  | { tipo: 'alternarSuspenso'; id: string }
  | { tipo: 'reiniciarCard'; id: string }
  | { tipo: 'estudarAgora'; id: string; agora: number }
  | { tipo: 'config'; parcial: Partial<Config> }
  | { tipo: 'sessao'; sessao: Sessao | null }
  | { tipo: 'resultado'; resultado: ResultadoProva }
  | { tipo: 'reembaralharNovos' }
  | { tipo: 'ampliarNovosHoje'; qtd: number; agora: number }
  | { tipo: 'substituir'; dados: DadosSalvos }
  | { tipo: 'apagarTudo' }

interface Desfazer {
  id: string
  card: EstadoCard | undefined
  diario: Diario
  qtdRegistros: number
}

interface Estado {
  dados: DadosSalvos
  pilhaDesfazer: Desfazer[]
}

/** Garante que toda questão tenha um estado (novas recebem posição aleatória na fila). */
function completarCards(d: DadosSalvos): DadosSalvos {
  const faltando = QUESTOES.filter((q) => !d.cards[q.id])
  if (!faltando.length) return d
  const cards = { ...d.cards }
  const base = Object.values(cards).reduce((m, c) => Math.max(m, c.ordem), 0)
  intercalarPorTema(faltando, (q) => q.tema).forEach((q, i) => {
    cards[q.id] = estadoNovo(base + i + 1, d.config)
  })
  return { ...d, cards }
}

/** Nova ordem para os cards novos: aleatória e intercalada por tema. */
function reordenarNovos(cards: Record<string, EstadoCard>): Record<string, EstadoCard> {
  const novos = QUESTOES.filter((q) => cards[q.id]?.fase === 'novo')
  const r = { ...cards }
  intercalarPorTema(novos, (q) => q.tema).forEach((q, i) => (r[q.id] = { ...r[q.id], ordem: i }))
  return r
}

/**
 * Leva o progresso de questões do site para a equivalente da apostila (mesmo conteúdo),
 * quando a da apostila ainda não foi respondida. O card do site continua salvo como estava.
 */
export function herdarProgresso(cards: Record<string, EstadoCard>): Record<string, EstadoCard> {
  const r = { ...cards }
  for (const [idApostila, idSite] of Object.entries(EQUIVALENCIAS)) {
    const site = cards[idSite]
    const apostila = cards[idApostila]
    if (!site || site.acertos + site.erros === 0) continue
    if (apostila && apostila.acertos + apostila.erros > 0) continue
    r[idApostila] = { ...site, ordem: apostila?.ordem ?? site.ordem, marcado: apostila?.marcado || site.marcado, suspenso: apostila?.suspenso }
  }
  return r
}

/** Preenche tempo e resultado da última resposta de cada card a partir do histórico (também para as herdadas do site). */
function ultimaRespostaDoHistorico(cards: Record<string, EstadoCard>, registros: DadosSalvos['registros']) {
  const ultima = new Map<string, { ms: number; certa: boolean }>()
  for (const r of registros) ultima.set(r.id, { ms: r.ms, certa: r.acertou })
  const r = { ...cards }
  for (const id of Object.keys(r)) {
    if (r[id].ultimoMs !== undefined) continue
    const u = ultima.get(id) ?? (EQUIVALENCIAS[id] ? ultima.get(EQUIVALENCIAS[id]) : undefined)
    if (u) r[id] = { ...r[id], ultimoMs: u.ms, ultimaCerta: u.certa }
  }
  return r
}

/** Atualiza dados salvos por versões antigas do app. */
function migrar(d: DadosSalvos): DadosSalvos {
  if (d.versao < 2) d = { ...d, cards: reordenarNovos(d.cards) } // v2: fila de novos intercalada por tema
  if (d.versao < 3) d = { ...d, cards: herdarProgresso(d.cards) } // v3: progresso do site → apostila
  if (d.versao < 4) d = { ...d, cards: ultimaRespostaDoHistorico(d.cards, d.registros) } // v4: acerto lento
  return { ...d, versao: VERSAO }
}

/** Zera os contadores quando vira o dia de estudo. */
export function diarioDeHoje(d: DadosSalvos, agora: number): Diario {
  const dia = chaveDia(agora, d.config.horaVirada)
  return d.diario.dia === dia ? d.diario : { dia, novos: 0, revisoes: 0 }
}

function contarResposta(e: EstadoCard, acertou: boolean, agora: number, ms: number): EstadoCard {
  const base = { ...e, ultimoMs: ms, ultimaCerta: acertou }
  return acertou ? { ...base, acertos: e.acertos + 1 } : { ...base, erros: e.erros + 1, ultimoErro: agora }
}

function reducer(s: Estado, a: Acao): Estado {
  const d = s.dados
  const setCard = (id: string, f: (c: EstadoCard) => EstadoCard): DadosSalvos => ({
    ...d,
    cards: { ...d.cards, [id]: f(d.cards[id] ?? estadoNovo(0, d.config)) },
  })

  switch (a.tipo) {
    case 'responder': {
      const antes = d.cards[a.id] ?? estadoNovo(0, d.config)
      let novo = agendar(antes, a.nota, a.agora, d.config)
      novo = contarResposta(novo, a.acertou, a.agora, a.ms)
      const diarioAtual = diarioDeHoje(d, a.agora)
      const diario = { ...diarioAtual }
      if (a.contarLimite) {
        if (antes.fase === 'novo') diario.novos++
        else if (antes.fase === 'revisao') diario.revisoes++
      }
      const registro: RegistroResposta = {
        id: a.id, em: a.agora, nota: a.nota, acertou: a.acertou, modo: a.modo, ms: a.ms, faseAntes: antes.fase,
      }
      return {
        dados: { ...d, cards: { ...d.cards, [a.id]: novo }, diario, registros: [...d.registros, registro] },
        pilhaDesfazer: [...s.pilhaDesfazer.slice(-19), { id: a.id, card: d.cards[a.id], diario: diarioAtual, qtdRegistros: d.registros.length }],
      }
    }
    case 'registrarAcerto': {
      const antes = d.cards[a.id] ?? estadoNovo(0, d.config)
      const registro: RegistroResposta = {
        id: a.id, em: a.agora, nota: a.acertou ? 3 : 1, acertou: a.acertou, modo: a.modo, ms: a.ms, faseAntes: antes.fase,
      }
      return {
        ...s,
        dados: { ...setCard(a.id, (c) => contarResposta(c, a.acertou, a.agora, a.ms)), registros: [...d.registros, registro] },
      }
    }
    case 'desfazer': {
      const ult = s.pilhaDesfazer[s.pilhaDesfazer.length - 1]
      if (!ult) return s
      const cards = { ...d.cards }
      if (ult.card) cards[ult.id] = ult.card
      else delete cards[ult.id]
      return {
        dados: { ...d, cards, diario: ult.diario, registros: d.registros.slice(0, ult.qtdRegistros) },
        pilhaDesfazer: s.pilhaDesfazer.slice(0, -1),
      }
    }
    case 'alternarMarcado':
      return { ...s, dados: setCard(a.id, (c) => ({ ...c, marcado: !c.marcado })) }
    case 'alternarSuspenso':
      return { ...s, dados: setCard(a.id, (c) => ({ ...c, suspenso: !c.suspenso })) }
    case 'reiniciarCard':
      return { ...s, dados: setCard(a.id, (c) => ({ ...estadoNovo(c.ordem, d.config), marcado: c.marcado })) }
    case 'estudarAgora':
      return {
        ...s,
        dados: setCard(a.id, (c) =>
          c.fase === 'novo' ? { ...c, ordem: -1 } : { ...c, suspenso: false, vence: a.agora, fase: c.fase === 'revisao' ? 'revisao' : c.fase },
        ),
      }
    case 'config':
      return { ...s, dados: { ...d, config: { ...d.config, ...a.parcial } } }
    case 'sessao':
      return { ...s, dados: { ...d, sessao: a.sessao } }
    case 'resultado':
      return { ...s, dados: { ...d, historico: [...d.historico, a.resultado].slice(-200) } }
    case 'reembaralharNovos': {
      const cards = { ...d.cards }
      return { ...s, dados: { ...d, cards: reordenarNovos(cards) } }
    }
    case 'ampliarNovosHoje': {
      const di = diarioDeHoje(d, a.agora)
      return { ...s, dados: { ...d, diario: { ...di, novos: di.novos - a.qtd } } }
    }
    case 'substituir':
      return { dados: migrar(completarCards(a.dados)), pilhaDesfazer: [] }
    case 'apagarTudo':
      return { dados: completarCards({ ...dadosIniciais(), config: d.config }), pilhaDesfazer: [] }
  }
}

interface Loja {
  dados: DadosSalvos
  despachar: (a: Acao) => void
  podeDesfazer: boolean
  erroSalvar: boolean
  agora: number
}

const Contexto = createContext<Loja | null>(null)

export function ProvedorLoja({ children }: { children: ReactNode }) {
  const [estado, despachar] = useReducer(reducer, undefined, () => ({
    dados: migrar(completarCards(carregarDados())),
    pilhaDesfazer: [],
  }))
  const [erroSalvar, setErroSalvar] = useState(false)
  const [agora, setAgora] = useState(() => Date.now())
  const timer = useRef<number | undefined>(undefined)

  // Salva no localStorage (com pequeno atraso para juntar várias mudanças).
  useEffect(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setErroSalvar(!salvarDados(estado.dados)), 150)
  }, [estado.dados])

  // Garante o salvamento ao fechar/minimizar o app no celular.
  useEffect(() => {
    const salvarJa = () => salvarDados(estado.dados)
    const vis = () => document.visibilityState === 'hidden' && salvarJa()
    window.addEventListener('pagehide', salvarJa)
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('pagehide', salvarJa)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [estado.dados])

  // Relógio: atualiza a cada 15 s (cards em aprendizado vencem por minuto).
  useEffect(() => {
    const t = window.setInterval(() => setAgora(Date.now()), 15_000)
    return () => window.clearInterval(t)
  }, [])

  const despacharComHora = useCallback((a: Acao) => {
    setAgora(Date.now())
    despachar(a)
  }, [])

  const valor = useMemo<Loja>(
    () => ({ dados: estado.dados, despachar: despacharComHora, podeDesfazer: estado.pilhaDesfazer.length > 0, erroSalvar, agora }),
    [estado, despacharComHora, erroSalvar, agora],
  )
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useLoja(): Loja {
  const c = useContext(Contexto)
  if (!c) throw new Error('useLoja fora do ProvedorLoja')
  return c
}

