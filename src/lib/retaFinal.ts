import type { Config, Diario, EstadoCard, Questao } from '../types'
import { MINUTO, diasAte, fimDoDia } from './datas'
import { aleatorio } from './embaralhar'
import { venceEfetivo } from './srs'

/**
 * MODO RETA FINAL (véspera e dia da prova)
 *
 * Em vez de seguir só o agendamento, o estudo mistura:
 *   1) 60% das vezes, se houver: um card em aprendizado que já venceu (o que você acabou de errar
 *      volta em minutos). Nos outros 40% segue para a mistura abaixo, para não travar só nos erros;
 *   2) da mistura, metade das vezes: uma REVISÃO VENCIDA (o que o agendamento manda rever hoje);
 *   3) a outra metade: a questão de MAIOR PRIORIDADE.
 *
 * Prioridade de uma questão (quanto maior, mais cedo ela vem):
 *
 *   vistas     = acertos + erros
 *   taxaErro   = (erros + 1) / (vistas + 2)      → nunca vista = 0,5; 3 erros e 0 acertos = 0,8; 0 erros em 5 = 0,14
 *   poucoVista = 1 / (1 + vistas)                → nunca vista = 1; vista 1 vez = 0,5; vista 4 vezes = 0,2
 *   prioridade = 0,6 × taxaErro + 0,4 × poucoVista
 *                + 0,15 se errou nas últimas 24 h
 *                + sorteio de 0 a 0,05 (para variar entre questões empatadas)
 *
 * Questões respondidas nos últimos 10 minutos ficam de fora, para não repetir em seguida,
 * e o algoritmo evita repetir o tema da questão anterior.
 * Neste modo não há limite de novos por dia: as nunca vistas entram pela prioridade.
 */

const PAUSA_REPETICAO = 10 * MINUTO
const DIA_MS = 24 * 60 * MINUTO

export function retaFinalAtiva(cfg: Config, agora: number): boolean {
  if (cfg.retaFinal === 'ligado') return true
  if (cfg.retaFinal === 'desligado') return false
  const dias = diasAte(cfg.dataProva, agora)
  return dias !== null && dias >= 0 && dias <= 1 // véspera e dia da prova
}

export function prioridade(e: EstadoCard | undefined, agora: number, rnd: () => number = aleatorio): number {
  const acertos = e?.acertos ?? 0
  const erros = e?.erros ?? 0
  const vistas = acertos + erros
  const taxaErro = (erros + 1) / (vistas + 2)
  const poucoVista = 1 / (1 + vistas)
  const errouRecente = e?.ultimoErro && agora - e.ultimoErro < DIA_MS ? 0.15 : 0
  return 0.6 * taxaErro + 0.4 * poucoVista + errouRecente + rnd() * 0.05
}

interface Entrada {
  questoes: Questao[]
  cards: Record<string, EstadoCard>
  cfg: Config
  diario: Diario
  agora: number
  temas?: string[]
}

function separar({ questoes, cards, cfg, agora, temas }: Entrada) {
  const filtro = temas && temas.length ? new Set(temas) : null
  const fim = fimDoDia(agora, cfg.horaVirada)
  const aprendendo: { q: Questao; vence: number }[] = []
  const revisar: { q: Questao; vence: number }[] = []
  const livres: Questao[] = []
  for (const q of questoes) {
    if (filtro && !filtro.has(q.tema)) continue
    const e = cards[q.id]
    if (e?.suspenso) continue
    if (e && (e.fase === 'aprendendo' || e.fase === 'reaprendendo')) {
      if (e.vence < fim) aprendendo.push({ q, vence: e.vence })
      continue
    }
    if (e && e.fase === 'revisao') {
      const v = venceEfetivo(e, cfg, agora)
      if (v < fim) {
        revisar.push({ q, vence: v })
        continue
      }
    }
    livres.push(q)
  }
  aprendendo.sort((a, b) => a.vence - b.vence)
  revisar.sort((a, b) => a.vence - b.vence)
  return { aprendendo, revisar, livres }
}

export function contarRetaFinal(entrada: Entrada) {
  const { aprendendo, revisar, livres } = separar(entrada)
  const nuncaVistas = livres.filter((q) => {
    const e = entrada.cards[q.id]
    return !e || e.acertos + e.erros === 0
  }).length
  return { novos: nuncaVistas, aprendendo: aprendendo.length, revisar: revisar.length }
}

export function proximoRetaFinal(
  entrada: Entrada,
  rnd: () => number = aleatorio,
  evitar?: string,
): { id: string | null; motivo?: 'aprendizado' | 'revisao' | 'prioridade' } {
  const { agora, cards, questoes } = entrada
  const { aprendendo, revisar, livres } = separar(entrada)
  const temaAnterior = evitar ? questoes.find((q) => q.id === evitar)?.tema : undefined

  // 1) O que você acabou de errar e já venceu (60% das vezes; sempre, se não houver outra opção).
  const vencidos = aprendendo.filter((x) => x.vence <= agora && x.q.id !== evitar)
  const sorteio = rnd()

  // Candidatos por prioridade: fora os respondidos há menos de 10 min e o anterior.
  const recente = (q: Questao) => {
    const e = cards[q.id]
    return !!e?.ultimaVez && agora - e.ultimaVez < PAUSA_REPETICAO
  }
  const candidatos = livres
    .filter((q) => q.id !== evitar && !recente(q))
    .map((q) => ({ q, p: prioridade(cards[q.id], agora, rnd) }))
    .sort((a, b) => b.p - a.p)
  const revs = revisar.filter((x) => x.q.id !== evitar)

  if (vencidos.length && (sorteio < 0.6 || (revs.length === 0 && candidatos.length === 0)))
    return { id: vencidos[0].q.id, motivo: 'aprendizado' }

  // 2) e 3) Metade revisão vencida, metade prioridade.
  const usarRevisao = revs.length > 0 && (candidatos.length === 0 || rnd() < 0.5)
  if (usarRevisao) {
    const r = revs.find((x) => x.q.tema !== temaAnterior) ?? revs[0]
    return { id: r.q.id, motivo: 'revisao' }
  }
  if (candidatos.length) {
    const topo = candidatos.slice(0, 5)
    const c = topo.find((x) => x.q.tema !== temaAnterior) ?? topo[0]
    return { id: c.q.id, motivo: 'prioridade' }
  }

  // Sobrou só aprendizado que vence daqui a pouco: adianta.
  const proximo = aprendendo.find((x) => x.q.id !== evitar) ?? aprendendo[0]
  return proximo ? { id: proximo.q.id, motivo: 'aprendizado' } : { id: null }
}
