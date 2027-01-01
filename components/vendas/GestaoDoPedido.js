import { useId, useState } from "react";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Aviso from "components/conta/Aviso.js";
import Campo from "components/conta/Campo.js";
import Selecao from "components/loja/Selecao.js";
import { pedir } from "components/conta/pedir.js";
import { ESTADOS, formatarCep } from "components/loja/campos.js";
import useEnderecoPeloCep from "components/loja/useEnderecoPeloCep.js";
import {
  ETAPA_DE_PRODUCAO,
  OPCOES_DE_PRODUCAO,
  vendaDaApi,
} from "components/vendas/vendas.js";

const DATA_E_HORA = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function quando(data) {
  return DATA_E_HORA.format(new Date(data));
}

function dadosEntregaIniciais(venda) {
  return {
    etapaProducao: venda.etapaProducao || "awaiting_production",
    transportadora: venda.rastreio?.transportadora || "",
    codigoRastreio: venda.rastreio?.codigo || "",
    urlRastreio: venda.rastreio?.url || "",
    observacoesInternas: venda.observacoesInternas || "",
    notificarEnvio: false,
  };
}

function dadosContatoIniciais(venda) {
  return {
    email: venda.comprador?.email || "",
    cep: venda.entrega?.cep || "",
    rua: venda.entrega?.rua || "",
    numero: venda.entrega?.numero || "",
    complemento: venda.entrega?.complemento || "",
    bairro: venda.entrega?.bairro || "",
    cidade: venda.entrega?.cidade || "",
    estado: venda.entrega?.estado || "",
  };
}

// Bloco de gestão operacional do pedido: produção, rastreamento, anotações
// internas, reenvio de e-mails e correção pontual de contato/entrega.
function GestaoDoPedido({ venda, podeGerenciar = false, aoAtualizarVenda }) {
  const idEtapa = useId();
  const idNotas = useId();
  const [painelAberto, setPainelAberto] = useState(null);
  const [entregaForm, setEntregaForm] = useState(() =>
    dadosEntregaIniciais(venda),
  );
  const [contatoForm, setContatoForm] = useState(() =>
    dadosContatoIniciais(venda),
  );
  const [salvando, setSalvando] = useState(false);
  const [enviandoEmail, setEnviandoEmail] = useState(null);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);

  const { aviso: avisoCep, buscar: buscarCep } =
    useEnderecoPeloCep(setContatoForm);

  const pago = venda.situacao === "paid";
  const pendenteOuPago = venda.situacao === "pending" || pago;
  const etapaAtual = venda.etapaProducao || "awaiting_production";
  const jaEnviado = etapaAtual === "shipped" || etapaAtual === "delivered";
  const podeEditarEndereco = pendenteOuPago && !jaEnviado;
  const temCodigos =
    Array.isArray(venda.codigosAtivacao) && venda.codigosAtivacao.length > 0;
  const ocupado = salvando || Boolean(enviandoEmail);

  function alternarPainel(nome) {
    setErro(null);
    setAviso(null);

    if (painelAberto === nome) {
      setPainelAberto(null);
      return;
    }

    if (nome === "entrega") {
      setEntregaForm(dadosEntregaIniciais(venda));
    } else if (nome === "contato") {
      setContatoForm(dadosContatoIniciais(venda));
    }

    setPainelAberto(nome);
  }

  async function salvarEntregaENotas(evento) {
    evento.preventDefault();
    if (!podeGerenciar || ocupado) {
      return;
    }

    setSalvando(true);
    setErro(null);
    setAviso(null);

    const corpo = {
      internal_notes: entregaForm.observacoesInternas,
    };

    if (pago) {
      corpo.fulfillment_status = entregaForm.etapaProducao;
      corpo.carrier = entregaForm.transportadora;
      corpo.tracking_code = entregaForm.codigoRastreio;
      corpo.tracking_url = entregaForm.urlRastreio;
    }

    const resposta = await pedir(
      `/api/v1/orders/${encodeURIComponent(venda.id)}`,
      {
        metodo: "PATCH",
        corpo,
      },
    );

    if (!resposta.ok) {
      setSalvando(false);
      setErro(resposta.corpo);
      return;
    }

    let atualizada = vendaDaApi(resposta.corpo);
    aoAtualizarVenda?.(atualizada);

    const deveNotificar =
      pago &&
      entregaForm.notificarEnvio &&
      (atualizada.etapaProducao === "shipped" ||
        atualizada.etapaProducao === "delivered");

    if (deveNotificar) {
      const respostaEmail = await pedir(
        `/api/v1/orders/${encodeURIComponent(venda.id)}/email`,
        {
          metodo: "POST",
          corpo: { type: "shipping" },
        },
      );

      setSalvando(false);

      if (!respostaEmail.ok) {
        setPainelAberto(null);
        setAviso(
          "Dados de entrega salvos, mas o e-mail de rastreamento não pôde ser enviado agora.",
        );
        setErro(respostaEmail.corpo);
        return;
      }

      atualizada = vendaDaApi(respostaEmail.corpo);
      aoAtualizarVenda?.(atualizada);
      setPainelAberto(null);
      setAviso(
        "Dados de entrega salvos e e-mail de rastreamento enviado ao cliente.",
      );
      return;
    }

    setSalvando(false);
    setPainelAberto(null);
    setAviso("Informações do pedido atualizadas.");
  }

  async function salvarContatoEEndereco(evento) {
    evento.preventDefault();
    if (!podeGerenciar || ocupado) {
      return;
    }

    setSalvando(true);
    setErro(null);
    setAviso(null);

    const corpo = {
      customer_email: contatoForm.email,
    };

    if (podeEditarEndereco) {
      corpo.shipping_address = {
        zip_code: contatoForm.cep,
        street: contatoForm.rua,
        number: contatoForm.numero,
        complement: contatoForm.complemento,
        neighborhood: contatoForm.bairro,
        city: contatoForm.cidade,
        state: contatoForm.estado,
      };
    }

    const resposta = await pedir(
      `/api/v1/orders/${encodeURIComponent(venda.id)}`,
      {
        metodo: "PATCH",
        corpo,
      },
    );

    setSalvando(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoAtualizarVenda?.(vendaDaApi(resposta.corpo));
    setPainelAberto(null);
    setAviso(
      podeEditarEndereco
        ? "E-mail e endereço de entrega atualizados."
        : "E-mail do comprador atualizado.",
    );
  }

  async function dispararEmail(tipo) {
    if (!podeGerenciar || ocupado) {
      return;
    }

    setEnviandoEmail(tipo);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(
      `/api/v1/orders/${encodeURIComponent(venda.id)}/email`,
      {
        metodo: "POST",
        corpo: { type: tipo },
      },
    );

    setEnviandoEmail(null);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoAtualizarVenda?.(vendaDaApi(resposta.corpo));
    setAviso(
      tipo === "activation"
        ? `E-mail de ativação reenviado para ${venda.comprador.email}.`
        : `E-mail de rastreamento enviado para ${venda.comprador.email}.`,
    );
  }

  const temRastreio = Boolean(
    venda.rastreio?.transportadora ||
    venda.rastreio?.codigo ||
    venda.rastreio?.url,
  );
  const mostrarBloco =
    pago || Boolean(venda.observacoesInternas) || podeGerenciar;

  if (!mostrarBloco) {
    return null;
  }

  return (
    <div className={estilos.pedidoBloco}>
      <h3 className={conta.secaoTitulo}>Produção, entrega e acompanhamento</h3>

      {pago && (
        <div className={admin.etapaLinha}>
          <span
            className={`${admin.seloEtapa} ${
              etapaAtual === "delivered" ? admin.seloEntregue : ""
            }`}
          >
            {ETAPA_DE_PRODUCAO[etapaAtual] ||
              ETAPA_DE_PRODUCAO.awaiting_production}
          </span>
          {venda.enviadoEm && (
            <span className={conta.dica}>
              Enviado em {quando(venda.enviadoEm)}
            </span>
          )}
          {venda.entregueEm && (
            <span className={conta.dica}>
              Entregue em {quando(venda.entregueEm)}
            </span>
          )}
        </div>
      )}

      {pago && temRastreio && (
        <div className={admin.metaLista}>
          {venda.rastreio.transportadora && (
            <p>
              Transportadora: <strong>{venda.rastreio.transportadora}</strong>
            </p>
          )}
          {venda.rastreio.codigo && (
            <p>
              Código de rastreio: <strong>{venda.rastreio.codigo}</strong>
            </p>
          )}
          {venda.rastreio.url && (
            <p>
              <a
                className={conta.link}
                href={venda.rastreio.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Abrir link de rastreamento
              </a>
            </p>
          )}
        </div>
      )}

      {pago && (
        <div className={admin.metaLista}>
          {temCodigos && (
            <p>
              E-mail de ativação:{" "}
              <strong>
                {venda.emailAtivacaoEnviadoEm
                  ? `enviado em ${quando(venda.emailAtivacaoEnviadoEm)}`
                  : "ainda não enviado"}
              </strong>
            </p>
          )}
          <p>
            E-mail de rastreamento:{" "}
            <strong>
              {venda.emailEnvioEnviadoEm
                ? `enviado em ${quando(venda.emailEnvioEnviadoEm)}`
                : "ainda não enviado"}
            </strong>
          </p>
        </div>
      )}

      {venda.observacoesInternas && (
        <div className={admin.notaInterna}>
          <strong>Observações internas</strong>
          <p className={admin.notaTexto}>{venda.observacoesInternas}</p>
        </div>
      )}

      <Aviso erro={erro} />

      {aviso && (
        <div className={conta.confirmacao} role="status">
          <p>{aviso}</p>
        </div>
      )}

      {podeGerenciar && (
        <>
          <div className={conta.linhaBotoes}>
            <button
              className={conta.botaoTexto}
              type="button"
              disabled={ocupado}
              onClick={() => alternarPainel("entrega")}
            >
              {painelAberto === "entrega"
                ? "Fechar entrega e notas"
                : "Gerenciar entrega e notas"}
            </button>

            {pendenteOuPago && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => alternarPainel("contato")}
              >
                {painelAberto === "contato"
                  ? "Fechar correção"
                  : podeEditarEndereco
                    ? "Corrigir e-mail ou endereço"
                    : "Corrigir e-mail"}
              </button>
            )}

            {pago && temCodigos && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => dispararEmail("activation")}
              >
                {enviandoEmail === "activation"
                  ? "Reenviando ativação..."
                  : "Reenviar e-mail de ativação"}
              </button>
            )}

            {pago && jaEnviado && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => dispararEmail("shipping")}
              >
                {enviandoEmail === "shipping"
                  ? "Enviando rastreio..."
                  : venda.emailEnvioEnviadoEm
                    ? "Reenviar e-mail de rastreio"
                    : "Enviar e-mail de rastreio"}
              </button>
            )}
          </div>

          {painelAberto === "entrega" && (
            <form
              className={admin.caixaForm}
              onSubmit={salvarEntregaENotas}
              noValidate
            >
              {pago && (
                <>
                  <div className={conta.campo}>
                    <label className={conta.rotulo} htmlFor={idEtapa}>
                      Etapa de entrega
                    </label>
                    <select
                      id={idEtapa}
                      className={estilos.selecao}
                      value={entregaForm.etapaProducao}
                      onChange={(evento) =>
                        setEntregaForm((atual) => ({
                          ...atual,
                          etapaProducao: evento.target.value,
                        }))
                      }
                    >
                      {OPCOES_DE_PRODUCAO.map((opcao) => (
                        <option key={opcao.valor} value={opcao.valor}>
                          {opcao.rotulo}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className={estilos.campos}>
                    <div className={estilos.metade}>
                      <Campo
                        rotulo="Transportadora"
                        placeholder="Ex.: Correios, Jadlog"
                        maxLength={64}
                        value={entregaForm.transportadora}
                        onChange={(evento) =>
                          setEntregaForm((atual) => ({
                            ...atual,
                            transportadora: evento.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className={estilos.metade}>
                      <Campo
                        rotulo="Código de rastreamento"
                        placeholder="Ex.: BR123456789BR"
                        maxLength={64}
                        value={entregaForm.codigoRastreio}
                        onChange={(evento) =>
                          setEntregaForm((atual) => ({
                            ...atual,
                            codigoRastreio: evento.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className={estilos.inteiro}>
                      <Campo
                        rotulo="Link de rastreamento (opcional)"
                        type="url"
                        placeholder="https://..."
                        maxLength={500}
                        value={entregaForm.urlRastreio}
                        onChange={(evento) =>
                          setEntregaForm((atual) => ({
                            ...atual,
                            urlRastreio: evento.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  {(entregaForm.etapaProducao === "shipped" ||
                    entregaForm.etapaProducao === "delivered") && (
                    <label className={conta.aceite}>
                      <input
                        type="checkbox"
                        checked={entregaForm.notificarEnvio}
                        onChange={(evento) =>
                          setEntregaForm((atual) => ({
                            ...atual,
                            notificarEnvio: evento.target.checked,
                          }))
                        }
                      />
                      <span>
                        Enviar e-mail de rastreamento ao cliente ao salvar
                      </span>
                    </label>
                  )}
                </>
              )}

              <div className={conta.campo}>
                <label className={conta.rotulo} htmlFor={idNotas}>
                  Observações internas (visível apenas no painel admin)
                </label>
                <textarea
                  id={idNotas}
                  className={admin.areaTexto}
                  maxLength={2000}
                  placeholder="Anotações de produção, embalagem ou atendimento"
                  value={entregaForm.observacoesInternas}
                  onChange={(evento) =>
                    setEntregaForm((atual) => ({
                      ...atual,
                      observacoesInternas: evento.target.value,
                    }))
                  }
                />
              </div>

              <div className={conta.linhaBotoes}>
                <button
                  className={`${landing.botao} ${landing.botaoCompacto}`}
                  type="submit"
                  disabled={ocupado}
                >
                  {salvando ? "Salvando..." : "Salvar alterações"}
                </button>
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => setPainelAberto(null)}
                >
                  Voltar
                </button>
              </div>
            </form>
          )}

          {painelAberto === "contato" && (
            <form
              className={admin.caixaForm}
              onSubmit={salvarContatoEEndereco}
              noValidate
            >
              <Campo
                rotulo="E-mail do comprador"
                type="email"
                dica="Os códigos do app em Minha conta e os e-mails do pedido usam este endereço."
                value={contatoForm.email}
                onChange={(evento) =>
                  setContatoForm((atual) => ({
                    ...atual,
                    email: evento.target.value,
                  }))
                }
              />

              {podeEditarEndereco ? (
                <div className={estilos.campos}>
                  <div className={estilos.terco}>
                    <Campo
                      rotulo="CEP"
                      inputMode="numeric"
                      dica={avisoCep}
                      value={contatoForm.cep}
                      onChange={(evento) => {
                        const cepFormatado = formatarCep(evento.target.value);
                        setContatoForm((atual) => ({
                          ...atual,
                          cep: cepFormatado,
                        }));
                        buscarCep(cepFormatado);
                      }}
                    />
                  </div>
                  <div className={estilos.doisTercos}>
                    <Campo
                      rotulo="Rua ou avenida"
                      value={contatoForm.rua}
                      onChange={(evento) =>
                        setContatoForm((atual) => ({
                          ...atual,
                          rua: evento.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className={estilos.terco}>
                    <Campo
                      rotulo="Número"
                      value={contatoForm.numero}
                      onChange={(evento) =>
                        setContatoForm((atual) => ({
                          ...atual,
                          numero: evento.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className={estilos.doisTercos}>
                    <Campo
                      rotulo="Complemento (opcional)"
                      value={contatoForm.complemento}
                      onChange={(evento) =>
                        setContatoForm((atual) => ({
                          ...atual,
                          complemento: evento.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className={estilos.metade}>
                    <Campo
                      rotulo="Bairro"
                      value={contatoForm.bairro}
                      onChange={(evento) =>
                        setContatoForm((atual) => ({
                          ...atual,
                          bairro: evento.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className={estilos.terco}>
                    <Campo
                      rotulo="Cidade"
                      value={contatoForm.cidade}
                      onChange={(evento) =>
                        setContatoForm((atual) => ({
                          ...atual,
                          cidade: evento.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className={estilos.terco}>
                    <Selecao
                      rotulo="Estado"
                      opcoes={ESTADOS}
                      value={contatoForm.estado}
                      onChange={(evento) =>
                        setContatoForm((atual) => ({
                          ...atual,
                          estado: evento.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              ) : (
                <p className={conta.dica}>
                  O endereço de entrega fica bloqueado após o envio. Caso o
                  pedido ainda não tenha sido despachado, volte a etapa para
                  produção primeiro.
                </p>
              )}

              <div className={conta.linhaBotoes}>
                <button
                  className={`${landing.botao} ${landing.botaoCompacto}`}
                  type="submit"
                  disabled={ocupado}
                >
                  {salvando ? "Salvando..." : "Salvar dados"}
                </button>
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => setPainelAberto(null)}
                >
                  Voltar
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}

export default GestaoDoPedido;
