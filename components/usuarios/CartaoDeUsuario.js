import { useId, useState } from "react";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Aviso from "components/conta/Aviso.js";
import Campo from "components/conta/Campo.js";
import { pedir } from "components/conta/pedir.js";
import {
  OPCOES_DE_PAPEL,
  PAPEL_DO_USUARIO,
  SITUACAO_DO_USUARIO,
} from "components/usuarios/usuarios.js";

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

function classeSeloSituacao(status) {
  if (status === "suspended") {
    return `${admin.seloEtapa} ${admin.seloPerigo}`;
  }
  if (status === "pending") {
    return `${admin.seloEtapa} ${admin.seloNeutro}`;
  }
  return admin.seloEtapa;
}

function CartaoDeUsuario({
  contaItem,
  usuarioAtualId,
  podeEditar = false,
  podeExcluir = false,
  aoAtualizar,
  aoRemover,
}) {
  const idTitulo = useId();
  const idPapel = useId();
  const [editando, setEditando] = useState(false);
  const [confirmacao, setConfirmacao] = useState(null);
  const [username, setUsername] = useState(contaItem.username);
  const [email, setEmail] = useState(contaItem.email);
  const [papel, setPapel] = useState(contaItem.role || "customer");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);

  const ehPropriaConta = contaItem.id === usuarioAtualId;

  function alternarEdicao() {
    setErro(null);
    setAviso(null);
    setConfirmacao(null);
    setUsername(contaItem.username);
    setEmail(contaItem.email);
    setPapel(contaItem.role || "customer");
    setEditando((valor) => !valor);
  }

  async function salvarEdicao(evento) {
    evento.preventDefault();
    if (!podeEditar || ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const corpo = {
      username,
      email,
    };

    if (contaItem.status === "active" && !ehPropriaConta) {
      corpo.role = papel;
    }

    const resposta = await pedir(
      `/api/v1/admin/users/${encodeURIComponent(contaItem.id)}`,
      {
        metodo: "PATCH",
        corpo,
      },
    );

    setOcupado(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoAtualizar?.(resposta.corpo);
    setEditando(false);
    setAviso("Dados do usuário atualizados.");
  }

  async function atualizarSituacao(novaSituacao) {
    if (!podeEditar || ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(
      `/api/v1/admin/users/${encodeURIComponent(contaItem.id)}`,
      {
        metodo: "PATCH",
        corpo: { status: novaSituacao },
      },
    );

    setOcupado(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoAtualizar?.(resposta.corpo);
    setConfirmacao(null);
    setAviso(
      novaSituacao === "suspended"
        ? "Conta suspensa e todas as sessões ativas foram encerradas."
        : contaItem.status === "pending"
          ? "Conta ativada manualmente. O usuário já pode entrar."
          : "Conta reativada com perfil de cliente.",
    );
  }

  async function enviarEmail(tipo) {
    if (!podeEditar || ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(
      `/api/v1/admin/users/${encodeURIComponent(contaItem.id)}/email`,
      {
        metodo: "POST",
        corpo: { type: tipo },
      },
    );

    setOcupado(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    if (resposta.corpo?.user) {
      aoAtualizar?.(resposta.corpo.user);
    }
    setAviso(
      tipo === "activation"
        ? `Link de ativação enviado para ${contaItem.email}.`
        : `Link para redefinir senha enviado para ${contaItem.email}.`,
    );
  }

  async function encerrarSessoes() {
    if (!podeEditar || ehPropriaConta || ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(
      `/api/v1/admin/users/${encodeURIComponent(contaItem.id)}/sessions`,
      { metodo: "DELETE" },
    );

    setOcupado(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    if (resposta.corpo?.user) {
      aoAtualizar?.(resposta.corpo.user);
    }
    const qtd = resposta.corpo?.expired_count ?? 0;
    setAviso(
      qtd === 0
        ? "Nenhuma sessão ativa encontrada para encerrar."
        : qtd === 1
          ? "1 sessão ativa encerrada."
          : `${qtd} sessões ativas encerradas.`,
    );
  }

  async function excluirUsuario() {
    if (!podeExcluir || ehPropriaConta || ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(
      `/api/v1/admin/users/${encodeURIComponent(contaItem.id)}`,
      { metodo: "DELETE" },
    );

    setOcupado(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoRemover?.(contaItem.id);
  }

  return (
    <article className={conta.placa} aria-labelledby={idTitulo}>
      <div className={admin.cartaoCabeca}>
        <div>
          <h2 className={conta.secaoTitulo} id={idTitulo}>
            {contaItem.username}
            {ehPropriaConta && " (Você)"}
          </h2>
          <p className={conta.dica}>
            <a className={conta.link} href={`mailto:${contaItem.email}`}>
              {contaItem.email}
            </a>
          </p>
        </div>

        <div className={admin.etapaLinha}>
          <span className={classeSeloSituacao(contaItem.status)}>
            {SITUACAO_DO_USUARIO[contaItem.status] || contaItem.status}
          </span>
          <span
            className={`${admin.seloEtapa} ${
              contaItem.role === "admin" ? admin.seloEntregue : admin.seloNeutro
            }`}
          >
            {PAPEL_DO_USUARIO[contaItem.role] || PAPEL_DO_USUARIO.customer}
          </span>
        </div>
      </div>

      <div className={`${admin.metaLista} ${estilos.pedidoDados}`}>
        <p>
          Cadastro em {quando(contaItem.created_at)}
          {contaItem.updated_at &&
            ` · Atualizado em ${quando(contaItem.updated_at)}`}
        </p>
        <p>
          Sessões ativas:{" "}
          <strong>
            {contaItem.active_sessions_count || 0}{" "}
            {contaItem.active_sessions_count === 1 ? "sessão" : "sessões"}
          </strong>
          {contaItem.privacy_accepted_at &&
            ` · Termos aceitos em ${quando(contaItem.privacy_accepted_at)}`}
        </p>
      </div>

      {(podeEditar || podeExcluir) && (
        <div className={estilos.pedidoBloco}>
          <Aviso erro={erro} />

          {aviso && (
            <div className={conta.confirmacao} role="status">
              <p>{aviso}</p>
            </div>
          )}

          <div className={conta.linhaBotoes}>
            {podeEditar && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={alternarEdicao}
              >
                {editando
                  ? "Fechar edição"
                  : contaItem.status === "active" && !ehPropriaConta
                    ? "Editar dados e papel"
                    : "Editar dados"}
              </button>
            )}

            {podeEditar && contaItem.status === "pending" && (
              <>
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => atualizarSituacao("active")}
                >
                  Ativar conta manualmente
                </button>
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => enviarEmail("activation")}
                >
                  Reenviar ativação
                </button>
              </>
            )}

            {podeEditar && contaItem.status === "active" && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => enviarEmail("password_reset")}
              >
                Enviar redefinição de senha
              </button>
            )}

            {podeEditar &&
              !ehPropriaConta &&
              (contaItem.active_sessions_count || 0) > 0 && (
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={encerrarSessoes}
                >
                  Encerrar sessões
                </button>
              )}

            {podeEditar && !ehPropriaConta && contaItem.status === "active" && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => {
                  setErro(null);
                  setAviso(null);
                  setEditando(false);
                  setConfirmacao("suspender");
                }}
              >
                Suspender conta
              </button>
            )}

            {podeEditar && contaItem.status === "suspended" && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => atualizarSituacao("active")}
              >
                Reativar conta
              </button>
            )}

            {podeExcluir && !ehPropriaConta && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => {
                  setErro(null);
                  setAviso(null);
                  setEditando(false);
                  setConfirmacao("excluir");
                }}
              >
                Excluir conta
              </button>
            )}
          </div>

          {confirmacao === "suspender" && (
            <div className={conta.exclusao}>
              <h4 className={conta.secaoTitulo}>
                Suspender a conta {contaItem.username}?
              </h4>
              <p>
                Todas as sessões ativas serão encerradas imediatamente e o
                usuário não conseguirá fazer login até ser reativado. Os pedidos
                existentes permanecem preservados.
              </p>
              <div className={conta.linhaBotoes}>
                <button
                  className={`${landing.botao} ${landing.botaoCompacto} ${conta.perigo}`}
                  type="button"
                  disabled={ocupado}
                  onClick={() => atualizarSituacao("suspended")}
                >
                  Confirmar suspensão
                </button>
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => setConfirmacao(null)}
                >
                  Voltar
                </button>
              </div>
            </div>
          )}

          {confirmacao === "excluir" && (
            <div className={conta.exclusao}>
              <h4 className={conta.secaoTitulo}>
                Excluir permanentemente {contaItem.username}?
              </h4>
              <p>
                A conta, as sessões e os tokens de acesso serão apagados sem
                possibilidade de desfazer. Pedidos já registrados na loja
                continuam salvos no histórico.
              </p>
              <div className={conta.linhaBotoes}>
                <button
                  className={`${landing.botao} ${landing.botaoCompacto} ${conta.perigo}`}
                  type="button"
                  disabled={ocupado}
                  onClick={excluirUsuario}
                >
                  Confirmar exclusão
                </button>
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => setConfirmacao(null)}
                >
                  Voltar
                </button>
              </div>
            </div>
          )}

          {editando && (
            <form
              className={admin.caixaForm}
              onSubmit={salvarEdicao}
              noValidate
            >
              <div className={estilos.campos}>
                <div className={estilos.metade}>
                  <Campo
                    rotulo="Nome de usuário"
                    maxLength={30}
                    value={username}
                    onChange={(evento) => setUsername(evento.target.value)}
                  />
                </div>
                <div className={estilos.metade}>
                  <Campo
                    rotulo="E-mail"
                    type="email"
                    value={email}
                    onChange={(evento) => setEmail(evento.target.value)}
                  />
                </div>
              </div>

              {contaItem.status === "active" && !ehPropriaConta && (
                <div className={conta.campo}>
                  <label className={conta.rotulo} htmlFor={idPapel}>
                    Papel e permissões
                  </label>
                  <select
                    id={idPapel}
                    className={estilos.selecao}
                    value={papel}
                    onChange={(evento) => setPapel(evento.target.value)}
                  >
                    {OPCOES_DE_PAPEL.map((opcao) => (
                      <option key={opcao.valor} value={opcao.valor}>
                        {opcao.rotulo}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className={conta.linhaBotoes}>
                <button
                  className={`${landing.botao} ${landing.botaoCompacto}`}
                  type="submit"
                  disabled={ocupado}
                >
                  {ocupado ? "Salvando..." : "Salvar alterações"}
                </button>
                <button
                  className={conta.botaoTexto}
                  type="button"
                  disabled={ocupado}
                  onClick={() => setEditando(false)}
                >
                  Voltar
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </article>
  );
}

export default CartaoDeUsuario;
