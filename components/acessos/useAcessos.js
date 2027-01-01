import { useState } from "react";
import useSWR from "swr";
import { pedir } from "components/conta/pedir.js";

async function buscarAcessos(caminho) {
  const resposta = await pedir(caminho);

  if (resposta.status === 403) {
    return null;
  }

  if (!resposta.ok) {
    throw resposta.corpo;
  }

  return resposta.corpo;
}

function useAcessos(ligado) {
  const { data, error, mutate } = useSWR(
    ligado ? "/api/v1/activation-codes" : null,
    buscarAcessos,
  );
  const [atualizando, setAtualizando] = useState(false);
  const [erroAtualizacao, setErroAtualizacao] = useState(null);
  const [avisoAtualizacao, setAvisoAtualizacao] = useState(null);

  function adicionarAcesso(novoCodigo) {
    mutate(
      (atuais) =>
        Array.isArray(atuais) ? [novoCodigo, ...atuais] : [novoCodigo],
      { revalidate: false },
    );
  }

  function atualizarAcesso(codigoAtualizado) {
    mutate(
      (atuais) =>
        Array.isArray(atuais)
          ? atuais.map((item) =>
              item.id === codigoAtualizado.id ? codigoAtualizado : item,
            )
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
      setAvisoAtualizacao("Lista de acessos atualizada.");
    } catch (erroLista) {
      setErroAtualizacao(erroLista);
    } finally {
      setAtualizando(false);
    }
  }

  return {
    acessos: data ?? null,
    semPermissao: data === null,
    erro: data === undefined ? error : undefined,
    carregando: data === undefined && !error,
    atualizando,
    erroAtualizacao,
    avisoAtualizacao,
    atualizarLista,
    adicionarAcesso,
    atualizarAcesso,
    recarregar: mutate,
  };
}

export default useAcessos;
