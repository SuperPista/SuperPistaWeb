import landing from "components/landing/landing.module.css";
import estilos from "components/manual/manual.module.css";

// Estrutura editorial compartilhada pelas páginas longas de consulta (/manual e
// /entrega): topo branco com etiqueta, menu lateral fixo por âncoras, cartão de
// atendimento e coluna principal com cartões sobre o fundo amarelo da marca.
export function CabecalhoDaSecao({ numero, idTitulo, titulo }) {
  return (
    <div className={estilos.blocoCabecalho}>
      <span className={estilos.numero} aria-hidden="true">
        {numero}
      </span>
      <h2 id={idTitulo}>{titulo}</h2>
    </div>
  );
}

function DocumentoEditorial({
  etiqueta,
  titulo,
  subtitulo,
  ariaConteudo,
  ariaMenu,
  tituloMenu,
  secoes,
  tituloSuporte = "Precisa de ajuda?",
  textoSuporte,
  children,
}) {
  return (
    <>
      <section className={estilos.topo}>
        <div className={`${landing.container} ${estilos.topoConteudo}`}>
          <span className={estilos.etiqueta}>{etiqueta}</span>
          <h1 className={landing.h1}>{titulo}</h1>
          <p className={estilos.topoSubtitulo}>{subtitulo}</p>
        </div>
      </section>

      <section className={estilos.secao} aria-label={ariaConteudo}>
        <div className={`${landing.container} ${estilos.grade}`}>
          <aside className={estilos.lateral}>
            <nav className={estilos.menuCard} aria-label={ariaMenu}>
              <h2 className={estilos.menuTitulo}>{tituloMenu}</h2>
              <ol className={estilos.menuLista}>
                {secoes.map((secao) => (
                  <li key={secao.id}>
                    <a className={estilos.menuLink} href={`#${secao.id}`}>
                      <span className={estilos.menuNumero} aria-hidden="true">
                        {secao.numero}
                      </span>
                      <span>{secao.titulo}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className={estilos.suporteCard}>
              <h2>{tituloSuporte}</h2>
              <p>{textoSuporte}</p>
              <a
                className={estilos.suporteEmail}
                href="mailto:contato@superpista.com"
              >
                contato@superpista.com
              </a>
            </div>
          </aside>

          <div className={estilos.conteudo}>{children}</div>
        </div>
      </section>
    </>
  );
}

export default DocumentoEditorial;
