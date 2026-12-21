import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";

import landing from "components/landing/landing.module.css";
import estilos from "components/loja/loja.module.css";
import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import Aviso from "components/conta/Aviso.js";
import Campo from "components/conta/Campo.js";
import { pedir } from "components/conta/pedir.js";
import useConta from "components/conta/useConta.js";
import Percurso from "components/loja/Percurso.js";
import Resumo from "components/loja/Resumo.js";
import Selecao from "components/loja/Selecao.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import AvisoLojaPausada from "components/loja/AvisoLojaPausada.js";
import useLojaPausada, {
  ROTULO_VENDAS_PAUSADAS,
} from "components/loja/useLojaPausada.js";
import useSacola, { useResumoDaSacola } from "components/loja/useSacola.js";
import { useUltimoPedido } from "components/loja/usePedido.js";
import useEnderecoPeloCep from "components/loja/useEnderecoPeloCep.js";
import {
  DADOS_VAZIOS,
  ESTADOS,
  conferirDados,
  formatarCelular,
  formatarCep,
  formatarCpf,
} from "components/loja/campos.js";
import {
  LINK_ENTREGA,
  LINK_SACOLA,
  linkDoPedido,
} from "components/loja/links.js";

// Quando a falha é do nosso lado ou da AbacatePay, a mensagem da API não diz
// nada útil para quem está comprando. O que importa é saber que nada foi
// cobrado.
const ERRO_AO_ABRIR_O_PAGAMENTO = {
  message: "Não conseguimos abrir o pagamento.",
  action: "Nada foi cobrado. Tente de novo em alguns minutos.",
};

// Dados de quem recebe e endereço de entrega. A compra não pede conta: basta
// o e-mail. Quem já entrou no site encontra o e-mail da conta preenchido.
//
// O botão grava o pedido (POST /api/v1/orders) e leva a pessoa ao checkout da
// AbacatePay, onde ela escolhe Pix, boleto ou cartão. De lá ela volta para a
// página do pedido.
function Checkout() {
  const router = useRouter();
  const idFormulario = useId();
  const idQuem = useId();
  const idOnde = useId();

  const sacolaPronta = useSacola((estado) => estado.pronto);
  const esvaziar = useSacola((estado) => estado.esvaziar);
  const ultimoPronto = useUltimoPedido((estado) => estado.pronto);
  const ultimoPedido = useUltimoPedido((estado) => estado.id);
  const registrar = useUltimoPedido((estado) => estado.registrar);
  const resumo = useResumoDaSacola();
  const { vendasPausadas, atualizarEstado } = useLojaPausada();
  const { usuario } = useConta();
  const temAplicativo = resumo.itens.some((item) => item.produto.comAplicativo);

  const [dados, setDados] = useState(DADOS_VAZIOS);
  const [mexeuNoEmail, setMexeuNoEmail] = useState(false);
  const [conferir, setConferir] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const enderecoPeloCep = useEnderecoPeloCep(setDados);

  const pronto = sacolaPronta && ultimoPronto;

  // o e-mail da conta vale até a pessoa mexer no campo
  const valores =
    usuario && !mexeuNoEmail ? { ...dados, email: usuario.email } : dados;

  // Os erros de cada campo só aparecem depois da primeira tentativa de enviar,
  // para ninguém levar bronca enquanto ainda está digitando.
  const erros = conferir ? conferirDados(valores) : {};

  // Sacola vazia não tem o que fechar. Se a pessoa acabou de fazer um pedido
  // nesta aba, é que voltou da AbacatePay pelo navegador: vai para o pedido,
  // onde está o botão de pagar.
  useEffect(() => {
    if (pronto && resumo.vazia && !enviando) {
      router.replace(ultimoPedido ? linkDoPedido(ultimoPedido) : LINK_SACOLA);
    }
  }, [pronto, resumo.vazia, enviando, ultimoPedido, router]);

  // O navegador pode devolver a página do jeito que ela estava ao sair para a
  // AbacatePay, ainda "fechando o pedido". Isto destrava o efeito acima.
  useEffect(() => {
    function aoVoltar(evento) {
      if (evento.persisted) {
        setEnviando(false);
      }
    }

    window.addEventListener("pageshow", aoVoltar);
    return () => window.removeEventListener("pageshow", aoVoltar);
  }, []);

  function aoMudar(campo, formatar = (texto) => texto) {
    return (evento) => {
      const valor = formatar(evento.target.value);

      if (campo === "email") {
        setMexeuNoEmail(true);
      }

      setDados((atuais) => ({ ...atuais, [campo]: valor }));

      if (campo === "cep") {
        enderecoPeloCep.buscar(valor);
      }
    };
  }

  async function aoEnviar(evento) {
    evento.preventDefault();
    if (vendasPausadas) return;
    setConferir(true);

    const [primeiroComErro] = Object.keys(conferirDados(valores));

    if (primeiroComErro) {
      evento.currentTarget.elements[primeiroComErro]?.focus();
      return;
    }

    setEnviando(true);
    setErro(null);

    // Só a quantidade e o nome de cada linha: o preço quem decide é o servidor.
    const resposta = await pedir("/api/v1/orders", {
      metodo: "POST",
      corpo: {
        customer: {
          name: valores.nome,
          email: valores.email,
          phone: valores.celular,
          tax_id: valores.cpf,
        },
        shipping_address: {
          zip_code: valores.cep,
          street: valores.rua,
          number: valores.numero,
          complement: valores.complemento,
          neighborhood: valores.bairro,
          city: valores.cidade,
          state: valores.estado,
        },
        items: resumo.itens.map((item) => ({
          slug: item.slug,
          quantity: item.quantidade,
          child_name: item.nome || "",
          article: item.artigo || "",
          ...(item.combinacao ? { combination: item.combinacao } : {}),
          ...(Array.isArray(item.nomes)
            ? {
                child_names: item.nomes.map((entry) => ({
                  child_name: entry.nome,
                  article: entry.artigo,
                })),
              }
            : {}),
        })),
      },
    });

    if (!resposta.ok) {
      if (
        resposta.status === 503 &&
        typeof resposta.corpo?.message === "string" &&
        resposta.corpo.message.toLowerCase().includes("pausad")
      ) {
        atualizarEstado({ sales_paused: true }, { revalidate: true });
        setErro(null);
        setEnviando(false);
        return;
      }

      setErro(
        resposta.status === 400 ? resposta.corpo : ERRO_AO_ABRIR_O_PAGAMENTO,
      );
      setEnviando(false);
      return;
    }

    // A sacola esvazia aqui, e não quando o pagamento é confirmado: o boleto
    // pode levar dias. Quem não pagar ainda tem o botão na página do pedido.
    registrar(resposta.corpo.id);
    esvaziar();
    window.location.assign(resposta.corpo.payment_url);
  }

  return (
    <Moldura titulo="Fechar pedido" classe={estilos.pagina}>
      <section className={estilos.compraSecao}>
        <div className={landing.container}>
          <Percurso atual={1} />

          <h1 className={estilos.tituloDaTela}>Fechar pedido</h1>

          {!pronto || resumo.vazia ? (
            <p className={estilos.espera} role="status">
              {enviando ? "Fechando o pedido." : "Abrindo o carrinho."}
            </p>
          ) : (
            <div className={estilos.duasColunas}>
              <form id={idFormulario} noValidate onSubmit={aoEnviar}>
                <section className={estilos.bloco} aria-labelledby={idQuem}>
                  <h2 className={estilos.blocoTitulo} id={idQuem}>
                    Quem recebe
                  </h2>
                  <div className={estilos.campos}>
                    <div className={estilos.inteiro}>
                      <Campo
                        rotulo="Nome completo"
                        name="nome"
                        autoComplete="name"
                        erro={erros.nome}
                        value={valores.nome}
                        onChange={aoMudar("nome")}
                      />
                    </div>
                    <div className={estilos.inteiro}>
                      <Campo
                        rotulo="E-mail"
                        type="email"
                        name="email"
                        autoComplete="email"
                        inputMode="email"
                        dica="É para ele que vão a confirmação e o código de rastreamento."
                        erro={erros.email}
                        value={valores.email}
                        onChange={aoMudar("email")}
                      />
                    </div>
                    <div className={estilos.metade}>
                      <Campo
                        rotulo="Celular"
                        type="tel"
                        name="celular"
                        autoComplete="tel-national"
                        inputMode="tel"
                        placeholder="(00) 00000-0000"
                        dica="Para a entrega e contato sobre o pedido, se precisar."
                        erro={erros.celular}
                        value={valores.celular}
                        onChange={aoMudar("celular", formatarCelular)}
                      />
                    </div>
                    <div className={estilos.metade}>
                      <Campo
                        rotulo="CPF"
                        name="cpf"
                        autoComplete="off"
                        inputMode="numeric"
                        placeholder="000.000.000-00"
                        dica="Vai na nota fiscal."
                        erro={erros.cpf}
                        value={valores.cpf}
                        onChange={aoMudar("cpf", formatarCpf)}
                      />
                    </div>
                  </div>
                </section>

                <section className={estilos.bloco} aria-labelledby={idOnde}>
                  <h2 className={estilos.blocoTitulo} id={idOnde}>
                    Onde entregar
                  </h2>
                  <p className={estilos.blocoTexto}>
                    O prazo interno de produção, separação, conferência e
                    despacho é de até 2 dias úteis após a confirmação do
                    pagamento (pedidos concluídos até as 12 horas do dia útil,
                    no fuso horário de Brasília, contam esse dia como marco
                    inicial; despachos a partir de São Paulo - SP). O prazo de
                    transporte dos Correios ou da transportadora passa a contar
                    após o despacho. Confira a{" "}
                    <Link className={estilos.linkForte} href={LINK_ENTREGA}>
                      Política de Entrega e Prazo de Envio
                    </Link>
                    .
                  </p>
                  <div className={estilos.campos}>
                    <div className={estilos.terco}>
                      <Campo
                        rotulo="CEP"
                        name="cep"
                        autoComplete="postal-code"
                        inputMode="numeric"
                        placeholder="00000-000"
                        dica={enderecoPeloCep.aviso}
                        erro={erros.cep}
                        value={valores.cep}
                        onChange={aoMudar("cep", formatarCep)}
                      />
                      {/* A dica só é lida quando o foco chega ao CEP. Aqui o
                          leitor de tela anuncia o aviso assim que ele muda. */}
                      <p className={estilos.somenteLeitor} role="status">
                        {enderecoPeloCep.aviso}
                      </p>
                    </div>
                    <div className={estilos.doisTercos}>
                      <Campo
                        rotulo="Rua ou avenida"
                        name="rua"
                        autoComplete="address-line1"
                        erro={erros.rua}
                        value={valores.rua}
                        onChange={aoMudar("rua")}
                      />
                    </div>
                    <div className={estilos.terco}>
                      <Campo
                        rotulo="Número"
                        name="numero"
                        autoComplete="off"
                        erro={erros.numero}
                        value={valores.numero}
                        onChange={aoMudar("numero")}
                      />
                    </div>
                    <div className={estilos.doisTercos}>
                      <Campo
                        rotulo="Complemento (opcional)"
                        name="complemento"
                        autoComplete="address-line2"
                        placeholder="Apartamento, bloco, ponto de referência"
                        dica="Se possível, informe um ponto de referência conhecido na região para ajudar na entrega."
                        value={valores.complemento}
                        onChange={aoMudar("complemento")}
                      />
                    </div>
                    <div className={estilos.terco}>
                      <Campo
                        rotulo="Bairro"
                        name="bairro"
                        autoComplete="address-level3"
                        erro={erros.bairro}
                        value={valores.bairro}
                        onChange={aoMudar("bairro")}
                      />
                    </div>
                    <div className={estilos.terco}>
                      <Campo
                        rotulo="Cidade"
                        name="cidade"
                        autoComplete="address-level2"
                        erro={erros.cidade}
                        value={valores.cidade}
                        onChange={aoMudar("cidade")}
                      />
                    </div>
                    <div className={estilos.terco}>
                      <Selecao
                        rotulo="Estado"
                        name="estado"
                        autoComplete="address-level1"
                        opcoes={ESTADOS}
                        erro={erros.estado}
                        value={valores.estado}
                        onChange={aoMudar("estado")}
                      />
                    </div>
                  </div>
                </section>
              </form>

              <Resumo titulo="Seu pedido" contas={resumo} comItens>
                {vendasPausadas && (
                  <AvisoLojaPausada variante="claro" compacto />
                )}
                <Aviso erro={erro} />
                {temAplicativo && <AvisoDoApp compacto />}
                <button
                  className={landing.botao}
                  type="submit"
                  form={idFormulario}
                  disabled={enviando || vendasPausadas}
                >
                  {vendasPausadas
                    ? ROTULO_VENDAS_PAUSADAS
                    : enviando
                      ? "Abrindo o pagamento"
                      : "Ir para o pagamento"}
                </button>
                <p className={`${estilos.resumoNota} ${landing.dado}`}>
                  Na próxima etapa, na página da AbacatePay, você escolhe Pix,
                  boleto ou cartão. O prazo de preparação e envio começa após a
                  confirmação do pagamento (Pix tem confirmação mais rápida;
                  boleto depende de compensação).
                </p>
              </Resumo>
            </div>
          )}
        </div>
      </section>
      <Faixa />
    </Moldura>
  );
}

export default Checkout;
