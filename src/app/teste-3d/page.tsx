import type { Metadata } from 'next'
import { Sora, JetBrains_Mono } from 'next/font/google'
import LandingMosaik from '../_landing/LandingMosaik'

// página de TESTE do topo com fundo 3D (não aparece no Google)
const sora = Sora({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--mk-sans' })
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--mk-mono' })

export const metadata: Metadata = { title: 'Teste 3D — LuvyMetrics', robots: { index: false, follow: false } }

export default function Teste3D() {
  return <div className={`${sora.variable} ${mono.variable}`}><LandingMosaik fundo3d /></div>
}
