import Link from 'next/link'
import type { Metadata } from 'next'
import { TOKEN } from '@/lib/equipe'
import { FormCriar } from '../formularios'

export const metadata: Metadata = { title: 'Criar conta' }

export default async function CriarConta({ searchParams }: { searchParams: Promise<{ convite?: string }> }) {
  const { convite: c } = await searchParams
  const convite = typeof c === 'string' && TOKEN.test(c) ? c : undefined
  return (
    <>
      <h1>{convite ? 'Crie o seu acesso' : 'Teste grátis por 7 dias'}</h1>
      <p>{convite ? 'Com ele você registra suas vendas na loja. Você não paga nada.' : 'Tudo do plano Pro liberado. Sem cartão de crédito.'}</p>
      <FormCriar convite={convite} />
      <p className="lv-conta-rodape">Já tem conta? <Link href={convite ? `/entrar?voltar=/convite/${convite}` : '/entrar'}>Entrar</Link></p>
    </>
  )
}
