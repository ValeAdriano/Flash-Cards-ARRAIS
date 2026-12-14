import type { Distribuicao, EstadoCard, Origem, Questao } from '../types'
import { aleatorio, embaralhar } from './embaralhar'
import { intercalarPorTema } from './aleatoriedade'

/**
 * Divide "total" questões entre os temas, proporcional aos pesos,
 * sem passar do que cada tema tem disponível (método do maior resto).
 */
export function distribuir(
  total: number,
  disponiveis: Record<string, number>,
  pesos: Record<string, number>,
): Record<string, number> {
  const temas = Object.keys(disponiveis).filter((t) => disponiveis[t] > 0)
  const res: Record<string, number> = Object.fromEntries(temas.map((t) => [t, 0]))
  const capacidade = temas.reduce((s, t) => s + disponiveis[t], 0)
  let faltam = Math.min(Math.max(0, Math.floor(total)), capacidade)

  while (faltam > 0) {
    const abertos = temas.filter((t) => res[t] < disponiveis[t])
    const somaPesos = abertos.reduce((s, t) => s + Math.max(0, pesos[t] ?? 0), 0)
    if (!abertos.length) break
    const quotas = abertos.map((t) => ({
      t,
      q: somaPesos > 0 ? (faltam * Math.max(0, pesos[t] ?? 0)) / somaPesos : faltam / abertos.length,
    }))
    let distribuido = 0
    for (const { t, q } of quotas) {
      const add = Math.min(Math.floor(q), disponiveis[t] - res[t])
      res[t] += add
      distribuido += add
    }
    let resto = faltam - distribuido
    // Maior resto primeiro; em empate, quem recebeu menos.
    const ordem = quotas
      .map(({ t, q }) => ({ t, frac: q - Math.floor(q) }))
      .sort((a, b) => b.frac - a.frac || res[a.t] - res[b.t])
    for (const { t } of ordem) {
      if (resto <= 0) break
      if (res[t] < disponiveis[t]) {
        res[t]++
        resto--
      }
    }
    if (resto === faltam) {
      // Ninguém recebeu nada nesta rodada (pesos zerados): reparte um a um.
      for (const t of abertos) {
        if (resto <= 0) break
        res[t]++
        resto--
      }
    }
    faltam = resto
  }
  return res
}

export interface OpcoesTreino {
  quantidade: number
  temas: string[]
  distribuicao: Distribuicao
  origem: Origem
}

const taxaErro = (e?: EstadoCard) => (e && e.acertos + e.erros > 0 ? e.erros / (e.acertos + e.erros) : null)

/** Filtra pela origem escolhida (todas, novas, erradas, marcadas). */
export function filtrarOrigem(questoes: Questao[], cards: Record<string, EstadoCard>, origem: Origem): Questao[] {
  return questoes.filter((q) => {
    const e = cards[q.id]
    if (e?.suspenso) return false
    if (origem === 'novas') return !e || e.acertos + e.erros === 0
    if (origem === 'erradas') return !!e && e.erros > 0
    if (origem === 'marcadas') return !!e?.marcado
    return true
  })
}

/** Quantas questões sairão de cada tema (para mostrar a prévia). */
export function planejarTreino(
  questoes: Questao[],
  cards: Record<string, EstadoCard>,
  op: OpcoesTreino,
): { porTema: Record<string, number>; disponiveis: Record<string, number> } {
  const temas = new Set(op.temas)
  const pool = filtrarOrigem(questoes, cards, op.origem).filter((q) => temas.has(q.tema))
  const disponiveis: Record<string, number> = {}
  for (const q of pool) disponiveis[q.tema] = (disponiveis[q.tema] ?? 0) + 1

  const pesos: Record<string, number> = {}
  for (const t of Object.keys(disponiveis)) {
    if (op.distribuicao === 'igual') pesos[t] = 1
    else if (op.distribuicao === 'proporcional') pesos[t] = disponiveis[t]
    else {
      // Focar nos erros: temas com maior taxa de erro pesam mais. Tema nunca visto conta como 35%.
      const doTema = pool.filter((q) => q.tema === t)
      const vistos = doTema.map((q) => cards[q.id]).filter((e) => e && e.acertos + e.erros > 0)
      const ac = vistos.reduce((s, e) => s + e!.acertos, 0)
      const er = vistos.reduce((s, e) => s + e!.erros, 0)
      const taxa = ac + er > 0 ? er / (ac + er) : 0.35
      pesos[t] = disponiveis[t] * (0.25 + taxa)
    }
  }
  return { porTema: distribuir(op.quantidade, disponiveis, pesos), disponiveis }
}

/** Monta a lista de ids da sessão, já embaralhada. */
export function montarTreino(
  questoes: Questao[],
  cards: Record<string, EstadoCard>,
  op: OpcoesTreino,
  rnd: () => number = aleatorio,
): string[] {
  const { porTema } = planejarTreino(questoes, cards, op)
  const pool = filtrarOrigem(questoes, cards, op.origem)
  const escolhidos: Questao[] = []
  for (const [tema, qtd] of Object.entries(porTema)) {
    let doTema = embaralhar(
      pool.filter((q) => q.tema === tema),
      rnd,
    )
    if (op.distribuicao === 'erros') {
      // Dentro do tema: primeiro os que mais erro, depois os nunca vistos, depois os que acerto.
      const nota = (q: Questao) => {
        const t = taxaErro(cards[q.id])
        return t === null ? 0.35 : t
      }
      doTema = doTema.sort((a, b) => nota(b) - nota(a))
    }
    escolhidos.push(...doTema.slice(0, qtd))
  }
  // Ordem final: temas misturados, sem repetir o mesmo tema em sequência.
  return intercalarPorTema(escolhidos, (q) => q.tema, rnd).map((q) => q.id)
}
