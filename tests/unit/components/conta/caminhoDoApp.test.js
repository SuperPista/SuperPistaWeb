import { renderToStaticMarkup } from "react-dom/server";
import CaminhoDoApp from "components/conta/CaminhoDoApp.js";
import {
  TEXTO_AVISO_APP,
  TITULO_AVISO_APP,
} from "components/loja/AvisoDoApp.js";
import Cadastro from "pages/cadastro/index.js";
import Login from "pages/login/index.js";

jest.mock("next/router", () => ({
  useRouter: () => ({
    pathname: "/cadastro",
    isReady: true,
    query: {},
    events: { on: jest.fn(), off: jest.fn() },
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

jest.mock("components/conta/useConta.js", () => ({
  __esModule: true,
  default: () => ({
    entrou: false,
    usuario: null,
    carregando: false,
    recarregar: jest.fn(),
  }),
}));

describe("Orientações de conta exclusiva para compradores", () => {
  test("CaminhoDoApp deixa explícito que a conta é apenas para compradores e orienta teste no tabuleiro de amigo", () => {
    const html = renderToStaticMarkup(<CaminhoDoApp etapaAtual={2} />);

    expect(html).toContain(TITULO_AVISO_APP);
    expect(html).toContain(TEXTO_AVISO_APP);
    expect(html).toContain("Se o tabuleiro é seu:");
    expect(html).toContain("somente se você adquiriu o produto");
    expect(html).toContain("Se o tabuleiro é de um amigo:");
    expect(html).toContain("então não crie esta conta");
    expect(html).toContain("INICIAR / TESTE");
    expect(html).toContain("3 dias grátis");
    expect(html).toContain(
      "Atenção: o App não funciona sem o tabuleiro SUPERPISTA.",
    );
  });

  test("Cadastro e Login reforçam o uso da conta para quem comprou o produto", () => {
    const htmlCadastro = renderToStaticMarkup(<Cadastro />);
    expect(htmlCadastro).toContain(
      "Crie sua conta somente se você já adquiriu o tabuleiro Super Pista.",
    );

    const htmlLogin = renderToStaticMarkup(<Login />);
    expect(htmlLogin).toContain("conta de comprador");
  });
});
