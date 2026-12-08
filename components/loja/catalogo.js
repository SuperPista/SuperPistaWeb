// Catálogo da loja. Enquanto não existe a API de produtos, é daqui que a
// vitrine, a página do produto, a sacola e a oferta da landing leem nome,
// preço e fotos, e o servidor lê o mesmo arquivo para calcular o pedido.
//
// Há dois tipos de produto. Cada tabuleiro é uma cidade diferente, conhecida
// pela cor, e é um produto à parte, com descrição própria. Os kits são o que
// completa a cidade para quem quer mais brinquedos. Na vitrine todos aparecem
// juntos, na mesma prateleira.
//
// Só o tabuleiro vermelho está à venda. Os outros levam `emBreve: true`:
// aparecem na vitrine sem preço e sem botão de compra, e o servidor recusa o
// pedido que vier com eles.
//
// Os valores ficam em centavos (components/loja/dinheiro.js). O preço do
// tabuleiro vermelho é o do produto dele na AbacatePay, e o servidor confere
// os dois antes de cobrar (models/payment.js).
//
// TODO: o parcelamento e os preços dos produtos que vêm em breve ainda são de
// exemplo.
// TODO: os tabuleiros verde e azul ainda não têm descrição completa nem
// fotos finais das peças abertas; usam artes de breve lançamento com
// `ilustrativa: true` (e os dois kits usam recortes ilustrativos) até as fotos
// definitivas chegarem.
// TODO: confirmar se as cidades verde e azul vêm com os mesmos itens na sacola
// e se aceitam o nome da criança. Vermelho e amarelo já têm descrição oficial.
export const TABULEIROS = "tabuleiros";
export const KITS = "kits";

// O tabuleiro vermelho é o que aparece na landing e nas fotos do site.
export const SLUG_DO_TABULEIRO = "tabuleiro-vermelho";

// O frete é grátis para todo o Brasil, então não há cálculo por CEP.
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
      "código de ativação no pedido para usar o aplicativo em até 2 dispositivos Android permanentes (versão para Apple em breve)",
  },
  {
    quantidade: "Grátis",
    descricao: "nome ou apelido da criança numa das peças, se você quiser",
  },
];

const FOTOS_DO_VERMELHO = [
  {
    src: "/loja/tabuleiro-vermelho-montado.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "As quatro peças do tabuleiro vermelho montadas no chão, com ruas, praça, estádio, hospital, escola e o círculo com o nome Kauan.",
  },
  {
    src: "/loja/tabuleiro-vermelho-sacola.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "Sacola oficial do Super Pista em cima do tabuleiro montado, cercada por brinquedos, blocos e carrinhos.",
  },
  {
    src: "/loja/tabuleiro-vermelho-pecas.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "As quatro peças em MDF do tabuleiro vermelho separadas sobre o piso de madeira, antes de encaixar.",
  },
  {
    src: "/loja/tabuleiro-vermelho-brinquedos.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "Tabuleiro montado com carrinhos, pista elevada, casinhas e bonecos espalhados pelas ruas.",
  },
  {
    src: "/loja/tabuleiro-vermelho-3d.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "A cidade do tabuleiro vermelho em 3D com Realidade Aumentada, com prédios, sol e nuvens de pé sobre as ruas.",
  },
  {
    src: "/loja/tabuleiro-vermelho-perspectiva.webp",
    largura: 1600,
    altura: 893,
    descricao:
      "Tabuleiro vermelho montado visto de frente sobre o piso de madeira.",
  },
];

const FOTOS_DO_AMARELO = [
  {
    src: "/loja/tabuleiro-amarelo-montado.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "As quatro peças do tabuleiro amarelo montadas no chão, com praça, piscina, posto de gasolina, petshop e o círculo com o nome Murilo.",
  },
  {
    src: "/loja/tabuleiro-amarelo-pecas.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "As quatro peças em MDF do tabuleiro amarelo separadas sobre o piso de madeira, antes de encaixar.",
  },
  {
    src: "/loja/tabuleiro-amarelo-3d.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "A cidade do tabuleiro amarelo em Realidade Aumentada 3D, com prédios, heliponto, torre cilíndrica e sol de pé sobre as ruas.",
  },
  {
    src: "/loja/tabuleiro-amarelo-perspectiva.webp",
    largura: 1600,
    altura: 1600,
    descricao:
      "Tabuleiro amarelo montado visto de frente sobre o piso de madeira.",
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

// Cada tabuleiro é uma cidade diferente, conhecida pela cor.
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
    parcelas: { vezes: 12, valor: 2430 },
    // o nome ou apelido da criança sai impresso numa das peças, sem custo
    aceitaNome: true,
    // o pedido gera o código que ativa o aplicativo de Realidade Aumentada
    comAplicativo: true,
    fotos,
    emBreve,
    avisoLancamento,
    itens: ITENS_DO_TABULEIRO,
    garantias: [
      "Com o aplicativo de Realidade Aumentada (Android na Play Store; Apple em breve)",
      "Feito sob encomenda (até 2 dias úteis para produção)",
      "Frete grátis para todo o Brasil",
      "Sete dias para devolver",
    ],
  };
}

function kit({ slug, nome, resumo, preco, fotos, emBreve = false }) {
  return {
    slug,
    colecao: KITS,
    nome,
    nomeCurto: nome,
    resumo,
    preco,
    aceitaNome: false,
    comAplicativo: false,
    fotos,
    emBreve,
    garantias: ["Frete grátis para todo o Brasil", "Sete dias para devolver"],
  };
}

// As cores são as mesmas das letras do nome impresso no tabuleiro.
const PRODUTOS = [
  tabuleiro({
    cor: "Vermelho",
    tinta: "#e4002b",
    resumo:
      "A cidade vermelha tem praça, banco, hospital, escola, academia e estádio, em quatro peças de MDF. A criança brinca com os brinquedos que já tem e, com o aplicativo de Realidade Aumentada (disponível para Android; Apple em breve), vê a cidade de pé em 3D no celular.",
    fotos: FOTOS_DO_VERMELHO,
  }),
  tabuleiro({
    cor: "Amarelo",
    tinta: "#ffd100",
    resumo:
      "A cidade amarela do Super Pista tem piscina, posto de gasolina, petshop com veterinária, apartamentos, praça e prédios comerciais em quatro peças de MDF. Com o aplicativo de Realidade Aumentada (disponível para Android; Apple em breve), ela aparece de pé em 3D no celular.",
    fotos: FOTOS_DO_AMARELO,
    emBreve: true,
  }),
  tabuleiro({
    cor: "Verde",
    tinta: "#00a94f",
    resumo:
      "A cidade verde do Super Pista, diferente das outras três, com pista de carrinhos em quatro peças de MDF. Com o aplicativo de Realidade Aumentada (disponível para Android; Apple em breve), ela aparece de pé em 3D no celular.",
    fotos: [arteDeLancamento("verde")],
    emBreve: true,
    avisoLancamento: lancamentoDoTema("Verde"),
  }),
  tabuleiro({
    cor: "Azul",
    tinta: "#0057d8",
    resumo:
      "A cidade azul do Super Pista, diferente das outras três, com pista de carrinhos em quatro peças de MDF. Com o aplicativo de Realidade Aumentada (disponível para Android; Apple em breve), ela aparece de pé em 3D no celular.",
    fotos: [arteDeLancamento("azul")],
    emBreve: true,
    avisoLancamento: lancamentoDoTema("Azul"),
  }),
  kit({
    slug: "kit-de-carrinhos",
    nome: "Kit de carrinhos",
    resumo:
      "Carrinhos para as ruas, os estacionamentos e a pista do tabuleiro Super Pista.",
    preco: 5990,
    emBreve: true,
    fotos: [
      {
        src: "/loja/kit-de-carrinhos.webp",
        largura: 960,
        altura: 720,
        descricao:
          "Três carrinhos de brinquedo, um preto, um laranja e um amarelo, ao lado do tabuleiro Super Pista.",
        ilustrativa: true,
      },
    ],
  }),
  kit({
    slug: "kit-de-blocos",
    nome: "Kit de blocos de montar",
    resumo:
      "Blocos de montar para levantar casas e prédios em cima da cidade do tabuleiro.",
    preco: 7990,
    emBreve: true,
    fotos: [
      {
        src: "/loja/kit-de-blocos.webp",
        largura: 960,
        altura: 720,
        descricao:
          "Casinhas montadas com blocos de montar ao lado do tabuleiro Super Pista.",
        ilustrativa: true,
      },
    ],
  }),
];

export function todosOsProdutos() {
  return PRODUTOS;
}

export function produtosDaColecao(colecao) {
  return PRODUTOS.filter((produto) => produto.colecao === colecao);
}

export function produtoPorSlug(slug) {
  return PRODUTOS.find((produto) => produto.slug === slug) ?? null;
}
