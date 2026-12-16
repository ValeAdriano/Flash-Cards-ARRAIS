import type { Questao } from '../types'
import { TEMAS } from './temas'
import { validarQuestoes, type Problema } from './validar'
import { BANCOS_ATIVOS, bancoDoArquivo, type Banco } from './bancos'

/**
 * Junta todos os arquivos .json da pasta "questoes".
 * Para adicionar perguntas, basta criar ou editar um arquivo nessa pasta.
 */
const arquivos = import.meta.glob('./questoes/*.json', { eager: true, import: 'default' })

const entradas = Object.entries(arquivos).map(([caminho, dados]) => ({
  arquivo: caminho.replace('./questoes/', ''),
  dados,
}))

const todos = validarQuestoes(entradas, new Set(TEMAS.map((t) => t.id)))
const ativos = validarQuestoes(
  entradas.filter((e) => BANCOS_ATIVOS.includes(bancoDoArquivo(e.arquivo))),
  new Set(TEMAS.map((t) => t.id)),
)
const resultado = { questoes: ativos.questoes, problemas: todos.problemas }

/** Quantas questões válidas existem em cada banco (ativos ou não). */
export const TOTAL_POR_BANCO = entradas.reduce<Record<Banco, number>>(
  (acc, e) => {
    const n = validarQuestoes([e], new Set(TEMAS.map((t) => t.id))).questoes.length
    acc[bancoDoArquivo(e.arquivo)] += n
    return acc
  },
  { apostila: 0, site: 0 },
)

if (resultado.problemas.length) {
  console.warn('[Arrais] Questões ignoradas por erro no JSON:', resultado.problemas)
}

export const QUESTOES: Questao[] = resultado.questoes
export const PROBLEMAS: Problema[] = resultado.problemas
export const QUESTAO_POR_ID = new Map(QUESTOES.map((q) => [q.id, q]))
