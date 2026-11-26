import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { exigirLoja } from '@/lib/sessao'
import { guia } from '@/lib/ajuda'
import { VerGuia } from '../Guias'

export const metadata: Metadata = { title: 'Tutorial' }

export default async function Tutorial({ params }: { params: Promise<{ slug: string }> }) {
  await exigirLoja()
  const { slug } = await params
  const g = guia(slug)
  if (!g) notFound()
  return (
    <>
      <div className="lv-top"><div><h1>{g.titulo}</h1><p><Link href="/ajuda">← Ajuda e tutoriais</Link> · {g.resumo}</p></div></div>
      <VerGuia g={g} />
    </>
  )
}
