import type { Config, Diario, EstadoCard, Questao } from '../types'
import { MINUTO, fimDoDia } from './datas'
import { aleatorio } from './embaralhar'
import { venceEfetivo } from './srs'
import { contarRetaFinal, proximoRetaFinal, retaFinalAtiva } from './retaFinal'

const APRENDER_ADIANTADO = 20 * MINUTO

export interface Contagem {
  novos: number
  aprendendo: number
  revisar: number
}

export interface ProximoCard {
  id: string | null
  /** Se não há card agora, mas há card em aprendizado mais tarde hoje: quando ele vence. */
  proximoEm?: number
}

interface Entrada {
  questoes: Questao[]
  cards: Record<string, EstadoCard>
  cfg: Config
  diario: Diario
  agora: number
  temas?: string[]
}

function candidatos({ questoes, cards, cfg, agora, temas }: Entrada) {
  const filtro = temas && temas.length ? new Set(temas) : null
  const fim = fimDoDia(agora, cfg.horaVirada)
  const novos: { id: string; ordem: number; tema: string }[] = []
  const aprendendo: { id: string; vence: number }[] = []
  const revisar: { id: string; vence: number }[] = []
  questoes.forEach((q, indice) => {
    if (filtro && !filtro.has(q.tema)) return
    const e = cards[q.id]
    if (e?.suspenso) return
    if (!e || e.fase === 'novo') {
      novos.push({ id: q.id, ordem: cfg.ordemNovos === 'aleatoria' && e ? e.ordem : indice, tema: q.tema })
    } else if (e.fase === 'aprendendo' || e.fase === 'reaprendendo') {
      if (e.vence < fim) aprendendo.push({ id: q.id, vence: e.vence })
    } else {
      const vence = venceEfetivo(e, cfg, agora)
      if (vence < fim) revisar.push({ id: q.id, vence })
    }
  })
  novos.sort((a, b) => a.ordem - b.ordem)
  aprendendo.sort((a, b) => a.vence - b.vence)
  revisar.sort((a, b) => a.vence - b.vence)
  return { novos, aprendendo, revisar }
}

function restantes(cfg: Config, diario: Diario) {
  return {
    novos: Math.max(0, cfg.novosPorDia - diario.novos),
    revisoes: Math.max(0, cfg.revisoesPorDia - diario.revisoes),
  }
}

/** Os três números do topo, como no Anki: novos · aprendendo · revisar. */
export function contarHoje(entrada: Entrada): Contagem {
  if (retaFinalAtiva(entrada.cfg, entrada.agora)) return contarRetaFinal(entrada)
  const c = candidatos(entrada)
  const r = restantes(entrada.cfg, entrada.diario)
  return {
    novos: Math.min(c.novos.length, r.novos),
    aprendendo: c.aprendendo.length,
    revisar: Math.min(c.revisar.length, r.revisoes),
  }
}

/** Escolhe o próximo card da fila do dia. */
export function proximoCard(entrada: Entrada, rnd: () => number = aleatorio, evitar?: string): ProximoCard {
  const { agora, cfg, diario } = entrada
  if (retaFinalAtiva(cfg, agora)) return { id: proximoRetaFinal(entrada, rnd, evitar).id }
  const c = candidatos(entrada)
  const r = restantes(cfg, diario)

  // 1) Aprendizado vencido tem prioridade (como no Anki).
  const aprendVencidos = c.aprendendo.filter((x) => x.vence <= agora)
  const evitarRepetido = <T extends { id: string }>(l: T[]) => (l.length > 1 ? l.filter((x) => x.id !== evitar) : l)
  if (aprendVencidos.length) return { id: evitarRepetido(aprendVencidos)[0].id }

  // 2) Revisões e novos, respeitando os limites do dia.
  const revs = r.revisoes > 0 ? evitarRepetido(c.revisar) : []
  const novos = r.novos > 0 ? evitarRepetido(c.novos) : []
  if (revs.length || novos.length) {
    let usarNovo: boolean
    if (!revs.length) usarNovo = true
    else if (!novos.length) usarNovo = false
    else if (cfg.misturaNovos === 'antes') usarNovo = true
    else if (cfg.misturaNovos === 'depois') usarNovo = false
    else {
      const qNovos = Math.min(novos.length, r.novos)
      const qRevs = Math.min(revs.length, r.revisoes)
      usarNovo = rnd() < qNovos / (qNovos + qRevs)
    }
    if (!usarNovo) return { id: revs[0].id }
    // Entre os próximos novos, prefere um de tema diferente do card anterior.
    const temaAnterior = evitar ? entrada.questoes.find((q) => q.id === evitar)?.tema : undefined
    const novo = novos.slice(0, 8).find((x) => x.tema !== temaAnterior) ?? novos[0]
    return { id: novo.id }
  }

  // 3) Aprendizado que vence em breve: adianta (como o "aprender adiantado" do Anki).
  const breve = c.aprendendo.find((x) => x.vence <= agora + APRENDER_ADIANTADO)
  if (breve) return { id: breve.id }

  // 4) Nada agora; avisa quando volta o próximo card em aprendizado.
  if (c.aprendendo.length) return { id: null, proximoEm: c.aprendendo[0].vence }
  return { id: null }
}
