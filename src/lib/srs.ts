import type { Config, EstadoCard, Nota } from '../types'
import { DIA, MINUTO, diasAte, inicioDiaMais } from './datas'

/**
 * Agendador de repetição espaçada no estilo do Anki (SM-2 com etapas de aprendizado).
 *
 * - Novo/aprendendo: passa pelas etapas (ex.: 1 min, 10 min). Ao terminar, "gradua" para revisão.
 * - Revisão: o intervalo cresce multiplicado pela facilidade (250% no início).
 * - Errou numa revisão: lapso → facilidade cai 20% e o card volta a ser reaprendido.
 */

export const CONFIG_PADRAO: Config = {
  novosPorDia: 20,
  novosAuto: true,
  retaFinal: 'auto',
  revisoesPorDia: 200,
  passosAprendizado: [1, 10],
  passosReaprendizado: [10],
  intervaloGraduacao: 1,
  intervaloFacil: 4,
  facilidadeInicial: 2.5,
  bonusFacil: 1.3,
  multiplicadorDificil: 1.2,
  multiplicadorLapso: 0,
  intervaloMaximo: 36500,
  ajustarAProva: true,
  ordemNovos: 'aleatoria',
  misturaNovos: 'misturar',
  horaVirada: 4,
  dataProva: '',
  tema: 'auto',
  temasEstudo: [],
  provaQuestoes: 40,
  provaMinutos: 120,
  provaNotaMinima: 5,
  autoAvancar: false,
}

export function estadoNovo(ordem: number, cfg: Config): EstadoCard {
  return {
    fase: 'novo',
    vence: 0,
    intervalo: 0,
    facilidade: cfg.facilidadeInicial,
    passo: 0,
    repeticoes: 0,
    lapsos: 0,
    acertos: 0,
    erros: 0,
    ordem,
  }
}

const FACILIDADE_MIN = 1.3

/**
 * Maior intervalo permitido hoje, em dias.
 * Com "ajustar à prova" ligado, nenhum card fica mais que metade dos dias até a prova sem voltar
 * (mínimo 1 dia). Ex.: prova em 3 dias → no máximo 1 dia; em 10 dias → 5; em 30 → 15.
 * Assim todo card ainda é revisto antes da prova. No dia da prova (ou depois) não há limite extra.
 */
export function intervaloMaximoEfetivo(cfg: Config, agora: number): number {
  if (!cfg.ajustarAProva || !cfg.dataProva) return cfg.intervaloMaximo
  const dias = diasAte(cfg.dataProva, agora)
  if (dias === null || dias <= 0) return cfg.intervaloMaximo
  return Math.min(cfg.intervaloMaximo, Math.max(1, Math.floor(dias / 2)))
}

/** Pequena variação no intervalo para os cards não vencerem todos juntos (como o Anki). */
function comVariacao(dias: number, rnd: () => number): number {
  if (dias < 3) return Math.round(dias)
  const margem = Math.max(1, Math.round(dias * 0.05))
  return Math.round(dias) + Math.round((rnd() * 2 - 1) * margem)
}

export function agendar(
  e: EstadoCard,
  nota: Nota,
  agora: number,
  cfg: Config,
  rnd: () => number = Math.random,
): EstadoCard {
  const n: EstadoCard = { ...e, repeticoes: e.repeticoes + 1, ultimaVez: agora }
  const maximo = intervaloMaximoEfetivo(cfg, agora)
  const limitar = (d: number) => Math.min(maximo, Math.max(1, d))
  const vencerEmDias = (d: number) => inicioDiaMais(agora, cfg.horaVirada, d)

  const graduar = (dias: number): EstadoCard => {
    const intervalo = limitar(Math.round(dias))
    return { ...n, fase: 'revisao', passo: 0, intervalo, vence: vencerEmDias(intervalo) }
  }

  // ----- Novo ou aprendendo / reaprendendo -----
  if (e.fase === 'novo' || e.fase === 'aprendendo' || e.fase === 'reaprendendo') {
    const reaprendendo = e.fase === 'reaprendendo'
    const passos = reaprendendo ? cfg.passosReaprendizado : cfg.passosAprendizado
    const faseAprendendo = reaprendendo ? 'reaprendendo' : 'aprendendo'
    const intervaloAoTerminar = reaprendendo ? e.intervalo : cfg.intervaloGraduacao

    if (passos.length === 0) return graduar(nota === 4 && !reaprendendo ? cfg.intervaloFacil : intervaloAoTerminar)

    switch (nota) {
      case 1:
        return { ...n, fase: faseAprendendo, passo: 0, vence: agora + passos[0] * MINUTO }
      case 2: {
        const atraso =
          n.passo === 0 && passos.length > 1 ? (passos[0] + passos[1]) / 2 : passos[Math.min(e.passo, passos.length - 1)]
        return { ...n, fase: faseAprendendo, vence: agora + atraso * MINUTO }
      }
      case 3: {
        const prox = (e.fase === 'novo' ? 0 : e.passo) + 1
        if (prox >= passos.length) return graduar(intervaloAoTerminar)
        return { ...n, fase: faseAprendendo, passo: prox, vence: agora + passos[prox] * MINUTO }
      }
      case 4:
        return graduar(reaprendendo ? e.intervalo + 1 : cfg.intervaloFacil)
    }
  }

  // ----- Revisão -----
  const atrasoDias = Math.max(0, Math.floor((agora - e.vence) / DIA))
  const ivl = Math.max(1, e.intervalo)

  if (nota === 1) {
    const intervalo = limitar(Math.round(ivl * cfg.multiplicadorLapso))
    const facilidade = Math.max(FACILIDADE_MIN, e.facilidade - 0.2)
    const base = { ...n, lapsos: e.lapsos + 1, facilidade, intervalo }
    if (cfg.passosReaprendizado.length === 0)
      return { ...base, fase: 'revisao', passo: 0, vence: vencerEmDias(intervalo) }
    return { ...base, fase: 'reaprendendo', passo: 0, vence: agora + cfg.passosReaprendizado[0] * MINUTO }
  }

  const dificil = Math.max(ivl + 1, (ivl + atrasoDias / 4) * cfg.multiplicadorDificil)
  const bom = Math.max(dificil + 1, (ivl + atrasoDias / 2) * e.facilidade)
  const facil = Math.max(bom + 1, (ivl + atrasoDias) * e.facilidade * cfg.bonusFacil)

  let dias: number
  let facilidade = e.facilidade
  if (nota === 2) {
    dias = dificil
    facilidade = Math.max(FACILIDADE_MIN, e.facilidade - 0.15)
  } else if (nota === 3) {
    dias = bom
  } else {
    dias = facil
    facilidade = e.facilidade + 0.15
  }
  const intervalo = limitar(comVariacao(dias, rnd))
  return { ...n, fase: 'revisao', facilidade, intervalo, vence: vencerEmDias(intervalo) }
}

/**
 * Data em que o card vence considerando o limite de hoje: um card agendado antes
 * para longe (ex.: 4 dias) passa a vencer dentro do limite atual a partir da última revisão.
 */
export function venceEfetivo(e: EstadoCard, cfg: Config, agora: number): number {
  if (e.fase !== 'revisao' || !e.ultimaVez) return e.vence
  const limite = inicioDiaMais(e.ultimaVez, cfg.horaVirada, intervaloMaximoEfetivo(cfg, agora))
  return Math.min(e.vence, limite)
}

/** Quanto tempo até o card voltar, para cada botão (sem variação aleatória). */
export function previsaoBotoes(e: EstadoCard, agora: number, cfg: Config): Record<Nota, number> {
  const r = {} as Record<Nota, number>
  for (const nota of [1, 2, 3, 4] as Nota[]) {
    const prox = agendar(e, nota, agora, cfg, () => 0.5)
    r[nota] = prox.fase === 'revisao' ? prox.intervalo * DIA : Math.max(0, prox.vence - agora)
  }
  return r
}

/** Card considerado "dominado": em revisão com intervalo de 21 dias ou mais (critério do Anki). */
export const dominado = (e?: EstadoCard) => !!e && e.fase === 'revisao' && e.intervalo >= 21
