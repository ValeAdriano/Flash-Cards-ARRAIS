import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { DIAGRAMAS } from './index'
import { IDS_DIAGRAMAS } from '../../data/diagramasIds'
import { QUESTOES, PROBLEMAS } from '../../data/carregar'

describe('diagramas', () => {
  it('catálogo e lista de ids batem', () => {
    expect(Object.keys(DIAGRAMAS).sort()).toEqual([...IDS_DIAGRAMAS].sort())
  })
  it('todos renderizam um SVG', () => {
    for (const [id, { Componente }] of Object.entries(DIAGRAMAS)) {
      const html = renderToStaticMarkup(createElement(Componente))
      expect(html, id).toContain('<svg')
    }
  })
  it('questões usam só diagramas existentes e todo diagrama é usado', () => {
    expect(PROBLEMAS.filter((p) => p.erro.includes('Diagrama'))).toEqual([])
    const usados = new Set(QUESTOES.flatMap((q) => (Array.isArray(q.diagrama) ? q.diagrama : q.diagrama ? [q.diagrama] : [])))
    for (const id of IDS_DIAGRAMAS) expect(usados.has(id), id).toBe(true)
  })
})
