import abacatepay from "infra/abacatepay.js";
import payment from "models/payment.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";

jest.mock("infra/abacatepay.js", () => ({
  __esModule: true,
  default: {
    getProduct: jest.fn(),
    createCustomer: jest.fn(),
    createCheckout: jest.fn(),
  },
}));

describe("models/payment.js", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe(".maxInstallments()", () => {
    test.each([
      [500, 1],
      [1000, 1],
      [5990, 5],
      [11999, 11],
      [12000, 12],
      [24900, 12],
      [99900, 12],
    ])("with a total of %i cents", (total, esperado) => {
      expect(payment.maxInstallments(total)).toBe(esperado);
    });
  });

  describe(".productIdVariable()", () => {
    test("is named after the product", () => {
      const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);

      expect(payment.productIdVariable(tabuleiro)).toBe(
        "ABACATEPAY_PRODUCT_TABULEIRO_VERMELHO",
      );
    });
  });

  describe(".openCheckout()", () => {
    test("envia passFeesToCustomer: true e respeita maxInstallments do total", async () => {
      const carrinho = produtoPorSlug("carrinho-hot-wheels");
      const productId = process.env[payment.productIdVariable(carrinho)];

      abacatepay.getProduct.mockResolvedValueOnce({
        id: productId,
        price: carrinho.preco,
      });
      abacatepay.createCustomer.mockResolvedValueOnce({ id: "cust_unit_1" });
      abacatepay.createCheckout.mockResolvedValueOnce({
        id: "bill_unit_1",
        amount: carrinho.preco,
        url: "https://app.abacatepay.com/pay/bill_unit_1",
        devMode: true,
      });

      const result = await payment.openCheckout({
        id: "11111111-1111-4111-8111-111111111111",
        code: "SP-UNIT01",
        total: carrinho.preco,
        items: [{ slug: carrinho.slug, quantity: 1 }],
        customer: {
          name: "Marina Albuquerque",
          email: "marina@example.com",
          phone: "11987654321",
          tax_id: "52998224725",
        },
      });

      expect(abacatepay.createCheckout).toHaveBeenCalledWith(
        expect.objectContaining({
          card: {
            maxInstallments: 2,
            passFeesToCustomer: true,
          },
        }),
      );
      expect(result.url).toContain("skip_address=true");
    });
  });
});
