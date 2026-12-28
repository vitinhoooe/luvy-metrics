'use server'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { mensagemErro } from '@/lib/sessao'
import { TOKEN } from '@/lib/equipe'
import type { Estado } from '@/components/Enviar'

export async function aceitarConvite(_: Estado, fd: FormData): Promise<Estado> {
  const token = String(fd.get('token') ?? '')
  if (!TOKEN.test(token)) return { erro: 'Este link não vale mais.' }
  const supabase = await createClient()
  const { error } = await supabase.rpc('equipe_aceitar', { p_token: token })
  if (error) return { erro: mensagemErro(error) }
  redirect('/balcao')
}

export async function trocarConta(fd: FormData) {
  const token = String(fd.get('token') ?? '')
  await (await createClient()).auth.signOut()
  redirect(TOKEN.test(token) ? `/convite/${token}` : '/entrar')
}
