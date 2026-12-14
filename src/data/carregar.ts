import type { Questao } from '../types'
import { TEMAS } from './temas'
import { validarQuestoes, type Problema } from './validar'

/**
 * Junta todos os arquivos .json da pasta "questoes".
 * Para adicionar perguntas, basta criar ou editar um arquivo nessa pasta.
 */
const arquivos = import.meta.glob('./questoes/*.json', { eager: true, import: 'default' })

const entradas = Object.entries(arquivos).map(([caminho, dados]) => ({
  arquivo: caminho.replace('./questoes/', ''),
  dados,
}))

const resultado = validarQuestoes(entradas, new Set(TEMAS.map((t) => t.id)))

if (resultado.problemas.length) {
  console.warn('[Arrais] Questões ignoradas por erro no JSON:', resultado.problemas)
}

export const QUESTOES: Questao[] = resultado.questoes
export const PROBLEMAS: Problema[] = resultado.problemas
export const QUESTAO_POR_ID = new Map(QUESTOES.map((q) => [q.id, q]))
