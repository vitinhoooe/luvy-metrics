// Central de Ajuda: tutoriais passo a passo com as telas reais do app.
// Para mudar um tutorial, edite só este arquivo. Imagens em public/ajuda/.

export type Passo = { titulo: string; texto: string; img?: string; dica?: string }
export type Guia = {
  slug: string
  titulo: string
  resumo: string
  tempo: string
  grupo: 'comecar' | 'vitrine' | 'vender' | 'gestao'
  tela: { href: string; nome: string }
  video?: string // vídeo em public/ajuda (opcional)
  passos: Passo[]
}

export const GRUPOS_AJUDA: Record<Guia['grupo'], string> = {
  comecar: 'Primeiros passos',
  vitrine: 'Sua loja online',
  vender: 'Vender e receber',
  gestao: 'Controle da loja',
}

export const GUIAS: Guia[] = [
  {
    slug: 'primeiros-passos', grupo: 'comecar', tempo: '15 min', titulo: 'Deixar sua loja pronta no primeiro dia',
    resumo: 'O caminho mais curto: produtos, vitrine, pagamento e o link para as clientes.',
    tela: { href: '/painel', nome: 'Abrir a tela Hoje' },
    video: '/ajuda/video-loja-pronta.mp4',
    passos: [
      { titulo: 'Siga o checklist da tela Hoje', texto: 'Na sua primeira entrada, a tela Hoje mostra “Deixe sua loja pronta”. Cada passo marca sozinho quando você faz. Comece pelo primeiro.', img: '/ajuda/primeiros-passos.webp' },
      { titulo: 'Traga seus produtos', texto: 'Suba a planilha que você já usa (Excel ou CSV). A IA entende as colunas e você confere antes de gravar. Veja o tutorial “Importar sua planilha”.' },
      { titulo: 'Deixe a vitrine com a cara da loja', texto: 'Logo, capa, cor e fotos dos produtos. Veja “Deixar a vitrine com a cara da loja”.' },
      { titulo: 'Escolha como receber', texto: 'Conecte o seu Mercado Pago (Pix e cartão, pedido confirmado sozinho) ou use a sua chave Pix. Veja “Conectar o Mercado Pago”.' },
      { titulo: 'Ligue a vitrine e mande o link', texto: 'Em Vitrine online, ligue “Vitrine no ar” e use os botões de compartilhar: WhatsApp, bio do Instagram e QR Code para a loja.' },
    ],
  },
  {
    slug: 'importar-planilha', grupo: 'comecar', tempo: '5 min', titulo: 'Importar sua planilha de produtos',
    resumo: 'Seu estoque entra de uma vez, sem cadastrar um por um.',
    tela: { href: '/produtos/importar', nome: 'Abrir Importar planilha' },
    passos: [
      { titulo: 'Abra Produtos → Importar planilha', texto: 'Arraste o arquivo ou clique para escolher. Vale Excel (.xlsx, .xls), CSV ou .ods, com até 8 MB.', img: '/ajuda/importar.webp' },
      { titulo: 'Confira as colunas', texto: 'A IA sugere qual coluna é o nome, o preço, o custo, a quantidade… Se alguma estiver errada, troque no seletor ao lado.', dica: 'Só o nome do produto é obrigatório. O que não estiver na planilha fica em branco e você completa depois.' },
      { titulo: 'Escolha o que fazer com produtos repetidos', texto: '“Somar” (chegou mercadoria), “Substituir” (contagem nova) ou “Não mexer”. O Luvy reconhece pelo código de barras ou pelo nome igual.' },
      { titulo: 'Importe', texto: 'Confira a lista e clique em Importar. Errou? Dá para desfazer a importação na mesma tela.' },
    ],
  },
  {
    slug: 'fotos-produtos', grupo: 'vitrine', tempo: '2 min por produto', titulo: 'Colocar fotos e descrição nos produtos',
    resumo: 'Produto com foto vende mais. Até 4 fotos por produto, direto do celular.',
    tela: { href: '/produtos', nome: 'Abrir Produtos' },
    passos: [
      { titulo: 'Abra o produto', texto: 'Em Produtos, toque no nome do produto. As fotos ficam no quadro “Fotos na vitrine”.', img: '/ajuda/fotos.webp' },
      { titulo: 'Adicione as fotos', texto: 'Toque em “Adicionar fotos”. No celular, dá para tirar a foto na hora ou escolher da galeria. A foto é reduzida sozinha para o site ficar rápido.', dica: 'Fundo claro e luz natural (perto de uma janela) deixam o produto bonito sem estúdio.' },
      { titulo: 'Escolha a principal', texto: 'A primeira foto aparece no catálogo. Toque em “Principal” em outra foto para trocar. “Apagar” tira a foto.' },
      { titulo: 'Escreva a descrição e marque destaque', texto: 'Em “Descrição na vitrine”, conte para que serve, tamanho e cuidados. Marque “Destaque” para o produto aparecer primeiro, com selo. Salve.' },
      { titulo: 'Ajude a cliente a achar', texto: 'Em “Palavras para a busca”, escreva outros nomes que a cliente usaria (ex.: soutien, noiva, preto). Elas não aparecem na vitrine, mas o produto é encontrado na busca.' },
    ],
  },
  {
    slug: 'tamanhos-e-cores', grupo: 'gestao', tempo: '2 min por produto', titulo: 'Cadastrar tamanhos e cores do mesmo produto',
    resumo: 'Um produto só no catálogo, com o estoque de cada tamanho e cor separado.',
    tela: { href: '/produtos/novo', nome: 'Cadastrar produto' },
    passos: [
      { titulo: 'Marque que tem tamanhos ou cores', texto: 'Em Novo produto, preencha nome e preço e marque “Este produto tem tamanhos ou cores”.' },
      { titulo: 'Escolha as opções', texto: 'Toque nos tamanhos (P, M, G…) ou escreva os seus. Nas cores, separe por vírgula. O software monta todas as combinações.' },
      { titulo: 'Diga quanto tem de cada uma', texto: 'Preencha a quantidade de cada combinação e cadastre. A que você deixar vazia entra com zero e aparece riscada para a cliente.' },
      { titulo: 'Já tem o produto cadastrado?', texto: 'Abra o produto e use o quadro “Tamanhos e cores” para adicionar mais uma opção.' },
      { titulo: 'Fotos, etiquetas e venda', texto: 'Ponha a foto em um tamanho de cada cor: os outros usam a mesma. Em Etiquetas, crie o código de cada tamanho. Na venda, busque por “sutiã preto M” ou passe o leitor.' },
    ],
  },
  {
    slug: 'personalizar-vitrine', grupo: 'vitrine', tempo: '10 min', titulo: 'Deixar a vitrine com a cara da loja',
    resumo: 'Logo, foto de capa, cor, frase de boas-vindas, Instagram e horário.',
    tela: { href: '/vitrine', nome: 'Abrir Vitrine online' },
    video: '/ajuda/video-loja-pronta.mp4',
    passos: [
      { titulo: 'Envie o logo e a capa', texto: 'Em Vitrine online → Identidade da loja. Logo quadrado aparece no topo; a capa (horizontal, como a fachada ou produtos arrumados) fica atrás da frase de boas-vindas.', img: '/ajuda/identidade.webp' },
      { titulo: 'Escolha a cor', texto: 'São 8 cores. A cor muda a vitrine inteira: botões, faixa do topo e destaques. A prévia ao lado mostra na hora.', img: '/ajuda/cores.webp' },
      { titulo: 'Escreva a frase e o “sobre”', texto: 'A frase de boas-vindas é o título da sua loja. O “sobre” aparece no rodapé. Coloque também o Instagram e o horário de atendimento.' },
      { titulo: 'Ligue a vitrine e salve', texto: 'Marque “Vitrine no ar” e clique em “Salvar vitrine”. Pronto: a loja já pode receber pedidos.', img: '/ajuda/vitrine-previa.webp' },
    ],
  },
  {
    slug: 'entrega-frete', grupo: 'vitrine', tempo: '5 min', titulo: 'Configurar entrega e frete para o Brasil',
    resumo: 'Retirada, entrega na cidade e envio para todo o Brasil com frete por região.',
    tela: { href: '/vitrine', nome: 'Abrir Vitrine online' },
    passos: [
      { titulo: 'Escolha as formas de entrega', texto: 'Em Vitrine online → Entrega: retirada na loja (com endereço e prazo), entrega na sua cidade (com taxa e prazo) e envio para todo o Brasil.' },
      { titulo: 'Preencha o frete por região', texto: 'Para o Brasil, informe o valor e o prazo de cada região. Deixe vazio onde você não envia: a cliente daquela região vê o aviso.', img: '/ajuda/frete.webp', dica: 'Use o valor médio que você paga nos Correios ou na transportadora para cada região, com uma margem para a embalagem.' },
      { titulo: 'Frete grátis acima de um valor (opcional)', texto: 'Ex.: acima de R$ 199. Vale para a cidade e para o Brasil. A sacola mostra para a cliente quanto falta para ganhar.' },
      { titulo: 'Como a cliente vê', texto: 'No checkout, ela digita o CEP e o Luvy mostra o estado, o prazo e o frete na hora.', img: '/ajuda/checkout.webp' },
    ],
  },
  {
    slug: 'mercado-pago', grupo: 'vender', tempo: '10 min', titulo: 'Conectar o Mercado Pago (Pix e cartão)',
    resumo: 'A cliente paga com Pix ou cartão e o pedido vira “pago” sozinho. O dinheiro cai na sua conta.',
    tela: { href: '/vitrine#mercadopago', nome: 'Abrir a conexão do Mercado Pago' },
    passos: [
      { titulo: 'Entre no Mercado Pago para desenvolvedores', texto: 'No computador, abra mercadopago.com.br/developers e entre com a conta do Mercado Pago da sua loja (a mesma que recebe o dinheiro).' },
      { titulo: 'Crie uma aplicação', texto: 'Vá em “Suas integrações” → “Criar aplicação”. Nome: o da sua loja. Quando perguntar o tipo de produto, escolha “Checkout Pro” (pagamentos online).' },
      { titulo: 'Pegue o Access Token de produção', texto: 'Dentro da aplicação, abra “Credenciais de produção” (ative se o Mercado Pago pedir). Copie o “Access Token”: ele começa com APP_USR-.', dica: 'Não use o token de teste (começa com TEST-). E não mande o token para ninguém: ele dá acesso a cobrar pela sua conta.' },
      { titulo: 'Cole no Luvy e escolha o nome na fatura', texto: 'Em Vitrine online → Pagamento online · Mercado Pago, cole o token. Em “Nome na fatura”, escreva até 13 letras discretas (ex.: LOJA ONLINE): é o que aparece na fatura do cartão da cliente. Clique em “Conectar Mercado Pago”.', img: '/ajuda/mp-conectar.webp' },
      { titulo: 'Confira e faça um teste', texto: 'Vai aparecer “Conectado” com o nome da sua conta. Faça um pedido pequeno na sua vitrine pagando com Pix: o pedido deve virar “Pago” sozinho, o estoque baixa e a venda aparece em Vendas.', img: '/ajuda/mp-conectado.webp' },
      { titulo: 'Como a cliente paga', texto: 'No checkout, “Pix ou cartão · Mercado Pago” já vem marcado. Ela vai para a página segura do Mercado Pago e, ao pagar, volta para a página do pedido já confirmado.', img: '/ajuda/pedido-pagar.webp', dica: 'As taxas são as do seu contrato com o Mercado Pago. O Luvy não cobra taxa por venda. Produtos para adultos seguem as regras do Mercado Pago: confirme com eles se o seu tipo de venda é aceito.' },
    ],
  },
  {
    slug: 'compartilhar-link', grupo: 'vitrine', tempo: '2 min', titulo: 'Divulgar o link da sua loja',
    resumo: 'WhatsApp, bio do Instagram e QR Code impresso na loja.',
    tela: { href: '/vitrine', nome: 'Abrir Vitrine online' },
    passos: [
      { titulo: 'Copie ou mande o link', texto: 'No topo de Vitrine online: “Copiar link”, “Mandar no WhatsApp” (com mensagem pronta) e “Texto para a bio”.', img: '/ajuda/compartilhar.webp' },
      { titulo: 'Imprima o QR Code', texto: 'Toque em “Baixar QR para a loja” e imprima. A cliente aponta a câmera e abre a sua loja online.' },
      { titulo: 'Use no dia a dia', texto: 'Link na bio, no status do WhatsApp e na resposta de quem pergunta “tem esse?”. Quem abrir vê os produtos e faz o pedido sozinha.' },
    ],
  },
  {
    slug: 'pix-extrato', grupo: 'vender', tempo: '3 min', titulo: 'Receber Pix pela chave e conferir pelo extrato',
    resumo: 'Sem Mercado Pago: cada pedido tem centavos únicos e o extrato confirma todos de uma vez.',
    tela: { href: '/pedidos/conciliar', nome: 'Abrir Conferir Pix' },
    passos: [
      { titulo: 'Cadastre a sua chave Pix', texto: 'Em Vitrine online → Pix pela sua chave: tipo da chave, a chave e o nome do titular como está no banco.' },
      { titulo: 'A cliente paga o valor exato', texto: 'Cada pedido recebe alguns centavos de desconto (ex.: R$ 124,69). É assim que o Luvy reconhece o pagamento no extrato.' },
      { titulo: 'Suba o extrato', texto: 'Uma vez por dia, exporte o extrato do app ou site do banco (OFX ou CSV) e arraste em Pedidos → Conferir Pix pelo extrato. Os pedidos pagos são confirmados de uma vez.', img: '/ajuda/conciliar.webp' },
    ],
  },
  {
    slug: 'balcao-caixa', grupo: 'vender', tempo: '3 min', titulo: 'Vender na loja e fechar o caixa',
    resumo: 'Cada venda baixa o estoque na hora, também no site.',
    tela: { href: '/vender', nome: 'Abrir o PDV' },
    passos: [
      { titulo: 'Toque nos produtos', texto: 'Em Vender, toque no produto ou passe o leitor de código de barras. Ajuste a quantidade na venda atual.', img: '/ajuda/vender.webp' },
      { titulo: 'Diga onde vendeu e como pagou', texto: 'Escolha Loja física, WhatsApp ou Instagram e a forma de pagamento (Pix, dinheiro, débito, crédito). Finalize.' },
      { titulo: 'Feche o caixa no fim do dia', texto: 'Em Caixa, informe quanto tem de dinheiro na gaveta. O Luvy mostra na hora se sobrou ou faltou.', img: '/ajuda/caixa.webp' },
    ],
  },
  {
    slug: 'pedidos', grupo: 'vender', tempo: '5 min', titulo: 'Cuidar dos pedidos do site até a entrega',
    resumo: 'Pago, separado, a caminho e entregue, com prazos e aviso para a cliente.',
    tela: { href: '/pedidos', nome: 'Abrir Pedidos da vitrine' },
    passos: [
      { titulo: 'Acompanhe pelas abas', texto: 'Novos, Pagos, Separados, A caminho e Entregues. Os atrasados (passaram do prazo da etapa) ficam em vermelho.', img: '/ajuda/pedidos.webp' },
      { titulo: 'Avance o pedido e avise a cliente', texto: 'Use os botões de cada pedido (Marcar como separado, Saiu para entrega…). “Avisar cliente” abre o seu WhatsApp com a mensagem pronta: é só enviar.' },
      { titulo: 'Rastreio em lote', texto: 'Em “Colar rastreios”, cole vários códigos de uma vez para os pedidos enviados pelos Correios.' },
      { titulo: 'Ligue o aviso de pedido novo', texto: 'Toque em “Ativar aviso de pedido novo” para ouvir um som e receber notificação quando chegar pedido.' },
    ],
  },
  {
    slug: 'atendente-ia', grupo: 'vitrine', tempo: '3 min', titulo: 'Ligar a atendente IA da vitrine',
    resumo: 'Responde dúvidas de madrugada, só com o que você tem em estoque.',
    tela: { href: '/atendente', nome: 'Abrir Atendente IA' },
    passos: [
      { titulo: 'Ligue e dê um nome', texto: 'Em Atendente IA, ligue a atendente, escolha o nome (padrão: Lia) e o jeito de falar.', img: '/ajuda/atendente.webp' },
      { titulo: 'Conte o que ela precisa saber', texto: 'Horário, trocas, bairros atendidos e perguntas frequentes. Ela só responde com o que estiver ali e no seu catálogo.' },
      { titulo: 'Veja as conversas', texto: 'As conversas aparecem na mesma tela. Quando é troca, reclamação ou pedido já feito, ela passa a cliente para o seu WhatsApp.' },
    ],
  },
  {
    slug: 'recibo', grupo: 'vender', tempo: '1 min', titulo: 'Imprimir ou mandar o recibo da venda',
    resumo: 'Na mini impressora, em folha A4 ou pelo WhatsApp da cliente.',
    tela: { href: '/vendas', nome: 'Abrir Vendas' },
    passos: [
      { titulo: 'Finalize a venda', texto: 'Assim que a venda é registrada, aparece o botão “Recibo” ao lado da confirmação. Para uma venda antiga, abra a venda em Vendas e clique em “Recibo”.' },
      { titulo: 'Escolha o papel', texto: 'Mini impressora de 80 mm, de 58 mm ou folha A4. O computador guarda a sua escolha para as próximas.' },
      { titulo: 'Imprima ou mande no WhatsApp', texto: '“Imprimir recibo” abre a janela de impressão. “Mandar no WhatsApp” abre a conversa com o recibo já escrito.', dica: 'O recibo é um comprovante para a cliente. Ele não substitui a nota fiscal.' },
    ],
  },
  {
    slug: 'condicional', grupo: 'vender', tempo: '2 min', titulo: 'Mandar peças em condicional',
    resumo: 'Saiba o que está com cada cliente, até quando, e o que virou venda.',
    tela: { href: '/condicional', nome: 'Abrir Condicional' },
    passos: [
      { titulo: 'Registre a saída', texto: 'Em Vender, escolha as peças e toque em “Condicional” no lugar da forma de pagamento. Informe a cliente e até quando ela devolve. As peças saem do estoque, mas ainda não contam como venda.' },
      { titulo: 'Acompanhe a volta', texto: 'A tela Condicional mostra o que está com cada cliente e o que passou da data. “Lembrar” abre o WhatsApp com a lista escrita, e você confere antes de enviar.' },
      { titulo: 'Feche quando ela voltar', texto: 'Clique em “Cliente voltou” e marque com quantas peças ela ficou. Essas viram venda (até no fiado) e o resto volta ao estoque.' },
    ],
  },
  {
    slug: 'equipe', grupo: 'vender', tempo: '2 min', titulo: 'Dar acesso à vendedora e calcular a comissão',
    resumo: 'Ela entra com a senha dela, só para vender. A comissão sai pronta.',
    tela: { href: '/equipe', nome: 'Abrir Equipe' },
    passos: [
      { titulo: 'Cadastre a vendedora', texto: 'Em Equipe, informe o nome, a comissão e o desconto máximo que ela pode dar sozinha.' },
      { titulo: 'Mande o link de acesso', texto: 'Clique em “Dar acesso” e mande o link para ela. Ela cria a própria senha e entra em uma tela só de vendas: não vê custo, lucro, faturamento nem as vendas das outras.', dica: 'O link vale por 7 dias e só funciona uma vez.' },
      { titulo: 'Vende no mesmo computador?', texto: 'Ela nem precisa de acesso. Em Vender, escolha o nome dela em “Quem vendeu” antes de finalizar.' },
      { titulo: 'Feche o mês', texto: 'A tela Equipe mostra quanto cada uma vendeu e a comissão, já com trocas e cancelamentos. Saiu da loja? “Desligar” tira o acesso na hora.' },
    ],
  },
  {
    slug: 'troca', grupo: 'vender', tempo: '1 min', titulo: 'Fazer troca ou devolução',
    resumo: 'A peça volta ao estoque e vira crédito na nova.',
    tela: { href: '/vendas', nome: 'Abrir Vendas' },
    passos: [
      { titulo: 'Abra a venda', texto: 'Em Vendas, clique na venda e depois em “Trocar ou devolver”.' },
      { titulo: 'Diga o que voltou e o que ela leva', texto: 'Marque a peça devolvida e procure a nova. O software mostra quanto a cliente paga ou quanto você devolve, já com o desconto da compra.' },
      { titulo: 'Errou?', texto: 'Abra a venda da troca e clique em “Cancelar esta troca”. O estoque volta como estava.' },
    ],
  },
  {
    slug: 'fiado', grupo: 'vender', tempo: '2 min', titulo: 'Vender fiado e receber as parcelas',
    resumo: 'Quem deve, quanto e quando vence, sem caderninho.',
    tela: { href: '/fiado', nome: 'Abrir Fiado' },
    passos: [
      { titulo: 'Escolha “Fiado” na hora de vender', texto: 'Em Vender, monte a venda e escolha “Fiado” na forma de pagamento. Informe o nome da cliente, a entrada (se tiver), o número de parcelas e o primeiro vencimento.', dica: 'Preencha também o WhatsApp da cliente: é ele que libera o botão “Lembrar”.' },
      { titulo: 'Acompanhe quem deve', texto: 'A tela Fiado mostra o total a receber, o que está atrasado e o que vence em 7 dias. “Lembrar” abre o WhatsApp com a mensagem escrita, e você confere antes de enviar.' },
      { titulo: 'Receba a parcela', texto: 'Clique em “Receber”, confira o valor e diga como a cliente pagou. Se ela pagar menos, o resto continua em aberto. Marcou sem querer? Em “Recebidas”, clique em “Desfazer”.' },
    ],
  },
  {
    slug: 'etiquetas', grupo: 'gestao', tempo: '3 min', titulo: 'Imprimir etiquetas com código de barras',
    resumo: 'Cole na peça e venda passando o leitor.',
    tela: { href: '/produtos/etiquetas', nome: 'Abrir Etiquetas' },
    passos: [
      { titulo: 'Escolha as quantidades', texto: 'Em Produtos, clique em “Etiquetas” e diga quantas quer de cada produto. “Uma por peça em estoque” preenche tudo de uma vez.' },
      { titulo: 'Crie os códigos que faltam', texto: 'Produto sem código de barras ganha um código da sua loja com um clique. Produto que já tem código continua com o mesmo.' },
      { titulo: 'Escolha o tamanho e imprima uma', texto: 'Tem etiqueta em rolo e folha A4 adesiva. Imprima uma, passe o leitor na tela Vender e só depois imprima o resto.', dica: 'Na janela de impressão, deixe Margens em “Nenhuma” e Escala em 100.' },
    ],
  },
  {
    slug: 'vendas-antigas', grupo: 'gestao', tempo: '5 min', titulo: 'Importar vendas antigas',
    resumo: 'Com o histórico, o “O que repor” funciona desde o primeiro dia.',
    tela: { href: '/vendas/importar', nome: 'Abrir Importar vendas' },
    passos: [
      { titulo: 'Exporte do sistema antigo', texto: 'Relatório de vendas do sistema que você usava, da maquininha ou a sua planilha: uma linha por produto vendido, com data, produto e valor.' },
      { titulo: 'Arraste em Vendas → Importar vendas antigas', texto: 'Confira as colunas e diga se o valor é o total da linha ou o preço de uma unidade.', img: '/ajuda/importar-vendas.webp' },
      { titulo: 'Pronto', texto: 'As vendas entram como “Histórico”: alimentam os relatórios e a reposição, sem mexer no estoque atual nem no caixa. Dá para desfazer.' },
    ],
  },
  {
    slug: 'validade', grupo: 'gestao', tempo: '2 min', titulo: 'Controlar a validade dos produtos',
    resumo: 'O software avisa 60 dias antes de vencer.',
    tela: { href: '/repor?v=validade', nome: 'Abrir Validade' },
    passos: [
      { titulo: 'Informe a data', texto: 'Abra o produto e, em “Validade”, diga quantas unidades vencem em cada data. Chegou mercadoria nova? Em “Movimentar estoque”, preencha a validade junto com a quantidade.' },
      { titulo: 'Veja o que vence primeiro', texto: 'Em Estoque inteligente, a aba “Validade” mostra o que já venceu e o que vence em até 60 dias. O aviso também aparece na tela Hoje. Selecione os produtos e coloque em promoção na vitrine.' },
      { titulo: 'Tire o que venceu', texto: 'Clique em “Tirar do estoque”: a quantidade baixa e fica registrada no histórico do produto.', dica: 'Na venda, o software desconta primeiro o que está sem data e depois o que vence antes. Na prateleira, deixe na frente o que vence primeiro.' },
    ],
  },
  {
    slug: 'o-que-repor', grupo: 'gestao', tempo: '2 min', titulo: 'Saber o que repor e o que pôr em promoção',
    resumo: 'Lista de compras pela venda real e o dinheiro parado na prateleira.',
    tela: { href: '/repor', nome: 'Abrir Estoque inteligente' },
    passos: [
      { titulo: 'O que repor', texto: 'Mostra o que vai acabar, quantos dias ainda dura e quanto comprar para 30 dias, pela média vendida. “Mandar para o fornecedor” abre o WhatsApp com a lista.', img: '/ajuda/repor.webp' },
      { titulo: 'Dinheiro parado', texto: 'Produtos sem venda há 30, 60 ou 90 dias. Selecione e coloque em promoção na vitrine com um clique.' },
    ],
  },
]

export const guia = (slug: string) => GUIAS.find((g) => g.slug === slug)
