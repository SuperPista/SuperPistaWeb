import { renderToStaticMarkup } from "react-dom/server";
import PainelUsuarios from "components/usuarios/PainelUsuarios.js";
import {
  filtrarUsuarios,
  resumirUsuarios,
} from "components/usuarios/usuarios.js";

const USUARIOS_EXEMPLO = [
  {
    id: "admin-1",
    username: "admin",
    email: "admin@superpista.dev",
    status: "active",
    role: "admin",
    active_sessions_count: 1,
    orders_count: 0,
    paid_orders_count: 0,
    activation_codes_count: 0,
    orders: [],
    activation_codes: [],
    created_at: "2026-10-01T10:00:00.000Z",
  },
  {
    id: "user-2",
    username: "marina",
    email: "marina@example.com",
    status: "active",
    role: "customer",
    active_sessions_count: 2,
    orders_count: 1,
    paid_orders_count: 1,
    activation_codes_count: 1,
    orders: [
      {
        id: "order-1",
        code: "SP-7KQ2MX",
        status: "paid",
        total: 24990,
      },
    ],
    activation_codes: [
      {
        id: "code-1",
        code: "7K9X-M2P4",
        board: "vermelho",
        boards: ["vermelho"],
        order_code: "SP-7KQ2MX",
        devices_count: 1,
        revoked_at: null,
      },
    ],
    created_at: "2026-10-15T10:00:00.000Z",
  },
  {
    id: "user-3",
    username: "novo",
    email: "novo@example.com",
    status: "pending",
    role: "customer",
    active_sessions_count: 0,
    orders_count: 0,
    paid_orders_count: 0,
    activation_codes_count: 0,
    orders: [],
    activation_codes: [],
    created_at: "2026-11-01T10:00:00.000Z",
  },
  {
    id: "user-4",
    username: "suspenso",
    email: "suspenso@example.com",
    status: "suspended",
    role: "customer",
    active_sessions_count: 0,
    orders_count: 0,
    paid_orders_count: 0,
    activation_codes_count: 0,
    orders: [],
    activation_codes: [],
    created_at: "2026-11-02T10:00:00.000Z",
  },
];

describe("components/usuarios", () => {
  test("resume e filtra usuários por status, papel e busca na conta", () => {
    expect(resumirUsuarios(USUARIOS_EXEMPLO)).toEqual({
      total: 4,
      ativos: 2,
      pendentes: 1,
      suspensos: 1,
      admins: 1,
    });

    expect(filtrarUsuarios(USUARIOS_EXEMPLO, "active")).toHaveLength(2);
    expect(filtrarUsuarios(USUARIOS_EXEMPLO, "pending")).toHaveLength(1);
    expect(filtrarUsuarios(USUARIOS_EXEMPLO, "suspended")).toHaveLength(1);
    expect(filtrarUsuarios(USUARIOS_EXEMPLO, "admin")).toHaveLength(1);
    expect(filtrarUsuarios(USUARIOS_EXEMPLO, null, "marina")).toHaveLength(1);
    expect(
      filtrarUsuarios(USUARIOS_EXEMPLO, null, "administrador"),
    ).toHaveLength(1);
    expect(filtrarUsuarios(USUARIOS_EXEMPLO, null, "suspenso")).toHaveLength(1);
  });

  test("renderiza PainelUsuarios com ações corretas e protege a própria conta", () => {
    const html = renderToStaticMarkup(
      <PainelUsuarios
        usuario={{
          id: "admin-1",
          username: "admin",
          features: [
            "read:user:all",
            "update:user:others",
            "delete:user:others",
          ],
        }}
        usuariosState={{
          usuarios: USUARIOS_EXEMPLO,
          semPermissao: false,
          erro: undefined,
          carregando: false,
          atualizarUsuario: jest.fn(),
          removerUsuario: jest.fn(),
          erroAtualizacao: null,
          avisoAtualizacao: null,
        }}
      />,
    );

    expect(html).toContain("4 contas");
    expect(html).toContain("admin (Você)");
    expect(html).toContain("marina@example.com");
    expect(html).not.toContain("SP-7KQ2MX");
    expect(html).not.toContain("7K9X-M2P4");
    expect(html).toContain("Ativar conta manualmente");
    expect(html).toContain("Reenviar ativação");
    expect(html).toContain("Enviar redefinição de senha");
    expect(html).toContain("Encerrar sessões");
    expect(html).toContain("Suspender conta");
    expect(html).toContain("Reativar conta");
    expect(html).toContain("Excluir conta");

    const htmlLeitura = renderToStaticMarkup(
      <PainelUsuarios
        usuario={{
          id: "admin-1",
          username: "admin",
          features: ["read:user:all"],
        }}
        usuariosState={{
          usuarios: USUARIOS_EXEMPLO,
          semPermissao: false,
          erro: undefined,
          carregando: false,
          atualizarUsuario: jest.fn(),
          removerUsuario: jest.fn(),
          erroAtualizacao: null,
          avisoAtualizacao: null,
        }}
      />,
    );
    expect(htmlLeitura).not.toContain("Suspender conta");
    expect(htmlLeitura).not.toContain("Excluir conta");
    expect(htmlLeitura).not.toContain("Ativar conta manualmente");
  });
});
