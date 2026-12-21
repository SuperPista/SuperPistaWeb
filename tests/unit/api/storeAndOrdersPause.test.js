import storeHandler from "pages/api/v1/store/index.js";
import ordersHandler from "pages/api/v1/orders/index.js";
import session from "models/session.js";
import user from "models/user.js";
import storeStatus from "models/storeStatus.js";
import auditLog from "models/auditLog.js";
import order from "models/order.js";
import payment from "models/payment.js";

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

jest.mock("models/storeStatus.js", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    isPaused: jest.fn(),
    setPaused: jest.fn(),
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
    prepare: jest.fn(),
    create: jest.fn(),
    findAll: jest.fn(),
    toPublic: jest.fn((value) => value),
  },
}));

jest.mock("models/payment.js", () => ({
  __esModule: true,
  default: {
    openCheckout: jest.fn(),
  },
}));

function criarMockHttp({
  method = "GET",
  url = "/api/v1/store",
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
    body,
    cookies,
    headers,
    socket: { remoteAddress: "127.0.0.1" },
  };

  return { req, res };
}

describe("API /api/v1/store e bloqueio em POST /api/v1/orders", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("GET /api/v1/store é público e retorna o estado atual com Cache-Control no-store", async () => {
    storeStatus.get.mockResolvedValueOnce({
      sales_paused: false,
      updated_at: null,
    });

    const { req, res } = criarMockHttp({ method: "GET" });
    await storeHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ sales_paused: false, updated_at: null });
    expect(res.getHeader("cache-control")).toContain("no-store");
  });

  test("PATCH /api/v1/store exige permissão update:order:all", async () => {
    const { req: reqAnon, res: resAnon } = criarMockHttp({
      method: "PATCH",
      body: { sales_paused: true },
    });
    await storeHandler(reqAnon, resAnon);

    expect(resAnon.statusCode).toBe(403);
    expect(storeStatus.setPaused).not.toHaveBeenCalled();

    session.findOneValidByToken.mockResolvedValueOnce({ user_id: "user-1" });
    user.findOneById.mockResolvedValueOnce({
      id: "user-1",
      features: ["read:session", "read:order:all"],
    });

    const { req: reqLeitura, res: resLeitura } = criarMockHttp({
      method: "PATCH",
      cookies: { session_id: "token-leitura" },
      body: { sales_paused: true },
    });
    await storeHandler(reqLeitura, resLeitura);

    expect(resLeitura.statusCode).toBe(403);
    expect(storeStatus.setPaused).not.toHaveBeenCalled();
  });

  test("PATCH /api/v1/store atualiza estado e grava auditLog quando admin tem update:order:all", async () => {
    session.findOneValidByToken.mockResolvedValue({ user_id: "admin-1" });
    user.findOneById.mockResolvedValue({
      id: "admin-1",
      features: ["read:session", "read:order:all", "update:order:all"],
    });

    storeStatus.setPaused.mockResolvedValueOnce({
      sales_paused: true,
      updated_at: "2026-12-21T15:10:00.000Z",
    });

    const { req: reqPausar, res: resPausar } = criarMockHttp({
      method: "PATCH",
      cookies: { session_id: "token-admin" },
      body: { sales_paused: true },
      headers: { "x-real-ip": "203.0.113.10" },
    });
    await storeHandler(reqPausar, resPausar);

    expect(resPausar.statusCode).toBe(200);
    expect(resPausar.body.sales_paused).toBe(true);
    expect(resPausar.getHeader("cache-control")).toContain("no-store");
    expect(storeStatus.setPaused).toHaveBeenCalledWith(true, "admin-1");
    expect(auditLog.record).toHaveBeenCalledWith({
      action: "store.sales_paused",
      actorUserId: "admin-1",
      metadata: { sales_paused: true },
      ip: "203.0.113.10",
    });

    storeStatus.setPaused.mockResolvedValueOnce({
      sales_paused: false,
      updated_at: "2026-12-21T15:11:00.000Z",
    });

    const { req: reqAtivar, res: resAtivar } = criarMockHttp({
      method: "PATCH",
      cookies: { session_id: "token-admin" },
      body: { sales_paused: false },
    });
    await storeHandler(reqAtivar, resAtivar);

    expect(resAtivar.statusCode).toBe(200);
    expect(auditLog.record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: "store.sales_resumed",
        actorUserId: "admin-1",
        metadata: { sales_paused: false },
      }),
    );
  });

  test("POST /api/v1/orders retorna 503 sem chamar prepare/openCheckout quando vendas estão pausadas", async () => {
    storeStatus.isPaused.mockResolvedValueOnce(true);

    const { req, res } = criarMockHttp({
      method: "POST",
      url: "/api/v1/orders",
      body: { customer: {}, items: [] },
    });
    await ordersHandler(req, res);

    expect(res.statusCode).toBe(503);
    expect(res.getHeader("cache-control")).toContain("no-store");
    expect(res.body).toMatchObject({
      name: "ServiceError",
      message: "As vendas estão temporariamente pausadas.",
      status_code: 503,
    });
    expect(order.prepare).not.toHaveBeenCalled();
    expect(payment.openCheckout).not.toHaveBeenCalled();
    expect(order.create).not.toHaveBeenCalled();
  });
});
