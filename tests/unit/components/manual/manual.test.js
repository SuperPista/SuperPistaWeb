import { renderToStaticMarkup } from "react-dom/server";
import PaginaDoManual from "pages/manual/index.js";
import ManualDoUsuario, {
  SECOES_DO_MANUAL,
} from "components/manual/ManualDoUsuario.js";
import Rodape from "components/home/Rodape.js";
import Moldura from "components/conta/Moldura.js";
import { TITULO_AVISO_APP } from "components/loja/AvisoDoApp.js";
import { LINK_MANUAL } from "components/loja/links.js";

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

describe("Manual do tabuleiro (/manual)", () => {
  test("PaginaDoManual configura Moldura indexável em /manual e inclui ManualDoUsuario", () => {
    const arvore = PaginaDoManual();
    const moldura = encontrarNaArvore(arvore, (no) => no.type === Moldura);

    expect(moldura).not.toBeNull();
    expect(moldura.props.caminho).toBe(LINK_MANUAL);
    expect(moldura.props.indexar).toBe(true);
    expect(moldura.props.titulo).toContain("Manual");

    const manual = encontrarNaArvore(
      arvore,
      (no) => no.type === ManualDoUsuario,
    );
    expect(manual).not.toBeNull();
  });

  test("ManualDoUsuario renderiza todas as 9 seções do menu e seus respectivos blocos", () => {
    const html = renderToStaticMarkup(<ManualDoUsuario />);

    expect(SECOES_DO_MANUAL).toHaveLength(9);
    SECOES_DO_MANUAL.forEach((secao) => {
      expect(html).toContain(`href="#${secao.id}"`);
      expect(html).toContain(`id="${secao.id}"`);
      expect(html).toContain(secao.titulo);
    });
  });

  test("ManualDoUsuario traz o conteúdo completo do manual alinhado ao app Android e Apple em breve", () => {
    const html = renderToStaticMarkup(<ManualDoUsuario />);

    expect(html).toContain(TITULO_AVISO_APP);
    expect(html).toContain("lançamento para Apple (iOS)");
    expect(html).toContain("versão Apple — em breve");
    expect(html).toContain("A partir de 4 anos");
    expect(html).toContain("A partir de 6 anos");
    expect(html).toContain("Android 7.0 (Nougat) ou superior");
    expect(html).toContain("ARCore");
    expect(html).toContain("https://developers.google.com/ar/devices");
    expect(html).toContain("Snapdragon 660/665");
    expect(html).toContain("iOS 11 ou superior");
    expect(html).toContain("1, 2, 3 e 4");
    expect(html).toContain("5 A — Se o tabuleiro é seu, como usar o app");
    expect(html).toContain(
      "5 B — Se o tabuleiro é de um amigo, como usar o app",
    );
    expect(html).toContain("3 dias corridos");
    expect(html).toContain("Parte 1");
    expect(html).toContain("base plana para não empenar");
    expect(html).toContain("contato@superpista.com");
    expect(html).toContain("até 2 dias úteis");
    expect(html).toContain("1280 × 720 px");
  });

  test("Rodape inclui o link para /manual na coluna de ajuda", () => {
    const html = renderToStaticMarkup(<Rodape />);

    expect(html).toContain(`href="${LINK_MANUAL}"`);
    expect(html).toContain("Manual do tabuleiro");
  });
});
