'use client'
import { useActionState } from 'react'
import { Enviar, Mensagem } from '@/components/Enviar'
import { aceitarConvite, trocarConta } from './acoes'

export function Aceitar({ token, email }: { token: string; email: string }) {
  const [estado, acao] = useActionState(aceitarConvite, null)
  return (
    <>
      <form action={acao} className="lv-form">
        <input type="hidden" name="token" value={token} />
        <Mensagem estado={estado} />
        <Enviar className="lv-btn grande cheio" enviando="Entrando…">Entrar na equipe</Enviar>
      </form>
      <form action={trocarConta} style={{ marginTop: 14, textAlign: 'center' }}>
        <input type="hidden" name="token" value={token} />
        <p style={{ color: 'var(--dim)', fontSize: 13, marginBottom: 8 }}>Você está usando a conta {email}.</p>
        <button className="lv-btn fant pq" type="submit">Usar outra conta</button>
      </form>
    </>
  )
}
