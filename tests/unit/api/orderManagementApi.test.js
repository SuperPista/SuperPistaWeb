import orderByIdHandler from "pages/api/v1/orders/[id]/index.js";
import orderEmailHandler from "pages/api/v1/orders/[id]/email/index.js";
import session from "models/session.js";
import user from "models/user.js";
import order from "models/order.js";
import orderEmail from "models/orderEmail.js";
import auditLog from "models/auditLog.js";

jest.mock("models/session.js", () => ({
  __esModule: true,
  default: {
    findOneValidByToken: jest.fn(),
  },
}));

jest.mock("models/user.js", () => ({
  __esModule: true,
  default: {
    findOneById: jest.fn(),
  },
}));

jest.mock("models/auditLog.js", () => ({
  __esModule: true,
  default: {
    record: jest.fn(),
  },
}));

jest.mock("models/order.js", () => ({
  __esModule: true,
  default: {
    findOneById: jest.fn(),
    updateStatusById: jest.fn(),
    updateAdminDetailsById: jest.fn(),
    toPublic: jest.fn((value) => value),
  },
}));

jest.mock("models/orderEmail.js", () => ({
  __esModule: true,
  default: {
    resendActivationCodes: jest.fn(),
    sendShippingNotification: jest.fn(),
  },
}));

jest.mock("models/payment.js", () => ({
  __esModule: true,
  default: {
    refresh: jest.fn((value) => value),
  },
}));

function criarMockHttp({
  method = "PATCH",
  url = "/api/v1/orders/order-1",
  query = { id: "order-1" },
  body = {},
  cookies = {},
  headers = {},
} = {}) {
  const responseHeaders = {};
  const res = {
    statusCode: 200,
    body: null,
    writableEnded: false,
    headersSent: false,
    setHeader(name, value) {
      responseHeaders[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return responseHeaders[name.toLowerCase()];
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = JSON.parse(JSON.stringify(payload));
      this.writableEnded = true;
      this.headersSent = true;
      return this;
    },
    end(payload) {
      if (payload !== undefined) {
        this.body = payload;
      }
      this.writableEnded = true;
      this.headersSent = true;
      return this;
    },
  };

  const req = {
    method,
    url,
    query,
    body,
    cookies,
    headers,
    socket: { remoteAddress: "127.0.0.1" },
  };

  return { req, res };
}

function mockAdmin(
  features = ["read:session", "read:order:all", "update:order:all"],
) {
  session.findOneValidByToken.mockResolvedValueOnce({ user_id: "admin-1" });
  user.findOneById.mockResolvedValueOnce({
    id: "admin-1",
    features,
  });
}

const ORDER_FIXTURE = {
  id: "6f1c2a8e-3b5d-4e7f-9a0b-1c2d3e4f5a6b",
  code: "SP-7KQ2MX",
  status: "paid",
  fulfillment_status: "shipped",
  tracking_code: "BR123456789BR",
  tracking_url: "https://rastreio.example.com/BR123456789BR",
  carrier: "Correios",
  internal_notes: "Embalado",
  shipped_at: "2026-11-01T12:00:00.000Z",
  delivered_at: null,
  activation_email_sent_at: "2026-11-01T10:00:00.000Z",
  shipping_email_sent_at: "2026-11-01T12:05:00.000Z",
  items: [],
  subtotal: 24990,
  shipping: 0,
  total: 24990,
  customer_name: "Marina Albuquerque",
  customer_email: "marina@example.com",
  customer_phone: "11987654321",
  customer_tax_id: "52998224725",
  shipping_address: {},
  abacatepay_checkout_id: "bill_abc",
  payment_url: "https://app.abacatepay.com/pay/bill_abc",
  dev_mode: false,
  paid_at: "2026-11-01T09:59:00.000Z",
  created_at: "2026-11-01T09:55:00.000Z",
  updated_at: "2026-11-01T12:05:00.000Z",
  activation_codes: [],
};

describe("API administrativa de pedidos (PATCH /orders/[id] e POST /orders/[id]/email)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("PATCH /api/v1/orders/[id] atualiza dados operacionais e grava audit_logs", async () => {
    mockAdmin();
    order.updateAdminDetailsById.mockResolvedValueOnce({
      order: ORDER_FIXTURE,
      previousOrder: { fulfillment_status: "in_production" },
      changedFields: ["fulfillment_status", "tracking_code"],
    });

    const { req, res } = criarMockHttp({
      method: "PATCH",
      query: { id: ORDER_FIXTURE.id },
      cookies: { session_id: "token-admin" },
      body: {
        fulfillment_status: "shipped",
        tracking_code: "BR123456789BR",
      },
      headers: { "x-real-ip": "198.51.100.5" },
    });

    await orderByIdHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).not.toHaveProperty("payment_url");
    expect(res.body.fulfillment_status).toBe("shipped");
    expect(res.body.tracking_code).toBe("BR123456789BR");
    expect(auditLog.record).toHaveBeenCalledWith({
      action: "order.updated",
      actorUserId: "admin-1",
      targetOrderId: ORDER_FIXTURE.id,
      metadata: {
        order_code: "SP-7KQ2MX",
        changed_fields: ["fulfillment_status", "tracking_code"],
        from_fulfillment_status: "in_production",
        to_fulfillment_status: "shipped",
        tracking_code: "BR123456789BR",
      },
      ip: "198.51.100.5",
    });
  });

  test("PATCH /api/v1/orders/[id] recusa misturar status de pagamento com dados operacionais", async () => {
    mockAdmin();

    const { req, res } = criarMockHttp({
      method: "PATCH",
      query: { id: ORDER_FIXTURE.id },
      cookies: { session_id: "token-admin" },
      body: {
        status: "refunded",
        internal_notes: "Nota junto",
      },
    });

    await orderByIdHandler(req, res);

    expect(res.statusCode).toBe(400);
    expect(order.updateStatusById).not.toHaveBeenCalled();
    expect(order.updateAdminDetailsById).not.toHaveBeenCalled();
  });

  test("POST /api/v1/orders/[id]/email exige update:order:all e valida type", async () => {
    mockAdmin(["read:session", "read:order:all"]);

    const { req: reqReadOnly, res: resReadOnly } = criarMockHttp({
      method: "POST",
      url: `/api/v1/orders/${ORDER_FIXTURE.id}/email`,
      query: { id: ORDER_FIXTURE.id },
      cookies: { session_id: "token-leitura" },
      body: { type: "activation" },
    });
    await orderEmailHandler(reqReadOnly, resReadOnly);
    expect(resReadOnly.statusCode).toBe(403);

    mockAdmin();
    const { req: reqInvalid, res: resInvalid } = criarMockHttp({
      method: "POST",
      url: `/api/v1/orders/${ORDER_FIXTURE.id}/email`,
      query: { id: ORDER_FIXTURE.id },
      cookies: { session_id: "token-admin" },
      body: { type: "invalido" },
    });
    await orderEmailHandler(reqInvalid, resInvalid);
    expect(resInvalid.statusCode).toBe(400);
  });

  test("POST /api/v1/orders/[id]/email reenvia ativação e envia rastreio com auditoria", async () => {
    mockAdmin();
    orderEmail.resendActivationCodes.mockResolvedValueOnce({
      id: ORDER_FIXTURE.id,
      code: ORDER_FIXTURE.code,
      customer_email: ORDER_FIXTURE.customer_email,
    });
    order.findOneById.mockResolvedValueOnce(ORDER_FIXTURE);

    const { req: reqAct, res: resAct } = criarMockHttp({
      method: "POST",
      url: `/api/v1/orders/${ORDER_FIXTURE.id}/email`,
      query: { id: ORDER_FIXTURE.id },
      cookies: { session_id: "token-admin" },
      body: { type: "activation" },
    });
    await orderEmailHandler(reqAct, resAct);

    expect(resAct.statusCode).toBe(200);
    expect(auditLog.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "order.activation_email_resent",
        actorUserId: "admin-1",
        targetOrderId: ORDER_FIXTURE.id,
      }),
    );

    mockAdmin();
    orderEmail.sendShippingNotification.mockResolvedValueOnce({
      id: ORDER_FIXTURE.id,
      code: ORDER_FIXTURE.code,
      customer_email: ORDER_FIXTURE.customer_email,
      tracking_code: ORDER_FIXTURE.tracking_code,
    });
    order.findOneById.mockResolvedValueOnce(ORDER_FIXTURE);

    const { req: reqShip, res: resShip } = criarMockHttp({
      method: "POST",
      url: `/api/v1/orders/${ORDER_FIXTURE.id}/email`,
      query: { id: ORDER_FIXTURE.id },
      cookies: { session_id: "token-admin" },
      body: { type: "shipping" },
    });
    await orderEmailHandler(reqShip, resShip);

    expect(resShip.statusCode).toBe(200);
    expect(auditLog.record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: "order.shipping_email_sent",
        actorUserId: "admin-1",
        targetOrderId: ORDER_FIXTURE.id,
      }),
    );
  });
});
