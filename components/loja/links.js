// Endereços da loja, usados no cabeçalho, na vitrine e nas telas da compra,
// das páginas de apoio (aplicativo, dúvidas e manual do tabuleiro) e da
// lista de vendas, que só abre para quem cuida da loja.
export const DOMINIO = "https://superpista.com";

export const LINK_LOJA = "/loja";
export const LINK_APLICATIVO = "/aplicativo";
export const LINK_DUVIDAS = "/duvidas";
export const LINK_MANUAL = "/manual";
export const LINK_SACOLA = "/sacola";
export const LINK_FECHAR_PEDIDO = "/checkout";
export const LINK_VENDAS = "/vendas";

export const LINK_INSTAGRAM = "https://instagram.com/superpista";
export const LINK_FACEBOOK = "https://facebook.com/superpista";
export const LINK_TIKTOK = "https://tiktok.com/@superpista";
export const LINK_PINTEREST = "https://pinterest.com/superpista";

export const REDES_SOCIAIS = [
  {
    nome: "Instagram",
    icone: "instagram",
    url: LINK_INSTAGRAM,
    cor: "#e4405f",
  },
  {
    nome: "Facebook",
    icone: "facebook",
    url: LINK_FACEBOOK,
    cor: "#0866ff",
  },
  {
    nome: "TikTok",
    icone: "tiktok",
    url: LINK_TIKTOK,
    cor: "#000000",
  },
  {
    nome: "Pinterest",
    icone: "pinterest",
    url: LINK_PINTEREST,
    cor: "#e60023",
  },
];

export function urlAbsoluta(caminho = "") {
  if (!caminho) return DOMINIO;
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) {
    return caminho;
  }
  const barra = caminho.startsWith("/") ? "" : "/";
  return `${DOMINIO}${barra}${caminho}`;
}

export function linkDoProduto(slug) {
  return `${LINK_LOJA}/${slug}`;
}

export function linkDoPedido(id) {
  return `/pedido/${id}`;
}
