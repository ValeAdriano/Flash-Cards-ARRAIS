import { COR, Diagrama, Texto } from './pecas'

/** Classes de incêndio e extintores. */
export function ClassesIncendio() {
  const linhas = [
    {
      simbolo: <path d="M22,30 L40,30 L31,14 Z" fill={COR.verde} />,
      letra: 'A',
      t1: 'Sólidos: madeira, papel, pano',
      t2: 'Queimam em profundidade, deixam brasa/cinza.',
      ext: 'ÁGUA (resfria) · espuma',
    },
    {
      simbolo: <rect x={23} y={14} width={16} height={16} fill={COR.encarnado} />,
      letra: 'B',
      t1: 'Líquidos inflamáveis: gasolina, óleo',
      t2: 'Queimam na superfície.',
      ext: 'ESPUMA (abafa) · CO2 · pó',
    },
    {
      simbolo: <circle cx={31} cy={22} r={9} fill={COR.azul} />,
      letra: 'C',
      t1: 'Equipamentos elétricos energizados',
      t2: 'Água conduz eletricidade: NUNCA água!',
      ext: 'CO2 · pó químico',
    },
    {
      simbolo: (
        <path d="M31,12 L33.5,19 L41,19 L35,23.5 L37.5,31 L31,26.5 L24.5,31 L27,23.5 L21,19 L28.5,19 Z" fill="#eab308" />
      ),
      letra: 'D',
      t1: 'Metais combustíveis (magnésio…)',
      t2: 'Reagem com água.',
      ext: 'Pó químico especial',
    },
  ]
  return (
    <Diagrama altura={290} titulo="Classes de incêndio">
      {linhas.map((l, i) => (
        <g key={l.letra} transform={`translate(0,${i * 68})`}>
          <rect x={4} y={4} width={332} height={62} rx={8} fill="currentColor" opacity={0.05} />
          {l.simbolo}
          <Texto x={31} y={50} tam={13} peso={800}>{l.letra}</Texto>
          <Texto x={58} y={22} tam={10.5} peso={700} ancora="start">{l.t1}</Texto>
          <Texto x={58} y={37} tam={9.5} ancora="start">{l.t2}</Texto>
          <Texto x={58} y={55} tam={10} peso={700} ancora="start" cor="#b45309">Extintor: {l.ext}</Texto>
        </g>
      ))}
      <Texto x={170} y={286} tam={9.5}>Use o jato sempre na BASE do fogo. Fumaça no painel elétrico → CO2.</Texto>
    </Diagrama>
  )
}

/** Triângulo do fogo. */
export function TrianguloFogo() {
  return (
    <Diagrama altura={260} titulo="Triângulo do fogo">
      <path d="M170,24 L290,184 L50,184 Z" fill="#f97316" opacity={0.15} stroke="#ea580c" strokeWidth={3} strokeLinejoin="round" />
      <path d="M170,96 C150,120 152,140 170,150 C188,140 190,120 170,96 Z" fill="#f97316" />
      <path d="M170,118 C162,130 163,140 170,145 C177,140 178,130 170,118 Z" fill="#facc15" />
      <Texto x={170} y={170} tam={11} peso={800}>FOGO</Texto>
      <Texto x={96} y={96} tam={10.5} peso={700} ancora="end">COMBUSTÍVEL</Texto>
      <Texto x={96} y={109} tam={9.5} ancora="end">o que queima</Texto>
      <Texto x={244} y={96} tam={10.5} peso={700} ancora="start">COMBURENTE</Texto>
      <Texto x={244} y={109} tam={9.5} ancora="start">oxigênio do ar</Texto>
      <Texto x={170} y={202} tam={10.5} peso={700}>CALOR (temperatura de ignição)</Texto>
      <Texto x={170} y={226} tam={9.5}>Tire um lado e o fogo apaga:</Texto>
      <Texto x={170} y={240} tam={9.5}>RESFRIAMENTO (calor) · ABAFAMENTO (oxigênio)</Texto>
      <Texto x={170} y={254} tam={9.5}>ISOLAMENTO (combustível)</Texto>
    </Diagrama>
  )
}

/** Respiração artificial e compressões. */
export function Rcp() {
  return (
    <Diagrama altura={250} titulo="Respiração artificial e massagem cardíaca">
      <Texto x={85} y={16} tam={10.5} peso={700}>1. Abrir as vias aéreas</Texto>
      {/* cabeça inclinada para trás */}
      <path d="M20,120 L120,120" stroke="#94a3b8" strokeWidth={10} strokeLinecap="round" />
      <circle cx={136} cy={104} r={20} fill="#fcd9b6" stroke="#92400e" />
      <path d="M150,96 L160,90" stroke="#92400e" strokeWidth={2} />
      <path d="M118,96 Q110,70 132,64" fill="none" stroke={COR.encarnado} strokeWidth={2} />
      <path d="M132,64 l-8,-2 l3,8 Z" fill={COR.encarnado} />
      <Texto x={85} y={148} tam={9.5}>Retire objetos da boca e</Texto>
      <Texto x={85} y={160} tam={9.5}>incline a cabeça para TRÁS.</Texto>
      <Texto x={85} y={172} tam={9.5}>Sem boca? Sopre pelo nariz.</Texto>

      <Texto x={255} y={16} tam={10.5} peso={700}>2. Compressões</Texto>
      <path d="M200,130 Q255,100 310,130" fill="#fcd9b6" stroke="#92400e" />
      <rect x={244} y={74} width={22} height={34} rx={6} fill="#cbd5e1" stroke="#475569" />
      <path d="M255,60 L255,74" stroke={COR.encarnado} strokeWidth={3} />
      <path d="M249,66 L255,76 L261,66" fill="none" stroke={COR.encarnado} strokeWidth={3} />
      <circle cx={255} cy={114} r={4} fill={COR.encarnado} />
      <Texto x={255} y={148} tam={9.5}>Mãos sobrepostas no</Texto>
      <Texto x={255} y={160} tam={9.5}>centro do peito, braços</Texto>
      <Texto x={255} y={172} tam={9.5}>esticados.</Texto>

      <rect x={6} y={188} width={328} height={56} rx={8} fill="#f59e0b" opacity={0.12} />
      <Texto x={170} y={206} tam={9.5} peso={700}>Apostila: 69 compressões/min e 10 a 15 sopros/min.</Texto>
      <Texto x={170} y={221} tam={9.5}>Diretriz atual: 100 a 120 compressões/min, 30 compressões</Texto>
      <Texto x={170} y={235} tam={9.5}>para 2 ventilações. Se a prova trouxer 100–120, marque essa.</Texto>
    </Diagrama>
  )
}
