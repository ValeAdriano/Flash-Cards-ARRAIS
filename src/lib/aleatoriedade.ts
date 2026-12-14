import { aleatorio, embaralhar } from './embaralhar'

/**
 * ALGORITMO DE ALEATORIEDADE
 *
 * Sorteio puro (só embaralhar) tem dois problemas para estudar:
 *  - forma "blocos": 4 questões de Legislação seguidas, depois 3 de RIPEAM…
 *  - a resposta certa pode cair várias vezes seguidas na mesma letra, e o cérebro
 *    começa a "chutar a letra" em vez de lembrar a resposta.
 *
 * Por isso usamos três regras simples:
 *
 * 1) INTERCALAR POR TEMA (perguntas)
 *    Separa as questões por tema e embaralha cada grupo. Depois monta a fila uma a uma:
 *    sorteia o próximo tema com chance proporcional a quantas questões ele ainda tem,
 *    mas sem repetir o tema anterior (se houver outro disponível).
 *    Regra de segurança: se um tema tem mais questões restantes que todos os outros juntos,
 *    ele sai agora — assim a fila nunca termina com o mesmo tema colado.
 *    Resultado: a proporção de cada tema é mantida e os temas ficam misturados.
 *
 * 2) SACOLA DE POSIÇÕES (alternativas)
 *    Como tirar bolinhas numeradas de uma sacola: coloca as posições A, B, C, D, E,
 *    embaralha e tira uma por questão. Quando a sacola esvazia, enche de novo
 *    (evitando que a primeira da nova sacola repita a última da anterior).
 *    A resposta certa vai para a posição sorteada; as erradas são embaralhadas nas outras.
 *    Resultado: em cada 5 questões, a certa passa uma vez por cada letra.
 *
 * 3) FILA DE NOVOS INTERCALADA (estudo diário)
 *    A ordem dos cards novos é gerada com a regra 1, e na hora de escolher o próximo
 *    card o estudo evita repetir o tema do card anterior.
 */

// ---------- 1) Intercalar por tema ----------

export function intercalarPorTema<T>(itens: readonly T[], temaDe: (x: T) => string, rnd: () => number = aleatorio): T[] {
  const grupos = new Map<string, T[]>()
  for (const x of itens) {
    const t = temaDe(x)
    if (!grupos.has(t)) grupos.set(t, [])
    grupos.get(t)!.push(x)
  }
  for (const [t, g] of grupos) grupos.set(t, embaralhar(g, rnd))

  const resultado: T[] = []
  let anterior: string | null = null
  while (resultado.length < itens.length) {
    const comSobra: [string, T[]][] = [...grupos].filter(([, g]) => g.length > 0)
    const restantes = itens.length - resultado.length
    // Regra de segurança: se um tema tem mais questões que todos os outros juntos,
    // ele precisa sair agora, senão no fim sobrariam só questões dele, coladas.
    const maior = comSobra.reduce((m, x) => (x[1].length > m[1].length ? x : m))
    const urgente: boolean = maior[1].length > restantes - maior[1].length && maior[0] !== anterior
    // Não repete o tema anterior, a menos que seja o único que sobrou.
    const opcoes: [string, T[]][] = urgente ? [maior] : comSobra.length > 1 ? comSobra.filter(([t]) => t !== anterior) : comSobra
    // Sorteio ponderado: tema com mais questões restantes tem mais chance.
    const total = opcoes.reduce((s, [, g]) => s + g.length, 0)
    let alvo = rnd() * total
    let escolhido: [string, T[]] = opcoes[opcoes.length - 1]
    for (const op of opcoes) {
      alvo -= op[1].length
      if (alvo < 0) {
        escolhido = op
        break
      }
    }
    resultado.push(escolhido[1].pop()!)
    anterior = escolhido[0]
  }
  return resultado
}

// ---------- 2) Sacola de posições ----------

export interface Sacola {
  /** Próxima posição (0 = A, 1 = B, …) para uma questão com "n" alternativas. */
  proxima(n: number): number
}

export function criarSacola(rnd: () => number = aleatorio): Sacola {
  const sacolas = new Map<number, number[]>() // uma sacola para cada quantidade de alternativas
  const ultima = new Map<number, number>()
  return {
    proxima(n: number): number {
      if (n <= 1) return 0
      let s = sacolas.get(n)
      if (!s || s.length === 0) {
        s = embaralhar([...Array(n).keys()], rnd)
        // Evita repetir na virada da sacola (ex.: ...C | C...).
        if (s[s.length - 1] === ultima.get(n)) [s[0], s[s.length - 1]] = [s[s.length - 1], s[0]]
        sacolas.set(n, s)
      }
      const p = s.pop()!
      ultima.set(n, p)
      return p
    },
  }
}

/** Sacola compartilhada do estudo diário (vale enquanto o app está aberto). */
export const sacolaDoEstudo = criarSacola()
