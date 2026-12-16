'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Logotipo } from '@/components/Marca'
import Cena3D from '@/components/Cena3D'
import { LadoConta } from './LadoConta'

// /entrar: cartão de vidro no meio do painel 3D. As outras telas de conta seguem como estavam.
export function CascaConta({ children, fonte }: { children: React.ReactNode; fonte: string }) {
  const p = usePathname()
  if (p === '/entrar') {
    return (
      <div className={`lv l3 ${fonte}`}>
        <Cena3D variante="login" />
        <main className="l3-caixa">
          <Link href="/" className="l3-marca" aria-label="LuvyMetrics, início"><Logotipo animar /></Link>
          {children}
          <p className="l3-pe">Ao continuar, você confirma ter 18 anos ou mais.</p>
        </main>
      </div>
    )
  }
  return (
    <div className="lv">
      <div className="lv-conta v2">
        <main className="lv-conta-form">
          <Link href="/" className="lv-brand lv-conta-marca" aria-label="LuvyMetrics, início"><Logotipo tom="escuro" animar /></Link>
          <div className="lv-conta-caixa">{children}</div>
          <p className="lv-conta-pe">Ao continuar, você confirma ter 18 anos ou mais. · <Link href="/">luvymetrics.com.br</Link></p>
        </main>
        <LadoConta />
      </div>
    </div>
  )
}
