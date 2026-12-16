import { IDS_DIAGRAMAS } from './diagramasIds'
import type { QuestaoJSON, TextoAlternativa } from '../types'

export interface Problema {
  arquivo: string
  id: string
  erro: string
}

function textoValido(t: unknown): t is TextoAlternativa {
  if (typeof t === 'string') return t.trim().length > 0
  if (Array.isArray(t)) return t.length > 0 && t.every((x) => typeof x === 'string' && x.trim().length > 0)
  if (t && typeof t === 'object' && 'itens' in t) {
    const itens = (t as { itens: unknown }).itens
    return Array.isArray(itens) && itens.length >= 2 && itens.every((x) => typeof x === 'string' && x.trim().length > 0)
  }
  return false
}

/** Formas possíveis de uma alternativa, para comparar a certa com as erradas. */
function formas(t: TextoAlternativa): string[] {
  if (typeof t === 'string') return [t]
  if (Array.isArray(t)) return t
  return [[...t.itens].sort().join('|')]
}

const norm = (s: string) => s.trim().toLowerCase()

/** Confere uma lista de questões e devolve as válidas e os problemas encontrados. */
const DIAGRAMAS_VALIDOS = new Set<string>(IDS_DIAGRAMAS)

export function validarQuestoes(
  entradas: { arquivo: string; dados: unknown }[],
  temasValidos: Set<string>,
): { questoes: QuestaoJSON[]; problemas: Problema[] } {
  const questoes: QuestaoJSON[] = []
  const problemas: Problema[] = []
  const ids = new Set<string>()

  for (const { arquivo, dados } of entradas) {
    if (!Array.isArray(dados)) {
      problemas.push({ arquivo, id: '-', erro: 'O arquivo deve conter uma lista [ ... ] de questões.' })
      continue
    }
    dados.forEach((q: Partial<QuestaoJSON>, i) => {
      const id = typeof q?.id === 'string' ? q.id : `#${i + 1}`
      const erro = (msg: string) => problemas.push({ arquivo, id, erro: msg })
      if (typeof q?.id !== 'string' || !q.id.trim()) return erro('Falta o "id".')
      if (ids.has(q.id)) return erro('"id" repetido: cada questão precisa de um id único.')
      if (typeof q.tema !== 'string' || !temasValidos.has(q.tema))
        return erro(`Tema "${q.tema}" não existe em src/data/temas.ts.`)
      if (typeof q.pergunta !== 'string' || !q.pergunta.trim()) return erro('Falta a "pergunta".')
      if (!textoValido(q.correta)) return erro('"correta" vazia ou em formato inválido.')
      if (!Array.isArray(q.erradas) || q.erradas.length < 1 || q.erradas.length > 5)
        return erro('"erradas" deve ter de 1 a 5 alternativas.')
      if (!q.erradas.every(textoValido)) return erro('Alguma alternativa em "erradas" está vazia ou inválida.')
      if (typeof q.explicacao !== 'string' || !q.explicacao.trim())
        return erro('Falta a "explicacao" (obrigatória: aparece ao acertar e ao errar).')
      if (q.diagrama !== undefined) {
        const lista = Array.isArray(q.diagrama) ? q.diagrama : [q.diagrama]
        const desconhecido = lista.find((d) => !DIAGRAMAS_VALIDOS.has(d))
        if (desconhecido !== undefined)
          return erro(`Diagrama "${desconhecido}" não existe (veja src/data/diagramasIds.ts).`)
      }
      const certas = new Set(formas(q.correta).map(norm))
      const todasErradas = q.erradas.flatMap(formas).map(norm)
      if (todasErradas.some((e) => certas.has(e))) return erro('Uma alternativa errada é igual à correta.')
      if (new Set(todasErradas).size !== todasErradas.length) return erro('Há alternativas erradas repetidas.')
      ids.add(q.id)
      questoes.push(q as QuestaoJSON)
    })
  }
  return { questoes, problemas }
}
