import { useId, useState } from "react";
import Link from "next/link";
import { tabuleirosDoCodigo } from "components/loja/tabuleirosDoCodigo.js";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import Aviso from "components/conta/Aviso.js";
import Resumo from "components/loja/Resumo.js";
import GestaoDoPedido from "components/vendas/GestaoDoPedido.js";
import { pedir } from "components/conta/pedir.js";
import { linkDoPedido } from "components/loja/links.js";
import {
  SITUACAO_DA_VENDA,
  acaoManualDaVenda,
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

// Um pedido na lista do painel administrativo, com as mesmas peças da página do
// pedido: de um lado quem comprou e para onde vai, do outro o que foi pedido,
// com o nome que sai em cada peça.
function Venda({
  venda,
  podeGerenciar = false,
  aoAtualizarVenda,
  aoAbrirAcessos,
}) {
  const idTitulo = useId();
  const idConfirmacao = useId();
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [erroAcao, setErroAcao] = useState(null);
  const [mensagemSucesso, setMensagemSucesso] = useState(null);
  const { comprador, entrega } = venda;
  const acaoManual = podeGerenciar ? acaoManualDaVenda(venda) : null;
  const ocupado = salvando || sincronizando;

  async function confirmarAlteracao() {
    if (!acaoManual || ocupado) {
      return;
    }

    setSalvando(true);
    setErroAcao(null);
    setMensagemSucesso(null);

    const resposta = await pedir(
      `/api/v1/orders/${encodeURIComponent(venda.id)}`,
      {
        metodo: "PATCH",
        corpo: { status: acaoManual.proximaSituacao },
      },
    );

    setSalvando(false);

    if (!resposta.ok) {
      setErroAcao(resposta.corpo);
      return;
    }

    const atualizada = vendaDaApi(resposta.corpo);
    setConfirmando(false);
    aoAtualizarVenda?.(atualizada);
    setMensagemSucesso(
      atualizada.situacao === "refunded"
        ? "Pedido marcado como reembolsado. O código de ativação foi bloqueado no servidor."
        : "Pedido marcado como cancelado.",
    );
  }

  async function ressincronizar() {
    if (!podeGerenciar || ocupado) {
      return;
    }

    setSincronizando(true);
    setErroAcao(null);
    setMensagemSucesso(null);

    const resposta = await pedir(
      `/api/v1/orders/${encodeURIComponent(venda.id)}/sync`,
      { metodo: "POST" },
    );

    setSincronizando(false);

    if (!resposta.ok) {
      setErroAcao(resposta.corpo);
      return;
    }

    const atualizada = vendaDaApi(resposta.corpo);
    setConfirmando(false);
    aoAtualizarVenda?.(atualizada);
    setMensagemSucesso(
      atualizada.situacao !== venda.situacao
        ? `Situação atualizada pela AbacatePay para ${SITUACAO_DA_VENDA[atualizada.situacao]}.`
        : `Situação conferida na AbacatePay: continua ${SITUACAO_DA_VENDA[atualizada.situacao]}.`,
    );
  }

  return (
    <article className={estilos.duasColunas} aria-labelledby={idTitulo}>
      <div className={conta.placa}>
        <h2 className={conta.titulo} id={idTitulo}>
          {venda.codigo}
        </h2>
        <p className={estilos.pedidoDados}>
          <strong>{SITUACAO_DA_VENDA[venda.situacao]}</strong>. Feito em{" "}
          {quando(venda.feitoEm)}
          {venda.pagoEm && `, pago em ${quando(venda.pagoEm)}`}.
        </p>

        {venda.deTeste && (
          <div className={`${estilos.exemplo} ${estilos.pedidoAviso}`}>
            <p className={estilos.exemploTitulo}>Pedido de teste</p>
            <p>
              Feito com a chave de teste da AbacatePay: nada foi cobrado, e nada
              deve ser produzido.
            </p>
          </div>
        )}

        <div className={estilos.pedidoBloco}>
          <h3 className={conta.secaoTitulo}>Quem comprou</h3>
          <p>
            {comprador.nome}
            <br />
            <a className={conta.link} href={`mailto:${comprador.email}`}>
              {comprador.email}
            </a>
            <br />
            {comprador.celular}
            <br />
            CPF {comprador.cpf}
          </p>
        </div>

        <div className={estilos.pedidoBloco}>
          <h3 className={conta.secaoTitulo}>Entrega</h3>
          <address className={estilos.endereco}>
            {comprador.nome}
            <br />
            {entrega.rua}, {entrega.numero}
            {entrega.complemento && `, ${entrega.complemento}`}
            <br />
            {entrega.bairro}, {entrega.cidade}/{entrega.estado}
            <br />
            CEP {entrega.cep}
          </address>
        </div>

        {Array.isArray(venda.codigosAtivacao) &&
          venda.codigosAtivacao.length > 0 && (
            <div className={estilos.pedidoBloco}>
              <h3 className={conta.secaoTitulo}>Código de ativação do app</h3>
              <p>
                {venda.codigosAtivacao.length === 1
                  ? "Um código libera todos os tabuleiros indicados abaixo."
                  : "Cada código libera os tabuleiros indicados ao lado dele."}
              </p>
              <ul>
                {venda.codigosAtivacao.map((item) => (
                  <li key={item.id || item.code}>
                    <strong>{item.code}</strong> ({tabuleirosDoCodigo(item)})
                    {item.revoked_at && <strong> — Revogado</strong>}
                    {item.devices_count !== undefined && (
                      <span> — {item.devices_count} de 2 aparelhos</span>
                    )}
                  </li>
                ))}
              </ul>
              {aoAbrirAcessos && (
                <p>
                  <button
                    className={conta.botaoTexto}
                    type="button"
                    onClick={aoAbrirAcessos}
                  >
                    Gerenciar códigos e aparelhos na aba Acessos
                  </button>
                </p>
              )}
            </div>
          )}

        <div className={estilos.pedidoBloco}>
          <p>
            <Link className={estilos.linkForte} href={linkDoPedido(venda.id)}>
              Ver a página do pedido
            </Link>
          </p>
          <p className={landing.dado}>
            Cobrança na AbacatePay: {venda.cobranca}
          </p>
        </div>

        <GestaoDoPedido
          venda={venda}
          podeGerenciar={podeGerenciar}
          aoAtualizarVenda={aoAtualizarVenda}
        />

        {podeGerenciar && (
          <div className={estilos.pedidoBloco}>
            <h3 className={conta.secaoTitulo}>Controle administrativo</h3>

            <Aviso erro={erroAcao} />

            {mensagemSucesso && (
              <div className={conta.confirmacao} role="status">
                <p>{mensagemSucesso}</p>
              </div>
            )}

            <div className={conta.linhaBotoes}>
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={ressincronizar}
              >
                {sincronizando
                  ? "Ressincronizando..."
                  : "Ressincronizar com AbacatePay"}
              </button>

              {acaoManual && !confirmando && (
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => {
                    setErroAcao(null);
                    setMensagemSucesso(null);
                    setConfirmando(true);
                  }}
                >
                  {acaoManual.rotuloBotao}
                </button>
              )}
            </div>

            {acaoManual && confirmando && (
              <div className={conta.exclusao} aria-labelledby={idConfirmacao}>
                <h4 className={conta.secaoTitulo} id={idConfirmacao}>
                  {acaoManual.tituloConfirmacao}
                </h4>
                <p>{acaoManual.avisoConfirmacao}</p>
                <div className={conta.linhaBotoes}>
                  <button
                    className={`${landing.botao} ${landing.botaoCompacto} ${conta.perigo}`}
                    type="button"
                    disabled={ocupado}
                    onClick={confirmarAlteracao}
                  >
                    {salvando
                      ? acaoManual.rotuloEmAndamento
                      : acaoManual.rotuloConfirmar}
                  </button>
                  <button
                    className={conta.botaoTexto}
                    type="button"
                    disabled={ocupado}
                    onClick={() => {
                      setConfirmando(false);
                      setErroAcao(null);
                    }}
                  >
                    Voltar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Resumo titulo="O que foi pedido" contas={venda} comItens />
    </article>
  );
}

export default Venda;
