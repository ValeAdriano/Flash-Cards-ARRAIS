import type { ReactNode } from 'react'
import { Boia, COR, Diagrama, Seta, Texto, BarcoCima } from './pecas'

/** Sinais laterais (sistema B): entrando do mar, encarnado a boreste. */
export function BoiasLaterais() {
  return (
    <Diagrama altura={264} titulo="Sinais laterais no sistema B">
      <rect x={60} y={10} width={220} height={190} rx={10} fill={COR.agua} opacity={0.18} />
      <Texto x={170} y={26} tam={10.5} peso={700}>PORTO / RIO ACIMA</Texto>
      <Texto x={170} y={194} tam={10.5} peso={700}>MAR</Texto>
      <BarcoCima x={170} y={140} escala={0.9} />
      <Seta x1={170} y1={112} x2={170} y2={62} />
      <Texto x={170} y={52} tam={9.5}>entrando</Texto>
      <Boia x={95} y={120} forma="cilindrica" faixas={[COR.verde]} tope="cilindro" corTope={COR.verde} luz="luz verde" />
      <Boia x={245} y={120} forma="conica" faixas={[COR.encarnado]} tope="cone-cima" corTope={COR.encarnado} luz="luz encarnada" />
      <Texto x={95} y={162} tam={10.5} peso={700}>Bombordo</Texto>
      <Texto x={95} y={174} tam={9.5}>verde · cilíndrica</Texto>
      <Texto x={245} y={162} tam={10.5} peso={700}>Boreste</Texto>
      <Texto x={245} y={174} tam={9.5}>encarnada · cônica</Texto>
      <Texto x={170} y={222} tam={10.5} peso={700}>Brasil = sistema B: “vermelho a boreste ao entrar”</Texto>
      <Texto x={170} y={238} tam={9.5}>Saindo do porto, inverta: a verde fica a boreste.</Texto>
      <Texto x={170} y={254} tam={9.5}>Formatos possíveis: cilíndrica, cônica, pilar ou charuto.</Texto>
    </Diagrama>
  )
}

/** Canal preferencial (bifurcação). */
export function CanalPreferencial() {
  return (
    <Diagrama altura={240} titulo="Sinais de canal preferencial">
      <Boia x={90} y={110} forma="cilindrica" faixas={[COR.verde, COR.encarnado, COR.verde]} tope="cilindro" corTope={COR.verde} luz="luz verde" />
      <Boia x={250} y={110} forma="conica" faixas={[COR.encarnado, COR.verde, COR.encarnado]} tope="cone-cima" corTope={COR.encarnado} luz="luz encarnada" />
      <Texto x={90} y={150} tam={10.5} peso={700}>Verde c/ faixa encarnada</Texto>
      <Texto x={90} y={163} tam={9.5}>canal principal a BORESTE</Texto>
      <Texto x={90} y={176} tam={9.5}>(deixe a bóia por bombordo)</Texto>
      <Texto x={250} y={150} tam={10.5} peso={700}>Encarnada c/ faixa verde</Texto>
      <Texto x={250} y={163} tam={9.5}>canal principal a BOMBORDO</Texto>
      <Texto x={250} y={176} tam={9.5}>(deixe a bóia por boreste)</Texto>
      <Texto x={170} y={206} tam={10}>Dica: a cor de FUNDO é a do lado lateral comum;</Texto>
      <Texto x={170} y={220} tam={10}>a faixa mostra para que lado fica o canal preferencial.</Texto>
      <Texto x={170} y={20} tam={10.5} peso={700}>Bifurcação de canal (entrando)</Texto>
    </Diagrama>
  )
}

/** Sinais cardinais em volta de um perigo. */
export function Cardinais() {
  return (
    <Diagrama altura={392} titulo="Sinais cardinais">
      {/* perigo */}
      <circle cx={170} cy={180} r={26} fill="#f59e0b" opacity={0.25} />
      <Texto x={170} y={178} tam={10} peso={700}>PERIGO</Texto>
      <Texto x={170} y={191} tam={9}>(pedra, casco)</Texto>
      <Texto x={170} y={14} tam={9.5}>N</Texto>
      <Boia x={170} y={110} faixas={[COR.preto, COR.amarelo]} tope="cones-cima" luz="Q ou VQ contínua" rotulo="NORTE" sub="preto sobre amarelo" />
      <Boia x={170} y={300} faixas={[COR.amarelo, COR.preto]} tope="cones-baixo" luz="Q(6) + lampejo longo" rotulo="SUL" sub="amarelo sobre preto" />
      <Boia x={285} y={205} faixas={[COR.preto, COR.amarelo, COR.preto]} tope="cones-base" luz="Q(3)" rotulo="LESTE" sub="base com base" />
      <Boia x={55} y={205} faixas={[COR.amarelo, COR.preto, COR.amarelo]} tope="cones-ponta" luz="Q(9)" rotulo="OESTE" sub="ponta com ponta" />
      <Texto x={170} y={364} tam={10} peso={700}>Passe pelo lado do NOME: bóia Norte → passe ao norte.</Texto>
      <Texto x={170} y={380} tam={9.5}>Cones apontam para onde está o preto. Luz sempre branca.</Texto>
    </Diagrama>
  )
}

/** Perigo isolado, águas seguras e especial. */
export function SinaisIsolados() {
  return (
    <Diagrama altura={215} titulo="Perigo isolado, águas seguras e sinal especial">
      <Boia x={60} y={100} faixas={[COR.preto, COR.encarnado, COR.preto]} tope="esferas" luz="branca, Fl(2)" rotulo="PERIGO ISOLADO" sub="preta e encarnada" />
      <Boia x={170} y={100} faixas={[COR.branco, COR.encarnado, COR.branco, COR.encarnado]} verticais tope="esfera" corTope={COR.encarnado} luz="branca (isofásica/longa)" rotulo="ÁGUAS SEGURAS" sub="listras verticais" />
      <Boia x={280} y={100} faixas={[COR.amarelo]} tope="x" corTope={COR.amarelo} luz="amarela" rotulo="ESPECIAL" sub="toda amarela, X" />
      <Texto x={60} y={162} tam={9}>2 esferas pretas</Texto>
      <Texto x={170} y={162} tam={9}>1 esfera encarnada</Texto>
      <Texto x={280} y={162} tam={9}>marca de tope X</Texto>
      <Texto x={170} y={186} tam={10}>De dia: identifique por marca de tope, forma e cor.</Texto>
      <Texto x={170} y={201} tam={10}>À noite: cardinais, perigo isolado e águas seguras = luz BRANCA.</Texto>
    </Diagrama>
  )
}

/** Placas de hidrovia interior. */
export function Hidrovia() {
  const placa = (x: number, simbolo: ReactNode, titulo: string, sub: string, sub2?: string) => (
    <g>
      <rect x={x - 30} y={30} width={60} height={60} rx={4} fill="#fff" stroke="#334155" strokeWidth={1.5} />
      <line x1={x} y1={90} x2={x} y2={112} stroke="#64748b" strokeWidth={3} />
      {simbolo}
      <Texto x={x} y={130} tam={10} peso={700}>{titulo}</Texto>
      <Texto x={x} y={143} tam={9}>{sub}</Texto>
      {sub2 && <Texto x={x} y={155} tam={9}>{sub2}</Texto>}
    </g>
  )
  const traco = { stroke: '#1f2937', strokeWidth: 7, strokeLinecap: 'round' as const, fill: 'none' }
  return (
    <Diagrama altura={165} titulo="Placas de hidrovia interior">
      <Texto x={170} y={18} tam={10.5} peso={700}>Placas na margem (hidrovia interior)</Texto>
      {placa(45, <g stroke={COR.encarnado} strokeWidth={7} strokeLinecap="round"><line x1={30} y1={45} x2={60} y2={75} /><line x1={60} y1={45} x2={30} y2={75} /></g>, 'X', 'trocar de', 'margem')}
      {placa(128, <g {...traco}><line x1={114} y1={44} x2={114} y2={76} /><line x1={142} y1={44} x2={142} y2={76} /><line x1={114} y1={60} x2={142} y2={60} /></g>, 'H', 'seguir pelo', 'meio do canal')}
      {placa(211, <g {...traco}><line x1={197} y1={44} x2={211} y2={60} /><line x1={225} y1={44} x2={211} y2={60} /><line x1={211} y1={60} x2={211} y2={77} /></g>, 'Y', 'bifurcação')}
      {placa(294, <g {...traco}><line x1={294} y1={43} x2={294} y2={77} /><line x1={277} y1={60} x2={311} y2={60} /></g>, '+', 'perigo')}
    </Diagrama>
  )
}

/** Sinalização de pontes. */
export function Ponte() {
  return (
    <Diagrama altura={235} titulo="Sinalização de pontes">
      {/* tabuleiro e pilares */}
      <rect x={10} y={30} width={320} height={16} fill="#94a3b8" />
      {[10, 110, 230, 316].map((x) => (
        <rect key={x} x={x} y={46} width={14} height={90} fill="#94a3b8" />
      ))}
      <rect x={0} y={126} width={340} height={14} fill={COR.agua} opacity={0.5} />
      {/* vão à esquerda: proibido */}
      <rect x={45} y={52} width={36} height={22} fill={COR.encarnado} />
      <rect x={45} y={60} width={36} height={6} fill="#fff" />
      {/* vão principal: losango amarelo + luz rápida branca */}
      <path d="M177,50 L190,64 L177,78 L164,64 Z" fill={COR.amarelo} stroke="#a16207" />
      <circle cx={177} cy={94} r={5} fill="#fff" stroke="#334155" />
      <path d="M168,94 l-6,0 M186,94 l6,0 M177,103 l0,6" stroke="#facc15" strokeWidth={2} />
      {/* triângulo no pilar */}
      <path d="M237,70 L251,70 L244,58 Z" fill={COR.encarnado} />
      <Seta x1={258} y1={110} x2={290} y2={110} cor={COR.encarnado} />
      <Texto x={63} y={160} tam={10} peso={700}>Retângulo vermelho</Texto>
      <Texto x={63} y={172} tam={9}>c/ faixa branca:</Texto>
      <Texto x={63} y={184} tam={9}>tráfego PROIBIDO</Texto>
      <Texto x={177} y={160} tam={10} peso={700}>Losango amarelo</Texto>
      <Texto x={177} y={172} tam={9}>tráfego nos dois sentidos</Texto>
      <Texto x={177} y={184} tam={9}>vão principal: luz rápida branca</Texto>
      <Texto x={287} y={160} tam={10} peso={700}>Triângulo vermelho</Texto>
      <Texto x={287} y={172} tam={9}>no pilar: passe à</Texto>
      <Texto x={287} y={184} tam={9}>DIREITA do pilar</Texto>
      <Texto x={170} y={18} tam={10.5} peso={700}>Ponte vista de quem se aproxima</Texto>
      <Texto x={170} y={214} tam={9.5}>A luz rápida branca fica no centro, sob o vão principal</Texto>
      <Texto x={170} y={227} tam={9.5}>por onde deve passar a navegação.</Texto>
    </Diagrama>
  )
}
