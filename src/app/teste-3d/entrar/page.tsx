import Link from 'next/link'
import type { Metadata } from 'next'
import { Sora } from 'next/font/google'
import Cena3D from '@/components/Cena3D'
import { Logotipo } from '@/components/Marca'
import { FormEntrar } from '../../(conta)/formularios'
import '../../app.css'
import './login3d.css'

// página de TESTE do login com fundo 3D (não aparece no Google)
const sora = Sora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--mk-sans' })

export const metadata: Metadata = { title: 'Entrar (teste 3D)', robots: { index: false, follow: false } }

export default function Entrar3D() {
  return (
    <div className={`lv l3 ${sora.variable}`}>
      <Cena3D variante="login" />
      <main className="l3-caixa">
        <Link href="/" className="l3-marca" aria-label="LuvyMetrics, início"><Logotipo animar /></Link>
        <h1>Entrar</h1>
        <p className="l3-sub">Estoque, vendas, vitrine e pedidos da sua loja num controle só.</p>
        <FormEntrar />
        <p className="l3-rodape">Ainda não tem conta? <Link href="/criar-conta">Teste grátis por 7 dias</Link></p>
      </main>
    </div>
  )
}
