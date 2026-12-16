import type { ComponentType } from 'react'
import { Amarracao, Fundeio, Helice, LinhaBase, PartesEmbarcacao } from './manobra'
import { Apitos, Bandeiras, Luzes, MarcasDiurnas, RegrasManobra } from './ripeam'
import { BoiasLaterais, CanalPreferencial, Cardinais, Hidrovia, Ponte, SinaisIsolados } from './sinalizacao'
import { ClassesIncendio, Rcp, TrianguloFogo } from './incendio'

export interface DiagramaInfo {
  titulo: string
  Componente: ComponentType
}

/** Catálogo de diagramas. A chave é o valor usado no campo "diagrama" do JSON. */
export const DIAGRAMAS: Record<string, DiagramaInfo> = {
  'boias-laterais': { titulo: 'Sinais laterais (sistema B)', Componente: BoiasLaterais },
  'canal-preferencial': { titulo: 'Canal preferencial', Componente: CanalPreferencial },
  cardinais: { titulo: 'Sinais cardinais', Componente: Cardinais },
  'sinais-isolados': { titulo: 'Perigo isolado, águas seguras e especial', Componente: SinaisIsolados },
  hidrovia: { titulo: 'Placas de hidrovia', Componente: Hidrovia },
  ponte: { titulo: 'Sinalização de pontes', Componente: Ponte },
  amarracao: { titulo: 'Espias de amarração', Componente: Amarracao },
  fundeio: { titulo: 'Fundeio', Componente: Fundeio },
  'partes-embarcacao': { titulo: 'Partes da embarcação', Componente: PartesEmbarcacao },
  helice: { titulo: 'Leme e hélices', Componente: Helice },
  'linha-base': { titulo: 'Linha base e distâncias', Componente: LinhaBase },
  luzes: { titulo: 'Luzes de navegação', Componente: Luzes },
  'marcas-diurnas': { titulo: 'Marcas diurnas', Componente: MarcasDiurnas },
  apitos: { titulo: 'Sinais sonoros', Componente: Apitos },
  'regras-manobra': { titulo: 'Regras de manobra', Componente: RegrasManobra },
  bandeiras: { titulo: 'Bandeiras Alfa e Oscar', Componente: Bandeiras },
  'incendio-classes': { titulo: 'Classes de incêndio e extintores', Componente: ClassesIncendio },
  'triangulo-fogo': { titulo: 'Triângulo do fogo', Componente: TrianguloFogo },
  rcp: { titulo: 'Respiração e compressões', Componente: Rcp },
}


/** Renderiza um ou mais diagramas por id (ids desconhecidos são ignorados). */
export function Diagramas({ ids }: { ids?: string | string[] }) {
  const lista = (Array.isArray(ids) ? ids : ids ? [ids] : []).filter((id) => DIAGRAMAS[id])
  if (!lista.length) return null
  return (
    <div className="diagramas">
      {lista.map((id) => {
        const { titulo, Componente } = DIAGRAMAS[id]
        return (
          <figure key={id} className="dg">
            <figcaption className="dg-titulo">📐 {titulo}</figcaption>
            <Componente />
          </figure>
        )
      })}
    </div>
  )
}
