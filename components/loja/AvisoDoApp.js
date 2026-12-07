import estilos from "components/loja/avisoDoApp.module.css";

export const TITULO_AVISO_APP = "Aplicativo disponível apenas para Android";

export const TEXTO_AVISO_APP =
  "No momento, o aplicativo Super Pista está disponível somente na Google Play Store (Android). A versão para Apple (iOS / App Store) ainda não está disponível e chegará em breve.";

export const COMPLEMENTO_TABULEIRO_APP =
  "O tabuleiro físico funciona normalmente sem o celular.";

const VARIANTES = {
  claro: "",
  amarelo: estilos.amarelo,
  escuro: estilos.escuro,
};

// Aviso reutilizado antes do checkout, no fechamento do pedido, no pós-compra
// e nas páginas de produto e aplicativo para evitar compra esperando iOS.
function AvisoDoApp({
  variante = "claro",
  compacto = false,
  comTabuleiro = true,
  className = "",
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
    <div className={classes} role="note" aria-label={TITULO_AVISO_APP}>
      <p className={estilos.titulo}>{TITULO_AVISO_APP}</p>
      <p className={estilos.texto}>
        {TEXTO_AVISO_APP}
        {comTabuleiro ? ` ${COMPLEMENTO_TABULEIRO_APP}` : ""}
      </p>
    </div>
  );
}

export default AvisoDoApp;
