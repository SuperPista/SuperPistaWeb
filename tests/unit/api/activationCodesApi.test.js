import activationCodesHandler from "pages/api/v1/activation-codes/index.js";
import activationCodeByIdHandler from "pages/api/v1/activation-codes/[id]/index.js";
import removeDeviceHandler from "pages/api/v1/activation-codes/[id]/devices/[device_id]/index.js";
import userActivationsHandler from "pages/api/v1/user/activations/index.js";
import session from "models/session.js";
import user from "models/user.js";
import activationCode from "models/activationCode.js";
import activationCodeAdmin from "models/activationCodeAdmin.js";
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

jest.mock("models/activationCode.js", () => ({
  __esModule: true,
  default: {
    findAllByCustomerEmail: jest.fn(),
  },
}));

jest.mock("models/activationCodeAdmin.js", () => ({
  __esModule: true,
  default: {
    listAll: jest.fn(),
    createManual: jest.fn(),
    updateById: jest.fn(),
    removeDevice: jest.fn(),
  },
}));

function criarMockHttp({
  method = "GET",
  url = "/api/v1/activation-codes",
  query = {},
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
  features = [
    "read:session",
    "read:order:all",
    "update:order:all",
    "manage:access:all",
  ],
) {
  session.findOneValidByToken.mockResolvedValueOnce({ user_id: "admin-1" });
  user.findOneById.mockResolvedValueOnce({
    id: "admin-1",
    features,
  });
}

const CODE_FIXTURE = {
  id: "11111111-1111-4111-8111-111111111111",
  code: "7K9X-M2P4",
  board: "vermelho",
  boards: ["vermelho", "amarelo"],
  order_id: null,
  order_code: null,
  order_status: null,
  customer_name: null,
  customer_email: "cliente@example.com",
  is_manual: true,
  note: "Cortesia",
  revoked_at: null,
  created_at: "2026-12-01T12:00:00.000Z",
  devices_count: 0,
  devices: [],
};

describe("API administrativa de acessos (/api/v1/activation-codes)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("bloqueia acesso anônimo e de contas sem manage:access:all", async () => {
    const { req: reqAnon, res: resAnon } = criarMockHttp({ method: "GET" });
    await activationCodesHandler(reqAnon, resAnon);
    expect(resAnon.statusCode).toBe(403);

    mockAdmin(["read:session", "read:order:all", "update:order:all"]);
    const { req: reqSemFeature, res: resSemFeature } = criarMockHttp({
      method: "POST",
      cookies: { session_id: "token-pedidos" },
      body: { boards: ["vermelho"] },
    });
    await activationCodesHandler(reqSemFeature, resSemFeature);
    expect(resSemFeature.statusCode).toBe(403);
    expect(activationCodeAdmin.createManual).not.toHaveBeenCalled();
  });

  test("lista e cria códigos avulsos com auditLog e Cache-Control no-store", async () => {
    mockAdmin();
    activationCodeAdmin.listAll.mockResolvedValueOnce([CODE_FIXTURE]);

    const { req: reqGet, res: resGet } = criarMockHttp({
      method: "GET",
      cookies: { session_id: "token-admin" },
    });
    await activationCodesHandler(reqGet, resGet);
    expect(resGet.statusCode).toBe(200);
    expect(resGet.body).toEqual([CODE_FIXTURE]);
    expect(resGet.getHeader("cache-control")).toContain("no-store");

    mockAdmin();
    activationCodeAdmin.createManual.mockResolvedValueOnce(CODE_FIXTURE);

    const { req: reqPost, res: resPost } = criarMockHttp({
      method: "POST",
      cookies: { session_id: "token-admin" },
      body: {
        boards: ["vermelho", "amarelo"],
        customer_email: "cliente@example.com",
        note: "Cortesia",
      },
      headers: { "x-real-ip": "203.0.113.20" },
    });
    await activationCodesHandler(reqPost, resPost);
    expect(resPost.statusCode).toBe(201);
    expect(resPost.body.code).toBe("7K9X-M2P4");
    expect(auditLog.record).toHaveBeenCalledWith({
      action: "activation_code.created",
      actorUserId: "admin-1",
      metadata: {
        code_id: CODE_FIXTURE.id,
        code: "7K9X-M2P4",
        boards: ["vermelho", "amarelo"],
        customer_email: "cliente@example.com",
        note: "Cortesia",
      },
      ip: "203.0.113.20",
    });
  });

  test("revoga código em PATCH e remove aparelho em DELETE gravando auditoria", async () => {
    mockAdmin();
    activationCodeAdmin.updateById.mockResolvedValueOnce({
      code: { ...CODE_FIXTURE, revoked_at: "2026-12-02T12:00:00.000Z" },
      previous: CODE_FIXTURE,
      changedFields: ["revoked"],
    });

    const { req: reqPatch, res: resPatch } = criarMockHttp({
      method: "PATCH",
      url: `/api/v1/activation-codes/${CODE_FIXTURE.id}`,
      query: { id: CODE_FIXTURE.id },
      cookies: { session_id: "token-admin" },
      body: { revoked: true },
    });
    await activationCodeByIdHandler(reqPatch, resPatch);
    expect(resPatch.statusCode).toBe(200);
    expect(auditLog.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "activation_code.revoked",
        actorUserId: "admin-1",
      }),
    );

    mockAdmin();
    activationCodeAdmin.removeDevice.mockResolvedValueOnce({
      code: CODE_FIXTURE,
      removedDevice: {
        id: "22222222-2222-4222-8222-222222222222",
        device_id: "unity-phone-1",
        user_id: "user-9",
      },
    });

    const { req: reqDelete, res: resDelete } = criarMockHttp({
      method: "DELETE",
      url: `/api/v1/activation-codes/${CODE_FIXTURE.id}/devices/22222222-2222-4222-8222-222222222222`,
      query: {
        id: CODE_FIXTURE.id,
        device_id: "22222222-2222-4222-8222-222222222222",
      },
      cookies: { session_id: "token-admin" },
    });
    await removeDeviceHandler(reqDelete, resDelete);
    expect(resDelete.statusCode).toBe(200);
    expect(auditLog.record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: "activation_code.device_removed",
        actorUserId: "admin-1",
        metadata: expect.objectContaining({
          code: "7K9X-M2P4",
          removed_device_id: "unity-phone-1",
        }),
      }),
    );
  });

  test("GET /api/v1/user/activations libera conta ativada com read:session e bloqueia anônimo", async () => {
    const { req: reqAnon, res: resAnon } = criarMockHttp({
      method: "GET",
      url: "/api/v1/user/activations",
    });
    await userActivationsHandler(reqAnon, resAnon);
    expect(resAnon.statusCode).toBe(403);

    session.findOneValidByToken.mockResolvedValueOnce({ user_id: "cliente-1" });
    user.findOneById.mockResolvedValueOnce({
      id: "cliente-1",
      email: "cliente@example.com",
      features: [
        "create:session",
        "read:session",
        "update:user",
        "delete:user",
      ],
    });
    activationCode.findAllByCustomerEmail.mockResolvedValueOnce([
      { id: "c1", code: "7K9X-M2P4", boards: ["vermelho"] },
    ]);

    const { req, res } = criarMockHttp({
      method: "GET",
      url: "/api/v1/user/activations",
      cookies: { session_id: "token-cliente" },
    });
    await userActivationsHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual([
      { id: "c1", code: "7K9X-M2P4", boards: ["vermelho"] },
    ]);
    expect(activationCode.findAllByCustomerEmail).toHaveBeenCalledWith(
      "cliente@example.com",
    );
  });
});
