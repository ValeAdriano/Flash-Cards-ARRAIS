import type { Config, Diario, EstadoCard, Questao } from '../types'
import { diasAte } from './datas'

export interface Recomendacao {
  /** Cards novos por dia recomendados. */
  porDia: number
  /** Cards novos que ainda faltam ver (contando os já vistos hoje). */
  faltam: number
  /** Dias de estudo até a prova (hoje incluso, dia da prova fora). */
  dias: number
}

/**
 * Quantos cards novos por dia para ver todo o banco até a véspera da prova.
 *
 *   porDia = (novos que faltam + novos já feitos hoje) ÷ dias de estudo, arredondado para cima de 5 em 5
 *
 * Os dias de estudo vão de hoje até a véspera: o dia da prova fica livre para revisão.
 * Ex.: hoje segunda, prova quinta → 3 dias (seg, ter, qua); 372 novos → 125 por dia.
 * Sem data da prova, ou com a prova hoje/passada, não há recomendação.
 */
export function recomendarNovos(
  questoes: Questao[],
  cards: Record<string, EstadoCard>,
  cfg: Config,
  diario: Diario,
  agora: number,
): Recomendacao | null {
  const dias = diasAte(cfg.dataProva, agora)
  if (dias === null || dias < 1) return null
  const novos = questoes.filter((q) => {
    const e = cards[q.id]
    return !e || (e.fase === 'novo' && !e.suspenso)
  }).length
  const faltam = novos + diario.novos
  if (faltam === 0) return { porDia: 0, faltam: 0, dias }
  const porDia = Math.min(faltam, Math.ceil(faltam / dias / 5) * 5)
  return { porDia, faltam, dias }
}

/**
 * Configuração que vale de fato: com "automático" ligado e havendo recomendação,
 * o limite de novos do dia é o recomendado; senão, é o número que o usuário escolheu.
 */
export function configEfetiva(cfg: Config, rec: Recomendacao | null): Config {
  return cfg.novosAuto && rec ? { ...cfg, novosPorDia: rec.porDia } : cfg
}
