import { useEffect, useRef } from 'react'
import type { AlternativaExibida, Questao } from '../types'
import { TemaChip } from './ui'
import { Diagramas } from './diagramas'

const LETRAS = 'ABCDEF'

interface Props {
  questao: Questao
  alternativas: AlternativaExibida[]
  escolhida?: number
  /** Mostra certo/errado e a explicação. */
  revelado: boolean
  aoEscolher?: (i: number) => void
  rotulo?: string
  /** Na prova: marca a escolha sem revelar. */
  modoProva?: boolean
  /** Rola até a explicação quando ela aparece (desligado na lista de correção). */
  rolar?: boolean
}

export function CartaoQuestao({ questao, alternativas, escolhida, revelado, aoEscolher, rotulo, modoProva, rolar = true }: Props) {
  const escolha = escolhida !== undefined ? alternativas[escolhida] : undefined
  const certa = alternativas.find((a) => a.correta)
  const acertou = !!escolha?.correta
  const refFeedback = useRef<HTMLDivElement>(null)
  const temDiagrama = !!questao.diagrama
  // Ao responder, rola a tela até a explicação (ela fica abaixo das alternativas).
  useEffect(() => {
    if (revelado && refFeedback.current && !modoProva && rolar) {
      const el = refFeedback.current
      window.setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: temDiagrama ? 'start' : 'center' }), 60)
    }
  }, [revelado, modoProva, rolar, temDiagrama])
  const porQueErrada =
    escolha && !escolha.correta ? questao.porqueErradas?.[String(escolha.origem)] : undefined

  return (
    <article className="cartao">
      <div className="cartao-topo">
        <TemaChip tema={questao.tema} pequeno />
        {rotulo && <span className="cartao-rotulo">{rotulo}</span>}
      </div>
      <h2 className="pergunta">{questao.pergunta}</h2>

      <div className="alternativas" role="radiogroup" aria-label="Alternativas">
        {alternativas.map((a, i) => {
          let classe = 'alt'
          if (revelado) {
            if (a.correta) classe += ' alt-certa'
            else if (i === escolhida) classe += ' alt-errada'
            else classe += ' alt-apagada'
          } else if (i === escolhida) classe += ' alt-escolhida'
          return (
            <button
              key={i}
              className={classe}
              role="radio"
              aria-checked={i === escolhida}
              disabled={revelado || !aoEscolher}
              onClick={() => aoEscolher?.(i)}
            >
              <span className="alt-letra">{revelado && a.correta ? '✓' : revelado && i === escolhida ? '✕' : LETRAS[i]}</span>
              <span className="alt-texto">{a.texto}</span>
            </button>
          )
        })}
      </div>

      {revelado && (
        <div ref={refFeedback} className={`feedback ${escolha ? (acertou ? 'fb-certo' : 'fb-errado') : 'fb-branco'}`} role="status">
          <strong className="fb-titulo">
            {!escolha ? 'Sem resposta' : acertou ? '✓ Você acertou!' : '✕ Você errou'}
          </strong>
          {escolha && !acertou && (
            <p className="fb-linha">
              <span className="fb-rot">Você marcou:</span> {escolha.texto}
            </p>
          )}
          {porQueErrada && <p className="fb-linha">{porQueErrada}</p>}
          {(!acertou || !escolha) && certa && (
            <p className="fb-linha">
              <span className="fb-rot">Resposta certa:</span> <b>{certa.texto}</b>
            </p>
          )}
          <p className="fb-explicacao">
            <span className="fb-rot">Por quê?</span> {questao.explicacao}
          </p>
          {temDiagrama &&
            (rolar ? (
              <Diagramas ids={questao.diagrama} />
            ) : (
              <details className="dg-recolhido">
                <summary>📐 Ver diagrama</summary>
                <Diagramas ids={questao.diagrama} />
              </details>
            ))}
          {questao.fonte && <p className="fb-fonte">Fonte: {questao.fonte}</p>}
        </div>
      )}
      {modoProva && !revelado && escolhida === undefined && <p className="dica-prova">Toque numa alternativa para responder.</p>}
    </article>
  )
}
