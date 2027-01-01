import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";

import landing from "components/landing/landing.module.css";
import estilos from "components/conta/conta.module.css";
import loja from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Faixa from "components/landing/Faixa.js";
import Moldura from "components/conta/Moldura.js";
import PaginaDaConta from "components/conta/PaginaDaConta.js";
import Titulo from "components/conta/Titulo.js";
import MeusCodigos from "components/conta/MeusCodigos.js";
import TrocarSenha from "components/conta/TrocarSenha.js";
import BaixarDados from "components/conta/BaixarDados.js";
import ExcluirConta from "components/conta/ExcluirConta.js";
import Icone from "components/midia/Icone.js";
import PainelAdmin from "components/vendas/PainelAdmin.js";
import PainelAcessos from "components/acessos/PainelAcessos.js";
import PainelUsuarios from "components/usuarios/PainelUsuarios.js";
import useConta from "components/conta/useConta.js";
import useVendas from "components/vendas/useVendas.js";
import useAcessos from "components/acessos/useAcessos.js";
import useUsuarios from "components/usuarios/useUsuarios.js";
import { LINK_LOGIN } from "components/conta/links.js";

function DadosDaConta({ usuario, aoExcluir }) {
  return (
    <>
      <p className={estilos.boasVindas}>Boas-vindas, {usuario.username}!</p>
      <p className={estilos.explica}>
        Aqui você cuida da sua conta. No aplicativo Super Pista, entre com{" "}
        <strong>{usuario.email}</strong> e a mesma senha do site.
      </p>

      <MeusCodigos />

      <TrocarSenha />

      {/* o que quase ninguém usa fica no pé, em texto, fora do caminho */}
      <div className={estilos.peDaPlaca}>
        <BaixarDados />
        <ExcluirConta usuario={usuario} aoExcluir={aoExcluir} />
      </div>
    </>
  );
}

// Área de quem está logado. Clientes veem códigos do app e configurações da
// conta; administradores já abrem diretamente o painel administrativo aqui.
function Conta() {
  const router = useRouter();
  const { usuario, carregando, sair } = useConta();
  const [excluida, setExcluida] = useState(false);
  const [abaAdminSelecionada, setAbaAdminSelecionada] = useState(null);
  const podeVerPedidos = Boolean(
    usuario?.features?.includes("read:order:all") ||
    usuario?.features?.includes("update:order:all"),
  );
  const podeGerenciarAcessos = Boolean(
    usuario?.features?.includes("manage:access:all"),
  );
  const podeVerUsuarios = Boolean(usuario?.features?.includes("read:user:all"));
  const ehAdmin = podeVerPedidos || podeGerenciarAcessos || podeVerUsuarios;
  const vendasState = useVendas(podeVerPedidos);
  const acessosState = useAcessos(podeGerenciarAcessos);
  const usuariosState = useUsuarios(podeVerUsuarios);

  useEffect(() => {
    if (!carregando && !usuario && !excluida) {
      router.replace(LINK_LOGIN);
    }
  }, [carregando, usuario, excluida, router]);

  async function aoSair() {
    await sair();
    router.push("/");
  }

  if (excluida) {
    return (
      <PaginaDaConta titulo="Conta excluída" lado={false}>
        <Titulo focar>Conta excluída</Titulo>
        <p className={estilos.explica}>
          Apagamos a sua conta e tudo o que estava ligado a ela. Se um dia
          quiser voltar, é só criar uma conta nova.
        </p>
        <div className={estilos.acoes}>
          <Link className={landing.botao} href="/">
            Voltar ao início
          </Link>
        </div>
      </PaginaDaConta>
    );
  }

  if (!usuario) {
    return (
      <PaginaDaConta titulo="Minha conta" larga>
        <Titulo>Minha conta</Titulo>
        <p className={estilos.explica} role="status">
          Carregando sua conta.
        </p>
      </PaginaDaConta>
    );
  }

  if (ehAdmin) {
    const podeGerenciar = Boolean(
      usuario.features?.includes("update:order:all"),
    );
    const abaPadrao = podeVerPedidos
      ? "pedidos"
      : podeGerenciarAcessos
        ? "acessos"
        : "usuarios";
    const abaValida =
      (abaAdminSelecionada === "pedidos" && podeVerPedidos) ||
      (abaAdminSelecionada === "acessos" && podeGerenciarAcessos) ||
      (abaAdminSelecionada === "usuarios" && podeVerUsuarios) ||
      abaAdminSelecionada === "conta";
    const abaAdmin = abaValida ? abaAdminSelecionada : abaPadrao;

    const atualizandoTopo =
      abaAdmin === "pedidos"
        ? vendasState.atualizando
        : abaAdmin === "acessos"
          ? acessosState.atualizando
          : abaAdmin === "usuarios"
            ? usuariosState.atualizando
            : false;
    const rotuloAtualizar =
      abaAdmin === "pedidos"
        ? podeGerenciar
          ? "Atualizar e conferir pendentes"
          : "Atualizar lista"
        : abaAdmin === "acessos"
          ? "Atualizar acessos"
          : "Atualizar usuários";

    function aoAtualizarTopo() {
      if (abaAdmin === "pedidos") {
        vendasState.atualizarPedidos(podeGerenciar);
      } else if (abaAdmin === "acessos") {
        acessosState.atualizarLista();
      } else if (abaAdmin === "usuarios") {
        usuariosState.atualizarLista();
      }
    }

    return (
      <Moldura titulo="Painel administrativo" classe={loja.pagina}>
        <section className={loja.compraSecao}>
          <div className={landing.container}>
            <div className={loja.adminTopo}>
              <h1 className={loja.tituloDaTela}>
                {abaAdmin === "conta" ? "Minha conta" : "Painel administrativo"}
              </h1>
              <button
                className={estilos.botaoTexto}
                type="button"
                onClick={aoSair}
              >
                Sair
              </button>
            </div>

            <div className={admin.navPainel}>
              <nav aria-label="Área do painel">
                <ul className={admin.navAbas}>
                  {podeVerPedidos && (
                    <li>
                      <button
                        className={admin.navAba}
                        type="button"
                        aria-current={
                          abaAdmin === "pedidos" ? "page" : undefined
                        }
                        onClick={() => setAbaAdminSelecionada("pedidos")}
                      >
                        Pedidos
                      </button>
                    </li>
                  )}
                  {podeGerenciarAcessos && (
                    <li>
                      <button
                        className={admin.navAba}
                        type="button"
                        aria-current={
                          abaAdmin === "acessos" ? "page" : undefined
                        }
                        onClick={() => setAbaAdminSelecionada("acessos")}
                      >
                        Acessos
                      </button>
                    </li>
                  )}
                  {podeVerUsuarios && (
                    <li>
                      <button
                        className={admin.navAba}
                        type="button"
                        aria-current={
                          abaAdmin === "usuarios" ? "page" : undefined
                        }
                        onClick={() => setAbaAdminSelecionada("usuarios")}
                      >
                        Usuários
                      </button>
                    </li>
                  )}
                  <li>
                    <button
                      className={admin.navAba}
                      type="button"
                      aria-current={abaAdmin === "conta" ? "page" : undefined}
                      onClick={() => setAbaAdminSelecionada("conta")}
                    >
                      Minha conta
                    </button>
                  </li>
                </ul>
              </nav>

              {(abaAdmin === "pedidos" ||
                abaAdmin === "acessos" ||
                abaAdmin === "usuarios") && (
                <div className={admin.navAcoes}>
                  <button
                    className={admin.botaoAtualizarComTexto}
                    type="button"
                    disabled={atualizandoTopo}
                    aria-label={rotuloAtualizar}
                    title={rotuloAtualizar}
                    onClick={aoAtualizarTopo}
                  >
                    <Icone
                      nome="atualizar"
                      tamanho={18}
                      className={
                        atualizandoTopo ? loja.iconeGirando : undefined
                      }
                    />
                    <span>
                      {atualizandoTopo ? "Atualizando..." : "Atualizar"}
                    </span>
                  </button>
                </div>
              )}
            </div>

            {abaAdmin === "pedidos" && (
              <>
                <div className={admin.secaoCabeca}>
                  <h2 className={admin.secaoSubtitulo}>Pedidos e entregas</h2>
                  <p className={admin.secaoDescricao}>
                    Acompanhamento de compras, pagamentos, produção, rastreio e
                    pausa da loja.
                  </p>
                </div>
                <PainelAdmin
                  usuario={usuario}
                  vendasState={vendasState}
                  aoAbrirAcessos={
                    podeGerenciarAcessos
                      ? () => setAbaAdminSelecionada("acessos")
                      : undefined
                  }
                />
              </>
            )}

            {abaAdmin === "acessos" && (
              <>
                <div className={admin.secaoCabeca}>
                  <h2 className={admin.secaoSubtitulo}>
                    Acessos do aplicativo
                  </h2>
                  <p className={admin.secaoDescricao}>
                    Códigos de ativação, liberação avulsa de tabuleiros,
                    revogação e controle de aparelhos vinculados.
                  </p>
                </div>
                <PainelAcessos usuario={usuario} acessosState={acessosState} />
              </>
            )}

            {abaAdmin === "usuarios" && (
              <>
                <div className={admin.secaoCabeca}>
                  <h2 className={admin.secaoSubtitulo}>Contas de usuários</h2>
                  <p className={admin.secaoDescricao}>
                    Gerenciamento de cadastros, ativação, redefinição de senha,
                    papéis, sessões ativas e suspensão.
                  </p>
                </div>
                <PainelUsuarios
                  usuario={usuario}
                  usuariosState={usuariosState}
                />
              </>
            )}

            {abaAdmin === "conta" && (
              <div className={`${estilos.placa} ${loja.adminContaPlaca}`}>
                <DadosDaConta
                  usuario={usuario}
                  aoExcluir={() => setExcluida(true)}
                />
              </div>
            )}
          </div>
        </section>
        <Faixa />
      </Moldura>
    );
  }

  return (
    <PaginaDaConta
      titulo="Minha conta"
      larga
      etapaAtual={3}
      rotuloDaEtapa="Próximo passo: use este e-mail e esta senha no aplicativo."
    >
      <div className={estilos.contaTopo}>
        <Titulo>Minha conta</Titulo>
        <button className={estilos.botaoTexto} type="button" onClick={aoSair}>
          Sair
        </button>
      </div>
      {/* "Boas-vindas" e não "bem-vindo": a conta não diz o gênero de ninguém */}
      <DadosDaConta usuario={usuario} aoExcluir={() => setExcluida(true)} />
    </PaginaDaConta>
  );
}

export default Conta;
