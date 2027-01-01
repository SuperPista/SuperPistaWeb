import bcryptjs from "bcryptjs";
import setCookieParser from "set-cookie-parser";
import orchestrator from "tests/orchestrator.js";
import database from "infra/database.js";
import {
  DEV_ADMIN,
  DEV_LOGGED_OUT_COOKIE,
  ensureDevAdminWithQuery,
  isDevAutoAdminEnabled,
} from "infra/devAdmin.js";
import userApiHandler from "pages/api/v1/user/index.js";
import sessionsApiHandler from "pages/api/v1/sessions/index.js";

function createMockResponse() {
  const headers = new Map();
  let statusCode = 200;
  let body = null;

  return {
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    get headers() {
      return Object.fromEntries(headers);
    },
    setHeader(name, value) {
      headers.set(name.toLowerCase(), value);
    },
    getHeader(name) {
      return headers.get(name.toLowerCase());
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
    end() {
      return this;
    },
  };
}

function createMockRequest({
  method = "GET",
  url = "/",
  cookies = {},
  body,
} = {}) {
  return {
    method,
    url,
    headers: {},
    cookies,
    body,
    socket: { remoteAddress: "127.0.0.1" },
  };
}

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

describe("infra/devAdmin.js", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  describe(".isDevAutoAdminEnabled()", () => {
    test("only enables when NODE_ENV is development, DEV_AUTO_ADMIN is true and not on Vercel", () => {
      process.env.NODE_ENV = "test";
      process.env.DEV_AUTO_ADMIN = "true";
      delete process.env.VERCEL;
      expect(isDevAutoAdminEnabled()).toBe(false);

      process.env.NODE_ENV = "production";
      expect(isDevAutoAdminEnabled()).toBe(false);

      process.env.NODE_ENV = "development";
      delete process.env.DEV_AUTO_ADMIN;
      expect(isDevAutoAdminEnabled()).toBe(false);

      process.env.DEV_AUTO_ADMIN = "true";
      process.env.VERCEL = "1";
      expect(isDevAutoAdminEnabled()).toBe(false);

      delete process.env.VERCEL;
      expect(isDevAutoAdminEnabled()).toBe(true);
    });
  });

  describe(".ensureDevAdminWithQuery()", () => {
    test("refuses to run in production or on Vercel", async () => {
      process.env.NODE_ENV = "production";
      await expect(
        ensureDevAdminWithQuery((q) => database.query(q)),
      ).rejects.toThrow();

      process.env.NODE_ENV = "development";
      process.env.VERCEL = "1";
      await expect(
        ensureDevAdminWithQuery((q) => database.query(q)),
      ).rejects.toThrow();
    });

    test("creates dev admin idempotently and restores missing admin features", async () => {
      process.env.NODE_ENV = "development";
      delete process.env.VERCEL;

      const first = await ensureDevAdminWithQuery((q) => database.query(q));
      expect(first.created).toBe(true);
      expect(first.user.email).toBe(DEV_ADMIN.email);
      expect(first.user.username).toBe(DEV_ADMIN.username);
      expect(first.user.features).toEqual(
        expect.arrayContaining([
          "read:order:all",
          "update:order:all",
          "manage:access:all",
          "read:user:all",
          "update:user:others",
          "delete:user:others",
        ]),
      );
      expect(
        await bcryptjs.compare(DEV_ADMIN.password, first.user.password),
      ).toBe(true);

      const second = await ensureDevAdminWithQuery((q) => database.query(q));
      expect(second.created).toBe(false);
      expect(second.user.id).toBe(first.user.id);

      await database.query({
        text: "UPDATE users SET features = $2 WHERE id = $1;",
        values: [first.user.id, ["create:session", "read:session"]],
      });

      const restored = await ensureDevAdminWithQuery((q) => database.query(q));
      expect(restored.created).toBe(false);
      expect(restored.user.features).toEqual(
        expect.arrayContaining(["read:order:all", "update:order:all"]),
      );
    });
  });

  describe("Dev auto-login handlers", () => {
    test("auto-logs dev admin on /api/v1/user, recovers stale session and respects manual logout", async () => {
      process.env.NODE_ENV = "development";
      process.env.DEV_AUTO_ADMIN = "true";
      delete process.env.VERCEL;

      // 1. Sem cookie: já cria sessão do admin dev e grava session_id.
      const resInitial = createMockResponse();
      await userApiHandler(
        createMockRequest({ method: "GET", url: "/api/v1/user" }),
        resInitial,
      );
      expect(resInitial.statusCode).toBe(200);
      expect(resInitial.body.email).toBe(DEV_ADMIN.email);
      expect(resInitial.body.features).toEqual(
        expect.arrayContaining(["read:order:all", "update:order:all"]),
      );

      const initialCookies = setCookieParser(resInitial.headers["set-cookie"], {
        map: true,
      });
      expect(initialCookies.session_id.value).toBeTruthy();

      // 2. Com session_id antigo/inválido (ex.: após limpar banco): recupera sessão do admin.
      const resStale = createMockResponse();
      await userApiHandler(
        createMockRequest({
          method: "GET",
          url: "/api/v1/user",
          cookies: { session_id: "token-invalido-antigo" },
        }),
        resStale,
      );
      expect(resStale.statusCode).toBe(200);
      expect(resStale.body.email).toBe(DEV_ADMIN.email);

      // 3. Logout manual marca dev_logged_out=1 e impede auto-login até entrar de novo.
      const resLogout = createMockResponse();
      await sessionsApiHandler(
        createMockRequest({
          method: "DELETE",
          url: "/api/v1/sessions",
          cookies: { session_id: initialCookies.session_id.value },
        }),
        resLogout,
      );
      expect(resLogout.statusCode).toBe(200);
      const logoutCookies = setCookieParser(resLogout.headers["set-cookie"], {
        map: true,
      });
      expect(logoutCookies[DEV_LOGGED_OUT_COOKIE].value).toBe("1");

      const resAfterLogout = createMockResponse();
      await userApiHandler(
        createMockRequest({
          method: "GET",
          url: "/api/v1/user",
          cookies: { [DEV_LOGGED_OUT_COOKIE]: "1" },
        }),
        resAfterLogout,
      );
      expect(resAfterLogout.statusCode).toBe(403);

      // 4. Login manual limpa dev_logged_out.
      const resLogin = createMockResponse();
      await sessionsApiHandler(
        createMockRequest({
          method: "POST",
          url: "/api/v1/sessions",
          body: { email: DEV_ADMIN.email, password: DEV_ADMIN.password },
        }),
        resLogin,
      );
      expect(resLogin.statusCode).toBe(201);
      const loginCookies = setCookieParser(resLogin.headers["set-cookie"], {
        map: true,
      });
      expect(loginCookies.session_id.value).toBeTruthy();
      expect(loginCookies[DEV_LOGGED_OUT_COOKIE].maxAge).toBe(-1);
    });
  });
});
