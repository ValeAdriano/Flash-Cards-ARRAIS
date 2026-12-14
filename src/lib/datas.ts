export const MINUTO = 60_000
export const HORA = 60 * MINUTO
export const DIA = 24 * HORA

/** Início do "dia de estudo" (como no Anki, o dia vira às 4h por padrão). */
export function inicioDoDia(agora: number, horaVirada: number): number {
  const d = new Date(agora)
  d.setHours(horaVirada, 0, 0, 0)
  if (d.getTime() > agora) d.setDate(d.getDate() - 1)
  return d.getTime()
}

/** Início do dia de estudo daqui a N dias (respeita horário de verão). */
export function inicioDiaMais(agora: number, horaVirada: number, dias: number): number {
  const d = new Date(inicioDoDia(agora, horaVirada))
  d.setDate(d.getDate() + dias)
  return d.getTime()
}

export function fimDoDia(agora: number, horaVirada: number): number {
  return inicioDiaMais(agora, horaVirada, 1)
}

const dois = (n: number) => String(n).padStart(2, '0')

/** "AAAA-MM-DD" do dia de estudo. */
export function chaveDia(agora: number, horaVirada: number): string {
  const d = new Date(inicioDoDia(agora, horaVirada))
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`
}

/** Intervalo curto como o Anki mostra nos botões: "<1 min", "10 min", "3 d", "1,2 mês". */
export function formatarIntervalo(ms: number): string {
  if (ms < MINUTO) return '<1 min'
  if (ms < HORA) return `${Math.round(ms / MINUTO)} min`
  if (ms < DIA) return `${Math.round(ms / HORA)} h`
  const dias = ms / DIA
  if (dias < 30) return `${Math.round(dias)} d`
  if (dias < 365) return `${(dias / 30).toFixed(1).replace('.', ',')} mês`
  return `${(dias / 365).toFixed(1).replace('.', ',')} ano`
}

export function formatarDuracao(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  return h ? `${h}:${dois(m)}:${dois(ss)}` : `${m}:${dois(ss)}`
}

/** Dias inteiros até a data (AAAA-MM-DD). Negativo se já passou. */
export function diasAte(data: string, agora = Date.now()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return null
  const [a, m, d] = data.split('-').map(Number)
  const alvo = new Date(a, m - 1, d).getTime()
  const hoje = new Date(agora)
  hoje.setHours(0, 0, 0, 0)
  return Math.round((alvo - hoje.getTime()) / DIA)
}
