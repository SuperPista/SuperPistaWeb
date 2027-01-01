import { useState } from "react";
import useSWR from "swr";
import { pedir } from "components/conta/pedir.js";

async function buscarUsuarios(caminho) {
  const resposta = await pedir(caminho);

  if (resposta.status === 403) {
    return null;
  }

  if (!resposta.ok) {
    throw resposta.corpo;
  }

  return resposta.corpo;
}

function useUsuarios(ligado) {
  const { data, error, mutate } = useSWR(
    ligado ? "/api/v1/users" : null,
    buscarUsuarios,
  );
  const [atualizando, setAtualizando] = useState(false);
  const [erroAtualizacao, setErroAtualizacao] = useState(null);
  const [avisoAtualizacao, setAvisoAtualizacao] = useState(null);

  function atualizarUsuario(usuarioAtualizado) {
    mutate(
      (atuais) =>
        Array.isArray(atuais)
          ? atuais.map((item) =>
              item.id === usuarioAtualizado.id ? usuarioAtualizado : item,
            )
          : atuais,
      { revalidate: false },
    );
  }

  function removerUsuario(usuarioId) {
    mutate(
      (atuais) =>
        Array.isArray(atuais)
          ? atuais.filter((item) => item.id !== usuarioId)
          : atuais,
      { revalidate: false },
    );
  }

  async function atualizarLista() {
    if (atualizando) {
      return;
    }

    setAtualizando(true);
    setErroAtualizacao(null);
    setAvisoAtualizacao(null);

    try {
      await mutate();
      setAvisoAtualizacao("Lista de usuários atualizada.");
    } catch (erroLista) {
      setErroAtualizacao(erroLista);
    } finally {
      setAtualizando(false);
    }
  }

  return {
    usuarios: data ?? null,
    semPermissao: data === null,
    erro: data === undefined ? error : undefined,
    carregando: data === undefined && !error,
    atualizando,
    erroAtualizacao,
    avisoAtualizacao,
    atualizarLista,
    atualizarUsuario,
    removerUsuario,
    recarregar: mutate,
  };
}

export default useUsuarios;
