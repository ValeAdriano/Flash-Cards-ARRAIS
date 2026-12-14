import { useEffect, useState } from 'react'

/** Roteamento simples por "#": funciona com o botão voltar do celular e não precisa de config na Vercel. */
export function rotaAtual(): string {
  const h = window.location.hash.replace(/^#/, '')
  return h || '/'
}

export function navegar(rota: string) {
  if (rotaAtual() === rota) return
  window.location.hash = rota
}

export function useRota(): string {
  const [rota, setRota] = useState(rotaAtual)
  useEffect(() => {
    const f = () => {
      setRota(rotaAtual())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return rota
}
