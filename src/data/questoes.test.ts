import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { TEMAS } from './temas'
import { validarQuestoes } from './validar'

// "npm run validar" roda este teste: confere todos os arquivos de questões.
const pasta = join(__dirname, 'questoes')
const entradas = readdirSync(pasta)
  .filter((f) => f.endsWith('.json'))
  .map((arquivo) => {
    try {
      return { arquivo, dados: JSON.parse(readFileSync(join(pasta, arquivo), 'utf8')) }
    } catch (e) {
      return { arquivo, dados: `JSON inválido: ${(e as Error).message}` }
    }
  })

describe('banco de questões', () => {
  const { questoes, problemas } = validarQuestoes(entradas, new Set(TEMAS.map((t) => t.id)))
  it('todos os arquivos e questões são válidos', () => {
    const msg = problemas.map((p) => `${p.arquivo} › ${p.id}: ${p.erro}`).join('\n')
    expect(problemas, msg).toHaveLength(0)
  })
  it('tem questões em todos os temas', () => {
    for (const t of TEMAS) expect(questoes.some((q) => q.tema === t.id), t.id).toBe(true)
  })
  it(`total de questões carregadas: ${questoes.length}`, () => {
    expect(questoes.length).toBeGreaterThan(0)
  })
})
