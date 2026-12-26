'use client'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

/** O que vai para a impressora. Fica fora da tela e, na hora de imprimir, é a única coisa que sai no papel. */
export function AreaImpressao({ pagina, children }: { pagina: string; children: React.ReactNode }) {
  const [pronto, setPronto] = useState(false)
  useEffect(() => setPronto(true), [])
  if (!pronto) return null
  return createPortal(<div className="lv-imprimir"><style>{`@page{${pagina}}`}</style>{children}</div>, document.body)
}

/** Escolha que fica guardada neste computador (tamanho do papel, por exemplo). */
export function useGuardado(chave: string, inicial: string, validos: readonly string[]) {
  const [valor, setValor] = useState(inicial)
  useEffect(() => {
    try {
      const v = localStorage.getItem(chave)
      if (v && validos.includes(v)) setValor(v)
    } catch { /* navegador sem armazenamento: fica no padrão */ }
    // só na entrada da tela
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return [valor, (v: string) => { setValor(v); try { localStorage.setItem(chave, v) } catch { /* idem */ } }] as const
}
