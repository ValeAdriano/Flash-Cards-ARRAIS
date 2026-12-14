/**
 * Assuntos da prova. Para criar um tema novo, adicione uma linha aqui
 * e use o mesmo "id" no campo "tema" das questões.
 */
export interface Tema {
  id: string
  nome: string
  cor: string
}

export const TEMAS: Tema[] = [
  { id: 'legislacao', nome: 'Legislação', cor: '#7c3aed' },
  { id: 'ripeam', nome: 'RIPEAM', cor: '#0284c7' },
  { id: 'sinalizacao', nome: 'Sinalização', cor: '#d97706' },
  { id: 'manobra', nome: 'Manobra', cor: '#2563eb' },
  { id: 'embarcacao', nome: 'Embarcação', cor: '#475569' },
  { id: 'navegacao', nome: 'Navegação', cor: '#0891b2' },
  { id: 'incendio', nome: 'Incêndio', cor: '#dc2626' },
  { id: 'primeiros_socorros', nome: 'Primeiros socorros', cor: '#db2777' },
  { id: 'salvatagem', nome: 'Salvatagem', cor: '#ea580c' },
  { id: 'sobrevivencia', nome: 'Sobrevivência', cor: '#0d9488' },
]

const MAPA = new Map(TEMAS.map((t) => [t.id, t]))

export function temaPorId(id: string): Tema {
  return MAPA.get(id) ?? { id, nome: id, cor: '#64748b' }
}
