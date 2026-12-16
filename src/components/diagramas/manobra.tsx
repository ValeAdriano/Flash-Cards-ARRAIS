import { BarcoCima, COR, Diagrama, Seta, Texto } from './pecas'

const CORES_ESPIAS = ['#2563eb', '#16a34a', '#db2777', '#9333ea', '#ea580c', '#0891b2']

/** Espias de amarração ao cais (vista de cima, proa para a direita). */
export function Amarracao() {
  // cais em cima; embarcação atracada por bombordo, proa → direita
  const espias: { de: [number, number]; para: [number, number]; n: number; t: number }[] = [
    { de: [236, 76], para: [318, 38], n: 1, t: 0.5 }, // lançante de proa
    { de: [208, 69], para: [140, 38], n: 2, t: 0.3 }, // espringue de proa
    { de: [222, 71], para: [222, 38], n: 3, t: 0.7 }, // través de proa
    { de: [122, 70], para: [122, 38], n: 4, t: 0.7 }, // través de popa
    { de: [136, 69], para: [204, 38], n: 5, t: 0.3 }, // espringue de popa
    { de: [112, 76], para: [26, 38], n: 6, t: 0.5 }, // lançante de popa
  ]
  const legenda = [
    ['Lançante de proa', 'sai da proa para VANTE — evita cair a ré'],
    ['Espringue de proa', 'sai da proa para RÉ — evita cair AVANTE'],
    ['Través de proa', 'perpendicular ao cais — evita ABRIR do cais'],
    ['Través de popa', 'perpendicular ao cais — evita abrir do cais'],
    ['Espringue de popa', 'sai da popa para VANTE — evita cair a ré'],
    ['Lançante de popa', 'sai da popa para RÉ — evita cair avante'],
  ]
  return (
    <Diagrama altura={268} titulo="Espias de amarração">
      <rect x={6} y={14} width={328} height={24} fill={COR.cais} />
      <Texto x={170} y={30} tam={10} peso={700} cor="#0f172a">CAIS</Texto>
      <rect x={6} y={38} width={328} height={100} fill={COR.agua} opacity={0.18} />
      <BarcoCima x={172} y={98} angulo={90} escala={2.3} />
      <Texto x={272} y={102} tam={10} peso={700}>PROA →</Texto>
      <Texto x={72} y={102} tam={10} peso={700}>← POPA</Texto>
      {espias.map((e) => (
        <g key={e.n}>
          <line x1={e.de[0]} y1={e.de[1]} x2={e.para[0]} y2={e.para[1]} stroke={CORES_ESPIAS[e.n - 1]} strokeWidth={2.4} />
          <circle cx={e.para[0]} cy={e.para[1] - 1} r={3} fill="#334155" />
          <circle cx={e.de[0] + (e.para[0] - e.de[0]) * e.t} cy={e.de[1] + (e.para[1] - e.de[1]) * e.t} r={7} fill={CORES_ESPIAS[e.n - 1]} />
          <Texto x={e.de[0] + (e.para[0] - e.de[0]) * e.t} y={e.de[1] + (e.para[1] - e.de[1]) * e.t + 3.5} tam={9} peso={700} cor="#fff">{e.n}</Texto>
        </g>
      ))}
      {legenda.map(([nome, txt], i) => (
        <g key={nome}>
          <circle cx={14} cy={156 + i * 18} r={7} fill={CORES_ESPIAS[i]} />
          <Texto x={14} y={159.5 + i * 18} tam={9} peso={700} cor="#fff">{i + 1}</Texto>
          <Texto x={26} y={160 + i * 18} tam={10} ancora="start">
            <tspan fontWeight={700}>{nome}</tspan>: {txt}
          </Texto>
        </g>
      ))}
    </Diagrama>
  )
}

/** Fundeio: amarra, âncora e bóia de arinque (vista de lado). */
export function Fundeio() {
  return (
    <Diagrama altura={250} titulo="Fundeio">
      <rect x={0} y={60} width={340} height={130} fill={COR.agua} opacity={0.22} />
      <path d="M0,60 q10,-4 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0" fill="none" stroke={COR.agua} strokeWidth={2} />
      <path d="M0,190 Q170,182 340,192 L340,206 L0,206 Z" fill="#a8a29e" />
      {/* embarcação */}
      <path d="M22,48 L96,48 L88,66 L34,66 Z" fill={COR.casco} stroke="#334155" />
      <rect x={52} y={36} width={22} height={12} fill={COR.casco} stroke="#334155" />
      {/* amarra em catenária */}
      <path d="M88,60 C120,150 170,186 250,187" fill="none" stroke="#475569" strokeWidth={3} strokeDasharray="5 2" />
      {/* âncora */}
      <g transform="translate(258,182)" stroke="#334155" strokeWidth={2.2} fill="none">
        <line x1={0} y1={-12} x2={0} y2={6} />
        <path d="M-9,0 Q0,10 9,0" />
        <line x1={-5} y1={-8} x2={5} y2={-8} />
      </g>
      {/* arinque */}
      <line x1={262} y1={172} x2={276} y2={60} stroke="#ea580c" strokeWidth={1.5} />
      <circle cx={277} cy={56} r={7} fill="#ea580c" />
      {/* profundidade */}
      <Seta x1={150} y1={64} x2={150} y2={182} cor="#0369a1" />
      <Texto x={162} y={124} tam={11} peso={700} ancora="start" cor="#0369a1">P</Texto>
      <Texto x={96} y={140} tam={10} ancora="end">amarra</Texto>
      <Texto x={290} y={46} tam={10} ancora="middle">bóia de arinque</Texto>
      <Texto x={292} y={176} tam={10} ancora="start">âncora</Texto>
      <Texto x={170} y={18} tam={10.5} peso={700}>Amarra largada: no mínimo 3 × a profundidade (P)</Texto>
      <Texto x={170} y={31} tam={9.5}>Quanto mais amarra (5× ou mais com mau tempo), melhor a âncora unha.</Texto>
      <Texto x={170} y={224} tam={9.5}>Arinque: cabo com bóia que marca onde a âncora está no fundo</Texto>
      <Texto x={170} y={237} tam={9.5}>e ajuda a soltá-la se ficar presa. “Garrar” = âncora arrastando.</Texto>
    </Diagrama>
  )
}

/** Partes e medidas da embarcação. */
export function PartesEmbarcacao() {
  return (
    <Diagrama altura={290} titulo="Partes da embarcação">
      <Texto x={170} y={16} tam={10.5} peso={700}>Vista de cima (proa para a direita)</Texto>
      <BarcoCima x={170} y={70} angulo={90} escala={2.3} />
      <Texto x={262} y={74} tam={10} peso={700} ancora="start">PROA</Texto>
      <Texto x={78} y={74} tam={10} peso={700} ancora="end">POPA</Texto>
      <Texto x={170} y={36} tam={10} peso={700} cor={COR.encarnado}>BOMBORDO (esquerdo) · luz encarnada</Texto>
      <Texto x={170} y={112} tam={10} peso={700} cor={COR.verde}>BORESTE (direito) · luz verde</Texto>
      <Seta x1={300} y1={92} x2={334} y2={92} />
      <Texto x={316} y={104} tam={9}>a vante</Texto>
      <Seta x1={40} y1={92} x2={6} y2={92} />
      <Texto x={24} y={104} tam={9}>a ré</Texto>

      <Texto x={170} y={142} tam={10.5} peso={700}>Vista de lado</Texto>
      <rect x={0} y={196} width={340} height={60} fill={COR.agua} opacity={0.22} />
      <path d="M60,160 L290,160 L270,232 L80,232 Z" fill={COR.casco} stroke="#334155" />
      <path d="M66,196 L284,196 L270,232 L80,232 Z" fill="#b45309" opacity={0.35} />
      <line x1={0} y1={196} x2={340} y2={196} stroke="#0369a1" strokeWidth={1.5} strokeDasharray="5 3" />
      <Texto x={4} y={192} tam={9} ancora="start" cor="#0369a1">linha d’água</Texto>
      {/* borda livre */}
      <line x1={300} y1={160} x2={300} y2={196} stroke="#16a34a" strokeWidth={2} />
      <Texto x={306} y={176} tam={9.5} ancora="start" peso={700} cor="#16a34a">borda</Texto>
      <Texto x={306} y={187} tam={9.5} ancora="start" peso={700} cor="#16a34a">livre</Texto>
      {/* calado */}
      <line x1={40} y1={196} x2={40} y2={232} stroke="#dc2626" strokeWidth={2} />
      <line x1={34} y1={232} x2={80} y2={232} stroke="#dc2626" strokeDasharray="3 2" />
      <Texto x={34} y={218} tam={9.5} ancora="end" peso={700} cor="#dc2626">calado</Texto>
      <Texto x={175} y={182} tam={9.5}>obras mortas (acima d’água)</Texto>
      <Texto x={175} y={218} tam={9.5} peso={700}>carena / obras vivas</Texto>
      <Texto x={170} y={268} tam={9.5}>Mais peso → afunda mais: calado AUMENTA e borda livre DIMINUI.</Texto>
      <Texto x={170} y={282} tam={9.5}>Carena = parte do casco abaixo da linha d’água.</Texto>
    </Diagrama>
  )
}

/** Leme e hélices. */
export function Helice() {
  return (
    <Diagrama altura={240} titulo="Efeito do leme e dos hélices">
      <Texto x={85} y={16} tam={10.5} peso={700}>Leme a bombordo</Texto>
      <BarcoCima x={85} y={110} escala={1.9} />
      <line x1={85} y1={160} x2={73} y2={176} stroke="#334155" strokeWidth={4} strokeLinecap="round" />
      <path d="M85,40 Q70,30 55,40" fill="none" stroke={COR.encarnado} strokeWidth={2} />
      <Seta x1={62} y1={35} x2={52} y2={42} cor={COR.encarnado} />
      <Texto x={85} y={196} tam={9.5}>Com seguimento avante, a</Texto>
      <Texto x={85} y={208} tam={9.5}>proa guina para o lado</Texto>
      <Texto x={85} y={220} tam={9.5}>do leme: BOMBORDO.</Texto>

      <Texto x={255} y={16} tam={10.5} peso={700}>Dois hélices opostos</Texto>
      <BarcoCima x={255} y={110} escala={1.9} />
      <Seta x1={238} y1={150} x2={238} y2={186} cor={COR.encarnado} largura={2.2} />
      <Seta x1={272} y1={186} x2={272} y2={150} cor={COR.verde} largura={2.2} />
      <Texto x={232} y={182} tam={8.5} ancora="end" cor={COR.encarnado}>atrás</Texto>
      <Texto x={278} y={182} tam={8.5} ancora="start" cor={COR.verde}>adiante</Texto>
      <path d="M255,40 Q240,30 225,40" fill="none" stroke={COR.encarnado} strokeWidth={2} />
      <Seta x1={232} y1={35} x2={222} y2={42} cor={COR.encarnado} />
      <Texto x={255} y={208} tam={9.5}>A proa gira para o bordo</Texto>
      <Texto x={255} y={220} tam={9.5}>do hélice que dá ATRÁS</Texto>
      <Texto x={255} y={232} tam={9.5}>(aqui, bombordo) — gira no lugar.</Texto>
    </Diagrama>
  )
}

/** Faixas de aproximação da praia (linha base). */
export function LinhaBase() {
  return (
    <Diagrama altura={250} titulo="Linha base e distâncias da praia">
      <rect x={0} y={190} width={340} height={40} fill="#fde68a" />
      <Texto x={170} y={216} tam={10.5} peso={700} cor="#78350f">PRAIA</Texto>
      <rect x={0} y={20} width={340} height={170} fill={COR.agua} opacity={0.22} />
      <path d="M0,186 q10,-6 20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0 t20,0" fill="none" stroke="#fff" strokeWidth={3} />
      <Texto x={336} y={180} tam={9.5} peso={700} ancora="end">LINHA BASE (arrebentação)</Texto>
      <line x1={0} y1={128} x2={340} y2={128} stroke="#16a34a" strokeWidth={2} strokeDasharray="6 4" />
      <line x1={0} y1={64} x2={340} y2={64} stroke="#dc2626" strokeWidth={2} strokeDasharray="6 4" />
      <Texto x={6} y={124} tam={10} peso={700} ancora="start" cor="#16a34a">100 m — vela e remo daqui para fora</Texto>
      <Texto x={6} y={60} tam={10} peso={700} ancora="start" cor="#dc2626">200 m — motor, esqui, parasail daqui para fora</Texto>
      <Texto x={6} y={152} tam={9.5} ancora="start">Faixa dos banhistas</Texto>
      <BarcoCima x={290} y={110} escala={0.75} />
      <Seta x1={290} y1={130} x2={290} y2={170} />
      <Texto x={170} y={36} tam={9.5}>Para fundear perto da praia: aproximação PERPENDICULAR</Texto>
      <Texto x={170} y={48} tam={9.5}>à linha base, a no máximo 3 nós.</Texto>
      <Texto x={170} y={244} tam={9.5}>Linha base: arrebentação das ondas (ou início do espelho d’água).</Texto>
    </Diagrama>
  )
}
