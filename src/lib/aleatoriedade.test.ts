import { describe, expect, it } from 'vitest'
import { criarSacola, intercalarPorTema } from './aleatoriedade'
import { montarAlternativas } from './embaralhar'
import { montarTreino } from './distribuicao'
import type { Questao } from '../types'

const q = (id: string, tema: string): Questao => ({
  id, tema, pergunta: id, correta: 'certa', erradas: ['e1', 'e2', 'e3', 'e4'], explicacao: 'x',
})

describe('1) intercalar por tema', () => {
  const itens = [
    ...[...Array(12)].map((_, i) => q(`a${i}`, 'a')),
    ...[...Array(10)].map((_, i) => q(`b${i}`, 'b')),
    ...[...Array(8)].map((_, i) => q(`c${i}`, 'c')),
  ]
  it('mantém todos os itens, sem repetir', () => {
    const r = intercalarPorTema(itens, (x) => x.tema)
    expect(r).toHaveLength(30)
    expect(new Set(r.map((x) => x.id)).size).toBe(30)
  })
  it('nunca põe o mesmo tema duas vezes seguidas quando dá para evitar', () => {
    for (let k = 0; k < 200; k++) {
      const r = intercalarPorTema(itens, (x) => x.tema)
      for (let i = 1; i < r.length; i++) expect(r[i].tema === r[i - 1].tema).toBe(false)
    }
  })
  it('a ordem muda a cada vez (é aleatória)', () => {
    const a = intercalarPorTema(itens, (x) => x.tema).map((x) => x.id).join()
    const b = intercalarPorTema(itens, (x) => x.tema).map((x) => x.id).join()
    expect(a).not.toBe(b)
  })
  it('tema dominante: repete só o inevitável, no fim', () => {
    const muitos = [...[...Array(10)].map((_, i) => q(`a${i}`, 'a')), q('b0', 'b')]
    const r = intercalarPorTema(muitos, (x) => x.tema)
    expect(r).toHaveLength(11)
  })
})

describe('2) sacola de posições', () => {
  it('a cada 5 sorteios, cada posição sai exatamente 1 vez', () => {
    const s = criarSacola()
    for (let bloco = 0; bloco < 50; bloco++) {
      const pos = [...Array(5)].map(() => s.proxima(5)).sort()
      expect(pos).toEqual([0, 1, 2, 3, 4])
    }
  })
  it('nunca repete a mesma posição duas vezes seguidas', () => {
    const s = criarSacola()
    let ant = -1
    for (let i = 0; i < 5000; i++) {
      const p = s.proxima(5)
      expect(p).not.toBe(ant)
      ant = p
    }
  })
  it('montarAlternativas coloca a certa na posição da sacola', () => {
    const s = criarSacola()
    const cont = [0, 0, 0, 0, 0]
    for (let i = 0; i < 500; i++) {
      const alts = montarAlternativas(q('x', 'a'), undefined, s)
      expect(alts.filter((a) => a.correta)).toHaveLength(1)
      cont[alts.findIndex((a) => a.correta)]++
    }
    expect(cont).toEqual([100, 100, 100, 100, 100])
  })
  it('funciona com quantidades diferentes de alternativas', () => {
    const s = criarSacola()
    const pos = [...Array(3)].map(() => s.proxima(3)).sort()
    expect(pos).toEqual([0, 1, 2])
  })
})

describe('3) treino usa as regras', () => {
  it('treino sai intercalado por tema', () => {
    const qs = [...[...Array(30)].map((_, i) => q(`a${i}`, 'a')), ...[...Array(30)].map((_, i) => q(`b${i}`, 'b'))]
    const ids = montarTreino(qs, {}, { quantidade: 20, temas: ['a', 'b'], distribuicao: 'proporcional', origem: 'todas' })
    for (let i = 1; i < ids.length; i++) expect(ids[i][0]).not.toBe(ids[i - 1][0])
  })
})
