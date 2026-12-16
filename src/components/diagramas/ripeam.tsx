import { BarcoCima, COR, Diagrama, Seta, Texto } from './pecas'

const rad = (g: number) => (g * Math.PI) / 180
/** Setor de círculo; ângulos em graus a partir da proa (0 = para cima), sentido horário. */
function setor(cx: number, cy: number, r: number, de: number, ate: number) {
  const p = (g: number) => [cx + r * Math.sin(rad(g)), cy - r * Math.cos(rad(g))]
  const [x1, y1] = p(de)
  const [x2, y2] = p(ate)
  const grande = (((ate - de) % 360) + 360) % 360 > 180 ? 1 : 0
  return `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${grande} 1 ${x2},${y2} Z`
}

function Luz({ x, y, cor }: { x: number; y: number; cor: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={8} fill={cor} opacity={0.3} />
      <circle cx={x} cy={y} r={4.5} fill={cor} />
    </g>
  )
}

/** Setores das luzes de navegação + combinações de mastro. */
export function Luzes() {
  const cx = 170
  const cy = 125
  return (
    <Diagrama altura={400} titulo="Luzes de navegação">
      <path d={setor(cx, cy, 100, -112.5, 112.5)} fill="#fde68a" opacity={0.35} stroke="#ca8a04" strokeDasharray="4 3" />
      <path d={setor(cx, cy, 78, 0, 112.5)} fill={COR.verde} opacity={0.5} />
      <path d={setor(cx, cy, 78, -112.5, 0)} fill={COR.encarnado} opacity={0.5} />
      <path d={setor(cx, cy, 78, 112.5, 247.5)} fill="#e2e8f0" opacity={0.9} stroke="#94a3b8" />
      <BarcoCima x={cx} y={cy} escala={0.9} />
      <Texto x={cx} y={17} tam={10} peso={700}>Mastro (branca) — 225° para vante</Texto>
      <Texto x={262} y={88} tam={10} peso={700} cor={COR.verde}>Boreste</Texto>
      <Texto x={262} y={100} tam={9.5} cor={COR.verde}>verde 112,5°</Texto>
      <Texto x={78} y={88} tam={10} peso={700} cor={COR.encarnado}>Bombordo</Texto>
      <Texto x={78} y={100} tam={9.5} cor={COR.encarnado}>encarnada 112,5°</Texto>
      <Texto x={cx} y={176} tam={10} peso={700} cor="#0f172a">Alcançado</Texto>
      <Texto x={cx} y={188} tam={9.5} cor="#0f172a">branca 135° (popa)</Texto>
      <Texto x={cx} y={232} tam={9.5}>112,5° + 112,5° = 225° (mastro) · 225° + 135° = 360°</Texto>
      <Texto x={cx} y={245} tam={9.5}>Exibir do pôr ao nascer do sol e com visibilidade restrita.</Texto>

      {/* painel noturno */}
      <rect x={4} y={258} width={332} height={138} rx={10} fill="#0f172a" />
      {[
        { x: 46, luzes: [COR.branco, COR.branco], t1: 'Reboque', t2: 'até 200 m' },
        { x: 128, luzes: [COR.branco, COR.branco, COR.branco], t1: 'Reboque', t2: '+ de 200 m' },
        { x: 210, luzes: [COR.encarnado, COR.encarnado, COR.encarnado], t1: 'Restrita pelo', t2: 'calado' },
      ].map((c) => (
        <g key={c.x}>
          <line x1={c.x} y1={272} x2={c.x} y2={350} stroke="#475569" strokeWidth={2} />
          {c.luzes.map((cor, i) => (
            <Luz key={i} x={c.x} y={284 + i * 20} cor={cor} />
          ))}
          <Texto x={c.x} y={360} tam={9.5} peso={700} cor="#f8fafc">{c.t1}</Texto>
          <Texto x={c.x} y={373} tam={9.5} cor="#f8fafc">{c.t2}</Texto>
        </g>
      ))}
      <g>
        <line x1={292} y1={272} x2={292} y2={350} stroke="#475569" strokeWidth={2} />
        <line x1={270} y1={300} x2={314} y2={300} stroke="#475569" strokeWidth={2} />
        <Luz x={292} y={284} cor="#22c55e" />
        <Luz x={272} y={306} cor="#22c55e" />
        <Luz x={312} y={306} cor="#22c55e" />
        <Texto x={292} y={360} tam={9.5} peso={700} cor="#f8fafc">3 verdes em</Texto>
        <Texto x={292} y={373} tam={9.5} cor="#f8fafc">triângulo: minas</Texto>
      </g>
      <Texto x={170} y={392} tam={8.5} cor="#cbd5e1">Luzes no mastro, vistas de longe à noite</Texto>
    </Diagrama>
  )
}

/** Marcas diurnas (sempre pretas). */
export function MarcasDiurnas() {
  const P = COR.preto
  const esfera = (x: number, y: number) => <circle cx={x} cy={y} r={8} fill={P} />
  const itens = [
    { x: 40, t1: 'Fundeada', t2: '1 esfera', d: esfera(40, 70) },
    { x: 125, t1: 'Encalhada', t2: '3 esferas', d: <>{esfera(125, 50)}{esfera(125, 70)}{esfera(125, 90)}</> },
    { x: 210, t1: 'Vela + motor', t2: 'cone vértice p/ baixo', d: <path d="M199,58 L221,58 L210,82 Z" fill={P} /> },
    { x: 295, t1: 'Sem governo', t2: '2 esferas', d: <>{esfera(295, 60)}{esfera(295, 80)}</> },
  ]
  return (
    <Diagrama altura={175} titulo="Marcas diurnas">
      <Texto x={170} y={18} tam={10.5} peso={700}>Marcas de dia (balões, cones…) — sempre PRETAS</Texto>
      {itens.map((i) => (
        <g key={i.x}>
          <line x1={i.x} y1={34} x2={i.x} y2={112} stroke="#64748b" strokeWidth={2} />
          {i.d}
          <Texto x={i.x} y={130} tam={10} peso={700}>{i.t1}</Texto>
          <Texto x={i.x} y={143} tam={9}>{i.t2}</Texto>
        </g>
      ))}
      <Texto x={170} y={166} tam={9.5}>Usadas onde melhor possam ser vistas (a vante para vela + motor).</Texto>
    </Diagrama>
  )
}

/** Sinais sonoros. */
export function Apitos() {
  const linhas: { s: string; t: string }[] = [
    { s: '.', t: 'Estou guinando para BORESTE' },
    { s: '..', t: 'Estou guinando para BOMBORDO' },
    { s: '...', t: 'Estou dando máquinas ATRÁS' },
    { s: '--.', t: 'Vou ultrapassar por boreste (canal estreito)' },
    { s: '--..', t: 'Vou ultrapassar por bombordo (canal estreito)' },
    { s: '.....', t: 'Não entendi suas intenções / dúvida (5 ou mais)' },
    { s: '-', t: 'A cada 2 min: motor andando, visib. restrita' },
    { s: '--', t: 'A cada 2 min: parada, visib. restrita' },
  ]
  return (
    <Diagrama altura={60 + linhas.length * 26} titulo="Sinais sonoros">
      <circle cx={18} cy={18} r={4} fill="currentColor" />
      <Texto x={28} y={22} tam={10} ancora="start">curto ≈ 1 s</Texto>
      <rect x={100} y={14} width={30} height={8} rx={4} fill="currentColor" />
      <Texto x={136} y={22} tam={10} ancora="start">longo = 4 a 6 s</Texto>
      <Texto x={14} y={44} tam={9.5} ancora="start">Manobra, advertência e visibilidade restrita (apito, buzina ou sino)</Texto>
      {linhas.map((l, i) => {
        const y = 66 + i * 26
        let x = 14
        const marcas = l.s.split('').map((c, k) => {
          const el =
            c === '.' ? (
              <circle key={k} cx={x + 4} cy={y} r={4} fill={COR.azul} />
            ) : (
              <rect key={k} x={x} y={y - 4} width={22} height={8} rx={4} fill={COR.azul} />
            )
          x += c === '.' ? 12 : 28
          return el
        })
        return (
          <g key={i}>
            {i % 2 === 0 && <rect x={4} y={y - 12} width={332} height={24} rx={5} fill="currentColor" opacity={0.05} />}
            {marcas}
            <Texto x={102} y={y + 4} tam={10} ancora="start">{l.t}</Texto>
          </g>
        )
      })}
    </Diagrama>
  )
}

/** Regras de governo: roda a roda, rumos cruzados e alcançando. */
export function RegrasManobra() {
  return (
    <Diagrama altura={276} titulo="Regras de manobra">
      {/* Roda a roda */}
      <Texto x={57} y={16} tam={10.5} peso={700}>Roda a roda</Texto>
      <BarcoCima x={52} y={150} escala={0.75} />
      <BarcoCima x={62} y={42} angulo={180} escala={0.75} />
      <path d="M52,124 C52,100 68,88 88,62" fill="none" stroke={COR.verde} strokeWidth={2} />
      <Seta x1={84} y1={67} x2={89} y2={60} cor={COR.verde} />
      <path d="M62,68 C62,92 46,104 26,130" fill="none" stroke={COR.verde} strokeWidth={2} />
      <Seta x1={30} y1={125} x2={25} y2={132} cor={COR.verde} />
      <Texto x={57} y={190} tam={9.5}>As DUAS guinam</Texto>
      <Texto x={57} y={202} tam={9.5}>para boreste e</Texto>
      <Texto x={57} y={214} tam={9.5}>passam BB com BB.</Texto>

      {/* Rumos cruzados */}
      <Texto x={170} y={16} tam={10.5} peso={700}>Rumos cruzados</Texto>
      <BarcoCima x={150} y={150} escala={0.75} />
      <BarcoCima x={205} y={80} angulo={-90} escala={0.75} />
      <Seta x1={150} y1={124} x2={150} y2={104} cor="#64748b" tracejada />
      <path d="M150,124 C152,112 172,112 200,118" fill="none" stroke={COR.encarnado} strokeWidth={2} />
      <Seta x1={194} y1={117} x2={202} y2={119} cor={COR.encarnado} />
      <Texto x={124} y={150} tam={9} cor={COR.encarnado} peso={700} ancora="end">manobra</Texto>
      <Texto x={205} y={58} tam={9} cor={COR.verde} peso={700}>preferência</Texto>
      <Texto x={170} y={190} tam={9.5}>Quem vê a outra por</Texto>
      <Texto x={170} y={202} tam={9.5}>BORESTE (luz encarnada)</Texto>
      <Texto x={170} y={214} tam={9.5}>manobra; quem vê a</Texto>
      <Texto x={170} y={226} tam={9.5}>VERDE tem preferência.</Texto>

      {/* Alcançando */}
      <Texto x={283} y={16} tam={10.5} peso={700}>Alcançando</Texto>
      <BarcoCima x={283} y={62} escala={0.75} />
      <BarcoCima x={283} y={158} escala={0.75} />
      <path d="M283,132 C283,110 316,108 316,76 C316,58 300,40 290,30" fill="none" stroke={COR.encarnado} strokeWidth={2} />
      <Seta x1={294} y1={34} x2={289} y2={28} cor={COR.encarnado} />
      <Texto x={283} y={190} tam={9.5}>Quem ALCANÇA</Texto>
      <Texto x={283} y={202} tam={9.5}>(mais rápida, vem por</Texto>
      <Texto x={283} y={214} tam={9.5}>trás) manobra e se</Texto>
      <Texto x={283} y={226} tam={9.5}>mantém afastada.</Texto>

      <line x1={113} y1={24} x2={113} y2={230} stroke="currentColor" opacity={0.15} />
      <line x1={227} y1={24} x2={227} y2={230} stroke="currentColor" opacity={0.15} />
      <Texto x={170} y={250} tam={9.5} peso={700}>Quem tem preferência mantém rumo e velocidade,</Texto>
      <Texto x={170} y={264} tam={9.5} peso={700}>mas também manobra se o choque for iminente.</Texto>
    </Diagrama>
  )
}

/** Bandeiras do Código Internacional de Sinais. */
export function Bandeiras() {
  return (
    <Diagrama altura={160} titulo="Bandeiras Alfa e Oscar">
      {/* Alfa */}
      <line x1={30} y1={20} x2={30} y2={112} stroke="#64748b" strokeWidth={3} />
      <rect x={31} y={24} width={40} height={54} fill="#fff" stroke="#334155" />
      <path d="M71,24 L120,24 L100,51 L120,78 L71,78 Z" fill="#1d4ed8" stroke="#334155" />
      <Texto x={80} y={128} tam={10.5} peso={700}>ALFA</Texto>
      <Texto x={80} y={142} tam={9.5}>mergulhador — afaste-se</Texto>
      {/* Oscar */}
      <line x1={200} y1={20} x2={200} y2={112} stroke="#64748b" strokeWidth={3} />
      <path d="M201,24 L281,24 L201,78 Z" fill={COR.encarnado} />
      <path d="M281,24 L281,78 L201,78 Z" fill={COR.amarelo} />
      <rect x={201} y={24} width={80} height={54} fill="none" stroke="#334155" />
      <Texto x={250} y={128} tam={10.5} peso={700}>OSCAR</Texto>
      <Texto x={250} y={142} tam={9.5}>homem ao mar</Texto>
    </Diagrama>
  )
}
