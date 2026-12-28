import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { TOKEN } from '@/lib/equipe'
import { Logotipo } from '@/components/Marca'
import { Aceitar } from './Aceitar'
import '../../app.css'

// o endereço é a chave do convite: não indexar nem mandar para outros sites
export const metadata: Metadata = { title: 'Convite', robots: { index: false, follow: false }, referrer: 'no-referrer' }

export default async function Convite({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await createClient()
  const [{ data: convite }, { data: { user } }] = await Promise.all([
    TOKEN.test(token) ? supabase.rpc('equipe_convite', { p_token: token }) : Promise.resolve({ data: null }),
    supabase.auth.getUser(),
  ])
  const c = convite as { loja: string; nome: string } | null
  return (
    <div className="lv">
      <div className="lv-comecar">
        <div className="lv-card">
          <div style={{ marginBottom: 22 }}><Logotipo tom="escuro" /></div>
          {!c ? (
            <>
              <h1 style={{ fontSize: 26, letterSpacing: '-.03em', marginBottom: 6 }}>Este link não vale mais</h1>
              <p style={{ color: 'var(--dim)', marginBottom: 22 }}>Ele já foi usado ou passou dos 7 dias. Peça um novo para a dona da loja. Se você já criou o acesso, é só entrar.</p>
              <Link href="/entrar" className="lv-btn grande cheio">Entrar</Link>
            </>
          ) : (
            <>
              <h1 style={{ fontSize: 26, letterSpacing: '-.03em', marginBottom: 6 }}>Oi, {c.nome}!</h1>
              <p style={{ color: 'var(--dim)', marginBottom: 22 }}>A <strong>{c.loja}</strong> te chamou para vender pelo LuvyMetrics. Você registra suas vendas e acompanha a sua comissão.</p>
              {user ? <Aceitar token={token} email={user.email ?? ''} /> : (
                <div className="lv-form">
                  <Link href={`/criar-conta?convite=${token}`} className="lv-btn grande cheio">Criar minha senha</Link>
                  <Link href={`/entrar?voltar=/convite/${token}`} className="lv-btn sec grande cheio">Já tenho conta</Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
