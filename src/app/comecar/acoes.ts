'use server'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { COOKIE_PARCEIRO, COOKIE_REF, codigoValido, parceiroValido, registrarEvento } from '@/lib/prospeccao'
import { contexto, mensagemErro, vendedoraAtual } from '@/lib/sessao'
import { slugify } from '@/lib/formato'
import { UFS } from '@/lib/constantes'
import { COOKIE_RAMO, LISTA_RAMOS, RAMOS, lerRamo } from '@/lib/ramos'
import type { Estado } from '@/components/Enviar'

// a pessoa pode marcar uma categoria e trocar de ramo depois: vale a de qualquer ramo
const TODAS = new Set(LISTA_RAMOS.flatMap((r) => RAMOS[r].categorias))

export async function criarLoja(_: Estado, fd: FormData): Promise<Estado> {
  const { supabase, user, loja } = await contexto()
  if (!user) redirect('/entrar')
  if (loja) redirect('/painel')
  if (await vendedoraAtual()) redirect('/balcao')

  const nome = String(fd.get('nome') ?? '').trim()
  const cidade = String(fd.get('cidade') ?? '').trim()
  const uf = String(fd.get('uf') ?? '').toUpperCase()
  const whatsapp = String(fd.get('whatsapp') ?? '').replace(/\D/g, '') || null
  const ramo = lerRamo(fd.get('ramo'))
  const categorias = fd.getAll('categorias').map(String).filter((c) => TODAS.has(c))

  if (nome.length < 2) return { erro: 'Informe o nome da loja.' }
  if (cidade.length < 2) return { erro: 'Informe a cidade.' }
  if (!(UFS as readonly string[]).includes(uf)) return { erro: 'Escolha o estado.' }
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 13)) return { erro: 'WhatsApp inválido. Use DDD + número.' }

  let base = slugify(nome)
  if (base.length < 3) base = `loja-${base || 'nova'}`
  // tenta o endereço; se já existir, acrescenta um número
  for (let i = 0; i < 6; i++) {
    const slug = i === 0 ? base : `${base.slice(0, 36)}-${Math.floor(100 + Math.random() * 900)}`
    const { data, error } = await supabase.from('lojas').insert({ dono: user.id, nome, slug, cidade, uf, ramo, categorias, whatsapp }).select('id').single()
    if (!error) {
      // veio de um link da prospecção? avisa o CRM que essa loja começou o teste
      const jar = await cookies()
      jar.delete(COOKIE_RAMO)
      const ref = jar.get(COOKIE_REF)?.value
      if (codigoValido(ref)) await registrarEvento(ref, 'cadastro', data.id)
      // veio pelo link de um parceiro? a loja fica marcada com ele (é a base da comissão)
      const meta = user.user_metadata as { parceiro?: unknown } | undefined
      const parceiro = jar.get(COOKIE_PARCEIRO)?.value ?? (typeof meta?.parceiro === 'string' ? meta.parceiro : null)
      if (parceiroValido(parceiro)) await registrarEvento(`p-${parceiro}`, 'cadastro', data.id)
      redirect('/painel?bemvinda=1')
    }
    if (!error.message.includes('lojas_slug_key')) return { erro: mensagemErro(error) }
  }
  return { erro: 'Não conseguimos criar o endereço da loja. Tente outro nome.' }
}
