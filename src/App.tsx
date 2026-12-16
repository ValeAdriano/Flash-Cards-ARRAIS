import { useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import { useRota, navegar } from './rotas'
import { useLoja } from './state/loja'
import { Icone } from './components/ui'
import Inicio from './pages/Inicio'
import Estudar from './pages/Estudar'
import Treino from './pages/Treino'
import Prova from './pages/Prova'
import Sessao from './pages/Sessao'
import Questoes from './pages/Questoes'
import Estatisticas from './pages/Estatisticas'
import Ajustes from './pages/Ajustes'
import Resumos from './pages/Resumos'

const ABAS = [
  { rota: '/', rotulo: 'Início', icone: 'inicio' },
  { rota: '/estudar', rotulo: 'Estudar', icone: 'estudar' },
  { rota: '/treino', rotulo: 'Treino', icone: 'treino' },
  { rota: '/estatisticas', rotulo: 'Stats', icone: 'stats' },
  { rota: '/ajustes', rotulo: 'Ajustes', icone: 'ajustes' },
]

export default function App() {
  const rota = useRota()
  const { dados } = useLoja()
  const [caminho, busca] = rota.split('?')
  const params = new URLSearchParams(busca ?? '')

  // Tema claro/escuro.
  useEffect(() => {
    const t = dados.config.tema
    if (t === 'auto') document.documentElement.removeAttribute('data-tema')
    else document.documentElement.setAttribute('data-tema', t)
  }, [dados.config.tema])

  let pagina
  switch (caminho) {
    case '/estudar': pagina = <Estudar />; break
    case '/treino': pagina = <Treino key={rota} params={params} />; break
    case '/prova': pagina = <Prova />; break
    case '/sessao': pagina = <Sessao />; break
    case '/questoes': pagina = <Questoes />; break
    case '/estatisticas': pagina = <Estatisticas />; break
    case '/ajustes': pagina = <Ajustes />; break
    case '/resumos': pagina = <Resumos />; break
    default: pagina = <Inicio />
  }

  // Durante a prova a barra de abas some, para não sair sem querer.
  const emProva = caminho === '/sessao' && dados.sessao?.tipo === 'prova' && !dados.sessao.terminada
  const ativa = (r: string) => (r === '/' ? caminho === '/' : caminho.startsWith(r) || (r === '/treino' && (caminho === '/prova' || caminho === '/sessao')))

  return (
    <div className={`app${emProva ? ' sem-abas' : ''}`}>
      {/* Vercel Web Analytics: conta as visitas por tela (o app navega por "#", então informamos a tela atual). */}
      <Analytics route={caminho} path={caminho} />
      {pagina}
      {!emProva && (
        <nav className="abas" aria-label="Navegação">
          {ABAS.map((a) => (
            <button key={a.rota} className={ativa(a.rota) ? 'ativa' : ''} aria-current={ativa(a.rota) ? 'page' : undefined} onClick={() => navegar(a.rota)}>
              <Icone nome={a.icone} />
              <span>{a.rotulo}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
