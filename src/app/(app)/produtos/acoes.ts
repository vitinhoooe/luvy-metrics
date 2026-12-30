'use server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { exigirEdicao, mensagemErro } from '@/lib/sessao'
import { paraNumero } from '@/lib/formato'
import { LIMITE_PRODUTOS } from '@/lib/planos'
import { limparPalavras } from '@/lib/busca'
import { MAX_VARIACOES, combinar, contarProdutos, lerLista, limparCor, limparTamanho, nomeVariacao } from '@/lib/variacoes'
import { dataCurta, lerData } from '@/lib/validade'
import type { Estado } from '@/components/Enviar'

const texto = (fd: FormData, k: string, max = 160) => {
  const v = String(fd.get(k) ?? '').trim().slice(0, max)
  return v || null
}

export async function salvarProduto(_: Estado, fd: FormData): Promise<Estado> {
  let novoId: string | null = null
  try {
    const { supabase, loja, assinatura } = await exigirEdicao('catalogo')
    const id = texto(fd, 'id', 40)
    const nome = texto(fd, 'nome')
    if (!nome) return { erro: 'Informe o nome do produto.' }

    const custo = paraNumero(fd.get('custo')) ?? 0
    const preco = paraNumero(fd.get('preco')) ?? 0
    const estoque_minimo = Math.max(0, Math.round(paraNumero(fd.get('estoque_minimo')) ?? 2))
    if (custo < 0 || preco < 0) return { erro: 'Custo e preço não podem ser negativos.' }

    const dados = {
      nome,
      categoria: texto(fd, 'categoria', 60),
      codigo_barras: texto(fd, 'codigo_barras', 40),
      sku: texto(fd, 'sku', 40),
      fornecedor: texto(fd, 'fornecedor', 80),
      custo,
      preco,
      estoque_minimo,
      na_vitrine: fd.get('na_vitrine') === 'on',
      destaque: fd.get('destaque') === 'on',
      descricao: String(fd.get('descricao') ?? '').trim().slice(0, 1000) || null,
      palavras: limparPalavras(String(fd.get('palavras') ?? '')),
      atualizado_em: new Date().toISOString(),
    }

    if (id) {
      const { data: atual } = await supabase.from('produtos').select('grupo, grupo_nome').eq('id', id).eq('loja_id', loja.id).maybeSingle()
      if (!atual) return { erro: 'Produto não encontrado.' }
      if (atual.grupo) return await salvarVariacao(supabase, loja.id, id, atual.grupo, atual.grupo_nome, dados, fd)
      let { error } = await supabase.from('produtos').update(dados).eq('id', id).eq('loja_id', loja.id)
      // preço novo menor que a promoção da vitrine: a promoção deixa de fazer sentido
      if (error?.message.includes('produtos_promo_chk')) {
        ;({ error } = await supabase.from('produtos').update({ ...dados, preco_promocional: null }).eq('id', id).eq('loja_id', loja.id))
      }
      if (error) return { erro: mensagemErro(error) }
    } else {
      const limite = LIMITE_PRODUTOS[assinatura.plano]
      if (limite !== null) {
        // tamanhos e cores do mesmo produto contam como um só
        const { data: tem } = await supabase.from('produtos').select('id, grupo').eq('loja_id', loja.id).eq('ativo', true).limit(20000)
        if (contarProdutos(tem ?? []) >= limite) return { erro: `O plano Revendedora vai até ${limite} produtos. Arquive os que não vende mais ou passe para o Starter.` }
      }
      if (fd.get('variar') === 'on') {
        const combs = combinar(lerLista(fd.get('cores'), 40), lerLista(fd.get('tamanhos'), 20))
        if (!combs.length) return { erro: 'Escolha pelo menos um tamanho ou escreva uma cor.' }
        if (combs.length > MAX_VARIACOES) return { erro: `São ${combs.length} combinações. O máximo por produto é ${MAX_VARIACOES}.` }
        const grupo = crypto.randomUUID()
        const linhas = combs.map((c) => ({ ...dados, ...c, id: crypto.randomUUID(), grupo, grupo_nome: nome, nome: nomeVariacao(nome, c.cor, c.tamanho), codigo_barras: null, loja_id: loja.id, quantidade: 0 }))
        const { error } = await supabase.from('produtos').insert(linhas)
        if (error) return { erro: mensagemErro(error) }
        novoId = linhas[0].id
        for (const [i, l] of linhas.entries()) {
          const q = Math.max(0, Math.round(paraNumero(fd.get(`q_${i}`)) ?? 0))
          if (!q) continue
          const { error: e2 } = await supabase.rpc('movimentar_estoque', { p_produto: l.id, p_qtd: q, p_tipo: 'entrada', p_motivo: 'Estoque inicial' })
          if (e2) return { erro: `O produto foi criado, mas o estoque de ${l.nome} não entrou: ${mensagemErro(e2)} Confira em Produtos.` }
        }
      } else {
      const quantidade = Math.max(0, Math.round(paraNumero(fd.get('quantidade')) ?? 0))
      const validade = lerData(fd.get('validade'))
      if (fd.get('validade') && !validade) return { erro: 'Confira a data de validade.' }
      if (validade && !quantidade) return { erro: 'Para informar a validade, diga quantas unidades você tem.' }
      const { data, error } = await supabase.from('produtos').insert({ ...dados, loja_id: loja.id, quantidade: 0 }).select('id').single()
      if (error) return { erro: mensagemErro(error) }
      novoId = data.id
      if (quantidade > 0) {
        const { error: e2 } = validade
          ? await supabase.rpc('validade_registrar', { p_produto: data.id, p_vence: validade, p_qtd: quantidade, p_entrada: true, p_motivo: 'Estoque inicial' })
          : await supabase.rpc('movimentar_estoque', { p_produto: data.id, p_qtd: quantidade, p_tipo: 'entrada', p_motivo: 'Estoque inicial' })
        if (e2) return { erro: mensagemErro(e2) }
      }
      }
    }
    revalidatePath('/produtos')
    if (!novoId) return { ok: 'Produto salvo.' }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
  redirect(fd.get('outro') === '1' ? '/produtos/novo?salvo=1' : `/produtos/${novoId}?novo=1`)
}

type Banco = Awaited<ReturnType<typeof exigirEdicao>>['supabase']

/** Salva uma variação. Com "aplicar a todos", o que é do produto (nome, preço, descrição…) vai para os irmãos também. */
async function salvarVariacao(supabase: Banco, lojaId: string, id: string, grupo: string, baseAntes: string | null, dados: Record<string, unknown> & { nome: string }, fd: FormData): Promise<Estado> {
  const cor = limparCor(fd.get('cor')), tamanho = limparTamanho(fd.get('tamanho'))
  if (!cor && !tamanho) return { erro: 'Informe a cor ou o tamanho desta opção.' }
  const base = dados.nome
  const mudar = async (ids: string[], v: Record<string, unknown>) => {
    const { error } = await supabase.from('produtos').update(v).in('id', ids).eq('loja_id', lojaId)
    // preço novo menor que a promoção da vitrine: a promoção deixa de fazer sentido
    if (!error?.message.includes('produtos_promo_chk')) return error
    return (await supabase.from('produtos').update({ ...v, preco_promocional: null }).in('id', ids).eq('loja_id', lojaId)).error
  }
  const erro = await mudar([id], { ...dados, grupo_nome: base, cor, tamanho, nome: nomeVariacao(base, cor, tamanho) })
  if (erro) return { erro: mensagemErro(erro) }

  const { data: irmaos } = await supabase.from('produtos').select('id, cor, tamanho').eq('grupo', grupo).eq('loja_id', lojaId).eq('ativo', true).neq('id', id)
  const todos = fd.get('aplicar') === 'on'
  if (irmaos?.length && todos) {
    const { categoria, fornecedor, custo, preco, na_vitrine, destaque, descricao, palavras, atualizado_em } = dados
    const e = await mudar(irmaos.map((i) => i.id), { categoria, fornecedor, custo, preco, na_vitrine, destaque, descricao, palavras, atualizado_em })
    if (e) return { erro: `Esta opção foi salva, mas as outras não: ${mensagemErro(e)}` }
  }
  // o nome do produto é um só: mudou aqui, muda em todas as opções
  if (irmaos?.length && base !== baseAntes) {
    for (const i of irmaos) {
      const { error } = await supabase.from('produtos').update({ grupo_nome: base, nome: nomeVariacao(base, i.cor, i.tamanho) }).eq('id', i.id).eq('loja_id', lojaId)
      if (error) return { erro: mensagemErro(error) }
    }
  }
  revalidatePath('/produtos', 'layout')
  return { ok: irmaos?.length && todos ? 'Salvo em todos os tamanhos e cores.' : 'Produto salvo.' }
}

/** Acrescenta um tamanho ou cor. Em produto que ainda não tinha, a opção atual também ganha cor e tamanho. */
export async function adicionarVariacao(_: Estado, fd: FormData): Promise<Estado> {
  try {
    const { supabase, loja } = await exigirEdicao('catalogo')
    const id = String(fd.get('id') ?? '')
    const cor = limparCor(fd.get('nova_cor')), tamanho = limparTamanho(fd.get('novo_tamanho'))
    if (!cor && !tamanho) return { erro: 'Informe a cor ou o tamanho da opção nova.' }
    const { data: p } = await supabase.from('produtos').select('nome, categoria, sku, fornecedor, custo, preco, estoque_minimo, na_vitrine, destaque, descricao, palavras, grupo, grupo_nome').eq('id', id).eq('loja_id', loja.id).eq('ativo', true).maybeSingle()
    if (!p) return { erro: 'Produto não encontrado.' }
    const base = p.grupo ? (p.grupo_nome ?? p.nome) : p.nome
    const grupo = p.grupo ?? crypto.randomUUID()
    if (!p.grupo) {
      const c = limparCor(fd.get('cor_atual')), t = limparTamanho(fd.get('tamanho_atual'))
      if (!c && !t) return { erro: 'Informe também a cor ou o tamanho do produto que você já tem.' }
      if ((c ?? '').toLowerCase() === (cor ?? '').toLowerCase() && (t ?? '').toLowerCase() === (tamanho ?? '').toLowerCase()) return { erro: 'As duas opções estão iguais. Mude a cor ou o tamanho.' }
      const { error } = await supabase.from('produtos').update({ grupo, grupo_nome: base, cor: c, tamanho: t, nome: nomeVariacao(base, c, t) }).eq('id', id).eq('loja_id', loja.id)
      if (error) return { erro: mensagemErro(error) }
    } else {
      const { count } = await supabase.from('produtos').select('id', { count: 'exact', head: true }).eq('grupo', grupo).eq('loja_id', loja.id).eq('ativo', true)
      if ((count ?? 0) >= MAX_VARIACOES) return { erro: `O máximo por produto é ${MAX_VARIACOES} opções.` }
    }
    const { data: nova, error } = await supabase.from('produtos').insert({ ...p, grupo, grupo_nome: base, cor, tamanho, nome: nomeVariacao(base, cor, tamanho), loja_id: loja.id, quantidade: 0 }).select('id').single()
    if (error) return { erro: mensagemErro(error) }
    const q = Math.max(0, Math.round(paraNumero(fd.get('quantidade')) ?? 0))
    if (q) {
      const { error: e2 } = await supabase.rpc('movimentar_estoque', { p_produto: nova.id, p_qtd: q, p_tipo: 'entrada', p_motivo: 'Estoque inicial' })
      if (e2) return { erro: mensagemErro(e2) }
    }
    revalidatePath('/produtos', 'layout')
    return { ok: `${[cor, tamanho].filter(Boolean).join(' · ')} adicionado.` }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}

export async function movimentar(_: Estado, fd: FormData): Promise<Estado> {
  try {
    const { supabase } = await exigirEdicao('catalogo')
    const id = String(fd.get('id') ?? '')
    const tipo = String(fd.get('tipo') ?? '')
    const qtd = Math.round(paraNumero(fd.get('quantidade')) ?? NaN)
    const atual = Number(fd.get('atual') ?? 0)
    const motivo = texto(fd, 'motivo', 120)
    if (!Number.isFinite(qtd) || qtd < 0) return { erro: 'Informe uma quantidade válida.' }

    let delta = 0
    if (tipo === 'entrada') delta = qtd
    else if (tipo === 'saida') delta = -qtd
    else if (tipo === 'ajuste') delta = qtd - atual // contagem: informa o total real
    else return { erro: 'Escolha o tipo.' }
    if (delta === 0) return { erro: 'Nada para alterar.' }
    if (atual + delta < 0) return { erro: `Só há ${atual} em estoque.` }

    const validade = tipo === 'entrada' ? lerData(fd.get('validade')) : null
    if (tipo === 'entrada' && fd.get('validade') && !validade) return { erro: 'Confira a data de validade.' }
    const { error } = validade
      ? await supabase.rpc('validade_registrar', { p_produto: id, p_vence: validade, p_qtd: qtd, p_entrada: true, p_motivo: motivo })
      : await supabase.rpc('movimentar_estoque', { p_produto: id, p_qtd: delta, p_tipo: tipo, p_motivo: motivo })
    if (error) return { erro: mensagemErro(error) }
    revalidatePath(`/produtos/${id}`)
    revalidatePath('/produtos')
    if (validade) return { ok: `Entrada de ${qtd} registrada, com validade ${dataCurta(validade)}.` }
    return { ok: tipo === 'ajuste' ? `Estoque corrigido para ${qtd}.` : `${tipo === 'entrada' ? 'Entrada' : 'Saída'} de ${qtd} registrada.` }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}

/** Validade do que já está na prateleira (não mexe no estoque). */
export async function informarValidade(_: Estado, fd: FormData): Promise<Estado> {
  try {
    const { supabase } = await exigirEdicao('catalogo')
    const id = String(fd.get('id') ?? '')
    const vence = lerData(fd.get('validade'))
    const qtd = Math.round(paraNumero(fd.get('quantidade')) ?? NaN)
    if (!vence) return { erro: 'Confira a data de validade.' }
    if (!Number.isFinite(qtd) || qtd < 1) return { erro: 'Informe uma quantidade válida.' }
    const { error } = await supabase.rpc('validade_registrar', { p_produto: id, p_vence: vence, p_qtd: qtd })
    if (error) return { erro: mensagemErro(error) }
    revalidatePath(`/produtos/${id}`)
    revalidatePath('/repor')
    return { ok: `Validade ${dataCurta(vence)} informada.` }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}

/** Tira o lote do estoque (venceu, estragou) ou só apaga uma data informada errada. */
export async function cuidarLote(_: Estado, fd: FormData): Promise<Estado> {
  try {
    const { supabase, loja } = await exigirEdicao('catalogo')
    const lote = String(fd.get('lote') ?? '')
    if (!/^[0-9a-f-]{36}$/i.test(lote)) return { erro: 'Lote não encontrado.' }
    let ok = 'Data apagada. O estoque continua igual.'
    if (fd.get('acao') === 'apagar') {
      const { error } = await supabase.from('validades').delete().eq('id', lote).eq('loja_id', loja.id)
      if (error) return { erro: mensagemErro(error) }
    } else {
      const { data, error } = await supabase.rpc('validade_baixar', { p_id: lote })
      if (error) return { erro: mensagemErro(error) }
      ok = `${data} ${data === 1 ? 'unidade saiu' : 'unidades saíram'} do estoque. Ficou no histórico do produto.`
    }
    revalidatePath('/produtos', 'layout')
    revalidatePath('/repor')
    return { ok }
  } catch (e) {
    return { erro: mensagemErro(e) }
  }
}

export async function arquivarProduto(fd: FormData) {
  const { supabase, loja } = await exigirEdicao('catalogo')
  const id = String(fd.get('id') ?? '')
  // não apaga: some do catálogo e do PDV, mas o histórico de vendas fica
  await supabase.from('produtos').update({ ativo: false, codigo_barras: null }).eq('id', id).eq('loja_id', loja.id)
  revalidatePath('/produtos')
  redirect('/produtos')
}
