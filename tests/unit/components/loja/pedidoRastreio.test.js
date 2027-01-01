import { renderToStaticMarkup } from "react-dom/server";
import Pedido from "pages/pedido/[id].js";
import { pedidoDaApi } from "components/loja/usePedido.js";

let mockPedido = null;

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/pedido/[id]",
    isReady: true,
    query: { id: "order-1" },
    events: { on: jest.fn(), off: jest.fn() },
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

jest.mock("components/loja/usePedido.js", () => {
  const actual = jest.requireActual("components/loja/usePedido.js");
  return {
    __esModule: true,
    ...actual,
    default: () => ({
      pedido: mockPedido,
      erro: undefined,
      carregando: false,
    }),
  };
});

jest.mock("components/loja/useLojaPausada.js", () => {
  const actual = jest.requireActual("components/loja/useLojaPausada.js");
  return {
    __esModule: true,
    ...actual,
    default: () => ({
      vendasPausadas: false,
      carregando: false,
      atualizarEstado: jest.fn(),
    }),
  };
});

jest.mock("components/conta/useConta.js", () => ({
  __esModule: true,
  default: () => ({
    usuario: null,
    entrou: false,
    carregando: false,
    sair: jest.fn(),
  }),
}));

function buildPublicOrder(overrides = {}) {
  return pedidoDaApi({
    id: "order-1",
    code: "SP-7KQ2MX",
    status: "paid",
    fulfillment_status: "shipped",
    tracking_code: "BR123456789BR",
    tracking_url: "https://rastreio.example.com/BR123456789BR",
    carrier: "Correios",
    shipped_at: "2026-10-29T15:00:00.000Z",
    delivered_at: null,
    items: [
      {
        slug: "tabuleiro-vermelho",
        product_name: "Tabuleiro Vermelho",
        child_name: "Celinha",
        article: "da",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
    ],
    subtotal: 24990,
    shipping: 0,
    total: 24990,
    customer_name: "Marina Albuquerque",
    shipping_address: {
      zip_code: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "",
      neighborhood: "Bela Vista",
      city: "São Paulo",
      state: "SP",
    },
    payment_url: null,
    dev_mode: false,
    paid_at: "2026-10-28T20:05:00.000Z",
    created_at: "2026-10-28T20:02:56.000Z",
    activation_codes: [],
    ...overrides,
  });
}

describe("pages/pedido/[id].js (etapa operacional e rastreamento)", () => {
  test("exibe rastreamento e marca a etapa A caminho quando enviado", () => {
    mockPedido = buildPublicOrder();

    const html = renderToStaticMarkup(<Pedido />);
    expect(html).toContain("Rastreamento da entrega");
    expect(html).toContain("Correios");
    expect(html).toContain("BR123456789BR");
    expect(html).toContain('href="https://rastreio.example.com/BR123456789BR"');
    expect(html).toContain("Acompanhar entrega");
    expect(html).toContain("O código de rastreamento foi enviado por e-mail.");
  });

  test("marca a etapa Em produção sem bloco de rastreamento quando ainda não há rastreio", () => {
    mockPedido = buildPublicOrder({
      fulfillment_status: "in_production",
      tracking_code: null,
      tracking_url: null,
      carrier: null,
      shipped_at: null,
    });

    const html = renderToStaticMarkup(<Pedido />);
    expect(html).toContain(
      "As peças estão sendo preparadas e conferidas para despacho.",
    );
    expect(html).not.toContain("Rastreamento da entrega");
  });

  test("marca a etapa Entregue quando finalizado", () => {
    mockPedido = buildPublicOrder({
      fulfillment_status: "delivered",
      delivered_at: "2026-11-02T14:00:00.000Z",
    });

    const html = renderToStaticMarkup(<Pedido />);
    expect(html).toContain("Boa brincadeira!");
    expect(html).toContain("BR123456789BR");
  });
});
