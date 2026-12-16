import type { DadosSalvos } from '../types'
import { CONFIG_PADRAO } from './srs'

export const CHAVE = 'arrais-flashcards:v1'
export const VERSAO = 3
const MAX_REGISTROS = 5000

export function dadosIniciais(): DadosSalvos {
  return {
    versao: VERSAO,
    cards: {},
    // Ajustado para a prova de quinta (17/12): mude em Ajustes quando quiser.
    config: { ...CONFIG_PADRAO, novosPorDia: 90, dataProva: '2026-12-17' },
    diario: { dia: '', novos: 0, revisoes: 0 },
    registros: [],
    historico: [],
    sessao: null,
  }
}

/** Completa campos que faltarem (ex.: configurações novas em versões futuras do app). */
export function normalizar(bruto: unknown): DadosSalvos {
  const base = dadosIniciais()
  if (!bruto || typeof bruto !== 'object') return base
  const d = bruto as Partial<DadosSalvos>
  return {
    versao: typeof d.versao === 'number' ? d.versao : VERSAO,
    cards: d.cards && typeof d.cards === 'object' ? d.cards : {},
    config: { ...base.config, ...(d.config ?? {}) },
    diario: { ...base.diario, ...(d.diario ?? {}) },
    registros: Array.isArray(d.registros) ? d.registros.slice(-MAX_REGISTROS) : [],
    historico: Array.isArray(d.historico) ? d.historico : [],
    sessao: d.sessao ?? null,
  }
}

export function carregarDados(): DadosSalvos {
  try {
    const txt = localStorage.getItem(CHAVE)
    return txt ? normalizar(JSON.parse(txt)) : dadosIniciais()
  } catch {
    return dadosIniciais()
  }
}

/** Salva no localStorage. Devolve false se não conseguiu (ex.: armazenamento cheio ou modo privado). */
export function salvarDados(d: DadosSalvos): boolean {
  try {
    const enxuto = { ...d, registros: d.registros.slice(-MAX_REGISTROS) }
    localStorage.setItem(CHAVE, JSON.stringify(enxuto))
    return true
  } catch {
    return false
  }
}

export function exportarDados(d: DadosSalvos): string {
  return JSON.stringify({ app: 'arrais-flashcards', exportadoEm: new Date().toISOString(), ...d }, null, 2)
}

export function importarDados(texto: string): DadosSalvos {
  const obj = JSON.parse(texto)
  if (!obj || typeof obj !== 'object' || !('cards' in obj)) throw new Error('Arquivo de backup inválido.')
  return normalizar(obj)
}
