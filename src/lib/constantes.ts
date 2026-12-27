export const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'] as const

export const CATEGORIAS = [
  'Sutiãs', 'Calcinhas', 'Conjuntos', 'Bodies', 'Camisolas e pijamas', 'Robes', 'Meias', 'Modeladores',
  'Plus size', 'Cuecas', 'Moda praia', 'Moda fitness', 'Fantasias', 'Cosméticos', 'Acessórios', 'Kits e presentes',
] as const

export const FORMAS_PAGAMENTO = [
  { id: 'pix', nome: 'Pix' },
  { id: 'dinheiro', nome: 'Dinheiro' },
  { id: 'debito', nome: 'Débito' },
  { id: 'credito', nome: 'Crédito' },
  { id: 'outro', nome: 'Outro' },
] as const
/** Fiado aparece no menu e na venda. Só ligar depois de rodar supabase/fiado.sql no banco. */
export const FIADO_LIGADO = true
export const nomeForma = (id: string) => (id === 'fiado' ? 'Fiado' : FORMAS_PAGAMENTO.find((f) => f.id === id)?.nome ?? id)
export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number]['id']

// onde a venda aconteceu (o PDV registra balcão, WhatsApp e Instagram; vitrine e histórico entram sozinhos)
export const CANAIS_PDV = [
  { id: 'balcao', nome: 'Loja física' },
  { id: 'whatsapp', nome: 'WhatsApp' },
  { id: 'instagram', nome: 'Instagram' },
] as const
export const NOME_CANAL: Record<string, string> = {
  balcao: 'Loja física', vitrine: 'Vitrine', ia: 'Atendente IA', manual: 'Manual', whatsapp: 'WhatsApp', instagram: 'Instagram', historico: 'Histórico',
}
