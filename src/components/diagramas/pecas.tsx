import { useId, type ReactNode } from 'react'

/** Peças reutilizáveis dos diagramas (bóias, marcas de tope, barcos, textos). */

export const COR = {
  verde: '#16a34a',
  encarnado: '#dc2626',
  amarelo: '#facc15',
  preto: '#111827',
  branco: '#ffffff',
  agua: '#7dd3fc',
  cais: '#94a3b8',
  casco: '#e2e8f0',
  azul: '#1d4ed8',
}

export function Texto({ x, y, children, tam = 11, peso = 400, ancora = 'middle', cor }: {
  x: number; y: number; children: ReactNode; tam?: number; peso?: number; ancora?: 'start' | 'middle' | 'end'; cor?: string
}) {
  return (
    <text x={x} y={y} fontSize={tam} fontWeight={peso} textAnchor={ancora} fill={cor ?? 'currentColor'} fontFamily="inherit">
      {children}
    </text>
  )
}

export function Diagrama({ largura = 340, altura, titulo, children }: { largura?: number; altura: number; titulo: string; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} role="img" aria-label={titulo} className="dg-svg">
      {children}
    </svg>
  )
}

// ---------- Marcas de tope ----------

type Tope = 'cone-cima' | 'cone-baixo' | 'cones-cima' | 'cones-baixo' | 'cones-base' | 'cones-ponta' | 'esfera' | 'esferas' | 'x' | 'cilindro'

export function MarcaTope({ x, y, tipo, cor = COR.preto }: { x: number; y: number; tipo: Tope; cor?: string }) {
  // (x, y) = ponto de baixo da marca de tope
  const up = (cy: number) => `M${x - 8},${cy} L${x + 8},${cy} L${x},${cy - 13} Z`
  const down = (cy: number) => `M${x - 8},${cy - 13} L${x + 8},${cy - 13} L${x},${cy} Z`
  switch (tipo) {
    case 'cone-cima':
      return <path d={up(y)} fill={cor} />
    case 'cone-baixo':
      return <path d={down(y)} fill={cor} />
    case 'cones-cima':
      return <g fill={cor}><path d={up(y)} /><path d={up(y - 15)} /></g>
    case 'cones-baixo':
      return <g fill={cor}><path d={down(y)} /><path d={down(y - 15)} /></g>
    case 'cones-base': // leste: base com base (losango)
      return <g fill={cor}><path d={down(y)} /><path d={up(y - 14)} /></g>
    case 'cones-ponta': // oeste: ponta com ponta (ampulheta)
      return <g fill={cor}><path d={up(y)} /><path d={down(y - 14)} /></g>
    case 'esfera':
      return <circle cx={x} cy={y - 7} r={7} fill={cor} />
    case 'esferas':
      return <g fill={cor}><circle cx={x} cy={y - 6} r={6} /><circle cx={x} cy={y - 19} r={6} /></g>
    case 'x':
      return (
        <g stroke={cor} strokeWidth={4} strokeLinecap="round">
          <line x1={x - 7} y1={y - 14} x2={x + 7} y2={y} />
          <line x1={x + 7} y1={y - 14} x2={x - 7} y2={y} />
        </g>
      )
    case 'cilindro':
      return <rect x={x - 7} y={y - 14} width={14} height={14} fill={cor} />
  }
}

// ---------- Bóia ----------

type Forma = 'pilar' | 'conica' | 'cilindrica' | 'charuto'

/**
 * Bóia com faixas horizontais (de cima para baixo) ou verticais.
 * (x, y) = linha d'água, no centro da bóia.
 */
export function Boia({ x, y, forma = 'pilar', faixas, verticais, tope, corTope, luz, rotulo, sub }: {
  x: number
  y: number
  forma?: Forma
  faixas: string[]
  verticais?: boolean
  tope?: Tope
  corTope?: string
  luz?: string
  rotulo?: string
  sub?: string
}) {
  const id = useId().replace(/:/g, '')
  let corpo: string
  let topo: number
  if (forma === 'conica') {
    corpo = `M${x - 17},${y} L${x + 17},${y} L${x},${y - 46} Z`
    topo = y - 46
  } else if (forma === 'cilindrica') {
    corpo = `M${x - 15},${y} L${x + 15},${y} L${x + 15},${y - 36} L${x - 15},${y - 36} Z`
    topo = y - 36
  } else if (forma === 'charuto') {
    corpo = `M${x - 6},${y} L${x + 6},${y} L${x + 6},${y - 50} Q${x},${y - 58} ${x - 6},${y - 50} Z`
    topo = y - 56
  } else {
    corpo = `M${x - 17},${y} L${x + 17},${y} L${x + 7},${y - 12} L${x + 6},${y - 52} L${x - 6},${y - 52} L${x - 7},${y - 12} Z`
    topo = y - 52
  }
  const altura = y - topo
  const n = faixas.length
  return (
    <g>
      <defs>
        <clipPath id={`c${id}`}>
          <path d={corpo} />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`}>
        {faixas.map((c, i) =>
          verticais ? (
            <rect key={i} x={x - 18 + (36 / n) * i} y={topo - 2} width={36 / n + 0.5} height={altura + 4} fill={c} />
          ) : (
            <rect key={i} x={x - 20} y={topo + (altura / n) * i} width={40} height={altura / n + 0.5} fill={c} />
          ),
        )}
      </g>
      <path d={corpo} fill="none" stroke="#334155" strokeWidth={1} />
      {tope && (
        <>
          <line x1={x} y1={topo} x2={x} y2={topo - 5} stroke="#334155" strokeWidth={1.5} />
          <MarcaTope x={x} y={topo - 4} tipo={tope} cor={corTope} />
        </>
      )}
      <path d={`M${x - 26},${y + 2} q6,-4 13,0 t13,0 t13,0 t13,0`} fill="none" stroke={COR.agua} strokeWidth={2} />
      {luz && (
        <Texto x={x} y={y + 16} tam={9.5}>
          {luz}
        </Texto>
      )}
      {rotulo && (
        <Texto x={x} y={y + (luz ? 29 : 16)} tam={10.5} peso={700}>
          {rotulo}
        </Texto>
      )}
      {sub && (
        <Texto x={x} y={y + (luz ? 41 : 28)} tam={9.5}>
          {sub}
        </Texto>
      )}
    </g>
  )
}

// ---------- Barco visto de cima ----------

/** Barco visto de cima, com a proa apontando para "angulo" graus (0 = para cima). */
export function BarcoCima({ x, y, angulo = 0, escala = 1, cor = COR.casco, contorno = '#334155' }: {
  x: number; y: number; angulo?: number; escala?: number; cor?: string; contorno?: string
}) {
  return (
    <g transform={`translate(${x},${y}) rotate(${angulo}) scale(${escala})`}>
      <path d="M0,-30 C10,-18 12,-6 12,8 L10,26 L-10,26 L-12,8 C-12,-6 -10,-18 0,-30 Z" fill={cor} stroke={contorno} strokeWidth={1.4} />
    </g>
  )
}

export function Seta({ x1, y1, x2, y2, cor = 'currentColor', largura = 1.8, tracejada }: {
  x1: number; y1: number; x2: number; y2: number; cor?: string; largura?: number; tracejada?: boolean
}) {
  const ang = Math.atan2(y2 - y1, x2 - x1)
  const a = 7
  const p1 = `${x2 - a * Math.cos(ang - 0.45)},${y2 - a * Math.sin(ang - 0.45)}`
  const p2 = `${x2 - a * Math.cos(ang + 0.45)},${y2 - a * Math.sin(ang + 0.45)}`
  return (
    <g stroke={cor} fill={cor}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={largura} strokeDasharray={tracejada ? '4 3' : undefined} />
      <path d={`M${x2},${y2} L${p1} L${p2} Z`} stroke="none" />
    </g>
  )
}
