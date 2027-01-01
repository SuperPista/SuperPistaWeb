import { useId, useState } from "react";
import Link from "next/link";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Aviso from "components/conta/Aviso.js";
import Campo from "components/conta/Campo.js";
import { pedir } from "components/conta/pedir.js";
import { linkDoPedido } from "components/loja/links.js";
import { tabuleirosDoCodigo } from "components/loja/tabuleirosDoCodigo.js";
import {
  TABULEIROS_OPCOES,
  situacaoDoAcesso,
} from "components/acessos/acessos.js";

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

function classeSelo(chave) {
  if (chave === "revoked") {
    return `${admin.seloEtapa} ${admin.seloPerigo}`;
  }
  if (chave === "active") {
    return admin.seloEtapa;
  }
  return `${admin.seloEtapa} ${admin.seloNeutro}`;
}

function CartaoDeAcesso({ acesso, aoAtualizar }) {
  const idTitulo = useId();
  const idNota = useId();
  const [copiado, setCopiado] = useState(false);
  const [editando, setEditando] = useState(false);
  const [confirmandoRevogar, setConfirmandoRevogar] = useState(false);
  const [aparelhoConfirmando, setAparelhoConfirmando] = useState(null);
  const [boards, setBoards] = useState(acesso.boards || [acesso.board]);
  const [email, setEmail] = useState(acesso.customer_email || "");
  const [nota, setNota] = useState(acesso.note || "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(null);
  const [aviso, setAviso] = useState(null);

  const situacao = situacaoDoAcesso(acesso);
  const aparelhos = Array.isArray(acesso.devices) ? acesso.devices : [];
  const revogado = Boolean(acesso.revoked_at);

  function abrirEdicao() {
    setErro(null);
    setAviso(null);
    setBoards(acesso.boards || [acesso.board]);
    setEmail(acesso.customer_email || "");
    setNota(acesso.note || "");
    setEditando((atual) => !atual);
  }

  function alternarTabuleiro(valor) {
    setBoards((atuais) =>
      atuais.includes(valor)
        ? atuais.filter((item) => item !== valor)
        : [...atuais, valor],
    );
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(acesso.code);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {
      // Falha silenciosa de clipboard
    }
  }

  async function salvarEdicao(evento) {
    evento.preventDefault();
    if (ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const corpo = { note: nota };
    if (acesso.is_manual) {
      corpo.boards = boards;
      corpo.customer_email = email;
    }

    const resposta = await pedir(
      `/api/v1/activation-codes/${encodeURIComponent(acesso.id)}`,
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
    setAviso("Código atualizado.");
  }

  async function alternarRevogacao(revogar) {
    if (ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(
      `/api/v1/activation-codes/${encodeURIComponent(acesso.id)}`,
      {
        metodo: "PATCH",
        corpo: { revoked: revogar },
      },
    );

    setOcupado(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoAtualizar?.(resposta.corpo);
    setConfirmandoRevogar(false);
    setAviso(
      revogar
        ? "Código revogado no servidor. Novas ativações e consultas online estão bloqueadas."
        : "Código reativado no servidor.",
    );
  }

  async function removerAparelho(aparelhoId) {
    if (ocupado) {
      return;
    }

    setOcupado(true);
    setErro(null);
    setAviso(null);

    const resposta = await pedir(
      `/api/v1/activation-codes/${encodeURIComponent(acesso.id)}/devices/${encodeURIComponent(aparelhoId)}`,
      { metodo: "DELETE" },
    );

    setOcupado(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoAtualizar?.(resposta.corpo);
    setAparelhoConfirmando(null);
    setAviso("Aparelho removido. Uma vaga foi liberada neste código.");
  }

  return (
    <article className={conta.placa} aria-labelledby={idTitulo}>
      <div className={admin.cartaoCabeca}>
        <div className={conta.blocoCodigo}>
          <h2 className={conta.secaoTitulo} id={idTitulo}>
            <code className={conta.codigoTexto}>{acesso.code}</code>
          </h2>
          <button className={conta.botaoTexto} type="button" onClick={copiar}>
            {copiado ? "Copiado!" : "Copiar"}
          </button>
        </div>

        <span className={classeSelo(situacao.chave)}>{situacao.rotulo}</span>
      </div>

      <div className={`${admin.metaLista} ${estilos.pedidoDados}`}>
        <p>
          <strong>{tabuleirosDoCodigo(acesso)}</strong> —{" "}
          {acesso.is_manual ? (
            "Código avulso"
          ) : (
            <>
              Pedido{" "}
              <Link className={conta.link} href={linkDoPedido(acesso.order_id)}>
                {acesso.order_code}
              </Link>
            </>
          )}
        </p>
        {(acesso.customer_name || acesso.customer_email) && (
          <p>
            Cliente:{" "}
            <strong>
              {[acesso.customer_name, acesso.customer_email]
                .filter(Boolean)
                .join(" — ")}
            </strong>
          </p>
        )}
        <p>
          Criado em {quando(acesso.created_at)}
          {acesso.revoked_at && ` · Revogado em ${quando(acesso.revoked_at)}`}
        </p>
      </div>

      {acesso.note && (
        <div className={`${admin.notaInterna} ${estilos.pedidoAviso}`}>
          <strong>Observação interna</strong>
          <p className={admin.notaTexto}>{acesso.note}</p>
        </div>
      )}

      <div className={estilos.pedidoBloco}>
        <h3 className={conta.secaoTitulo}>
          Aparelhos vinculados ({acesso.devices_count || 0} de 2)
        </h3>

        {aparelhos.length === 0 ? (
          <p className={conta.dica}>Nenhum aparelho ativado ainda.</p>
        ) : (
          <ul className={admin.listaAparelhos}>
            {aparelhos.map((aparelho) => (
              <li key={aparelho.id} className={admin.itemAparelho}>
                <div className={admin.aparelhoInfo}>
                  <span className={admin.aparelhoId}>{aparelho.device_id}</span>
                  <span className={conta.dica}>
                    Ativado em {quando(aparelho.created_at)}
                    {aparelho.username &&
                      ` · Conta ${aparelho.username} (${aparelho.user_email})`}
                  </span>
                </div>

                {aparelhoConfirmando === aparelho.id ? (
                  <div className={conta.linhaBotoes}>
                    <button
                      className={`${landing.botao} ${landing.botaoCompacto} ${conta.perigo}`}
                      type="button"
                      disabled={ocupado}
                      onClick={() => removerAparelho(aparelho.id)}
                    >
                      Confirmar remoção
                    </button>
                    <button
                      className={conta.botaoTexto}
                      type="button"
                      disabled={ocupado}
                      onClick={() => setAparelhoConfirmando(null)}
                    >
                      Voltar
                    </button>
                  </div>
                ) : (
                  <button
                    className={conta.botaoTexto}
                    type="button"
                    disabled={ocupado}
                    onClick={() => {
                      setErro(null);
                      setAviso(null);
                      setAparelhoConfirmando(aparelho.id);
                    }}
                  >
                    Remover aparelho
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className={estilos.pedidoBloco}>
        <Aviso erro={erro} />

        {aviso && (
          <div className={conta.confirmacao} role="status">
            <p>{aviso}</p>
          </div>
        )}

        <div className={conta.linhaBotoes}>
          <button
            className={conta.botaoTexto}
            type="button"
            disabled={ocupado}
            onClick={abrirEdicao}
          >
            {editando
              ? "Fechar edição"
              : acesso.is_manual
                ? "Editar código"
                : "Editar observação"}
          </button>

          {revogado ? (
            <button
              className={conta.botaoTexto}
              type="button"
              disabled={ocupado}
              onClick={() => alternarRevogacao(false)}
            >
              Reativar código
            </button>
          ) : (
            !confirmandoRevogar && (
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => {
                  setErro(null);
                  setAviso(null);
                  setConfirmandoRevogar(true);
                }}
              >
                Revogar código
              </button>
            )
          )}
        </div>

        {confirmandoRevogar && (
          <div className={conta.exclusao}>
            <h4 className={conta.secaoTitulo}>Revogar este código?</h4>
            <p>
              Novas ativações e consultas online serão bloqueadas imediatamente
              no servidor. Aparelhos já ativados em modo offline só refletem o
              bloqueio quando consultam o servidor novamente.
            </p>
            <div className={conta.linhaBotoes}>
              <button
                className={`${landing.botao} ${landing.botaoCompacto} ${conta.perigo}`}
                type="button"
                disabled={ocupado}
                onClick={() => alternarRevogacao(true)}
              >
                Confirmar revogação
              </button>
              <button
                className={conta.botaoTexto}
                type="button"
                disabled={ocupado}
                onClick={() => setConfirmandoRevogar(false)}
              >
                Voltar
              </button>
            </div>
          </div>
        )}

        {editando && (
          <form className={admin.caixaForm} onSubmit={salvarEdicao} noValidate>
            {acesso.is_manual && (
              <>
                <div className={conta.campo}>
                  <span className={conta.rotulo}>Tabuleiros liberados</span>
                  <div className={admin.tabuleirosGrade}>
                    {TABULEIROS_OPCOES.map((opcao) => (
                      <label key={opcao.valor} className={conta.aceite}>
                        <input
                          type="checkbox"
                          checked={boards.includes(opcao.valor)}
                          onChange={() => alternarTabuleiro(opcao.valor)}
                        />
                        <span>{opcao.rotulo}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <Campo
                  rotulo="E-mail do cliente (opcional)"
                  type="email"
                  value={email}
                  onChange={(evento) => setEmail(evento.target.value)}
                />
              </>
            )}

            <div className={conta.campo}>
              <label className={conta.rotulo} htmlFor={idNota}>
                Observação interna
              </label>
              <textarea
                id={idNota}
                className={admin.areaTexto}
                maxLength={500}
                value={nota}
                onChange={(evento) => setNota(evento.target.value)}
              />
            </div>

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
    </article>
  );
}

export default CartaoDeAcesso;
