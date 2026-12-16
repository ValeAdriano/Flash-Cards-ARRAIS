// ---------- Banco de questões (JSON) ----------

/**
 * Uma alternativa pode ser escrita de três jeitos no JSON:
 * - "texto"                          → sempre igual
 * - ["forma 1", "forma 2", ...]      → o app sorteia uma das formas a cada vez
 * - { "itens": ["a", "b", "c"] }     → o app embaralha os itens e monta "B, c e a"
 *   (opcional: "juntar": "ou" para montar "B, c ou a")
 */
export type TextoAlternativa = string | string[] | { itens: string[]; juntar?: string }

export interface QuestaoJSON {
  id: string
  tema: string
  pergunta: string
  correta: TextoAlternativa
  erradas: TextoAlternativa[]
  /** Por que a resposta certa é a certa. Aparece sempre depois de responder. */
  explicacao: string
  /** Opcional: explicação específica para quem marcou uma alternativa errada (índice em "erradas"). */
  porqueErradas?: Record<string, string>
  fonte?: string
  tags?: string[]
  /** Opcional: id(s) de diagrama mostrados junto da explicação (ver src/data/diagramasIds.ts). */
  diagrama?: string | string[]
}

export type Questao = QuestaoJSON

/** Alternativa já sorteada para exibir. */
export interface AlternativaExibida {
  texto: string
  correta: boolean
  /** -1 para a correta; índice em "erradas" para as erradas. */
  origem: number
}

// ---------- Repetição espaçada ----------

export type Fase = 'novo' | 'aprendendo' | 'revisao' | 'reaprendendo'
export type Nota = 1 | 2 | 3 | 4 // Errei, Difícil, Bom, Fácil

export interface EstadoCard {
  fase: Fase
  /** Quando o card vence (ms desde 1970). */
  vence: number
  /** Intervalo atual, em dias. */
  intervalo: number
  /** Facilidade do Anki (2.5 = 250%). */
  facilidade: number
  /** Etapa atual de aprendizado/reaprendizado. */
  passo: number
  repeticoes: number
  lapsos: number
  acertos: number
  erros: number
  ultimaVez?: number
  ultimoErro?: number
  /** Tempo da última resposta (ms) e se ela foi certa: acerto lento conta como ponto fraco. */
  ultimoMs?: number
  ultimaCerta?: boolean
  suspenso?: boolean
  marcado?: boolean
  /** Posição sorteada na fila de novos. */
  ordem: number
}

export interface RegistroResposta {
  id: string
  em: number
  nota: Nota
  acertou: boolean
  modo: 'estudo' | 'treino' | 'prova'
  ms: number
  faseAntes: Fase
}

// ---------- Configurações ----------

export interface Config {
  novosPorDia: number
  /** Usa a recomendação calculada pela data da prova no lugar de novosPorDia. */
  novosAuto: boolean
  /** Modo reta final: 'auto' liga na véspera e no dia da prova. */
  retaFinal: 'auto' | 'ligado' | 'desligado'
  revisoesPorDia: number
  passosAprendizado: number[] // minutos
  passosReaprendizado: number[] // minutos
  intervaloGraduacao: number // dias
  intervaloFacil: number // dias
  facilidadeInicial: number
  bonusFacil: number
  multiplicadorDificil: number
  multiplicadorLapso: number
  intervaloMaximo: number // dias
  /** Encurta os intervalos conforme a prova se aproxima (máx. = metade dos dias que faltam, mín. 1). */
  ajustarAProva: boolean
  ordemNovos: 'aleatoria' | 'arquivo'
  misturaNovos: 'misturar' | 'depois' | 'antes'
  horaVirada: number
  dataProva: string // AAAA-MM-DD
  tema: 'auto' | 'claro' | 'escuro'
  temasEstudo: string[] // vazio = todos
  provaQuestoes: number
  provaMinutos: number
  provaNotaMinima: number // 0–10
  autoAvancar: boolean
}

// ---------- Sessões de treino e prova ----------

export type Distribuicao = 'proporcional' | 'igual' | 'erros'
export type Origem = 'todas' | 'novas' | 'erradas' | 'marcadas'

export interface ItemSessao {
  id: string
  alternativas: AlternativaExibida[]
  escolhida?: number
  duvida?: boolean
  ms?: number
}

export interface Sessao {
  tipo: 'treino' | 'prova'
  inicio: number
  fim?: number
  limiteMs?: number
  atual: number
  itens: ItemSessao[]
  atualizarSRS: boolean
  terminada: boolean
}

export interface ResultadoProva {
  em: number
  tipo: 'treino' | 'prova'
  total: number
  acertos: number
  nota: number
  aprovado?: boolean
  porTema: Record<string, { total: number; acertos: number }>
  duracaoMs: number
}

// ---------- Estado salvo ----------

export interface Diario {
  dia: string // AAAA-MM-DD do "dia de estudo"
  novos: number
  revisoes: number
}

export interface DadosSalvos {
  versao: number
  cards: Record<string, EstadoCard>
  config: Config
  diario: Diario
  registros: RegistroResposta[]
  historico: ResultadoProva[]
  sessao: Sessao | null
}
