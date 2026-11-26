import Link from 'next/link'
import { notFound } from 'next/navigation'
import { guia } from '@/lib/ajuda'
import { VerGuia } from '../../../(app)/ajuda/Guias'

export default async function PreviaTutorial({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const g = guia(slug)
  if (!g) notFound()
  return (
    <>
      <div className="lv-top"><div><h1>{g.titulo}</h1><p><Link href="/previa/ajuda">← Ajuda e tutoriais</Link> · {g.resumo}</p></div></div>
      <VerGuia g={g} previa />
    </>
  )
}
