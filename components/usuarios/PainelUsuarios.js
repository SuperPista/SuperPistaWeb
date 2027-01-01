import { useId, useState } from "react";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Aviso from "components/conta/Aviso.js";
import CartaoDeUsuario from "components/usuarios/CartaoDeUsuario.js";
import {
  FILTROS_DE_USUARIO,
  filtrarUsuarios,
  resumirUsuarios,
} from "components/usuarios/usuarios.js";

function PainelUsuarios({ usuario, usuariosState }) {
  const idBusca = useId();
  const {
    usuarios,
    semPermissao,
    erro,
    carregando,
    atualizarUsuario,
    removerUsuario,
    erroAtualizacao,
    avisoAtualizacao,
  } = usuariosState;
  const [filtro, setFiltro] = useState(null);
  const [busca, setBusca] = useState("");

  if (carregando) {
    return (
      <p className={estilos.espera} role="status">
        Carregando a lista de usuários.
      </p>
    );
  }

  if (semPermissao) {
    return (
      <div className={estilos.vazia} role="alert">
        <p>
          A conta {usuario.username} não tem acesso ao gerenciamento de
          usuários. Peça a quem cuida do site para liberar.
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

  const resumo = resumirUsuarios(usuarios);
  const mostrados = filtrarUsuarios(usuarios, filtro, busca);
  const podeEditar = Boolean(usuario.features?.includes("update:user:others"));
  const podeExcluir = Boolean(usuario.features?.includes("delete:user:others"));

  return (
    <>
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
        {resumo.total} {resumo.total === 1 ? "conta" : "contas"} (
        {resumo.ativos} {resumo.ativos === 1 ? "ativa" : "ativas"},{" "}
        {resumo.pendentes} {resumo.pendentes === 1 ? "pendente" : "pendentes"},{" "}
        {resumo.suspensos} {resumo.suspensos === 1 ? "suspensa" : "suspensas"} e{" "}
        {resumo.admins}{" "}
        {resumo.admins === 1 ? "com acesso ao painel" : "com acesso ao painel"}
        ).
      </p>

      <div className={estilos.adminBusca}>
        <label className={conta.rotulo} htmlFor={idBusca}>
          Buscar usuário
        </label>
        <input
          id={idBusca}
          className={conta.entrada}
          type="search"
          placeholder="Username, e-mail, situação ou papel"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
      </div>

      <ul className={estilos.filtros} aria-label="Filtrar usuários">
        {FILTROS_DE_USUARIO.map((item) => (
          <li key={item.rotulo}>
            <button
              className={estilos.filtro}
              type="button"
              aria-pressed={item.filtro === filtro}
              onClick={() => setFiltro(item.filtro)}
            >
              {item.rotulo}
              <span className={estilos.filtroConta}>
                {filtrarUsuarios(usuarios, item.filtro, busca).length}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {mostrados.length === 0 ? (
        <div className={estilos.vazia}>
          <p>
            {usuarios.length === 0
              ? "Nenhuma conta cadastrada ainda."
              : busca.trim()
                ? "Nenhum usuário encontrado para esta busca."
                : "Nenhum usuário neste filtro."}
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
          {mostrados.map((item) => (
            <CartaoDeUsuario
              key={item.id}
              contaItem={item}
              usuarioAtualId={usuario.id}
              podeEditar={podeEditar}
              podeExcluir={podeExcluir}
              aoAtualizar={atualizarUsuario}
              aoRemover={removerUsuario}
            />
          ))}
        </div>
      )}
    </>
  );
}

export default PainelUsuarios;
