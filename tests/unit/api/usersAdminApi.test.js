import usersHandler from "pages/api/v1/users/index.js";
import adminUserByIdHandler from "pages/api/v1/admin/users/[id]/index.js";
import adminUserSessionsHandler from "pages/api/v1/admin/users/[id]/sessions/index.js";
import adminUserEmailHandler from "pages/api/v1/admin/users/[id]/email/index.js";
import session from "models/session.js";
import user from "models/user.js";
import userAdmin from "models/userAdmin.js";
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

jest.mock("models/userAdmin.js", () => {
  const actual = jest.requireActual("models/userAdmin.js");
  return {
    __esModule: true,
    default: {
      ...actual.default,
      listAll: jest.fn(),
      updateById: jest.fn(),
      revokeSessionsById: jest.fn(),
      sendAccessEmailById: jest.fn(),
      deleteById: jest.fn(),
    },
  };
});

function criarMockHttp({
  method = "GET",
  url = "/api/v1/users",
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
    "read:user:all",
    "update:user:others",
    "delete:user:others",
  ],
) {
  session.findOneValidByToken.mockResolvedValueOnce({ user_id: "admin-1" });
  user.findOneById.mockResolvedValueOnce({
    id: "admin-1",
    features,
  });
}

const TARGET_USER = {
  id: "33333333-3333-4333-8333-333333333333",
  username: "marina",
  email: "marina@example.com",
  password: "$2a$hash-nunca-expor",
  features: ["create:session", "read:session", "update:user", "delete:user"],
  status: "active",
  role: "customer",
  active_sessions_count: 1,
  orders_count: 1,
  paid_orders_count: 1,
  activation_codes_count: 1,
  orders: [],
  activation_codes: [],
  privacy_accepted_at: "2026-11-01T10:00:00.000Z",
  created_at: "2026-11-01T10:00:00.000Z",
  updated_at: "2026-11-01T10:00:00.000Z",
};

describe("API administrativa de usuários", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("GET /api/v1/users exige read:user:all e oculta password", async () => {
    const { req: reqAnon, res: resAnon } = criarMockHttp({ method: "GET" });
    await usersHandler(reqAnon, resAnon);
    expect(resAnon.statusCode).toBe(403);

    mockAdmin(["read:session", "read:order:all"]);
    const { req: reqSemPerm, res: resSemPerm } = criarMockHttp({
      method: "GET",
      cookies: { session_id: "token-pedidos" },
    });
    await usersHandler(reqSemPerm, resSemPerm);
    expect(resSemPerm.statusCode).toBe(403);

    mockAdmin();
    userAdmin.listAll.mockResolvedValueOnce([TARGET_USER]);
    const { req, res } = criarMockHttp({
      method: "GET",
      cookies: { session_id: "token-admin" },
    });
    await usersHandler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.getHeader("cache-control")).toContain("no-store");
    expect(res.body).toHaveLength(1);
    expect(res.body[0].username).toBe("marina");
    expect(res.body[0]).not.toHaveProperty("password");
  });

  test("PATCH e DELETE em /api/v1/admin/users/[id] respeitam permissões e gravam auditoria", async () => {
    mockAdmin(["read:session", "read:user:all"]);
    const { req: reqNoPatch, res: resNoPatch } = criarMockHttp({
      method: "PATCH",
      url: `/api/v1/admin/users/${TARGET_USER.id}`,
      query: { id: TARGET_USER.id },
      cookies: { session_id: "token-leitura" },
      body: { status: "suspended" },
    });
    await adminUserByIdHandler(reqNoPatch, resNoPatch);
    expect(resNoPatch.statusCode).toBe(403);

    mockAdmin();
    userAdmin.updateById.mockResolvedValueOnce({
      user: { ...TARGET_USER, status: "suspended", features: [] },
      previousUser: TARGET_USER,
      changedFields: ["status"],
      expiredSessionsCount: 2,
    });
    const { req: reqPatch, res: resPatch } = criarMockHttp({
      method: "PATCH",
      url: `/api/v1/admin/users/${TARGET_USER.id}`,
      query: { id: TARGET_USER.id },
      cookies: { session_id: "token-admin" },
      body: { status: "suspended" },
    });
    await adminUserByIdHandler(reqPatch, resPatch);
    expect(resPatch.statusCode).toBe(200);
    expect(resPatch.body.status).toBe("suspended");
    expect(resPatch.body).not.toHaveProperty("password");
    expect(auditLog.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "user.suspended",
        actorUserId: "admin-1",
        targetUserId: TARGET_USER.id,
      }),
    );

    mockAdmin();
    userAdmin.deleteById.mockResolvedValueOnce({
      id: TARGET_USER.id,
      username: TARGET_USER.username,
      email: TARGET_USER.email,
    });
    const { req: reqDelete, res: resDelete } = criarMockHttp({
      method: "DELETE",
      url: `/api/v1/admin/users/${TARGET_USER.id}`,
      query: { id: TARGET_USER.id },
      cookies: { session_id: "token-admin" },
    });
    await adminUserByIdHandler(reqDelete, resDelete);
    expect(resDelete.statusCode).toBe(204);
    expect(auditLog.record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: "user.deleted_by_admin",
        actorUserId: "admin-1",
        targetUserId: TARGET_USER.id,
      }),
    );
  });

  test("DELETE .../sessions e POST .../email exigem update:user:others e auditam", async () => {
    mockAdmin();
    userAdmin.revokeSessionsById.mockResolvedValueOnce({
      user: { ...TARGET_USER, active_sessions_count: 0 },
      expiredCount: 1,
    });
    const { req: reqSess, res: resSess } = criarMockHttp({
      method: "DELETE",
      url: `/api/v1/admin/users/${TARGET_USER.id}/sessions`,
      query: { id: TARGET_USER.id },
      cookies: { session_id: "token-admin" },
    });
    await adminUserSessionsHandler(reqSess, resSess);
    expect(resSess.statusCode).toBe(200);
    expect(resSess.body.expired_count).toBe(1);
    expect(auditLog.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "user.sessions_revoked" }),
    );

    mockAdmin();
    userAdmin.sendAccessEmailById.mockResolvedValueOnce({
      user: TARGET_USER,
      type: "password_reset",
    });
    const { req: reqEmail, res: resEmail } = criarMockHttp({
      method: "POST",
      url: `/api/v1/admin/users/${TARGET_USER.id}/email`,
      query: { id: TARGET_USER.id },
      cookies: { session_id: "token-admin" },
      body: { type: "password_reset" },
    });
    await adminUserEmailHandler(reqEmail, resEmail);
    expect(resEmail.statusCode).toBe(200);
    expect(resEmail.body.type).toBe("password_reset");
    expect(auditLog.record).toHaveBeenLastCalledWith(
      expect.objectContaining({ action: "user.password_reset_email_sent" }),
    );
  });
});
