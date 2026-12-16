/**
 * Bancos de questões.
 *
 * Cada arquivo de src/data/questoes/ pertence a um banco:
 *  - "apostila": arquivos cujo nome começa com "apostila" (ex.: apostila.json)
 *  - "site":     os demais (questões do site suportelan.com.br)
 *
 * Só os bancos listados em BANCOS_ATIVOS aparecem no app. Os outros continuam no projeto
 * (e o progresso deles fica salvo): para voltar a mostrar, basta incluí-los na lista.
 *
 *   ['apostila']          → só a apostila (atual)
 *   ['apostila', 'site']  → tudo
 */
export type Banco = 'apostila' | 'site'

export const BANCOS_ATIVOS: Banco[] = ['apostila']

export const NOME_BANCO: Record<Banco, string> = {
  apostila: 'Apostila Arrais Amador e Motonauta',
  site: 'Site suportelan.com.br',
}

export function bancoDoArquivo(arquivo: string): Banco {
  return arquivo.startsWith('apostila') ? 'apostila' : 'site'
}
