import {
  ETAPA_DE_PRODUCAO,
  FILTROS_DE_PRODUCAO,
  FILTROS_DE_VENDA,
  acaoManualDaVenda,
  filtrarVendas,
  mensagemDaSincronizacao,
  pedidosPagos,
  resumirVendas,
  vendaDaApi,
} from "components/vendas/vendas.js";
import { pedidoDaApi } from "components/loja/usePedido.js";

// Um pedido como GET /api/v1/orders devolve.
function pedidoDaLista(overrides = {}) {
  return {
    id: "c1b5e0a4-3f7e-4d38-9a51-0f4c7d2b8e61",
    code: "SP-7KQ2MX",
    status: "paid",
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
    customer_email: "marina@example.com",
    customer_phone: "11987654321",
    customer_tax_id: "52998224725",
    shipping_address: {
      zip_code: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "Apto 12",
      neighborhood: "Bela Vista",
      city: "São Paulo",
      state: "SP",
    },
    abacatepay_checkout_id: "bill_abc123",
    dev_mode: false,
    paid_at: "2026-10-28T20:05:00.000Z",
    created_at: "2026-10-28T20:02:56.000Z",
    updated_at: "2026-10-28T20:05:00.000Z",
    ...overrides,
  };
}

describe("components/vendas/vendas.js", () => {
  describe(".vendaDaApi()", () => {
    test("keeps the order and adds the buyer contact", () => {
      const venda = vendaDaApi(pedidoDaLista());

      expect(venda).toMatchObject({
        codigo: "SP-7KQ2MX",
        situacao: "paid",
        etapa: 1,
        etapaProducao: "awaiting_production",
        deTeste: false,
        total: 24990,
        comprador: {
          nome: "Marina Albuquerque",
          email: "marina@example.com",
          celular: "(11) 98765-4321",
          cpf: "529.982.247-25",
        },
        entrega: { cep: "01310-100", cidade: "São Paulo", estado: "SP" },
        rastreio: { codigo: "", url: "", transportadora: "" },
        observacoesInternas: "",
        cobranca: "bill_abc123",
        pagoEm: "2026-10-28T20:05:00.000Z",
      });
      expect(venda.itens[0]).toMatchObject({
        nome: "Celinha",
        artigo: "da",
        quantidade: 1,
        valor: 24990,
      });
    });

    test("maps fulfillment step, tracking, notes and email timestamps", () => {
      const venda = vendaDaApi(
        pedidoDaLista({
          fulfillment_status: "shipped",
          carrier: "Correios",
          tracking_code: "BR987654321BR",
          tracking_url: "https://rastreio.example.com/BR987654321BR",
          internal_notes: "Enviar cartão de presente",
          shipped_at: "2026-10-29T15:00:00.000Z",
          activation_email_sent_at: "2026-10-28T20:05:10.000Z",
          shipping_email_sent_at: "2026-10-29T15:05:00.000Z",
        }),
      );

      expect(venda).toMatchObject({
        etapa: 3,
        etapaProducao: "shipped",
        rastreio: {
          codigo: "BR987654321BR",
          url: "https://rastreio.example.com/BR987654321BR",
          transportadora: "Correios",
        },
        observacoesInternas: "Enviar cartão de presente",
        enviadoEm: "2026-10-29T15:00:00.000Z",
        emailAtivacaoEnviadoEm: "2026-10-28T20:05:10.000Z",
        emailEnvioEnviadoEm: "2026-10-29T15:05:00.000Z",
      });

      expect(pedidoDaApi(pedidoDaLista({ status: "pending" })).etapa).toBe(0);
      expect(
        pedidoDaApi(pedidoDaLista({ fulfillment_status: "in_production" }))
          .etapa,
      ).toBe(2);
      expect(
        pedidoDaApi(pedidoDaLista({ fulfillment_status: "delivered" })).etapa,
      ).toBe(4);
      expect(
        pedidoDaApi(pedidoDaLista({ status: "cancelled" })).etapa,
      ).toBeNull();
    });
  });

  describe(".resumirVendas()", () => {
    test("adds up only the paid orders that were really charged", () => {
      const vendas = [
        pedidoDaLista({ total: 24990 }),
        pedidoDaLista({ total: 49980 }),
        pedidoDaLista({ status: "pending", total: 24990 }),
        pedidoDaLista({ status: "refunded", total: 24990 }),
        pedidoDaLista({ dev_mode: true, total: 24990 }),
      ].map(vendaDaApi);

      expect(resumirVendas(vendas)).toEqual({
        pagas: 2,
        total: 74970,
        pagasDeTeste: 1,
      });
    });

    test("with no orders", () => {
      expect(resumirVendas([])).toEqual({
        pagas: 0,
        total: 0,
        pagasDeTeste: 0,
      });
    });
  });

  describe(".filtrarVendas()", () => {
    const vendas = [
      "paid",
      "pending",
      "expired",
      "cancelled",
      "refunded",
      "paid",
    ].map((status) => vendaDaApi(pedidoDaLista({ status })));

    test.each([
      ["Tudo", 6],
      ["Pagos", 2],
      ["Falta pagar", 1],
      ["Encerrados", 3],
    ])("%s", (rotulo, esperado) => {
      const filtro = FILTROS_DE_VENDA.find((f) => f.rotulo === rotulo);

      expect(filtrarVendas(vendas, filtro.situacoes)).toHaveLength(esperado);
    });

    test("every status falls in one filter besides Tudo", () => {
      const separados = FILTROS_DE_VENDA.filter((f) => f.situacoes).flatMap(
        (f) => f.situacoes,
      );

      expect(separados.sort()).toEqual(
        ["cancelled", "expired", "paid", "pending", "refunded"].sort(),
      );
    });

    test("filters by search term across order code, customer and activation code", () => {
      const lista = [
        vendaDaApi(
          pedidoDaLista({
            id: "1",
            code: "SP-AAAA11",
            customer_name: "Marina Albuquerque",
            customer_email: "marina@example.com",
            customer_tax_id: "52998224725",
            activation_codes: [{ code: "ABCD-1234" }],
          }),
        ),
        vendaDaApi(
          pedidoDaLista({
            id: "2",
            code: "SP-BBBB22",
            status: "pending",
            customer_name: "Carlos Silva",
            customer_email: "carlos@example.com",
            customer_phone: "11912345678",
            customer_tax_id: "12345678909",
            activation_codes: [{ code: "WXYZ-9876" }],
          }),
        ),
      ];

      expect(filtrarVendas(lista, null, "bbbb22")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "marina")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "carlos@example.com")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "12345678909")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "98765-4321")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "wxyz-9876")).toHaveLength(1);
      expect(filtrarVendas(lista, ["paid"], "carlos")).toHaveLength(0);
    });

    test("filters by fulfillment stage and searches by tracking or internal notes", () => {
      const lista = [
        vendaDaApi(
          pedidoDaLista({
            id: "1",
            status: "paid",
            fulfillment_status: "in_production",
            internal_notes: "Embalar para aniversário",
          }),
        ),
        vendaDaApi(
          pedidoDaLista({
            id: "2",
            status: "paid",
            fulfillment_status: "shipped",
            carrier: "Jadlog",
            tracking_code: "JD123456",
          }),
        ),
        vendaDaApi(
          pedidoDaLista({
            id: "3",
            status: "pending",
            fulfillment_status: "awaiting_production",
          }),
        ),
      ];

      expect(FILTROS_DE_PRODUCAO.map((f) => f.etapa)).toEqual([
        null,
        ...Object.keys(ETAPA_DE_PRODUCAO),
      ]);
      expect(filtrarVendas(lista, null, "", "in_production")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "", "shipped")).toHaveLength(1);
      expect(
        filtrarVendas(lista, null, "", "awaiting_production"),
      ).toHaveLength(0);
      expect(filtrarVendas(lista, null, "jd123456")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "jadlog")).toHaveLength(1);
      expect(filtrarVendas(lista, null, "aniversário")).toHaveLength(1);
    });
  });

  describe(".acaoManualDaVenda()", () => {
    test("returns cancel for pending, refund for paid and null for closed orders", () => {
      expect(acaoManualDaVenda({ situacao: "pending" })).toMatchObject({
        proximaSituacao: "cancelled",
      });
      expect(acaoManualDaVenda({ situacao: "paid" })).toMatchObject({
        proximaSituacao: "refunded",
      });
      expect(acaoManualDaVenda({ situacao: "cancelled" })).toBeNull();
      expect(acaoManualDaVenda({ situacao: "expired" })).toBeNull();
      expect(acaoManualDaVenda({ situacao: "refunded" })).toBeNull();
    });
  });

  describe(".pedidosPagos()", () => {
    test.each([
      [0, "0 pedidos pagos"],
      [1, "1 pedido pago"],
      [2, "2 pedidos pagos"],
    ])("with %i", (quantidade, esperado) => {
      expect(pedidosPagos(quantidade)).toBe(esperado);
    });
  });

  describe(".mensagemDaSincronizacao()", () => {
    test("formats summary messages for empty, updated, unchanged and failed syncs", () => {
      expect(
        mensagemDaSincronizacao({ checked: 0, updated: 0, failed: 0 }),
      ).toBe(
        "Lista atualizada. Nenhum pedido aguardando pagamento para conferir.",
      );
      expect(
        mensagemDaSincronizacao({ checked: 3, updated: 0, failed: 0 }),
      ).toBe("Lista atualizada: 3 pedidos pendentes conferidos.");
      expect(
        mensagemDaSincronizacao({ checked: 1, updated: 1, failed: 0 }),
      ).toBe("Lista atualizada: 1 pedido pendente conferido; 1 atualizado.");
      expect(
        mensagemDaSincronizacao({ checked: 4, updated: 2, failed: 1 }),
      ).toBe(
        "Lista atualizada: 4 pedidos pendentes conferidos; 2 atualizados; 1 não pôde ser conferido.",
      );
    });
  });
});
