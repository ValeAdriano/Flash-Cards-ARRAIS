import { QUESTOES } from '../data/carregar'
import { TEMAS } from '../data/temas'
import { montarTreino } from '../lib/distribuicao'
import { formatarDuracao } from '../lib/datas'
import { navegar } from '../rotas'
import { useLoja } from '../state/loja'
import { Cabecalho } from '../components/ui'
import { criarSessao } from './Treino'

export default function Prova() {
  const { dados, despachar } = useLoja()
  const { config, historico } = dados
  const provas = historico.filter((h) => h.tipo === 'prova').slice(-5).reverse()

  const comecar = () => {
    if (dados.sessao && !dados.sessao.terminada && !confirm('Existe uma sessão em andamento. Descartar e começar a prova?')) return
    const ids = montarTreino(QUESTOES, dados.cards, {
      quantidade: config.provaQuestoes,
      temas: TEMAS.map((t) => t.id),
      distribuicao: 'proporcional',
      origem: 'todas',
    })
    despachar({ tipo: 'sessao', sessao: criarSessao(ids, 'prova', true, config.provaMinutos * 60_000) })
    navegar('/sessao')
  }

  return (
    <>
      <Cabecalho titulo="Prova real" voltar="/" />
      <main className="pagina">
        <section className="painel destaque">
          <h2>Simulado no formato da Capitania</h2>
          <ul className="regras">
            <li><b>{config.provaQuestoes}</b> questões de múltipla escolha, de todos os temas</li>
            <li><b>{config.provaMinutos} minutos</b> de prova (cronômetro)</li>
            <li>Aprovação com nota <b>{config.provaNotaMinima.toLocaleString('pt-BR', { minimumFractionDigits: 1 })}</b> ou mais (de 0 a 10)</li>
            <li>Sem correção durante a prova: você vê tudo no final, com as explicações</li>
            <li>Pode voltar, pular e marcar dúvidas</li>
            <li>As questões que errar vão para "Revisar erros" e para o estudo diário</li>
          </ul>
          <button className="btn btn-primario btn-grande" onClick={comecar}>
            Começar prova
          </button>
          <p className="sutil">Dá para mudar o nº de questões, o tempo e a nota mínima em Ajustes.</p>
        </section>

        {provas.length > 0 && (
          <section className="painel">
            <h2>Suas últimas provas</h2>
            <ul className="historico">
              {provas.map((p) => (
                <li key={p.em}>
                  <span>{new Date(p.em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
                  <span>{p.acertos}/{p.total} · {formatarDuracao(p.duracaoMs)}</span>
                  <b className={p.aprovado ? 'ok' : 'nok'}>{p.nota.toFixed(1).replace('.', ',')}</b>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  )
}
