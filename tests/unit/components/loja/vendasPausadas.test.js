import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AvisoLojaPausada from "components/loja/AvisoLojaPausada.js";
import ColocarNaSacola from "components/loja/ColocarNaSacola.js";
import Compra, { FaixaDosNomes } from "components/loja/Compra.js";
import Oferta from "components/landing/Oferta.js";
import CabecalhoPresente from "components/landingPresente/CabecalhoPresente.js";
import HeroPresente from "components/landingPresente/HeroPresente.js";
import FechamentoPresente from "components/landingPresente/FechamentoPresente.js";
import ControleDaLoja from "components/vendas/ControleDaLoja.js";
import Sacola from "pages/sacola/index.js";
import Checkout from "pages/checkout/index.js";
import Pedido from "pages/pedido/[id].js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import {
  AVISO_VENDAS_PAUSADAS,
  ROTULO_VENDAS_PAUSADAS,
  TITULO_VENDAS_PAUSADAS,
} from "components/loja/useLojaPausada.js";

let mockSwrDados = { sales_paused: false, updated_at: null };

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
    mutate: jest.fn(),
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

function extrairPrimeiroBotao(html, texto) {
  const botoes = html.match(/<button\b[^>]*>[\s\S]*?<\/button>/g) ?? [];
  const encontrado = botoes.find((botao) => botao.includes(texto));
  expect(encontrado).toBeDefined();
  return encontrado;
}

describe("Pausa global dos anúncios na vitrine, checkout e painel admin", () => {
  beforeEach(() => {
    const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
    mockSwrDados = { sales_paused: false, updated_at: null };
    Object.assign(mockEstadoSacola, {
      pronto: true,
      itens: [itemNaSacola(SLUG_DO_TABULEIRO)],
      quantidade: 1,
      subtotal: tabuleiro.preco,
      frete: 0,
      total: tabuleiro.preco,
      vazia: false,
    });
    mockEstadoPedido.pedido = {
      id: "pedido-1",
      codigo: "SP-123456",
      situacao: "pending",
      etapa: 0,
      deTeste: false,
      linkDePagamento: "https://example.com/pagar",
      feitoEm: "2026-12-01T12:00:00.000Z",
      itens: [itemNaSacola(SLUG_DO_TABULEIRO)],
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
    };
  });

  test("AvisoLojaPausada renderiza aviso acessível com título e texto", () => {
    const html = renderToStaticMarkup(
      <AvisoLojaPausada variante="escuro" compacto />,
    );

    expect(html).toContain('role="status"');
    expect(html).toContain(TITULO_VENDAS_PAUSADAS);
    expect(html).toContain(AVISO_VENDAS_PAUSADAS);
  });

  test("vitrine, páginas de produto e landings exibem CTAs ativos por padrão e bloqueiam quando pausado", () => {
    const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
    const carrinho = produtoPorSlug("carrinho-hot-wheels");

    expect(
      renderToStaticMarkup(<ColocarNaSacola produto={carrinho} />),
    ).toContain("Colocar no carrinho");
    expect(renderToStaticMarkup(<Sacola />)).toContain('href="/checkout"');
    expect(renderToStaticMarkup(<Pedido />)).toContain("Pagar agora");

    mockSwrDados = {
      sales_paused: true,
      updated_at: "2026-12-21T15:00:00.000Z",
    };

    const htmlCartao = renderToStaticMarkup(
      <ColocarNaSacola produto={carrinho} />,
    );
    expect(extrairPrimeiroBotao(htmlCartao, ROTULO_VENDAS_PAUSADAS)).toContain(
      "disabled",
    );

    const htmlCompra = renderToStaticMarkup(
      <Compra produto={tabuleiro} compacto />,
    );
    expect(htmlCompra).toContain(TITULO_VENDAS_PAUSADAS);
    expect(extrairPrimeiroBotao(htmlCompra, ROTULO_VENDAS_PAUSADAS)).toContain(
      "disabled",
    );

    const htmlFaixa = renderToStaticMarkup(
      <FaixaDosNomes produto={tabuleiro} />,
    );
    expect(extrairPrimeiroBotao(htmlFaixa, ROTULO_VENDAS_PAUSADAS)).toContain(
      "disabled",
    );

    const htmlOferta = renderToStaticMarkup(<Oferta />);
    expect(htmlOferta).toContain(AVISO_VENDAS_PAUSADAS);
    expect(extrairPrimeiroBotao(htmlOferta, ROTULO_VENDAS_PAUSADAS)).toContain(
      "disabled",
    );
    expect(htmlOferta).not.toContain("Vai para o carrinho com o nome");

    expect(renderToStaticMarkup(<CabecalhoPresente />)).toContain(
      "Vendas pausadas",
    );
    const htmlHeroPresente = renderToStaticMarkup(<HeroPresente />);
    expect(
      extrairPrimeiroBotao(htmlHeroPresente, ROTULO_VENDAS_PAUSADAS),
    ).toContain("disabled");
    const htmlFechamentoPresente = renderToStaticMarkup(<FechamentoPresente />);
    expect(
      extrairPrimeiroBotao(htmlFechamentoPresente, ROTULO_VENDAS_PAUSADAS),
    ).toContain("disabled");

    const htmlSacola = renderToStaticMarkup(<Sacola />);
    expect(htmlSacola).not.toContain('href="/checkout"');
    expect(extrairPrimeiroBotao(htmlSacola, ROTULO_VENDAS_PAUSADAS)).toContain(
      "disabled",
    );

    const htmlCheckout = renderToStaticMarkup(<Checkout />);
    expect(
      extrairPrimeiroBotao(htmlCheckout, ROTULO_VENDAS_PAUSADAS),
    ).toContain("disabled");

    const htmlPedido = renderToStaticMarkup(<Pedido />);
    expect(htmlPedido).not.toContain("Pagar agora");
    expect(extrairPrimeiroBotao(htmlPedido, ROTULO_VENDAS_PAUSADAS)).toContain(
      "disabled",
    );
  });

  test("ControleDaLoja respeita permissão e exibe estados ativo, pausado e confirmação inline", () => {
    expect(renderToStaticMarkup(<ControleDaLoja podeGerenciar={false} />)).toBe(
      "",
    );

    const htmlAtivo = renderToStaticMarkup(<ControleDaLoja podeGerenciar />);
    expect(htmlAtivo).toContain("Anúncios ativos");
    expect(htmlAtivo).toContain("Pausar todos os anúncios");

    mockSwrDados = {
      sales_paused: true,
      updated_at: "2026-12-21T15:00:00.000Z",
    };
    const htmlPausado = renderToStaticMarkup(<ControleDaLoja podeGerenciar />);
    expect(htmlPausado).toContain("Todos os anúncios estão pausados");
    expect(htmlPausado).toContain("Ativar todos os anúncios");

    // Simula o primeiro estado local `confirmando = true` na renderização SSR.
    mockSwrDados = { sales_paused: false, updated_at: null };
    const useStateOriginal = React.useState;
    const spy = jest
      .spyOn(React, "useState")
      .mockImplementationOnce(() => [true, jest.fn()]);
    try {
      const htmlConfirmacao = renderToStaticMarkup(
        <ControleDaLoja podeGerenciar />,
      );
      expect(htmlConfirmacao).toContain("Pausar todos os anúncios?");
      expect(htmlConfirmacao).toContain("Confirmar pausa");
      expect(htmlConfirmacao).toContain("Voltar");
    } finally {
      spy.mockRestore();
      expect(React.useState).toBe(useStateOriginal);
    }
  });
});
