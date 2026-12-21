import Link from "next/link";
import landing from "components/landing/landing.module.css";
import estilos from "components/manual/manual.module.css";
import DocumentoEditorial, {
  CabecalhoDaSecao,
} from "components/manual/DocumentoEditorial.js";
import {
  LINK_DEVOLUCAO,
  LINK_DUVIDAS,
  LINK_LOJA,
  LINK_MANUAL,
} from "components/loja/links.js";

// Índice oficial das 8 seções da Política de Entrega e Prazo de Envio.
export const SECOES_DA_ENTREGA = [
  { id: "pagamentos", numero: "1", titulo: "Pagamentos e aprovação" },
  {
    id: "prazo-producao",
    numero: "2",
    titulo: "Prazo de produção e preparação do pedido",
  },
  { id: "personalizados", numero: "3", titulo: "Produtos personalizados" },
  { id: "pronta-entrega", numero: "4", titulo: "Produtos de pronta entrega" },
  { id: "prazo-entrega", numero: "5", titulo: "Prazo de entrega" },
  { id: "rastreamento", numero: "6", titulo: "Código de rastreamento" },
  {
    id: "atrasos",
    numero: "7",
    titulo: "Atrasos podem ocorrer por fatores externos",
  },
  { id: "atendimento", numero: "8", titulo: "Atendimento ao cliente" },
];

// Política oficial de entrega e prazo de envio da Super Pista, seguindo
// integralmente o documento oficial da loja.
function PoliticaDeEntrega() {
  return (
    <DocumentoEditorial
      etiqueta="Política de envio"
      titulo="Política de Entrega e Prazo de Envio"
      subtitulo="Confira as regras sobre confirmação de pagamento, prazo interno de produção e preparação, produtos personalizados e de pronta entrega, prazos de transporte, rastreamento, atrasos externos e atendimento."
      ariaConteudo="Conteúdo da política de entrega e prazo de envio"
      ariaMenu="Menu da política de entrega"
      tituloMenu="Menu"
      secoes={SECOES_DA_ENTREGA}
      tituloSuporte="Atendimento ao cliente"
      textoSuporte="Dúvidas ou problemas com o produto? Escreva para a equipe do Super Pista (retorno em até 2 dias úteis)."
    >
      <div className={estilos.bloco}>
        <div className={estilos.atencao} role="note">
          <p className={estilos.atencaoTitulo}>
            Marco inicial para despacho e fuso horário
          </p>
          <p>
            Os pedidos concluídos até as 12 horas do dia útil são contados como
            marco inicial para despacho para os próximos 2 dias úteis. A nossa
            cidade é São Paulo - SP e pode ter fusos horários diferentes e dias
            de feriados diferentes de outras cidades do Brasil, isso pode
            interferir nos despachos. Considere o fuso horário de Brasília.
          </p>
        </div>
      </div>

      <section
        className={estilos.bloco}
        id="pagamentos"
        aria-labelledby="titulo-pagamentos"
      >
        <CabecalhoDaSecao
          numero="1"
          idTitulo="titulo-pagamentos"
          titulo="Pagamentos e aprovação"
        />
        <p>
          O método mais rápido e eficiente para pagamento é o modo PIX (a
          verificação é mais rápida favorecendo o despacho).
        </p>
        <p>
          Pagamentos realizados por boleto ou depósito bancário podem depender
          do prazo de compensação e confirmação da transação.
        </p>
        <p>
          O prazo de produção e envio começa a ser contado somente após a
          confirmação do pagamento pela instituição financeira ou plataforma de
          pagamento.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="prazo-producao"
        aria-labelledby="titulo-prazo-producao"
      >
        <CabecalhoDaSecao
          numero="2"
          idTitulo="titulo-prazo-producao"
          titulo="Prazo de produção e preparação do pedido"
        />
        <p>
          Todos os pedidos realizados em nossa loja, incluindo produtos
          personalizados e produtos de pronta entrega, possuem um prazo de até 2
          dias úteis para produção, separação, conferência e despacho após a
          confirmação do pagamento.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="personalizados"
        aria-labelledby="titulo-personalizados"
      >
        <CabecalhoDaSecao
          numero="3"
          idTitulo="titulo-personalizados"
          titulo="Produtos personalizados"
        />
        <p>
          Os produtos personalizados são produzidos sob encomenda de acordo com
          as especificações informadas pelo cliente. Por esse motivo, o prazo de
          até 2 dias úteis é necessário para a fabricação e finalização do
          produto antes do envio. A separação, conferência e despacho é feito
          após a confirmação do pagamento.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="pronta-entrega"
        aria-labelledby="titulo-pronta-entrega"
      >
        <CabecalhoDaSecao
          numero="4"
          idTitulo="titulo-pronta-entrega"
          titulo="Produtos de pronta entrega"
        />
        <p>
          Os produtos disponíveis para pronta entrega também possuem prazo de
          até 2 dias úteis para separação, embalagem, conferência e
          encaminhamento para a transportadora ou Correios. A separação,
          conferência e despacho é feito após a confirmação do pagamento.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="prazo-entrega"
        aria-labelledby="titulo-prazo-entrega"
      >
        <CabecalhoDaSecao
          numero="5"
          idTitulo="titulo-prazo-entrega"
          titulo="Prazo de entrega"
        />
        <p>
          O prazo de entrega informado no momento da compra é calculado pelos
          Correios ou pela transportadora selecionada e passa a contar após o
          despacho do pedido.
        </p>
        <div className={estilos.atencao} role="note">
          <p className={estilos.atencaoTitulo}>Importante</p>
          <p>
            O prazo exibido no carrinho ou checkout não inclui nosso prazo
            interno de preparação de até 2 dias úteis.
          </p>
        </div>
        <div className={estilos.subbloco}>
          <h3 className={estilos.subblocoTitulo}>Exemplo</h3>
          <ul>
            <li>Prazo de preparação e despacho: até 2 dias úteis.</li>
            <li>
              Prazo dos Correios/transportadora: conforme modalidade escolhida
              no pedido.
            </li>
            <li>
              Prazo total estimado: prazo de preparação + prazo de transporte.
            </li>
          </ul>
        </div>
      </section>

      <section
        className={estilos.bloco}
        id="rastreamento"
        aria-labelledby="titulo-rastreamento"
      >
        <CabecalhoDaSecao
          numero="6"
          idTitulo="titulo-rastreamento"
          titulo="Código de rastreamento"
        />
        <p>
          Após o envio, o cliente receberá um código de rastreamento por e-mail,
          permitindo acompanhar a movimentação da encomenda diretamente no site
          dos Correios ou da transportadora.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="atrasos"
        aria-labelledby="titulo-atrasos"
      >
        <CabecalhoDaSecao
          numero="7"
          idTitulo="titulo-atrasos"
          titulo="Atrasos podem ocorrer por fatores externos"
        />
        <ul>
          <li>Condições climáticas adversas;</li>
          <li>Feriados locais;</li>
          <li>Problemas logísticos com os Correios ou transportadora;</li>
          <li>Greves ou interrupções nos serviços de transporte;</li>
          <li>Períodos de alta demanda;</li>
          <li>Dificuldades de localização do endereço.</li>
        </ul>
        <p>
          É de responsabilidade do cliente informar corretamente os dados de
          entrega no momento da compra, se possível use pontos de referência
          conhecidos na região para ajudar na entrega.
        </p>
        <p>
          Caso o pedido retorne por endereço incorreto, incompleto, destinatário
          ausente ou não retirada da encomenda dentro do prazo determinado pelos
          Correios, um novo frete será cobrado para o reenvio.
        </p>
      </section>

      <section
        className={estilos.bloco}
        id="atendimento"
        aria-labelledby="titulo-atendimento"
      >
        <CabecalhoDaSecao
          numero="8"
          idTitulo="titulo-atendimento"
          titulo="Atendimento ao cliente"
        />
        <p>
          Dúvidas ou problemas com o produto? Envie um e-mail para{" "}
          <a href="mailto:contato@superpista.com">contato@superpista.com</a>{" "}
          descrevendo o ocorrido. Se desejar, encaminhe{" "}
          <strong>até 3 fotos nítidas</strong> (mín. 1280 × 720 px) ou{" "}
          <strong>1 vídeo de até 30 segundos</strong> em HD ou Full HD,
          demonstrando o problema. Nosso prazo de retorno é de{" "}
          <strong>até 2 dias úteis</strong>.
        </p>
        <p className={estilos.destaquePolitica}>
          Para sua segurança, todas as comunicações são mantidas em caráter
          privado e arquivadas. Solicitamos que o atendimento seja conduzido com
          respeito e cordialidade. Mensagens contendo ofensas, ameaças,
          difamação ou qualquer conteúdo inadequado poderão ser registradas e
          utilizadas para a adoção das medidas administrativas e legais cabíveis
          contra o responsável.
        </p>
        <p>
          Visite o nosso site e acompanhe as novidades e próximos lançamentos:{" "}
          <Link href="/">superpista.com</Link>.
        </p>
        <div className={estilos.rodapeManual}>
          <Link
            className={`${landing.botao} ${landing.botaoCompacto}`}
            href={LINK_LOJA}
          >
            Ver tabuleiros na loja
          </Link>
          <Link href={LINK_DUVIDAS}>Dúvidas frequentes</Link>
          <Link href={LINK_MANUAL}>Manual do tabuleiro</Link>
          <Link href={LINK_DEVOLUCAO}>Política de trocas e devoluções</Link>
        </div>
      </section>
    </DocumentoEditorial>
  );
}

export default PoliticaDeEntrega;
