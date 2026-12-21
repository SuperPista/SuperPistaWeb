import Link from "next/link";
import { LINK_DEVOLUCAO, LINK_ENTREGA } from "components/loja/links.js";

// Bloco enxuto reutilizado nas páginas de produto da loja (/loja/[slug]) e na
// aba de devolução das landings, apontando sempre para a política oficial em
// /devolucao sem repetir as 11 seções em todas as telas.
function ResumoDeDevolucao({
  novaAba = false,
  className = "",
  children = null,
}) {
  const propsExternos = novaAba
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};

  return (
    <div className={className || undefined}>
      <p>
        <strong>Garantia legal de 90 dias</strong> para defeitos de fabricação
        ou erro de personalização da empresa (CDC, art. 26). Em itens de pronta
        entrega, o direito de arrependimento vale por até{" "}
        <strong>7 dias corridos</strong> após o recebimento; em produtos
        personalizados sob encomenda, o cancelamento antes da produção é sem
        custo e pedidos já produzidos são analisados caso a caso conforme a
        legislação vigente.
      </p>
      <p>
        Solicitações devem ser enviadas para{" "}
        <a href="mailto:contato@superpista.com">contato@superpista.com</a>{" "}
        (segunda a sexta-feira, das 9h às 16h; retorno em até 5 dias úteis).
      </p>
      <p>
        Consulte prazos de reembolso, custos de frete e todas as condições na{" "}
        <Link href={LINK_DEVOLUCAO} {...propsExternos}>
          Política de Trocas, Devoluções e Reembolsos
        </Link>{" "}
        e na{" "}
        <Link href={LINK_ENTREGA} {...propsExternos}>
          Política de Entrega e Prazo de Envio
        </Link>
        .
      </p>
      {children}
    </div>
  );
}

export default ResumoDeDevolucao;
