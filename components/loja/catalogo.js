// Catálogo da loja. Enquanto não existe a API de produtos, é daqui que a
// vitrine, a página do produto, a sacola e a oferta da landing leem nome,
// preço e fotos, e o servidor lê o mesmo arquivo para calcular o pedido.
//
// Há dois tipos de produto na loja: os tabuleiros (cada cor é uma mini cidade
// diferente, com descrição própria) e os kits (combos com tabuleiros e
// brinquedos ou conjuntos avulsos de carrinhos e blocos). Na vitrine todos
// aparecem juntos, na mesma prateleira.
//
// Os tabuleiros verde e azul levam `emBreve: true`: aparecem na vitrine com o
// selo "Em breve" e sem botão de compra, e o servidor recusa pedido que vier
// com eles. Os tabuleiros vermelho e amarelo, os combos e os conjuntos
// avulsos estão à venda.
export const TABULEIROS = "tabuleiros";
export const KITS = "kits";

// O tabuleiro vermelho é o que aparece na landing e nas fotos do site.
export const SLUG_DO_TABULEIRO = "tabuleiro-vermelho";

// O frete é 0 enquanto não há cálculo por CEP.
export const FRETE = 0;

// O conteúdo segue a descrição oficial do produto.
const ITENS_DO_TABULEIRO = [
  {
    quantidade: "4",
    descricao:
      "peças de tabuleiro em MDF de reflorestamento, com 38 × 38 cm cada",
  },
  {
    quantidade: "1",
    descricao: "sacola reforçada para levar a cidade para onde a família for",
  },
  {
    quantidade: "App",
    descricao:
      "código de ativação no pedido para usar o aplicativo em até 2 dispositivos permanentes",
  },
  {
    quantidade: "Grátis",
    descricao: "nome ou apelido da criança numa das peças, se você quiser",
  },
];

// Fotos compartilhadas entre os tabuleiros, os combos e os conjuntos avulsos,
// sempre respeitando a ordem numerada de cada produto.
const FOTO_ANTIGAMENTE = {
  src: "/loja/antigamente.webp",
  largura: 1200,
  altura: 1200,
  inteira: true,
  descricao:
    "Foto em preto e branco com a frase: Antigamente nossos pais e avós brincavam assim.",
};

const FOTO_CARRINHOS_MODELOS = {
  src: "/loja/carrinhos-modelos.webp",
  largura: 1200,
  altura: 1200,
  inteira: true,
  descricao:
    "Mostruário com vários modelos variados de carrinhos originais Hot Wheels.",
};

const FOTO_HOT_WHEELS_PACK = {
  src: "/loja/carrinhos-hot-wheels-5-pack.webp",
  largura: 1200,
  altura: 1200,
  inteira: true,
  descricao:
    "Embalagem Hot Wheels Stunt Tracks com 5 carrinhos e modelos sortidos ao lado.",
};

const FOTO_BLOCOS_PACK = {
  src: "/loja/blocos-1.webp",
  largura: 1600,
  altura: 1200,
  descricao:
    "Embalagem de blocos de montar coloridos educativos com modelos montados em volta.",
};

const FOTO_VERMELHO_MONTADO = {
  src: "/loja/tabuleiro-vermelho-montado.webp",
  largura: 1600,
  altura: 1600,
  descricao:
    "As quatro peças do tabuleiro vermelho montadas no chão, com ruas, praça, estádio, hospital, escola e o círculo com o nome Kauan.",
};

const FOTO_VERMELHO_SACOLA = {
  src: "/loja/tabuleiro-vermelho-sacola.webp",
  largura: 1600,
  altura: 1600,
  descricao:
    "Sacola oficial do Super Pista em cima do tabuleiro montado, cercada por brinquedos, blocos e carrinhos.",
};

const FOTO_VERMELHO_PECAS = {
  src: "/loja/tabuleiro-vermelho-pecas.webp",
  largura: 1600,
  altura: 1600,
  descricao:
    "As quatro peças em MDF do tabuleiro vermelho separadas sobre o piso de madeira, antes de encaixar.",
};

const FOTO_VERMELHO_BRINQUEDOS = {
  src: "/loja/tabuleiro-vermelho-brinquedos.webp",
  largura: 1600,
  altura: 1600,
  descricao:
    "Tabuleiro montado com carrinhos, pista elevada, casinhas e bonecos espalhados pelas ruas.",
};

const FOTO_VERMELHO_PONTE = {
  src: "/loja/tabuleiro-vermelho-ponte.webp",
  largura: 1200,
  altura: 1200,
  descricao:
    "A cidade do tabuleiro vermelho em 3D com Realidade Aumentada, com prédios, sol, nuvens e o círculo com o nome do Kauan.",
};

const FOTO_VERMELHO_PERSPECTIVA = {
  src: "/loja/tabuleiro-vermelho-perspectiva.webp",
  largura: 1600,
  altura: 893,
  descricao:
    "Tabuleiro vermelho montado visto de frente sobre o piso de madeira.",
};

const FOTO_VERMELHO_MENINA = {
  src: "/loja/tabuleiro-vermelho-menina.webp",
  largura: 1200,
  altura: 1200,
  descricao:
    "Peça 4 do tabuleiro vermelho personalizada com o nome da Natalia.",
};

const FOTO_VERMELHO_MENINO = {
  src: "/loja/tabuleiro-vermelho-menino.webp",
  largura: 1200,
  altura: 1200,
  descricao: "Peça 4 do tabuleiro vermelho personalizada com o nome do Kauan.",
};

const FOTO_AMARELO_MONTADO = {
  src: "/loja/tabuleiro-amarelo-montado.webp",
  largura: 1600,
  altura: 1600,
  descricao:
    "As quatro peças do tabuleiro amarelo montadas no chão, com praça, piscina, posto de gasolina, petshop e o círculo com o nome Murilo.",
};

const FOTO_AMARELO_BRINQUEDOS = {
  src: "/loja/tabuleiro-amarelo-brinquedos.webp",
  largura: 1200,
  altura: 1200,
  descricao:
    "Tabuleiro amarelo montado no chão com blocos de montar, carrinhos, dinossauros e bonecos sobre as pistas.",
};

const FOTO_AMARELO_PECAS = {
  src: "/loja/tabuleiro-amarelo-pecas.webp",
  largura: 1600,
  altura: 1600,
  descricao:
    "As quatro peças em MDF do tabuleiro amarelo separadas sobre o piso de madeira, antes de encaixar.",
};

const FOTO_AMARELO_CELULAR_3D = {
  src: "/loja/tabuleiro-amarelo-celular-3d.webp",
  largura: 1200,
  altura: 1200,
  descricao:
    "Tabuleiro amarelo com a cidade 3D em Realidade Aumentada e o círculo central personalizado com o nome do Murilo.",
};

const FOTO_AMARELO_PERSPECTIVA = {
  src: "/loja/tabuleiro-amarelo-perspectiva.webp",
  largura: 1600,
  altura: 1600,
  descricao:
    "Tabuleiro amarelo montado visto de frente sobre o piso de madeira.",
};

const FOTO_AMARELO_MENINA = {
  src: "/loja/tabuleiro-amarelo-menina.webp",
  largura: 1200,
  altura: 1200,
  descricao: "Peça 4 do tabuleiro amarelo personalizada com o nome da Nayara.",
};

const FOTO_AMARELO_MENINO = {
  src: "/loja/tabuleiro-amarelo-menino.webp",
  largura: 1200,
  altura: 1200,
  descricao: "Peça 4 do tabuleiro amarelo personalizada com o nome do Murilo.",
};

const FOTOS_DO_VERMELHO = [
  FOTO_VERMELHO_MONTADO,
  FOTO_VERMELHO_SACOLA,
  FOTO_VERMELHO_PECAS,
  FOTO_VERMELHO_BRINQUEDOS,
  FOTO_VERMELHO_PONTE,
  FOTO_VERMELHO_PERSPECTIVA,
  FOTO_VERMELHO_MENINA,
  FOTO_VERMELHO_MENINO,
  FOTO_ANTIGAMENTE,
];

const FOTOS_DO_AMARELO = [
  FOTO_AMARELO_MONTADO,
  FOTO_AMARELO_BRINQUEDOS,
  FOTO_AMARELO_PECAS,
  FOTO_AMARELO_CELULAR_3D,
  FOTO_AMARELO_PERSPECTIVA,
  FOTO_AMARELO_MENINA,
  FOTO_AMARELO_MENINO,
  FOTO_ANTIGAMENTE,
];

const FOTOS_DO_KIT_A = [
  {
    src: "/loja/kit-a-1.webp",
    largura: 1200,
    altura: 1200,
    inteira: true,
    descricao:
      "Combo Kit A com os tabuleiros Vermelho e Amarelo, duas sacolas Super Pista, blocos de montar e carrinhos.",
  },
  {
    src: "/loja/kit-a-2.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Crianças brincando juntas com os tabuleiros Vermelho e Amarelo personalizados com os nomes Julia e Dario, além de blocos, carrinhos e celular com o app.",
  },
  FOTO_VERMELHO_MONTADO,
  FOTO_AMARELO_MONTADO,
  FOTO_VERMELHO_SACOLA,
  {
    src: "/loja/kit-a-5a.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menina segurando uma cartela com 5 carrinhos Hot Wheels e uma cartela com 5 carrinhos Hero Machine da Liga da Justiça.",
  },
  FOTO_BLOCOS_PACK,
  {
    src: "/loja/kit-a-6a.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Quatro crianças brincando ao redor do tabuleiro vermelho personalizado com o nome do Ruan, carrinhos, blocos e celular.",
  },
  {
    src: "/loja/kit-a-6b.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Quatro crianças brincando com o tabuleiro amarelo personalizado com o nome do Beto, blocos, carrinhos e celulares.",
  },
  FOTO_AMARELO_PECAS,
  {
    src: "/loja/kit-a-8a.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Menino fantasiado segurando a peça do tabuleiro vermelho com o nome do Sandrinho e o celular com o app Super Pista.",
  },
  {
    src: "/loja/kit-a-8b.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Menina fantasiada segurando a peça do tabuleiro amarelo com o nome da Nayara e o celular com o app Super Pista.",
  },
  FOTO_VERMELHO_MENINO,
  FOTO_AMARELO_MENINA,
  FOTO_VERMELHO_PONTE,
  FOTO_AMARELO_CELULAR_3D,
  FOTO_CARRINHOS_MODELOS,
  FOTO_ANTIGAMENTE,
];

const FOTOS_DO_KIT_B = [
  {
    src: "/loja/kit-b-1.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Combo Kit B com tabuleiro vermelho personalizado, sacola Super Pista, blocos de montar e carrinhos.",
  },
  FOTO_VERMELHO_MONTADO,
  FOTO_VERMELHO_SACOLA,
  FOTO_HOT_WHEELS_PACK,
  FOTO_VERMELHO_PECAS,
  {
    src: "/loja/kit-b-5.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menino segurando uma cartela Hot Wheels com 5 carrinhos e um carrinho na mão.",
  },
  FOTO_BLOCOS_PACK,
  {
    src: "/loja/kit-b-7.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Quatro crianças brincando com o tabuleiro vermelho personalizado com o nome da Janine, blocos, carrinhos e celulares.",
  },
  {
    src: "/loja/kit-b-8.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Duas crianças exibindo peças do tabuleiro vermelho personalizadas com os nomes do Murilo e da Yihán, junto aos blocos e carrinhos.",
  },
  FOTO_VERMELHO_MENINO,
  FOTO_VERMELHO_PONTE,
  FOTO_CARRINHOS_MODELOS,
  FOTO_ANTIGAMENTE,
];

const FOTOS_DO_KIT_C = [
  {
    src: "/loja/kit-c-1.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Combo Kit C com tabuleiro amarelo personalizado, sacola Super Pista, blocos de montar e carrinhos.",
  },
  FOTO_AMARELO_MONTADO,
  {
    src: "/loja/kit-c-3.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Sacola oficial do Super Pista sobre o tabuleiro amarelo montado, cercada por blocos de montar e carrinhos.",
  },
  FOTO_AMARELO_PECAS,
  {
    src: "/loja/kit-c-5.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menino segurando cartela Hot Wheels com 5 carrinhos e um carrinho vermelho na mão.",
  },
  FOTO_BLOCOS_PACK,
  {
    src: "/loja/kit-c-7.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Quatro crianças brincando com o tabuleiro amarelo personalizado com o nome da Luana, blocos, carrinhos e celulares.",
  },
  {
    src: "/loja/kit-c-8.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Duas crianças exibindo peças do tabuleiro amarelo personalizadas com os nomes do Feliphe e da Ling Ling.",
  },
  FOTO_AMARELO_MENINA,
  FOTO_AMARELO_CELULAR_3D,
  FOTO_CARRINHOS_MODELOS,
  FOTO_ANTIGAMENTE,
];

const FOTOS_HOT_WHEELS_5 = [
  {
    src: "/loja/kit-carrinhos-hw-1.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menino segurando embalagem Hot Wheels com 5 carrinhos e um carrinho amarelo na outra mão.",
  },
  {
    src: "/loja/kit-carrinhos-hw-2.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menina segurando embalagem Hot Wheels com 5 carrinhos e um carrinho vermelho na outra mão.",
  },
  FOTO_HOT_WHEELS_PACK,
  {
    src: "/loja/kit-carrinhos-hw-4.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Embalagem Hot Wheels Car Meet com 5 carrinhos cercada por diversos modelos sortidos no piso de madeira.",
  },
  {
    src: "/loja/kit-carrinhos-hw-5.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Avô e criança segurando embalagem Hot Wheels Car Meet com 5 carrinhos e miniatura vermelha.",
  },
  {
    src: "/loja/kit-carrinhos-hw-6.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Mãe e criança segurando embalagem Hot Wheels Car Meet com 5 carrinhos perto da pista de brinquedo.",
  },
  FOTO_CARRINHOS_MODELOS,
  FOTO_ANTIGAMENTE,
];

const FOTOS_HOT_WHEELS_1 = [
  {
    src: "/loja/carrinho-hw-1.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menino segurando cartela original Hot Wheels com 1 carrinho e miniatura amarela na outra mão.",
  },
  {
    src: "/loja/carrinho-hw-2.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menina segurando cartela original Hot Wheels com 1 carrinho e miniatura amarela na outra mão.",
  },
  {
    src: "/loja/carrinho-hw-3.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Cartela original Hot Wheels com miniatura metálica acompanhada de carrinhos sortidos.",
  },
  {
    src: "/loja/carrinho-hw-4.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Família com duas crianças exibindo carrinhos Hot Wheels em volta da mesa.",
  },
  {
    src: "/loja/carrinho-hw-5.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Avó com duas crianças segurando carrinhos Hot Wheels sobre a mesa.",
  },
  FOTO_CARRINHOS_MODELOS,
  FOTO_ANTIGAMENTE,
];

const FOTOS_LIGA_DA_JUSTICA = [
  {
    src: "/loja/kit-liga-justica-1.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menina segurando cartela Candide Hero Machine 5 Pack Liga da Justiça e carrinho vermelho do Flash.",
  },
  {
    src: "/loja/kit-liga-justica-2.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Menino segurando cartela Candide Hero Machine 5 Pack Liga da Justiça e carrinho vermelho na outra mão.",
  },
  {
    src: "/loja/kit-liga-justica-3.webp",
    largura: 1200,
    altura: 1200,
    inteira: true,
    descricao:
      "Embalagem Candide Hero Machine 5 Pack em metal com 5 carrinhos temáticos da Liga da Justiça.",
  },
  {
    src: "/loja/kit-liga-justica-4.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Quatro carrinhos metálicos fora da embalagem nos temas Superman, Aquaman, Flash e Lanterna Verde.",
  },
  {
    src: "/loja/kit-liga-justica-5.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Mãe e criança segurando cartela Liga da Justiça com 5 carrinhos no quarto de brinquedos.",
  },
  {
    src: "/loja/kit-liga-justica-6.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Pais e duas crianças brincando com os carrinhos da Liga da Justiça sobre a mesa.",
  },
  FOTO_ANTIGAMENTE,
];

const FOTOS_BLOCOS = [
  FOTO_BLOCOS_PACK,
  {
    src: "/loja/blocos-2.webp",
    largura: 1600,
    altura: 1200,
    descricao:
      "Construções montadas com blocos coloridos: casa, girafas, torre, caminhão e helicóptero.",
  },
  {
    src: "/loja/blocos-3.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Três crianças brincando no piso de madeira montando torres e casinhas com blocos coloridos.",
  },
  {
    src: "/loja/blocos-4.webp",
    largura: 1200,
    altura: 1200,
    descricao:
      "Pais e duas crianças montando torres e carrinhos com os blocos de encaixe no chão.",
  },
  {
    src: "/loja/blocos-5.webp",
    largura: 1200,
    altura: 1200,
    descricao: "Peças grandes e coloridas de blocos de montar sobre o chão.",
  },
];

// Arte conceitual de breve lançamento para temas que ainda não têm fotos finais.
function arteDeLancamento(cor) {
  return {
    src: `/loja/tabuleiro-${cor}-lancamento.webp`,
    largura: 1600,
    altura: 1200,
    descricao: `Arte de breve lançamento do Tabuleiro Super Pista ${cor}, com a sacola oficial e as quatro peças na cor ${cor}.`,
    ilustrativa: true,
  };
}

function lancamentoDoTema(tema) {
  return {
    titulo: `Breve lançamento: Tema ${tema}`,
    texto: `A SUPERPISTA Tema ${tema} será uma mini cidade diferente das que já estão anunciadas no site, com pistas e edifícios exclusivos para este tema.`,
    atencaoTitulo: "Atenção para não comprar errado:",
    atencaoTexto:
      "as cores dos temas é que diferenciam o conteúdo e construções de cada mini cidade. Para saber mais, leia a descrição do item desejado.",
  };
}

// Os preços (`preco`, `precoAntes`, `economia` e `parcelas`) ficam centralizados
// aqui para facilitar ajustes frequentes de vendas e futura edição pelo painel
// administrativo. Sempre que `preco` (valor à vista) mudar, o produto no painel
// da AbacatePay precisa ser atualizado com o mesmo valor em centavos, e `parcelas`
// deve refletir o máximo de parcelas (mínimo R$ 10,00) com `passFeesToCustomer: true`.
function tabuleiro({
  cor,
  tinta,
  resumo,
  fotos,
  emBreve = false,
  avisoLancamento = null,
}) {
  return {
    slug: `tabuleiro-${cor.toLowerCase()}`,
    colecao: TABULEIROS,
    nome: `Tabuleiro Super Pista ${cor}`,
    nomeCurto: `Tabuleiro ${cor}`,
    cor: { nome: cor, tinta },
    resumo,
    preco: 24990,
    precoAntes: 34900,
    parcelas: { vezes: 12, valor: 2527, total: 30316 },
    // o nome ou apelido da criança sai impresso numa das peças, sem custo
    aceitaNome: true,
    // o pedido gera o código que ativa o aplicativo de Realidade Aumentada
    comAplicativo: true,
    tabuleiros: [cor],
    fotos,
    emBreve,
    avisoLancamento,
    itens: ITENS_DO_TABULEIRO,
    garantias: [
      "Com o aplicativo de Realidade Aumentada (consulte os aparelhos compatíveis na descrição)",
      "Feito sob encomenda (até 2 dias úteis para produção e despacho após confirmação do pagamento)",
      "Garantia legal de 90 dias; trocas e devoluções conforme política da loja",
    ],
  };
}

function kit({
  slug,
  nome,
  nomeCurto = nome,
  resumo = "",
  preco = null,
  precoAntes = null,
  parcelas = null,
  economia = null,
  fotos,
  emBreve = false,
  aceitaNome = false,
  comAplicativo = false,
  tabuleiros = null,
  combinacoesTabuleiros = null,
  cor = null,
  avisoLancamento = null,
}) {
  return {
    slug,
    colecao: KITS,
    nome,
    nomeCurto,
    resumo,
    preco,
    precoAntes,
    parcelas,
    economia,
    aceitaNome,
    comAplicativo,
    tabuleiros,
    combinacoesTabuleiros,
    cor,
    fotos,
    emBreve,
    avisoLancamento,
    garantias: comAplicativo
      ? [
          "Com o aplicativo de Realidade Aumentada (consulte os aparelhos compatíveis na descrição)",
          "Feito sob encomenda (até 2 dias úteis para produção e despacho após confirmação do pagamento)",
          "Garantia legal de 90 dias; trocas e devoluções conforme política da loja",
        ]
      : [
          "Pronta entrega (até 2 dias úteis para preparação e despacho após confirmação do pagamento)",
          "Até 7 dias corridos para devolução e garantia legal de 90 dias",
        ],
  };
}

// As cores são as mesmas das letras do nome impresso no tabuleiro.
const PRODUTOS = [
  tabuleiro({
    cor: "Vermelho",
    tinta: "#e4002b",
    resumo:
      "A cidade vermelha tem praça, banco, hospital, escola, academia e estádio, em quatro peças de MDF. A criança brinca com os brinquedos que já tem e, com o aplicativo de Realidade Aumentada, vê a cidade de pé em 3D no celular.",
    fotos: FOTOS_DO_VERMELHO,
  }),
  tabuleiro({
    cor: "Amarelo",
    tinta: "#ffd100",
    resumo:
      "A cidade amarela do Super Pista tem piscina, posto de gasolina, petshop com veterinária, apartamentos, praça e prédios comerciais em quatro peças de MDF. Com o aplicativo de Realidade Aumentada, ela aparece de pé em 3D no celular.",
    fotos: FOTOS_DO_AMARELO,
  }),
  tabuleiro({
    cor: "Verde",
    tinta: "#00a94f",
    resumo:
      "A cidade verde do Super Pista, diferente das outras três, com pista de carrinhos em quatro peças de MDF. Com o aplicativo de Realidade Aumentada, ela aparece de pé em 3D no celular.",
    fotos: [arteDeLancamento("verde")],
    emBreve: true,
    avisoLancamento: lancamentoDoTema("Verde"),
  }),
  tabuleiro({
    cor: "Azul",
    tinta: "#0057d8",
    resumo:
      "A cidade azul do Super Pista, diferente das outras três, com pista de carrinhos em quatro peças de MDF. Com o aplicativo de Realidade Aumentada, ela aparece de pé em 3D no celular.",
    fotos: [arteDeLancamento("azul")],
    emBreve: true,
    avisoLancamento: lancamentoDoTema("Azul"),
  }),
  kit({
    slug: "kit-super-duplo",
    nome: "Kit A — Tabuleiro Vermelho e Amarelo + Blocos + 5 Hot Wheels + 5 Liga da Justiça",
    nomeCurto: "Kit A — Combo Duplo",
    resumo:
      "Combo completo com 1 Tabuleiro Vermelho e 1 Tabuleiro Amarelo (ou 2 do mesmo tema), 1 pacote de Blocos de Montar com 284 peças, 5 carrinhos Hot Wheels originais e 5 carrinhos Liga da Justiça Candide. Com aplicativo de Realidade Aumentada e personalização gratuita dos nomes.",
    preco: 73450,
    precoAntes: 84990,
    parcelas: { vezes: 12, valor: 7414, total: 88963 },
    economia: 11540,
    fotos: FOTOS_DO_KIT_A,
    aceitaNome: true,
    comAplicativo: true,
    tabuleiros: ["Vermelho", "Amarelo"],
    combinacoesTabuleiros: [
      {
        id: "vermelho-amarelo",
        rotulo: "1 Tabuleiro Vermelho + 1 Tabuleiro Amarelo",
        tabuleiros: ["Vermelho", "Amarelo"],
      },
      {
        id: "vermelho-vermelho",
        rotulo: "2 Tabuleiros Vermelhos",
        tabuleiros: ["Vermelho", "Vermelho"],
      },
      {
        id: "amarelo-amarelo",
        rotulo: "2 Tabuleiros Amarelos",
        tabuleiros: ["Amarelo", "Amarelo"],
      },
    ],
  }),
  kit({
    slug: "kit-tabuleiro-vermelho",
    nome: "Kit B — Tabuleiro Vermelho + Blocos + 5 Carrinhos",
    nomeCurto: "Kit B — Tabuleiro Vermelho",
    resumo:
      "Kit com 1 Tabuleiro Super Pista Vermelho em MDF (76 × 76 cm montado), 5 carrinhos Hot Wheels originais Mattel e 1 pacote de Blocos de Montar educativos Matrix com 284 peças. Acompanha sacola reforçada, nome da criança grátis e aplicativo de Realidade Aumentada.",
    preco: 41470,
    precoAntes: 48990,
    parcelas: { vezes: 12, valor: 4189, total: 50260 },
    economia: 7520,
    fotos: FOTOS_DO_KIT_B,
    aceitaNome: true,
    comAplicativo: true,
    tabuleiros: ["Vermelho"],
    cor: { nome: "Vermelho", tinta: "#e4002b" },
  }),
  kit({
    slug: "kit-tabuleiro-amarelo",
    nome: "Kit C — Tabuleiro Amarelo + Blocos + 5 Carrinhos",
    nomeCurto: "Kit C — Tabuleiro Amarelo",
    resumo:
      "Kit com 1 Tabuleiro Super Pista Amarelo em MDF (76 × 76 cm montado), 5 carrinhos Hot Wheels originais Mattel e 1 pacote de Blocos de Montar educativos Matrix com 284 peças. Acompanha sacola reforçada, nome da criança grátis e aplicativo de Realidade Aumentada.",
    preco: 41470,
    precoAntes: 48990,
    parcelas: { vezes: 12, valor: 4189, total: 50260 },
    economia: 7520,
    fotos: FOTOS_DO_KIT_C,
    aceitaNome: true,
    comAplicativo: true,
    tabuleiros: ["Amarelo"],
    cor: { nome: "Amarelo", tinta: "#ffd100" },
  }),
  kit({
    slug: "kit-de-carrinhos",
    nome: "Kit 5 Carrinhos Hot Wheels",
    nomeCurto: "Kit 5 Hot Wheels",
    resumo:
      "Conjunto com 5 carrinhos originais Hot Wheels sortidos da Mattel na escala 1:64, lacrados de fábrica. Ideais para corridas e brincadeiras nas ruas e estacionamentos dos tabuleiros Super Pista.",
    preco: 9990,
    parcelas: { vezes: 9, valor: 1305, total: 11738 },
    fotos: FOTOS_HOT_WHEELS_5,
  }),
  kit({
    slug: "carrinho-hot-wheels",
    nome: "Carrinho Hot Wheels (1 unidade)",
    nomeCurto: "Carrinho Hot Wheels",
    resumo:
      "Carrinho original Hot Wheels sortido da Mattel na escala 1:64, novo e fechado na cartela. Ideal para estimular a imaginação e completar as pistas da mini cidade Super Pista.",
    preco: 2790,
    parcelas: { vezes: 2, valor: 1531, total: 3062 },
    fotos: FOTOS_HOT_WHEELS_1,
  }),
  kit({
    slug: "kit-carrinhos-liga-da-justica",
    nome: "Kit 5 Carrinhos Liga da Justiça",
    nomeCurto: "Kit 5 Liga da Justiça",
    resumo:
      "Kit com 5 mini carrinhos metálicos Candide Hero Machine com fricção (pull back) na escala 1:64, inspirados em Batman, Superman, Flash, Aquaman e Lanterna Verde.",
    preco: 6990,
    parcelas: { vezes: 6, valor: 1319, total: 7912 },
    fotos: FOTOS_LIGA_DA_JUSTICA,
  }),
  kit({
    slug: "kit-de-blocos",
    nome: "Kit Blocos de Montar",
    nomeCurto: "Blocos de Montar",
    resumo:
      "Pacotão de bloquinhos de montar educativos Matrix com 284 peças atóxicas em cores sortidas, incluindo boneco, rodas, eixos e acessórios, com certificado INMETRO 005609/2022.",
    preco: 6490,
    parcelas: { vezes: 6, valor: 1226, total: 7351 },
    fotos: FOTOS_BLOCOS,
  }),
];

export function todosOsProdutos() {
  return PRODUTOS;
}

const PRODUTO_POR_SLUG = new Map(
  PRODUTOS.map((produto) => [produto.slug, produto]),
);

export function produtosDaColecao(colecao) {
  return PRODUTOS.filter((produto) => produto.colecao === colecao);
}

export function produtoPorSlug(slug) {
  return PRODUTO_POR_SLUG.get(slug) ?? null;
}

export function combinacaoDeTabuleiros(produto, idCombinacao) {
  const combinacoes = produto?.combinacoesTabuleiros;
  if (!Array.isArray(combinacoes) || combinacoes.length === 0) {
    return null;
  }

  return (
    combinacoes.find((opcao) => opcao.id === idCombinacao) ?? combinacoes[0]
  );
}
