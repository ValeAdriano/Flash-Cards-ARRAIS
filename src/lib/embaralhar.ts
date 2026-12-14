import type { AlternativaExibida, Questao, TextoAlternativa } from '../types'

/** Número aleatório entre 0 e 1, usando crypto quando disponível. */
export function aleatorio(): number {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    return buf[0] / 2 ** 32
  }
  return Math.random()
}

/** Embaralha uma cópia da lista (Fisher–Yates). */
export function embaralhar<T>(lista: readonly T[], rnd: () => number = aleatorio): T[] {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const maiuscula = (s: string) => (s ? s[0].toLocaleUpperCase('pt-BR') + s.slice(1) : s)

/** Junta itens no estilo "a, b e c". */
export function juntarItens(itens: string[], conectivo = 'e'): string {
  if (itens.length <= 1) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} ${conectivo} ${itens[itens.length - 1]}`
}

/** Transforma a alternativa do JSON no texto que será mostrado. */
export function textoDe(t: TextoAlternativa, rnd: () => number = aleatorio): string {
  if (typeof t === 'string') return t
  if (Array.isArray(t)) return t[Math.floor(rnd() * t.length)]
  return maiuscula(juntarItens(embaralhar(t.itens, rnd), t.juntar ?? 'e'))
}

/** Texto "canônico" (sem sorteio), usado em listas e buscas. */
export function textoFixo(t: TextoAlternativa): string {
  if (typeof t === 'string') return t
  if (Array.isArray(t)) return t[0]
  return maiuscula(juntarItens(t.itens, t.juntar ?? 'e'))
}

/** Sorteia o texto de cada alternativa e embaralha a ordem. */
export function montarAlternativas(q: Questao, rnd: () => number = aleatorio): AlternativaExibida[] {
  const todas: AlternativaExibida[] = [
    { texto: textoDe(q.correta, rnd), correta: true, origem: -1 },
    ...q.erradas.map((e, i) => ({ texto: textoDe(e, rnd), correta: false, origem: i })),
  ]
  return embaralhar(todas, rnd)
}
