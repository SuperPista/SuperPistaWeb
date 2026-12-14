import { renderToStaticMarkup } from "react-dom/server";
import AvisoDoApp, {
  COMPLEMENTO_TABULEIRO_APP,
  TEXTO_AVISO_APP,
  TITULO_AVISO_APP,
} from "components/loja/AvisoDoApp.js";
import Aplicativo, { ETAPAS } from "components/home/Aplicativo.js";
import DescricaoCompleta from "components/loja/DescricaoCompleta.js";
import Compra from "components/loja/Compra.js";
import { PERGUNTAS } from "components/landing/Perguntas.js";
import {
  SLUG_DO_TABULEIRO,
  produtoPorSlug,
  todosOsProdutos,
} from "components/loja/catalogo.js";
import Sacola from "pages/sacola/index.js";
import Checkout from "pages/checkout/index.js";
import Pedido from "pages/pedido/[id].js";
import MeusCodigos from "components/conta/MeusCodigos.js";

const mockEstadoSacola = {
  pronto: true,
  itens: [],
  quantidade: 0,
  subtotal: 0,
  frete: 0,
  total: 0,
  vazia: true,
};

const mockEstadoPedido = {
  pedido: null,
  erro: null,
  carregando: false,
};

let mockSwrDados = [];

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/",
    isReady: true,
    query: { id: "pedido-teste" },
    replace: jest.fn(),
    push: jest.fn(),
  }),
}));

jest.mock("swr", () => ({
  __esModule: true,
  default: () => ({
    data: mockSwrDados,
    error: null,
    isLoading: false,
  }),
}));

jest.mock("components/conta/useConta.js", () => ({
  __esModule: true,
  default: () => ({
    entrou: false,
    usuario: null,
    carregando: false,
    sair: jest.fn(),
  }),
}));

jest.mock("components/loja/useSacola.js", () => {
  const useSacola = (seletor) =>
    seletor({
      pronto: mockEstadoSacola.pronto,
      linhas: [],
      adicionar: jest.fn(),
      mudarQuantidade: jest.fn(),
      remover: jest.fn(),
      esvaziar: jest.fn(),
    });

  return {
    __esModule: true,
    default: useSacola,
    useResumoDaSacola: () => mockEstadoSacola,
  };
});

jest.mock("components/loja/usePedido.js", () => {
  const real = jest.requireActual("components/loja/usePedido.js");
  return {
    __esModule: true,
    ...real,
    default: () => mockEstadoPedido,
    useUltimoPedido: (seletor) =>
      seletor({ id: null, pronto: true, registrar: jest.fn() }),
  };
});

function itemNaSacola(slug) {
  const produto = produtoPorSlug(slug);
  return {
    slug,
    quantidade: 1,
    nome: "",
    artigo: "",
    chave: slug,
    produto,
    valor: produto.preco,
  };
}

function pedidoBase(overrides = {}) {
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
  return {
    id: "pedido-1",
    codigo: "SP-123456",
    situacao: "pending",
    etapa: 0,
    deTeste: false,
    linkDePagamento: "https://example.com/pagar",
    feitoEm: "2026-12-01T12:00:00.000Z",
    itens: [
      {
        slug: tabuleiro.slug,
        nome: "Daniel",
        artigo: "do",
        chave: `${tabuleiro.slug}:do:DANIEL`,
        produto: { nome: tabuleiro.nome },
        quantidade: 1,
        valor: tabuleiro.preco,
      },
    ],
    subtotal: tabuleiro.preco,
    frete: 0,
    total: tabuleiro.preco,
    codigosAtivacao: [],
    comprador: { nome: "Maria Silva" },
    entrega: {
      cep: "01310-100",
      rua: "Avenida Paulista",
      numero: "1000",
      complemento: "",
      bairro: "Bela Vista",
      cidade: "São Paulo",
      estado: "SP",
    },
    ...overrides,
  };
}

describe("Aviso de compatibilidade do aplicativo (Android hoje, Apple em breve)", () => {
  test("AvisoDoApp renderiza título, texto de Android/Apple em breve e complemento opcional", () => {
    const htmlPadrao = renderToStaticMarkup(<AvisoDoApp />);
    expect(htmlPadrao).toContain('role="note"');
    expect(htmlPadrao).toContain(TITULO_AVISO_APP);
    expect(htmlPadrao).toContain(TEXTO_AVISO_APP);
    expect(htmlPadrao).toContain(COMPLEMENTO_TABULEIRO_APP);

    const htmlSemTabuleiro = renderToStaticMarkup(
      <AvisoDoApp variante="amarelo" compacto comTabuleiro={false} />,
    );
    expect(htmlSemTabuleiro).toContain(TITULO_AVISO_APP);
    expect(htmlSemTabuleiro).not.toContain(COMPLEMENTO_TABULEIRO_APP);
  });

  test("Compra exibe o aviso nos tabuleiros (comAplicativo) e não nos kits", () => {
    const htmlTabuleiro = renderToStaticMarkup(
      <Compra produto={produtoPorSlug(SLUG_DO_TABULEIRO)} compacto />,
    );
    expect(htmlTabuleiro).toContain(TITULO_AVISO_APP);

    const htmlKit = renderToStaticMarkup(
      <Compra produto={produtoPorSlug("kit-de-carrinhos")} compacto />,
    );
    expect(htmlKit).not.toContain(TITULO_AVISO_APP);
  });

  test("Sacola (pré-checkout) exibe o aviso quando há tabuleiro no carrinho e omite quando há só kit", () => {
    Object.assign(mockEstadoSacola, {
      pronto: true,
      itens: [itemNaSacola(SLUG_DO_TABULEIRO)],
      quantidade: 1,
      subtotal: 24990,
      frete: 0,
      total: 24990,
      vazia: false,
    });

    const htmlComTabuleiro = renderToStaticMarkup(<Sacola />);
    expect(htmlComTabuleiro).toContain(TITULO_AVISO_APP);
    expect(htmlComTabuleiro).toContain("Fechar pedido");

    Object.assign(mockEstadoSacola, {
      itens: [itemNaSacola("kit-de-carrinhos")],
      subtotal: 5990,
      total: 5990,
    });

    const htmlSoKit = renderToStaticMarkup(<Sacola />);
    expect(htmlSoKit).not.toContain(TITULO_AVISO_APP);
  });

  test("Checkout exibe o aviso antes do botão Ir para o pagamento", () => {
    Object.assign(mockEstadoSacola, {
      pronto: true,
      itens: [itemNaSacola(SLUG_DO_TABULEIRO)],
      quantidade: 1,
      subtotal: 24990,
      frete: 0,
      total: 24990,
      vazia: false,
    });

    const html = renderToStaticMarkup(<Checkout />);
    expect(html).toContain(TITULO_AVISO_APP);
    expect(html).toContain("Ir para o pagamento");
    expect(html.toLowerCase()).not.toContain("frete grátis");
    expect(html).not.toContain("Grátis");
  });

  test("Pedido (pós-checkout) exibe o aviso tanto pendente quanto pago com código", () => {
    mockEstadoPedido.pedido = pedidoBase({ situacao: "pending", etapa: 0 });
    const htmlPendente = renderToStaticMarkup(<Pedido />);
    expect(htmlPendente).toContain(TITULO_AVISO_APP);
    expect(htmlPendente).toContain("Pagar agora");

    mockEstadoPedido.pedido = pedidoBase({
      situacao: "paid",
      etapa: 1,
      codigosAtivacao: [
        { id: "cod-1", code: "SP-ABCDEF-VM", boards: ["Vermelho"] },
      ],
    });
    const htmlPago = renderToStaticMarkup(<Pedido />);
    expect(htmlPago).toContain(TITULO_AVISO_APP);
    expect(htmlPago).toContain("SP-ABCDEF-VM");
  });

  test("MeusCodigos exibe o aviso na conta pós-compra", () => {
    mockSwrDados = [
      {
        id: "cod-1",
        code: "SP-ABCDEF-VM",
        order_code: "SP-123456",
        boards: ["Vermelho"],
        devices_count: 0,
      },
    ];
    const htmlComCodigos = renderToStaticMarkup(<MeusCodigos />);
    expect(htmlComCodigos).toContain(TITULO_AVISO_APP);
    expect(htmlComCodigos).toContain(TEXTO_AVISO_APP);

    mockSwrDados = [];
    const htmlVazio = renderToStaticMarkup(<MeusCodigos />);
    expect(htmlVazio).toContain("até 2 aparelhos compatíveis diferentes");
    expect(htmlVazio).not.toContain("Google Play Store");
  });

  test("Aviso centraliza plataforma enquanto Aplicativo, Perguntas e catálogo ficam neutros", () => {
    expect(ETAPAS[0]).toContain("descrição do produto ou na aba Aplicativo 3D");
    expect(ETAPAS[0]).not.toContain("Google Play Store");
    expect(ETAPAS[0]).not.toContain("Android");
    expect(ETAPAS[0]).not.toContain("Apple");

    const htmlApp = renderToStaticMarkup(<Aplicativo />);
    expect(htmlApp).toContain(TITULO_AVISO_APP);
    expect(htmlApp).toContain(TEXTO_AVISO_APP);

    const htmlDescricao = renderToStaticMarkup(
      <DescricaoCompleta slug="tabuleiro-vermelho" />,
    );
    expect(htmlDescricao).toContain(TITULO_AVISO_APP);
    expect(htmlDescricao).toContain(TEXTO_AVISO_APP);
    expect(htmlDescricao).not.toContain("Apple store");

    const perguntasApp = PERGUNTAS.filter((item) =>
      /aplicativo|celular/i.test(item.pergunta),
    );
    expect(perguntasApp.length).toBeGreaterThan(0);
    const textosFaq = perguntasApp.map((item) => item.resposta).join(" ");
    expect(textosFaq).toContain("descrição do produto ou na aba Aplicativo 3D");
    expect(textosFaq).not.toContain("Google Play Store");
    expect(textosFaq).not.toContain("Android");
    expect(textosFaq).not.toContain("Apple");

    todosOsProdutos()
      .filter((produto) => produto.comAplicativo)
      .forEach((produto) => {
        const garantiasTexto = produto.garantias.join(" ");
        expect(garantiasTexto).toContain("Realidade Aumentada");
        expect(garantiasTexto).not.toContain("Android");
        expect(garantiasTexto).not.toContain("Apple");
      });

    todosOsProdutos()
      .filter((produto) => produto.comAplicativo && produto.resumo)
      .forEach((tabuleiro) => {
        expect(tabuleiro.resumo).toContain("Realidade Aumentada");
        expect(tabuleiro.resumo).not.toContain("Android");
        expect(tabuleiro.resumo).not.toContain("Apple");
      });
  });
});
