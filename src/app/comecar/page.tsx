import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { COOKIE_RAMO, lerRamo } from '@/lib/ramos'
import { contexto, vendedoraAtual } from '@/lib/sessao'
import { TOKEN } from '@/lib/equipe'
import { FormComecar } from './FormComecar'
import '../app.css'
import { Logotipo } from '@/components/Marca'

export const metadata: Metadata = { title: 'Sua loja' }

export default async function Comecar() {
  const { supabase, user, loja } = await contexto()
  if (!user) redirect('/entrar')
  if (loja) redirect('/painel')
  if (await vendedoraAtual()) redirect('/balcao')
  // criou a conta por um convite de equipe e confirmou o e-mail (talvez em outro aparelho): volta para o convite
  const convite = (user.user_metadata as { convite?: unknown } | undefined)?.convite
  if (typeof convite === 'string' && TOKEN.test(convite) && (await supabase.rpc('equipe_convite', { p_token: convite })).data) redirect(`/convite/${convite}`)
  return (
    <div className="lv">
      <div className="lv-comecar">
        <div className="lv-card">
          <div style={{ marginBottom: 22 }}><Logotipo tom="escuro" animar /></div>
          <h1 style={{ fontSize: 26, letterSpacing: '-.03em', marginBottom: 6 }}>Conte sobre sua loja</h1>
          <p style={{ color: 'var(--dim)', marginBottom: 22 }}>Com isso já montamos seu painel. Dá para mudar tudo depois.</p>
          <FormComecar ramo={lerRamo((await cookies()).get(COOKIE_RAMO)?.value)} />
        </div>
      </div>
    </div>
  )
}
