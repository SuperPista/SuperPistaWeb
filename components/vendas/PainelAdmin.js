import { useId, useState } from "react";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Aviso from "components/conta/Aviso.js";
import ControleDaLoja from "components/vendas/ControleDaLoja.js";
import Venda from "components/vendas/Venda.js";
import { formatarReais } from "components/loja/dinheiro.js";
import {
  FILTROS_DE_PRODUCAO,
  FILTROS_DE_VENDA,
  filtrarVendas,
  pedidosPagos,
  resumirVendas,
} from "components/vendas/vendas.js";

// Conteúdo do painel administrativo: lista pedidos com os dados do comprador,
// endereço e códigos de ativação, e libera cancelamento, reembolso manual e
// ressincronização com a AbacatePay para contas com `update:order:all`.
function PainelAdmin({ usuario, vendasState, aoAbrirAcessos }) {
  const idBusca = useId();
  const {
    vendas,
    semPermissao,
    erro,
    carregando,
    atualizarVenda,
    erroAtualizacao,
    avisoAtualizacao,
  } = vendasState;
  const [situacoes, setSituacoes] = useState(null);
  const [etapaProducao, setEtapaProducao] = useState(null);
  const [busca, setBusca] = useState("");

  if (carregando) {
    return (
      <p className={estilos.espera} role="status">
        Carregando o painel administrativo.
      </p>
    );
  }

  if (semPermissao) {
    return (
      <div className={estilos.vazia} role="alert">
        <p>
          A conta {usuario.username} não tem acesso ao painel administrativo.
          Peça a quem cuida do site para liberar.
        </p>
      </div>
    );
  }

  if (erro) {
    return (
      <div className={estilos.vazia} role="alert">
        <p>
          {erro.message} {erro.action}
        </p>
      </div>
    );
  }

  const resumo = resumirVendas(vendas);
  const mostrarFiltroEtapa = !situacoes || situacoes.includes("paid");
  const etapaAtiva = mostrarFiltroEtapa ? etapaProducao : null;
  const mostradas = filtrarVendas(vendas, situacoes, busca, etapaAtiva);
  const podeGerenciar = Boolean(usuario.features?.includes("update:order:all"));

  return (
    <>
      <ControleDaLoja podeGerenciar={podeGerenciar} />

      {erroAtualizacao && (
        <div className={estilos.adminFeedback}>
          <Aviso erro={erroAtualizacao} />
        </div>
      )}

      {avisoAtualizacao && (
        <div
          className={`${conta.confirmacao} ${estilos.adminFeedback}`}
          role="status"
        >
          <p>{avisoAtualizacao}</p>
        </div>
      )}

      <p className={`${landing.corpo} ${estilos.lojaTexto}`}>
        {pedidosPagos(resumo.pagas)}, somando {formatarReais(resumo.total)}.
        {resumo.pagasDeTeste > 0 &&
          ` Fora da conta: ${pedidosPagos(resumo.pagasDeTeste)} de teste.`}
      </p>

      <div className={estilos.adminBusca}>
        <label className={conta.rotulo} htmlFor={idBusca}>
          Buscar pedido
        </label>
        <input
          id={idBusca}
          className={conta.entrada}
          type="search"
          placeholder="Código SP-, nome, e-mail, CPF, rastreio ou código do app"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
      </div>

      <ul className={estilos.filtros} aria-label="Mostrar">
        {FILTROS_DE_VENDA.map((filtro) => (
          <li key={filtro.rotulo}>
            <button
              className={estilos.filtro}
              type="button"
              aria-pressed={filtro.situacoes === situacoes}
              onClick={() => {
                setSituacoes(filtro.situacoes);
                if (filtro.situacoes && !filtro.situacoes.includes("paid")) {
                  setEtapaProducao(null);
                }
              }}
            >
              {filtro.rotulo}
              <span className={estilos.filtroConta}>
                {filtrarVendas(vendas, filtro.situacoes, busca).length}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {mostrarFiltroEtapa && (
        <ul className={admin.subfiltros} aria-label="Etapa de entrega">
          {FILTROS_DE_PRODUCAO.map((filtro) => (
            <li key={filtro.rotulo}>
              <button
                className={admin.subfiltro}
                type="button"
                aria-pressed={filtro.etapa === etapaAtiva}
                onClick={() => setEtapaProducao(filtro.etapa)}
              >
                {filtro.rotulo}
                <span className={estilos.filtroConta}>
                  {filtrarVendas(vendas, situacoes, busca, filtro.etapa).length}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {mostradas.length === 0 ? (
        <div className={estilos.vazia}>
          <p>
            {vendas.length === 0
              ? "Nenhum pedido ainda."
              : busca.trim()
                ? "Nenhum pedido encontrado para esta busca."
                : etapaAtiva
                  ? "Nenhum pedido nesta etapa de entrega."
                  : "Nenhum pedido nesta situação."}
          </p>
          {busca.trim() && (
            <button
              className={conta.botaoTexto}
              type="button"
              onClick={() => setBusca("")}
            >
              Limpar busca
            </button>
          )}
        </div>
      ) : (
        mostradas.map((venda) => (
          <Venda
            venda={venda}
            podeGerenciar={podeGerenciar}
            aoAtualizarVenda={atualizarVenda}
            aoAbrirAcessos={aoAbrirAcessos}
            key={venda.id}
          />
        ))
      )}
    </>
  );
}

export default PainelAdmin;
