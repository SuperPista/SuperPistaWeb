import nextConfig from "next.config.mjs";
import controller from "infra/controller.js";
import authentication from "models/authentication.js";
import password from "models/password.js";
import user from "models/user.js";
import { NotFoundError, UnauthorizedError } from "infra/errors.js";

describe("Segurança HTTP, banco e mitigação de enumeração por tempo", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    delete globalThis.__superpistaPgPool;
  });

  test("next.config.mjs oculta X-Powered-By, habilita AVIF/WebP e aplica cabeçalhos de segurança", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    expect(nextConfig.images.formats).toEqual(["image/avif", "image/webp"]);

    const regras = await nextConfig.headers();
    expect(regras).toHaveLength(1);
    expect(regras[0].source).toBe("/(.*)");
    expect(regras[0].headers).toEqual(
      expect.arrayContaining([
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        {
          key: "Referrer-Policy",
          value: "strict-origin-when-cross-origin",
        },
        {
          key: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=()",
        },
      ]),
    );
  });

  test("controller.getClientIp prioriza cabeçalhos confiáveis de proxy e setNoStoreHeaders define Cache-Control", () => {
    expect(
      controller.getClientIp({
        headers: {
          "x-real-ip": "203.0.113.10",
          "x-forwarded-for": "1.2.3.4",
        },
      }),
    ).toBe("203.0.113.10");

    expect(
      controller.getClientIp({
        headers: {
          "x-vercel-forwarded-for": "198.51.100.5, 10.0.0.1",
          "x-forwarded-for": "1.2.3.4",
        },
      }),
    ).toBe("198.51.100.5");

    const setHeader = jest.fn();
    controller.setNoStoreHeaders({ setHeader });
    expect(setHeader).toHaveBeenCalledWith(
      "Cache-Control",
      "no-store, no-cache, max-age=0, must-revalidate",
    );
  });

  test("authentication.getUser compara hash fictício mesmo quando o email não existe", async () => {
    jest
      .spyOn(user, "findOneByEmail")
      .mockRejectedValueOnce(new NotFoundError({ message: "Não achou" }));
    const spyCompare = jest.spyOn(password, "compare");

    await expect(
      authentication.getUser("ausente@superpista.com", "senha-qualquer"),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(spyCompare).toHaveBeenCalledTimes(1);
  });

  test("database.js reutiliza pg.Pool em produção e preserva erro original se ROLLBACK falhar", async () => {
    const envOriginal = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";

    const mockPoolQuery = jest.fn().mockResolvedValue({ rows: [{ ok: true }] });
    const mockClientQuery = jest
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Erro durante ROLLBACK"));
    const mockRelease = jest.fn();
    const mockConnect = jest.fn().mockResolvedValue({
      query: mockClientQuery,
      release: mockRelease,
    });
    const mockPoolConstructor = jest.fn(() => ({
      query: mockPoolQuery,
      connect: mockConnect,
    }));

    try {
      await jest.isolateModulesAsync(async () => {
        jest.doMock("pg", () => ({
          Client: jest.fn(),
          Pool: mockPoolConstructor,
        }));
        const database = (await import("infra/database.js")).default;

        await database.query("SELECT 1;");
        await database.query("SELECT 2;");
        expect(mockPoolConstructor).toHaveBeenCalledTimes(1);
        expect(mockPoolQuery).toHaveBeenCalledTimes(2);

        await expect(
          database.transaction(async () => {
            throw new Error("Erro original da transação");
          }),
        ).rejects.toThrow("Erro original da transação");
        expect(mockRelease).toHaveBeenCalledTimes(1);
      });
    } finally {
      process.env.NODE_ENV = envOriginal;
    }
  });
});
