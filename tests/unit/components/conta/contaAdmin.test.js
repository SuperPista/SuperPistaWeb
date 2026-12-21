import { renderToStaticMarkup } from "react-dom/server";
import Conta from "pages/conta/index.js";
import Cabecalho from "components/home/Cabecalho.js";

let mockUsuario = null;
let mockVendas = [];

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/conta",
    isReady: true,
    query: {},
    events: { on: jest.fn(), off: jest.fn() },
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

jest.mock("components/conta/useConta.js", () => ({
  __esModule: true,
  default: () => ({
    usuario: mockUsuario,
    entrou: Boolean(mockUsuario),
    carregando: false,
    sair: jest.fn(),
  }),
}));

jest.mock("components/vendas/useVendas.js", () => ({
  __esModule: true,
  default: () => ({
    vendas: mockVendas,
    semPermissao: false,
    erro: undefined,
    carregando: false,
    atualizarVenda: jest.fn(),
    atualizando: false,
    erroAtualizacao: null,
    avisoAtualizacao: null,
    atualizarPedidos: jest.fn(),
  }),
}));

jest.mock("swr", () => ({
  __esModule: true,
  default: () => ({
    data: [],
    error: null,
    isLoading: false,
  }),
}));

describe("pages/conta/index.js (layout comum vs administrador)", () => {
  test("renderiza layout padrão de Minha conta para cliente comum", () => {
    mockUsuario = {
      id: "user-1",
      username: "cliente",
      email: "cliente@example.com",
      features: [
        "create:session",
        "read:session",
        "update:user",
        "delete:user",
      ],
    };

    const htmlConta = renderToStaticMarkup(<Conta />);
    expect(htmlConta).toContain("Minha conta");
    expect(htmlConta).toContain("Boas-vindas, cliente!");
    expect(htmlConta).not.toContain("Painel administrativo");

    const htmlCabecalho = renderToStaticMarkup(<Cabecalho />);
    expect(htmlCabecalho).toContain('href="/conta"');
    expect(htmlCabecalho).toContain("Minha conta");
    expect(htmlCabecalho).not.toContain("Painel admin");
  });

  test("abre direto o painel administrativo em /conta para usuário admin", () => {
    mockUsuario = {
      id: "admin-1",
      username: "admin",
      email: "admin@superpista.dev",
      features: [
        "create:session",
        "read:session",
        "update:user",
        "delete:user",
        "read:order:all",
        "update:order:all",
      ],
    };
    mockVendas = [
      {
        id: "order-1",
        codigo: "SP-7KQ2MX",
        situacao: "paid",
        etapa: 1,
        deTeste: false,
        linkDePagamento: null,
        feitoEm: "2026-10-28T20:02:56.000Z",
        pagoEm: "2026-10-28T20:05:00.000Z",
        itens: [],
        subtotal: 24990,
        frete: 0,
        total: 24990,
        codigosAtivacao: [],
        cobranca: "bill_abc123",
        comprador: {
          nome: "Marina Albuquerque",
          email: "marina@example.com",
          celular: "(11) 98765-4321",
          cpf: "529.982.247-25",
        },
        entrega: {
          cep: "01310-100",
          rua: "Avenida Paulista",
          numero: "1000",
          complemento: "",
          bairro: "Bela Vista",
          cidade: "São Paulo",
          estado: "SP",
        },
      },
    ];

    const htmlConta = renderToStaticMarkup(<Conta />);
    expect(htmlConta).toContain("Painel administrativo");
    expect(htmlConta).toContain("Buscar pedido");
    expect(htmlConta).toContain("SP-7KQ2MX");
    expect(htmlConta).toContain("Pedidos");
    expect(htmlConta).toContain("Minha conta");
    expect(htmlConta).toContain("Sair");
    expect(htmlConta).toContain("Ressincronizar com AbacatePay");
    expect(htmlConta).toContain("Marcar como reembolsado");
    expect(htmlConta).toContain("Anúncios da loja");
    expect(htmlConta).toContain("Pausar todos os anúncios");
    expect(htmlConta).toContain('aria-label="Atualizar e conferir pendentes"');
    expect(
      htmlConta.indexOf('aria-label="Atualizar e conferir pendentes"'),
    ).toBeLessThan(htmlConta.indexOf(">Pedidos<"));

    const htmlCabecalho = renderToStaticMarkup(<Cabecalho />);
    expect(htmlCabecalho).toContain('href="/conta"');
    expect(htmlCabecalho).toContain("Painel admin");

    mockUsuario = {
      ...mockUsuario,
      features: ["create:session", "read:session", "read:order:all"],
    };
    const htmlLeitura = renderToStaticMarkup(<Conta />);
    expect(htmlLeitura).toContain('aria-label="Atualizar lista"');
    expect(htmlLeitura).not.toContain("Marcar como reembolsado");
    expect(htmlLeitura).not.toContain("Anúncios da loja");
    expect(htmlLeitura).not.toContain("Pausar todos os anúncios");
  });
});
