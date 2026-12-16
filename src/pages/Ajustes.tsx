import { useRef, useState } from 'react'
import { PROBLEMAS, QUESTOES, TOTAL_POR_BANCO } from '../data/carregar'
import { BANCOS_ATIVOS, NOME_BANCO, type Banco } from '../data/bancos'
import { exportarDados, importarDados } from '../lib/armazenamento'
import { CONFIG_PADRAO, intervaloMaximoEfetivo } from '../lib/srs'
import { recomendarNovos } from '../lib/recomendacao'
import { diarioDeHoje } from '../state/loja'
import { navegar } from '../rotas'
import { useLoja } from '../state/loja'
import type { Config } from '../types'
import { Cabecalho, Segmentado } from '../components/ui'

function CampoNumero({ rotulo, dica, valor, min, max, passo = 1, aoMudar }: {
  rotulo: string; dica?: string; valor: number; min: number; max: number; passo?: number; aoMudar: (n: number) => void
}) {
  return (
    <label className="campo-linha">
      <span>{rotulo}{dica && <small>{dica}</small>}</span>
      <input
        className="campo campo-num"
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => {
          const n = Number(e.target.value)
          if (!Number.isNaN(n)) aoMudar(Math.min(max, Math.max(min, n)))
        }}
      />
    </label>
  )
}

const listaParaTexto = (l: number[]) => l.join(' ')
const textoParaLista = (t: string) => t.split(/[\s,;]+/).map(Number).filter((n) => n > 0 && Number.isFinite(n))

export default function Ajustes() {
  const { dados, despachar, erroSalvar } = useLoja()
  const c = dados.config
  const set = (p: Partial<Config>) => despachar({ tipo: 'config', parcial: p })
  const [passosTxt, setPassosTxt] = useState(listaParaTexto(c.passosAprendizado))
  const [passosReTxt, setPassosReTxt] = useState(listaParaTexto(c.passosReaprendizado))
  const arquivo = useRef<HTMLInputElement>(null)
  const rec = recomendarNovos(QUESTOES, dados.cards, c, diarioDeHoje(dados, Date.now()), Date.now())
  const novosValor = c.novosAuto && rec ? rec.porDia : c.novosPorDia

  const exportar = () => {
    const blob = new Blob([exportarDados(dados)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `arrais-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const importar = async (f: File) => {
    try {
      const novo = importarDados(await f.text())
      if (confirm('Substituir todo o progresso atual pelo backup?')) {
        despachar({ tipo: 'substituir', dados: novo })
        alert('Backup importado.')
      }
    } catch (e) {
      alert(`Não foi possível importar: ${(e as Error).message}`)
    }
  }

  return (
    <>
      <Cabecalho titulo="Ajustes" />
      <main className="pagina">
        {erroSalvar && (
          <div className="aviso aviso-erro">
            Não foi possível salvar no aparelho (armazenamento cheio ou navegação privada). Exporte um backup.
          </div>
        )}

        <section className="painel">
          <h2>Prova</h2>
          <label className="campo-linha">
            <span>Data da prova<small>Mostra a contagem regressiva no início.</small></span>
            <input className="campo" type="date" value={c.dataProva} onChange={(e) => set({ dataProva: e.target.value })} />
          </label>
          <label className="interruptor">
            <input type="checkbox" checked={c.ajustarAProva} onChange={(e) => set({ ajustarAProva: e.target.checked })} />
            <span>
              Ajustar os intervalos à data da prova
              <small>
                Nenhum card fica mais que metade dos dias até a prova sem voltar (mínimo 1 dia), então tudo é revisto antes dela.
                {c.ajustarAProva && c.dataProva && (
                  <> Hoje: cada card volta em no máximo <b>{intervaloMaximoEfetivo(c, Date.now())} dia(s)</b>.</>
                )}
              </small>
            </span>
          </label>
          <label className="campo-linha">
            <span>
              Modo reta final
              <small>Mistura revisões vencidas com as questões que você mais erra e menos viu, sem limite de novos. No automático, liga na véspera e no dia da prova.</small>
            </span>
            <Segmentado
              valor={c.retaFinal}
              aoMudar={(v) => set({ retaFinal: v })}
              opcoes={[{ v: 'auto', rotulo: 'Automático' }, { v: 'ligado', rotulo: 'Ligado' }, { v: 'desligado', rotulo: 'Desligado' }]}
            />
          </label>
          <CampoNumero rotulo="Questões da prova real" valor={c.provaQuestoes} min={5} max={200} aoMudar={(n) => set({ provaQuestoes: n })} />
          <CampoNumero rotulo="Tempo (minutos)" valor={c.provaMinutos} min={5} max={600} aoMudar={(n) => set({ provaMinutos: n })} />
          <CampoNumero rotulo="Nota mínima (0–10)" valor={c.provaNotaMinima} min={0} max={10} passo={0.5} aoMudar={(n) => set({ provaNotaMinima: n })} />
        </section>

        <section className="painel">
          <h2>Estudo diário</h2>
          <CampoNumero
            rotulo="Novos por dia"
            dica={
              rec
                ? c.novosAuto
                  ? `Automático: ${rec.porDia}/dia para ver as ${rec.faltam} que faltam em ${rec.dias} ${rec.dias === 1 ? 'dia' : 'dias'}. Digite outro número se quiser.`
                  : `Você escolheu este número. Recomendado: ${rec.porDia}/dia (${rec.faltam} faltando, ${rec.dias} ${rec.dias === 1 ? 'dia' : 'dias'}).`
                : 'Defina a data da prova para receber uma recomendação.'
            }
            valor={novosValor}
            min={0}
            max={9999}
            aoMudar={(n) => set({ novosPorDia: n, novosAuto: false })}
          />
          {rec && !c.novosAuto && (
            <button className="btn btn-p" onClick={() => set({ novosAuto: true })}>
              Usar a recomendação ({rec.porDia}/dia)
            </button>
          )}
          <CampoNumero rotulo="Máximo de revisões por dia" valor={c.revisoesPorDia} min={0} max={9999} aoMudar={(n) => set({ revisoesPorDia: n })} />
          <label className="campo-linha">
            <span>Ordem dos novos</span>
            <Segmentado valor={c.ordemNovos} aoMudar={(v) => set({ ordemNovos: v })} opcoes={[{ v: 'aleatoria', rotulo: 'Aleatória' }, { v: 'arquivo', rotulo: 'Do arquivo' }]} />
          </label>
          <label className="campo-linha">
            <span>Novos e revisões</span>
            <Segmentado
              valor={c.misturaNovos}
              aoMudar={(v) => set({ misturaNovos: v })}
              opcoes={[{ v: 'misturar', rotulo: 'Misturar' }, { v: 'antes', rotulo: 'Novos antes' }, { v: 'depois', rotulo: 'Novos depois' }]}
            />
          </label>
          <button className="btn btn-p" onClick={() => { despachar({ tipo: 'reembaralharNovos' }); alert('Ordem dos cards novos sorteada de novo.') }}>
            Reembaralhar cards novos
          </button>
        </section>

        <details className="painel">
          <summary><h2>Avançado (como no Anki)</h2></summary>
          <label className="campo-linha">
            <span>Etapas de aprendizado (min)<small>Separadas por espaço. Padrão: 1 10</small></span>
            <input className="campo" value={passosTxt} onChange={(e) => setPassosTxt(e.target.value)} onBlur={() => set({ passosAprendizado: textoParaLista(passosTxt) })} />
          </label>
          <label className="campo-linha">
            <span>Etapas de reaprendizado (min)<small>Padrão: 10</small></span>
            <input className="campo" value={passosReTxt} onChange={(e) => setPassosReTxt(e.target.value)} onBlur={() => set({ passosReaprendizado: textoParaLista(passosReTxt) })} />
          </label>
          <CampoNumero rotulo="Intervalo de graduação (dias)" valor={c.intervaloGraduacao} min={1} max={365} aoMudar={(n) => set({ intervaloGraduacao: n })} />
          <CampoNumero rotulo="Intervalo fácil (dias)" valor={c.intervaloFacil} min={1} max={365} aoMudar={(n) => set({ intervaloFacil: n })} />
          <CampoNumero rotulo="Facilidade inicial (%)" valor={Math.round(c.facilidadeInicial * 100)} min={130} max={500} passo={10} aoMudar={(n) => set({ facilidadeInicial: n / 100 })} />
          <CampoNumero rotulo="Bônus fácil (%)" valor={Math.round(c.bonusFacil * 100)} min={100} max={300} passo={5} aoMudar={(n) => set({ bonusFacil: n / 100 })} />
          <CampoNumero rotulo="Intervalo difícil (%)" valor={Math.round(c.multiplicadorDificil * 100)} min={100} max={200} passo={5} aoMudar={(n) => set({ multiplicadorDificil: n / 100 })} />
          <CampoNumero rotulo="Novo intervalo após lapso (%)" valor={Math.round(c.multiplicadorLapso * 100)} min={0} max={100} passo={5} aoMudar={(n) => set({ multiplicadorLapso: n / 100 })} />
          <CampoNumero rotulo="Intervalo máximo (dias)" dica="Perto da prova, 2–3 dias faz tudo voltar antes dela." valor={c.intervaloMaximo} min={1} max={36500} aoMudar={(n) => set({ intervaloMaximo: n })} />
          <CampoNumero rotulo="Hora em que o dia vira" valor={c.horaVirada} min={0} max={23} aoMudar={(n) => set({ horaVirada: n })} />
          <button
            className="btn btn-p"
            onClick={() => {
              const { dataProva, tema, temasEstudo } = c
              despachar({ tipo: 'config', parcial: { ...CONFIG_PADRAO, dataProva, tema, temasEstudo } })
              setPassosTxt(listaParaTexto(CONFIG_PADRAO.passosAprendizado))
              setPassosReTxt(listaParaTexto(CONFIG_PADRAO.passosReaprendizado))
            }}
          >
            Restaurar padrões
          </button>
        </details>

        <section className="painel">
          <h2>Aparência</h2>
          <Segmentado valor={c.tema} aoMudar={(v) => set({ tema: v })} opcoes={[{ v: 'auto', rotulo: 'Automático' }, { v: 'claro', rotulo: 'Claro' }, { v: 'escuro', rotulo: 'Escuro' }]} />
        </section>

        <section className="painel">
          <h2>Seus dados</h2>
          <p className="sutil">O progresso fica salvo só neste aparelho e navegador. Faça backup para levar a outro aparelho.</p>
          <div className="acoes-linha">
            <button className="btn btn-p" onClick={exportar}>Exportar backup</button>
            <button className="btn btn-p" onClick={() => arquivo.current?.click()}>Importar backup</button>
            <input ref={arquivo} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && importar(e.target.files[0])} />
            <button
              className="btn btn-p btn-perigo"
              onClick={() => confirm('Apagar TODO o progresso? Isso não pode ser desfeito.') && despachar({ tipo: 'apagarTudo' })}
            >
              Apagar progresso
            </button>
          </div>
        </section>

        <section className="painel">
          <h2>Banco de questões</h2>
          <p>{QUESTOES.length} questões em uso.</p>
          <ul className="regras">
            {(Object.keys(TOTAL_POR_BANCO) as Banco[]).map((b) => (
              <li key={b}>
                {NOME_BANCO[b]}: <b>{TOTAL_POR_BANCO[b]}</b> questões · {BANCOS_ATIVOS.includes(b) ? 'em uso' : 'oculto (progresso guardado)'}
              </li>
            ))}
          </ul>
          <p className="sutil">Para mostrar ou ocultar um banco, edite a lista em <code>src/data/bancos.ts</code>.</p>
          <button className="btn btn-p" onClick={() => navegar('/questoes')}>Ver todas as questões</button>
          {PROBLEMAS.length > 0 && (
            <div className="aviso aviso-erro">
              <b>{PROBLEMAS.length} questão(ões) ignoradas por erro no JSON:</b>
              <ul>
                {PROBLEMAS.map((p, i) => <li key={i}><code>{p.arquivo}</code> › <code>{p.id}</code>: {p.erro}</li>)}
              </ul>
            </div>
          )}
          <p className="sutil">
            Para adicionar perguntas, crie ou edite um arquivo em <code>src/data/questoes/</code> e publique de novo. Veja o README do projeto.
          </p>
        </section>

        <section className="painel">
          <h2>Atalhos no computador</h2>
          <ul className="regras">
            <li><kbd>1</kbd>–<kbd>5</kbd> escolhem a alternativa</li>
            <li><kbd>1</kbd> Errei · <kbd>2</kbd> Difícil · <kbd>3</kbd>/<kbd>Espaço</kbd> Bom · <kbd>4</kbd> Fácil</li>
            <li><kbd>Ctrl</kbd>+<kbd>Z</kbd> desfaz a última resposta</li>
          </ul>
        </section>
      </main>
    </>
  )
}
