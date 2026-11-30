import Link from 'next/link'
import './legal.css'

// Páginas públicas de Termos e Privacidade (LGPD). Contato: NEXT_PUBLIC_EMAIL_CONTATO.
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg">
      <header className="lg-topo">
        <Link href="/" className="lg-marca">LuvyMetrics</Link>
        <nav>
          <Link href="/termos">Termos de Uso</Link>
          <Link href="/privacidade">Privacidade</Link>
        </nav>
      </header>
      <main className="lg-texto">{children}</main>
      <footer className="lg-rodape">© {new Date().getFullYear()} LuvyMetrics · <Link href="/">Voltar ao site</Link></footer>
    </div>
  )
}
