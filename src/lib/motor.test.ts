import { describe, expect, it } from 'vitest'
import { agendar, estadoNovo, CONFIG_PADRAO, previsaoBotoes, intervaloMaximoEfetivo, venceEfetivo } from './srs'
import { distribuir, montarTreino, planejarTreino } from './distribuicao'
import { embaralhar, juntarItens, montarAlternativas, textoDe } from './embaralhar'
import { contarHoje, proximoCard } from './fila'
import { DIA, MINUTO, inicioDoDia } from './datas'
import { configEfetiva, recomendarNovos } from './recomendacao'
import type { Questao } from '../types'

const cfg = { ...CONFIG_PADRAO }
const agora = new Date(2026, 11, 14, 10, 0).getTime()

describe('agendador (SRS)', () => {
  it('novo → Bom vai para a 2ª etapa (10 min) e depois gradua para 1 dia', () => {
    const a = agendar(estadoNovo(0, cfg), 3, agora, cfg)
    expect(a.fase).toBe('aprendendo')
    expect(a.vence - agora).toBe(10 * MINUTO)
    const b = agendar(a, 3, a.vence, cfg)
    expect(b.fase).toBe('revisao')
    expect(b.intervalo).toBe(1)
    expect(b.vence).toBe(inicioDoDia(agora, 4) + DIA)
  })
  it('novo → Errei volta em 1 min; Fácil gradua direto com 4 dias', () => {
    expect(agendar(estadoNovo(0, cfg), 1, agora, cfg).vence - agora).toBe(MINUTO)
    const f = agendar(estadoNovo(0, cfg), 4, agora, cfg)
    expect(f.fase).toBe('revisao')
    expect(f.intervalo).toBe(4)
  })
  it('revisão: Bom multiplica pela facilidade; Errei vira lapso e reaprendizado', () => {
    const rev = { ...estadoNovo(0, cfg), fase: 'revisao' as const, intervalo: 10, vence: agora }
    const bom = agendar(rev, 3, agora, cfg, () => 0.5)
    expect(bom.intervalo).toBe(25)
    const err = agendar(rev, 1, agora, cfg)
    expect(err.fase).toBe('reaprendendo')
    expect(err.lapsos).toBe(1)
    expect(err.facilidade).toBeCloseTo(2.3)
    const volta = agendar(err, 3, err.vence, cfg)
    expect(volta.fase).toBe('revisao')
    expect(volta.intervalo).toBe(1)
  })
  it('botões mostram intervalos crescentes', () => {
    const rev = { ...estadoNovo(0, cfg), fase: 'revisao' as const, intervalo: 5, vence: agora }
    const p = previsaoBotoes(rev, agora, cfg)
    expect(p[1]).toBeLessThan(p[2])
    expect(p[2]).toBeLessThan(p[3])
    expect(p[3]).toBeLessThan(p[4])
  })
  it('respeita o intervalo máximo', () => {
    const c = { ...cfg, intervaloMaximo: 2 }
    const rev = { ...estadoNovo(0, c), fase: 'revisao' as const, intervalo: 2, vence: agora }
    expect(agendar(rev, 4, agora, c).intervalo).toBe(2)
  })
})

describe('distribuição por tema', () => {
  it('proporcional soma exatamente o total', () => {
    const r = distribuir(40, { a: 51, b: 46, c: 35, d: 9 }, { a: 51, b: 46, c: 35, d: 9 })
    expect(Object.values(r).reduce((s, n) => s + n, 0)).toBe(40)
    expect(r.a).toBeGreaterThan(r.d)
  })
  it('não passa do disponível e redistribui a sobra', () => {
    const r = distribuir(10, { a: 2, b: 20 }, { a: 1, b: 1 })
    expect(r).toEqual({ a: 2, b: 8 })
  })
  it('pede mais que o total → devolve tudo', () => {
    expect(distribuir(99, { a: 3, b: 4 }, { a: 1, b: 1 })).toEqual({ a: 3, b: 4 })
  })
  it('igual entre temas', () => {
    expect(distribuir(9, { a: 50, b: 50, c: 50 }, { a: 1, b: 1, c: 1 })).toEqual({ a: 3, b: 3, c: 3 })
  })
})

const q = (id: string, tema: string): Questao => ({
  id, tema, pergunta: id, correta: 'certa', erradas: ['x', 'y', 'z', 'w'], explicacao: 'porque sim',
})

describe('treino e fila', () => {
  const qs = [...Array(30)].map((_, i) => q(`a${i}`, 'a')).concat([...Array(10)].map((_, i) => q(`b${i}`, 'b')))
  it('montarTreino respeita quantidade, temas e não repete', () => {
    const ids = montarTreino(qs, {}, { quantidade: 20, temas: ['a', 'b'], distribuicao: 'proporcional', origem: 'todas' })
    expect(ids).toHaveLength(20)
    expect(new Set(ids).size).toBe(20)
    expect(ids.filter((i) => i.startsWith('b'))).toHaveLength(5)
  })
  it('origem "erradas" só pega cards com erro', () => {
    const cards = { a1: { ...estadoNovo(0, cfg), erros: 2 } }
    const p = planejarTreino(qs, cards, { quantidade: 10, temas: ['a', 'b'], distribuicao: 'igual', origem: 'erradas' })
    expect(p.porTema).toEqual({ a: 1 })
  })
  it('fila respeita o limite de novos do dia', () => {
    const c = contarHoje({ questoes: qs, cards: {}, cfg, diario: { dia: '', novos: 15, revisoes: 0 }, agora })
    expect(c.novos).toBe(5)
    const p = proximoCard({ questoes: qs, cards: {}, cfg, diario: { dia: '', novos: 20, revisoes: 0 }, agora })
    expect(p.id).toBeNull()
  })
  it('aprendizado vencido vem antes dos novos', () => {
    const cards = { b3: { ...estadoNovo(0, cfg), fase: 'aprendendo' as const, vence: agora - 1000 } }
    expect(proximoCard({ questoes: qs, cards, cfg, diario: { dia: '', novos: 0, revisoes: 0 }, agora }).id).toBe('b3')
  })
})

describe('alternativas', () => {
  it('embaralhar mantém os elementos', () => {
    expect(embaralhar([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4])
  })
  it('itens são embaralhados e juntados com "e"', () => {
    expect(juntarItens(['a', 'b', 'c'])).toBe('a, b e c')
    const t = textoDe({ itens: ['madre', 'cana', 'porta'] }, () => 0)
    expect(t[0]).toBe(t[0].toUpperCase())
    expect(t.toLowerCase().split(/, | e /).sort()).toEqual(['cana', 'madre', 'porta'])
  })
  it('variantes: sorteia uma das formas', () => {
    expect(['A', 'B']).toContain(textoDe(['A', 'B']))
  })
  it('montarAlternativas tem exatamente uma correta', () => {
    const alts = montarAlternativas(q('z', 'a'))
    expect(alts).toHaveLength(5)
    expect(alts.filter((a) => a.correta)).toHaveLength(1)
  })
})

describe('intervalos ajustados à data da prova', () => {
  // agora = 14/12/2026 10h
  const comProva = (data: string) => ({ ...cfg, dataProva: data, ajustarAProva: true })

  it('prova em 3 dias: Fácil num card novo volta amanhã (e não em 4 dias)', () => {
    const c = comProva('2026-12-17')
    expect(intervaloMaximoEfetivo(c, agora)).toBe(1)
    const f = agendar(estadoNovo(0, c), 4, agora, c)
    expect(f.intervalo).toBe(1)
    expect(f.vence).toBe(inicioDoDia(agora, 4) + DIA)
    expect(previsaoBotoes(estadoNovo(0, c), agora, c)[4]).toBe(DIA)
  })
  it('prova em 3 dias: revisões também voltam no dia seguinte', () => {
    const c = comProva('2026-12-17')
    const rev = { ...estadoNovo(0, c), fase: 'revisao' as const, intervalo: 10, vence: agora }
    expect(agendar(rev, 3, agora, c).intervalo).toBe(1)
    expect(agendar(rev, 4, agora, c).intervalo).toBe(1)
  })
  it('o limite é relativo: 10 dias → 5; 30 dias → 15', () => {
    expect(intervaloMaximoEfetivo(comProva('2026-12-24'), agora)).toBe(5)
    expect(intervaloMaximoEfetivo(comProva('2027-01-13'), agora)).toBe(15)
  })
  it('sem data, desligado ou no dia da prova: sem limite extra', () => {
    expect(intervaloMaximoEfetivo({ ...cfg, dataProva: '' }, agora)).toBe(cfg.intervaloMaximo)
    expect(intervaloMaximoEfetivo({ ...comProva('2026-12-17'), ajustarAProva: false }, agora)).toBe(cfg.intervaloMaximo)
    expect(intervaloMaximoEfetivo(comProva('2026-12-14'), agora)).toBe(cfg.intervaloMaximo)
  })
  it('card já agendado para longe passa a vencer dentro do limite', () => {
    const c = comProva('2026-12-17')
    const antigo = { ...estadoNovo(0, c), fase: 'revisao' as const, intervalo: 4, ultimaVez: agora, vence: inicioDoDia(agora, 4) + 4 * DIA }
    expect(venceEfetivo(antigo, c, agora)).toBe(inicioDoDia(agora, 4) + DIA)
    // e entra na fila de amanhã
    const amanha = agora + DIA
    const fila = contarHoje({ questoes: [q('x', 'a')], cards: { x: antigo }, cfg: c, diario: { dia: '', novos: 0, revisoes: 0 }, agora: amanha })
    expect(fila.revisar).toBe(1)
  })
})

describe('recomendação de novos por dia', () => {
  const qs = [...Array(372)].map((_, i) => q(`n${i}`, 'a'))
  const base = { ...cfg, dataProva: '2026-12-17', novosAuto: true, novosPorDia: 90 }
  const zero = { dia: '', novos: 0, revisoes: 0 }

  it('segunda → prova quinta: 3 dias, 372 novos → 125/dia', () => {
    expect(recomendarNovos(qs, {}, base, zero, agora)).toEqual({ porDia: 125, faltam: 372, dias: 3 })
  })
  it('conta os novos já feitos hoje para manter o ritmo do dia', () => {
    const cards = Object.fromEntries(qs.slice(0, 40).map((x) => [x.id, { ...estadoNovo(0, cfg), fase: 'aprendendo' as const }]))
    const r = recomendarNovos(qs, cards, base, { ...zero, novos: 40 }, agora)
    expect(r?.porDia).toBe(125)
  })
  it('automático: a fila usa a recomendação; manual: usa o número escolhido', () => {
    const rec = recomendarNovos(qs, {}, base, zero, agora)
    expect(configEfetiva(base, rec).novosPorDia).toBe(125)
    expect(configEfetiva({ ...base, novosAuto: false }, rec).novosPorDia).toBe(90)
    expect(contarHoje({ questoes: qs, cards: {}, cfg: configEfetiva({ ...base, novosAuto: false, novosPorDia: 300 }, rec), diario: zero, agora }).novos).toBe(300)
  })
  it('sem data, ou no dia da prova, não recomenda (vale o número manual)', () => {
    expect(recomendarNovos(qs, {}, { ...base, dataProva: '' }, zero, agora)).toBeNull()
    expect(recomendarNovos(qs, {}, { ...base, dataProva: '2026-12-14' }, zero, agora)).toBeNull()
    expect(configEfetiva(base, null).novosPorDia).toBe(90)
  })
  it('na véspera, recomenda todos os que faltam', () => {
    expect(recomendarNovos(qs.slice(0, 50), {}, { ...base, dataProva: '2026-12-15' }, zero, agora)?.porDia).toBe(50)
  })
})
