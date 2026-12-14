import type { ReactNode } from 'react'
import { temaPorId } from '../data/temas'
import { navegar } from '../rotas'

export function TemaChip({ tema, pequeno }: { tema: string; pequeno?: boolean }) {
  const t = temaPorId(tema)
  return (
    <span className={`chip${pequeno ? ' chip-p' : ''}`} style={{ background: t.cor }}>
      {t.nome}
    </span>
  )
}

export function Cabecalho({ titulo, voltar, direita }: { titulo: string; voltar?: string; direita?: ReactNode }) {
  return (
    <header className="cabecalho">
      {voltar ? (
        <button className="icone-btn" aria-label="Voltar" onClick={() => navegar(voltar)}>
          <Icone nome="voltar" />
        </button>
      ) : (
        <span className="logo" aria-hidden>
          ⚓
        </span>
      )}
      <h1>{titulo}</h1>
      <div className="cabecalho-dir">{direita}</div>
    </header>
  )
}

export function Contadores({ novos, aprendendo, revisar }: { novos: number; aprendendo: number; revisar: number }) {
  return (
    <div className="contadores" aria-label="Cards de hoje">
      <span className="c-novo" title="Novos">{novos}</span>
      <span className="c-aprend" title="Aprendendo">{aprendendo}</span>
      <span className="c-rev" title="Revisar">{revisar}</span>
    </div>
  )
}

export function Barra({ valor, total, cor }: { valor: number; total: number; cor?: string }) {
  const p = total > 0 ? Math.min(100, (valor / total) * 100) : 0
  return (
    <div className="barra" role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={total}>
      <div style={{ width: `${p}%`, background: cor }} />
    </div>
  )
}

export function Segmentado<T extends string>({
  valor,
  opcoes,
  aoMudar,
}: {
  valor: T
  opcoes: { v: T; rotulo: string; dica?: string }[]
  aoMudar: (v: T) => void
}) {
  return (
    <div className="segmentado" role="radiogroup">
      {opcoes.map((o) => (
        <button
          key={o.v}
          role="radio"
          aria-checked={valor === o.v}
          className={valor === o.v ? 'ativo' : ''}
          onClick={() => aoMudar(o.v)}
        >
          <span>{o.rotulo}</span>
          {o.dica && <small>{o.dica}</small>}
        </button>
      ))}
    </div>
  )
}

const PATHS: Record<string, string> = {
  inicio: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  estudar: 'M4 5h11a3 3 0 013 3v12H7a3 3 0 01-3-3zM8 9h6M8 13h6',
  treino: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 12m-5 0a5 5 0 1010 0 5 5 0 10-10 0',
  stats: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  ajustes: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19 12l2-1-1-3-2 .2-1.5-1.5L17 4l-3-1-1 2h-2L10 3 7 4l.5 2.7L6 8.2 4 8l-1 3 2 1v0l-2 1 1 3 2-.2 1.5 1.5L7 20l3 1 1-2h2l1 2 3-1-.5-2.7 1.5-1.5 2 .2 1-3z',
  voltar: 'M15 5l-7 7 7 7',
  desfazer: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  estrela: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3L12 17.5 6.5 20.4l1-6.3L3 9.7l6.2-.9z',
  pausa: 'M8 5v14M16 5v14',
  lista: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  busca: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',
  relogio: 'M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z',
  bandeira: 'M5 21V4h11l-2 4 2 4H5',
  check: 'M5 12l5 5 9-11',
  x: 'M6 6l12 12M18 6L6 18',
}

export function Icone({ nome, cheio }: { nome: keyof typeof PATHS | string; cheio?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill={cheio ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[nome] ?? ''} />
    </svg>
  )
}

export function Vazio({ titulo, texto, children }: { titulo: string; texto?: string; children?: ReactNode }) {
  return (
    <div className="vazio">
      <div className="vazio-icone" aria-hidden>🌊</div>
      <h2>{titulo}</h2>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  )
}
