import { useId, useState } from "react";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Aviso from "components/conta/Aviso.js";
import NovoCodigoForm from "components/acessos/NovoCodigoForm.js";
import CartaoDeAcesso from "components/acessos/CartaoDeAcesso.js";
import {
  FILTROS_DE_ACESSO,
  filtrarAcessos,
  resumirAcessos,
} from "components/acessos/acessos.js";

function PainelAcessos({ usuario, acessosState }) {
  const idBusca = useId();
  const {
    acessos,
    semPermissao,
    erro,
    carregando,
    adicionarAcesso,
    atualizarAcesso,
    erroAtualizacao,
    avisoAtualizacao,
  } = acessosState;
  const [filtro, setFiltro] = useState(null);
  const [busca, setBusca] = useState("");

  if (carregando) {
    return (
      <p className={estilos.espera} role="status">
        Carregando os acessos do aplicativo.
      </p>
    );
  }

  if (semPermissao) {
    return (
      <div className={estilos.vazia} role="alert">
        <p>
          A conta {usuario.username} não tem acesso ao gerenciamento de códigos
          do aplicativo. Peça a quem cuida do site para liberar.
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

  const resumo = resumirAcessos(acessos);
  const mostrados = filtrarAcessos(acessos, filtro, busca);

  return (
    <>
      <NovoCodigoForm aoCriar={adicionarAcesso} />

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
        {resumo.total} {resumo.total === 1 ? "código" : "códigos"} (
        {resumo.ativos} {resumo.ativos === 1 ? "ativo" : "ativos"},{" "}
        {resumo.avulsos} {resumo.avulsos === 1 ? "avulso" : "avulsos"}) e{" "}
        {resumo.aparelhos}{" "}
        {resumo.aparelhos === 1 ? "aparelho vinculado" : "aparelhos vinculados"}
        .
      </p>

      <div className={estilos.adminBusca}>
        <label className={conta.rotulo} htmlFor={idBusca}>
          Buscar acesso
        </label>
        <input
          id={idBusca}
          className={conta.entrada}
          type="search"
          placeholder="Código XXXX-XXXX, pedido SP-, e-mail, aparelho ou observação"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
      </div>

      <ul className={estilos.filtros} aria-label="Filtrar acessos">
        {FILTROS_DE_ACESSO.map((item) => (
          <li key={item.rotulo}>
            <button
              className={estilos.filtro}
              type="button"
              aria-pressed={item.filtro === filtro}
              onClick={() => setFiltro(item.filtro)}
            >
              {item.rotulo}
              <span className={estilos.filtroConta}>
                {filtrarAcessos(acessos, item.filtro, busca).length}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {mostrados.length === 0 ? (
        <div className={estilos.vazia}>
          <p>
            {acessos.length === 0
              ? "Nenhum código de ativação registrado ainda."
              : busca.trim()
                ? "Nenhum código encontrado para esta busca."
                : "Nenhum código neste filtro."}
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
        <div className={admin.listaCartoes}>
          {mostrados.map((acesso) => (
            <CartaoDeAcesso
              key={acesso.id}
              acesso={acesso}
              aoAtualizar={atualizarAcesso}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default PainelAcessos;
