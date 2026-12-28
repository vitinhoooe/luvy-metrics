'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Icone } from '@/components/Icone'
import { Logotipo } from '@/components/Marca'
import { sair } from '../(conta)/acoes'

/** Moldura da vendedora: só Vender e Minhas vendas. */
export function CascaVendedora({ loja, nome, previa, children }: { loja: string; nome: string; previa?: boolean; children: React.ReactNode }) {
  const p = usePathname()
  const itens = [
    { href: previa ? '/previa-balcao' : '/balcao', nome: 'Vender', icone: 'vender' },
    { href: previa ? '/previa-balcao?v=vendas' : '/minhas-vendas', nome: 'Minhas vendas', icone: 'vendas' },
  ]
  const links = itens.map((i) => <Link key={i.nome} href={i.href} className={p.startsWith(i.href) ? 'on' : ''}><Icone nome={i.icone} />{i.nome}</Link>)
  const saida = <form action={sair}><button className="lv-btn sec pq" type="submit" disabled={previa}><Icone nome="sair" />Sair</button></form>
  return (
    <div className="lv">
      <div className="lv-shell">
        <aside className="lv-side">
          <span className="lv-brand"><Logotipo /></span>
          <div className="lv-side-loja"><strong>{loja}</strong>{nome}</div>
          <nav className="lv-nav" aria-label="Principal">{links}</nav>
          <div className="lv-side-fim">{saida}</div>
        </aside>
        <main className="lv-main">
          <div className="lv-mobile-topo"><Logotipo tom="escuro" />{saida}</div>
          {children}
        </main>
      </div>
      <nav className="lv-baixo lv-baixo-2" aria-label="Atalhos">{links}</nav>
    </div>
  )
}
