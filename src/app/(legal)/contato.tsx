// Canal de contato mostrado nos Termos e na Política de Privacidade.
export const EMAIL_CONTATO = process.env.NEXT_PUBLIC_EMAIL_CONTATO?.trim() || 'luvymetrics@gmail.com'
const EMAIL = EMAIL_CONTATO
const WPP = (process.env.NEXT_PUBLIC_WPP_SUPORTE ?? '').replace(/\D/g, '')

export function Contato() {
  if (EMAIL) return <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
  if (WPP) return <a href={`https://wa.me/${WPP.startsWith('55') ? WPP : '55' + WPP}`} target="_blank" rel="noopener noreferrer">nosso WhatsApp de suporte</a>
  return <>os canais de suporte informados no painel</>
}
