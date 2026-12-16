import { describe, expect, it } from 'vitest'
import { prioridade, proximoRetaFinal, retaFinalAtiva, contarRetaFinal } from './retaFinal'
import { CONFIG_PADRAO, estadoNovo } from './srs'
import { DIA, MINUTO } from './datas'
import type { EstadoCard, Questao } from '../types'

const agora = new Date(2026, 11, 16, 14, 0).getTime() // quarta 14h, prova quinta
const cfg = { ...CONFIG_PADRAO, dataProva: '2026-12-17' }
const q = (id: string, tema = 'a'): Questao => ({ id, tema, pergunta: id, correta: 'c', erradas: ['x', 'y', 'z', 'w'], explicacao: 'e' })
const card = (p: Partial<EstadoCard>): EstadoCard => ({ ...estadoNovo(0, cfg), ...p })
const fixo = () => 0.5
const zero = { dia: '', novos: 0, revisoes: 0 }

describe('modo reta final', () => {
  it('liga sozinho na véspera e no dia da prova; respeita ligado/desligado', () => {
    expect(retaFinalAtiva(cfg, agora)).toBe(true)
    expect(retaFinalAtiva(cfg, agora + DIA)).toBe(true)
    expect(retaFinalAtiva(cfg, agora - 2 * DIA)).toBe(false)
    expect(retaFinalAtiva({ ...cfg, retaFinal: 'desligado' }, agora)).toBe(false)
    expect(retaFinalAtiva({ ...cfg, retaFinal: 'ligado', dataProva: '' }, agora)).toBe(true)
  })

  it('prioridade: quem mais erra e quem menos viu vem antes de quem já domina', () => {
    const domina = prioridade(card({ fase: 'revisao', acertos: 5, erros: 0 }), agora, fixo)
    const nunca = prioridade(undefined, agora, fixo)
    const erra = prioridade(card({ fase: 'revisao', acertos: 1, erros: 3 }), agora, fixo)
    const errouHoje = prioridade(card({ fase: 'revisao', acertos: 1, erros: 3, ultimoErro: agora - 60 * MINUTO }), agora, fixo)
    expect(nunca).toBeGreaterThan(domina)
    expect(erra).toBeGreaterThan(domina)
    expect(errouHoje).toBeGreaterThan(erra)
    // vista poucas vezes > vista muitas, com a mesma taxa de erro
    expect(prioridade(card({ acertos: 1, erros: 1 }), agora, fixo)).toBeGreaterThan(prioridade(card({ acertos: 5, erros: 5 }), agora, fixo))
  })

  it('erro recente vencido vem em ~40% (35% vão para nunca vistas)', () => {
    const qs = [q('a1'), q('a2'), q('a3')]
    const cards = { a2: card({ fase: 'reaprendendo', vence: agora - 1000, erros: 1 }) }
    expect(proximoRetaFinal({ questoes: qs, cards, cfg, diario: zero, agora }, fixo).id).toBe('a2')
    let n = 0
    for (let k = 0; k < 1000; k++) if (proximoRetaFinal({ questoes: qs, cards, cfg, diario: zero, agora }).id === 'a2') n++
    expect(n).toBeGreaterThan(330)
    expect(n).toBeLessThan(470)
  })
  it('se só sobrou aprendizado vencido, ele sempre vem', () => {
    const qs = [q('a2')]
    const cards = { a2: card({ fase: 'reaprendendo', vence: agora - 1000, erros: 1 }) }
    for (let k = 0; k < 50; k++) expect(proximoRetaFinal({ questoes: qs, cards, cfg, diario: zero, agora }).id).toBe('a2')
  })

  it('mistura revisões vencidas (~1/3) com nunca vistas e prioridade', () => {
    const qs = [...Array(20)].map((_, i) => q(`r${i}`, i % 2 ? 'a' : 'b')).concat([...Array(20)].map((_, i) => q(`p${i}`, i % 2 ? 'a' : 'b')))
    const cards: Record<string, EstadoCard> = {}
    for (let i = 0; i < 20; i++) cards[`r${i}`] = card({ fase: 'revisao', intervalo: 1, vence: agora - DIA, ultimaVez: agora - 2 * DIA, acertos: 3 })
    let revisoes = 0
    for (let k = 0; k < 400; k++) {
      const r = proximoRetaFinal({ questoes: qs, cards, cfg, diario: zero, agora })
      if (r.motivo === 'revisao') revisoes++
    }
    // 35% vão para as nunca vistas; das outras 65%, metade revisão → ~32%
    expect(revisoes).toBeGreaterThan(95)
    expect(revisoes).toBeLessThan(165)
  })

  it('prioridade escolhe a que mais erra e ignora as respondidas há menos de 10 min', () => {
    const qs = [q('bom', 'a'), q('ruim', 'b'), q('agora', 'c')]
    const cards = {
      bom: card({ fase: 'revisao', vence: agora + 5 * DIA, acertos: 6 }),
      ruim: card({ fase: 'revisao', vence: agora + 5 * DIA, acertos: 1, erros: 4, ultimaVez: agora - 3 * 60 * MINUTO }),
      agora: card({ fase: 'revisao', vence: agora + 5 * DIA, erros: 9, ultimaVez: agora - MINUTO }),
    }
    const r = proximoRetaFinal({ questoes: qs, cards, cfg, diario: zero, agora }, fixo)
    expect(r).toEqual({ id: 'ruim', motivo: 'prioridade' })
  })

  it('sem limite de novos: conta as nunca vistas', () => {
    const qs = [...Array(231)].map((_, i) => q(`n${i}`))
    expect(contarRetaFinal({ questoes: qs, cards: {}, cfg, diario: { dia: '', novos: 500, revisoes: 0 }, agora }).novos).toBe(231)
  })
})

describe('cobertura e acerto lento', () => {
  it('nunca vistas ficam com ~35% das escolhas enquanto existirem', () => {
    const qs = [...Array(30)].map((_, i) => q(`v${i}`, i % 2 ? 'a' : 'b')).concat([...Array(30)].map((_, i) => q(`n${i}`, i % 2 ? 'a' : 'b')))
    const cards: Record<string, EstadoCard> = {}
    for (let i = 0; i < 30; i++) cards[`v${i}`] = card({ fase: 'revisao', vence: agora + 3 * DIA, acertos: 1, erros: 2, ultimoErro: agora - 2 * DIA })
    let novas = 0
    for (let k = 0; k < 1000; k++) if (proximoRetaFinal({ questoes: qs, cards, cfg, diario: zero, agora }).motivo === 'nova') novas++
    expect(novas).toBeGreaterThan(300)
  })
  it('acerto lento sobe a prioridade; acerto rápido não', () => {
    const rapido = card({ fase: 'revisao', acertos: 2, erros: 0, ultimaCerta: true, ultimoMs: 6_000 })
    const lento = { ...rapido, ultimoMs: 30_000 }
    const muitoLento = { ...rapido, ultimoMs: 55_000 }
    expect(prioridade(lento, agora, fixo)).toBeCloseTo(prioridade(rapido, agora, fixo) + 0.12)
    expect(prioridade(muitoLento, agora, fixo)).toBeCloseTo(prioridade(rapido, agora, fixo) + 0.2)
  })
})

describe('herança de progresso site → apostila', async () => {
  const { herdarProgresso } = await import('../state/loja')
  const { EQUIVALENCIAS } = await import('../data/equivalencias')
  const [idAp, idSite] = Object.entries(EQUIVALENCIAS)[0]
  it('copia o progresso do site quando a da apostila não foi respondida', () => {
    const r = herdarProgresso({ [idSite]: card({ fase: 'revisao', acertos: 3, erros: 1, ordem: 9 }), [idAp]: card({ ordem: 2 }) })
    expect(r[idAp]).toMatchObject({ fase: 'revisao', acertos: 3, erros: 1, ordem: 2 })
    expect(r[idSite].acertos).toBe(3)
  })
  it('não mexe na da apostila se ela já tem respostas', () => {
    const r = herdarProgresso({ [idSite]: card({ acertos: 3 }), [idAp]: card({ acertos: 1, erros: 2 }) })
    expect(r[idAp]).toMatchObject({ acertos: 1, erros: 2 })
  })
})
