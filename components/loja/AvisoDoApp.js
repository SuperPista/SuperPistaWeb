import estilos from "components/loja/avisoDoApp.module.css";

export const TITULO_AVISO_APP = "Aplicativo disponível apenas para Android";

export const TEXTO_AVISO_APP =
  "Em breve: lançamento para Apple (iOS). Saiba mais na descrição do produto ou na aba Aplicativo 3D.";

export const COMPLEMENTO_TABULEIRO_APP =
  "O tabuleiro físico funciona normalmente sem o celular.";

const VARIANTES = {
  claro: "",
  amarelo: estilos.amarelo,
  escuro: estilos.escuro,
};

// Base visual compartilhada entre o aviso do aplicativo e os avisos de loja.
export function QuadroDeAviso({
  variante = "claro",
  compacto = false,
  className = "",
  role = "note",
  ariaLabel,
  titulo,
  children,
}) {
  const classes = [
    estilos.aviso,
    VARIANTES[variante] || "",
    compacto ? estilos.compacto : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} role={role} aria-label={ariaLabel || titulo}>
      <p className={estilos.titulo}>{titulo}</p>
      <p className={estilos.texto}>{children}</p>
    </div>
  );
}

// Aviso reutilizado antes do checkout, no fechamento do pedido, no pós-compra
// e nas páginas de produto e aplicativo para evitar compra esperando iOS.
function AvisoDoApp({
  variante = "claro",
  compacto = false,
  comTabuleiro = true,
  className = "",
}) {
  return (
    <QuadroDeAviso
      variante={variante}
      compacto={compacto}
      className={className}
      ariaLabel={TITULO_AVISO_APP}
      titulo={TITULO_AVISO_APP}
    >
      {TEXTO_AVISO_APP}
      {comTabuleiro ? ` ${COMPLEMENTO_TABULEIRO_APP}` : ""}
    </QuadroDeAviso>
  );
}

export default AvisoDoApp;
