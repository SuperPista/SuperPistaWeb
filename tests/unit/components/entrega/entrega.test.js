import { renderToStaticMarkup } from "react-dom/server";
import PaginaDeEntrega from "pages/entrega/index.js";
import PoliticaDeEntrega, {
  SECOES_DA_ENTREGA,
} from "components/entrega/PoliticaDeEntrega.js";
import Rodape from "components/home/Rodape.js";
import Moldura from "components/conta/Moldura.js";
import { LINK_ENTREGA } from "components/loja/links.js";

function encontrarNaArvore(no, predicado) {
  if (!no || typeof no !== "object") return null;
  if (Array.isArray(no)) {
    for (const item of no) {
      const achado = encontrarNaArvore(item, predicado);
      if (achado) return achado;
    }
    return null;
  }
  if (predicado(no)) return no;
  return encontrarNaArvore(no.props?.children, predicado);
}

describe("Política de Entrega e Prazo de Envio (/entrega)", () => {
  test("PaginaDeEntrega configura Moldura indexável em /entrega e inclui PoliticaDeEntrega", () => {
    const arvore = PaginaDeEntrega();
    const moldura = encontrarNaArvore(arvore, (no) => no.type === Moldura);

    expect(moldura).not.toBeNull();
    expect(moldura.props.caminho).toBe(LINK_ENTREGA);
    expect(moldura.props.indexar).toBe(true);
    expect(moldura.props.titulo).toBe("Política de Entrega e Prazo de Envio");

    const politica = encontrarNaArvore(
      arvore,
      (no) => no.type === PoliticaDeEntrega,
    );
    expect(politica).not.toBeNull();
  });

  test("PoliticaDeEntrega renderiza todas as 8 seções do menu e suas respectivas âncoras", () => {
    const html = renderToStaticMarkup(<PoliticaDeEntrega />);

    expect(SECOES_DA_ENTREGA).toHaveLength(8);
    SECOES_DA_ENTREGA.forEach((secao) => {
      expect(html).toContain(`href="#${secao.id}"`);
      expect(html).toContain(`id="${secao.id}"`);
      expect(html).toContain(secao.titulo);
    });
  });

  test("PoliticaDeEntrega preserva integralmente as regras do documento oficial", () => {
    const html = renderToStaticMarkup(<PoliticaDeEntrega />);

    expect(html).toContain("12 horas do dia útil");
    expect(html).toContain("São Paulo - SP");
    expect(html).toContain("fuso horário de Brasília");
    expect(html).toContain("modo PIX");
    expect(html).toContain("boleto ou depósito bancário");
    expect(html).toContain("até 2 dias úteis");
    expect(html).toContain(
      "produtos personalizados e produtos de pronta entrega",
    );
    expect(html).toContain(
      "O prazo exibido no carrinho ou checkout não inclui nosso prazo interno de preparação de até 2 dias úteis.",
    );
    expect(html).toContain("código de rastreamento por e-mail");
    expect(html).not.toMatch(/whatsapp/i);
    expect(html).toContain("Condições climáticas adversas");
    expect(html).toContain("pontos de referência conhecidos na região");
    expect(html).toContain("um novo frete será cobrado para o reenvio");
    expect(html).toContain("contato@superpista.com");
    expect(html).toContain("1280 × 720 px");
    expect(html).toContain("1 vídeo de até 30 segundos");
    expect(html).toContain("superpista.com");
  });

  test("Rodape inclui o link para /entrega na coluna de ajuda", () => {
    const html = renderToStaticMarkup(<Rodape />);

    expect(html).toContain(`href="${LINK_ENTREGA}"`);
    expect(html).toContain("Política de entrega e envio");
  });
});
