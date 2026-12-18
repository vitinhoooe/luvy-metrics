import 'server-only'
import { createServiceClient } from '@/lib/supabase/service'

/** Cookie que guarda de qual e-mail de prospecção a pessoa veio (30 dias). */
export const COOKIE_REF = 'luvy_ref'
/** Cookie do link de parceiro (distribuidora que indica revendedoras), 90 dias. O 1º parceiro fica. */
export const COOKIE_PARCEIRO = 'luvy_parceiro'
/** Código do parceiro: letras minúsculas, números e hífen. No banco vira "p-<codigo>". */
export const parceiroValido = (c: string | undefined | null): c is string => !!c && /^[a-z0-9-]{2,30}$/.test(c)
export const codigoValido = (c: string | undefined | null): c is string => !!c && /^[a-z0-9-]{2,40}$/.test(c)

/** Registra um evento da prospecção. Nunca derruba a página: se falhar, só avisa no log. */
export async function registrarEvento(codigo: string, tipo: 'clique' | 'cadastro', lojaId?: string) {
  try {
    const { error } = await createServiceClient().from('prospeccao_eventos').insert({ codigo, tipo, loja_id: lojaId ?? null })
    if (error) console.error('prospeccao:', error.message)
  } catch (e) {
    console.error('prospeccao:', e)
  }
}
