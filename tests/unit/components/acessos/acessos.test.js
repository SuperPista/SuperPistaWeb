import { renderToStaticMarkup } from "react-dom/server";
import PainelAcessos from "components/acessos/PainelAcessos.js";
import {
  filtrarAcessos,
  resumirAcessos,
  situacaoDoAcesso,
} from "components/acessos/acessos.js";

const LISTA_EXEMPLO = [
  {
    id: "code-1",
    code: "7K9X-M2P4",
    board: "vermelho",
    boards: ["vermelho", "amarelo"],
    order_id: "order-1",
    order_code: "SP-7KQ2MX",
    order_status: "paid",
    customer_name: "Marina Albuquerque",
    customer_email: "marina@example.com",
    is_manual: false,
    note: null,
    revoked_at: null,
    created_at: "2026-11-01T10:00:00.000Z",
    devices_count: 1,
    devices: [
      {
        id: "dev-1",
        device_id: "unity-device-abc",
        user_id: "user-1",
        username: "marina",
        user_email: "marina@example.com",
        created_at: "2026-11-02T10:00:00.000Z",
      },
    ],
  },
  {
    id: "code-2",
    code: "ABCD-2345",
    board: "azul",
    boards: ["azul"],
    order_id: null,
    order_code: null,
    order_status: null,
    customer_name: null,
    customer_email: "cortesia@example.com",
    is_manual: true,
    note: "Cortesia imprensa",
    revoked_at: null,
    created_at: "2026-11-03T10:00:00.000Z",
    devices_count: 0,
    devices: [],
  },
  {
    id: "code-3",
    code: "WXYZ-6789",
    board: "verde",
    boards: ["verde"],
    order_id: null,
    order_code: null,
    order_status: null,
    customer_name: null,
    customer_email: null,
    is_manual: true,
    note: "Revogado por teste",
    revoked_at: "2026-11-04T10:00:00.000Z",
    created_at: "2026-11-03T12:00:00.000Z",
    devices_count: 0,
    devices: [],
  },
];

describe("components/acessos", () => {
  test("classifica situação, resume e filtra acessos corretamente", () => {
    expect(situacaoDoAcesso(LISTA_EXEMPLO[0])).toEqual({
      chave: "active",
      rotulo: "Ativo",
      ativo: true,
    });
    expect(situacaoDoAcesso(LISTA_EXEMPLO[2])).toEqual({
      chave: "revoked",
      rotulo: "Revogado",
      ativo: false,
    });
    expect(
      situacaoDoAcesso({ order_id: "o-2", order_status: "pending" }).chave,
    ).toBe("pending");
    expect(
      situacaoDoAcesso({ order_id: "o-3", order_status: "refunded" }).chave,
    ).toBe("closed");

    expect(resumirAcessos(LISTA_EXEMPLO)).toEqual({
      total: 3,
      ativos: 2,
      avulsos: 2,
      aparelhos: 1,
    });

    expect(filtrarAcessos(LISTA_EXEMPLO, "active")).toHaveLength(2);
    expect(filtrarAcessos(LISTA_EXEMPLO, "with_devices")).toHaveLength(1);
    expect(filtrarAcessos(LISTA_EXEMPLO, "manual")).toHaveLength(2);
    expect(filtrarAcessos(LISTA_EXEMPLO, "order")).toHaveLength(1);
    expect(filtrarAcessos(LISTA_EXEMPLO, "revoked")).toHaveLength(1);
    expect(
      filtrarAcessos(LISTA_EXEMPLO, null, "unity-device-abc"),
    ).toHaveLength(1);
    expect(filtrarAcessos(LISTA_EXEMPLO, null, "imprensa")).toHaveLength(1);
    expect(filtrarAcessos(LISTA_EXEMPLO, null, "SP-7KQ2MX")).toHaveLength(1);
  });

  test("renderiza PainelAcessos com resumo, botão de geração, cartões e ações", () => {
    const html = renderToStaticMarkup(
      <PainelAcessos
        usuario={{ username: "admin" }}
        acessosState={{
          acessos: LISTA_EXEMPLO,
          semPermissao: false,
          erro: undefined,
          carregando: false,
          adicionarAcesso: jest.fn(),
          atualizarAcesso: jest.fn(),
          erroAtualizacao: null,
          avisoAtualizacao: null,
        }}
      />,
    );

    expect(html).toContain("Códigos avulsos do aplicativo");
    expect(html).toContain("Gerar código avulso");
    expect(html).toContain("3 códigos");
    expect(html).toContain("7K9X-M2P4");
    expect(html).toContain("unity-device-abc");
    expect(html).toContain("Remover aparelho");
    expect(html).toContain("ABCD-2345");
    expect(html).toContain("Cortesia imprensa");
    expect(html).toContain("Reativar código");
    expect(html).toContain("Revogar código");
  });
});
