import { useId, useState } from "react";

import landing from "components/landing/landing.module.css";
import conta from "components/conta/conta.module.css";
import estilos from "components/loja/loja.module.css";
import admin from "components/vendas/admin.module.css";
import Aviso from "components/conta/Aviso.js";
import Campo from "components/conta/Campo.js";
import { pedir } from "components/conta/pedir.js";
import { TABULEIROS_OPCOES } from "components/acessos/acessos.js";

// Formulário para emissão manual de código de ativação avulso (cortesia,
// venda fora do site ou reposição de acesso).
function NovoCodigoForm({ aoCriar }) {
  const idNota = useId();
  const [aberto, setAberto] = useState(false);
  const [boards, setBoards] = useState(["vermelho"]);
  const [email, setEmail] = useState("");
  const [nota, setNota] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);
  const [criado, setCriado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  function alternarTabuleiro(valor) {
    setBoards((atuais) =>
      atuais.includes(valor)
        ? atuais.filter((item) => item !== valor)
        : [...atuais, valor],
    );
  }

  async function copiar(codigo) {
    try {
      await navigator.clipboard.writeText(codigo);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {
      // Falha silenciosa de clipboard
    }
  }

  async function aoEnviar(evento) {
    evento.preventDefault();
    if (salvando) {
      return;
    }

    setSalvando(true);
    setErro(null);

    const resposta = await pedir("/api/v1/activation-codes", {
      metodo: "POST",
      corpo: {
        boards,
        customer_email: email,
        note: nota,
      },
    });

    setSalvando(false);

    if (!resposta.ok) {
      setErro(resposta.corpo);
      return;
    }

    aoCriar?.(resposta.corpo);
    setCriado(resposta.corpo);
    setAberto(false);
    setBoards(["vermelho"]);
    setEmail("");
    setNota("");
  }

  return (
    <section className={estilos.adminLoja} aria-label="Gerar código avulso">
      <div className={estilos.adminLojaCabeca}>
        <div className={estilos.adminLojaTexto}>
          <h2 className={conta.secaoTitulo}>Códigos avulsos do aplicativo</h2>
          <p>
            Gere acessos manuais para cortesias, trocas de aparelho ou compras
            feitas fora da loja.
          </p>
        </div>

        <button
          className={`${landing.botao} ${landing.botaoCompacto}`}
          type="button"
          onClick={() => {
            setErro(null);
            setAberto((valor) => !valor);
          }}
        >
          {aberto ? "Fechar formulário" : "Gerar código avulso"}
        </button>
      </div>

      {criado && !aberto && (
        <div className={conta.confirmacao} role="status">
          <p>Código avulso gerado com sucesso:</p>
          <div className={conta.blocoCodigo}>
            <code className={conta.codigoTexto}>{criado.code}</code>
            <button
              className={conta.botaoTexto}
              type="button"
              onClick={() => copiar(criado.code)}
            >
              {copiado ? "Copiado!" : "Copiar código"}
            </button>
          </div>
        </div>
      )}

      {aberto && (
        <form className={admin.caixaForm} onSubmit={aoEnviar} noValidate>
          <Aviso erro={erro} />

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
            placeholder="cliente@exemplo.com"
            dica="Se preenchido, o código aparece automaticamente em Minha conta para este e-mail."
            value={email}
            onChange={(evento) => setEmail(evento.target.value)}
          />

          <div className={conta.campo}>
            <label className={conta.rotulo} htmlFor={idNota}>
              Observação interna (opcional)
            </label>
            <textarea
              id={idNota}
              className={admin.areaTexto}
              maxLength={500}
              placeholder="Ex.: Cortesia, troca de celular, venda presencial"
              value={nota}
              onChange={(evento) => setNota(evento.target.value)}
            />
          </div>

          <div className={conta.linhaBotoes}>
            <button
              className={`${landing.botao} ${landing.botaoCompacto}`}
              type="submit"
              disabled={salvando}
            >
              {salvando ? "Gerando..." : "Confirmar e gerar código"}
            </button>
            <button
              className={conta.botaoTexto}
              type="button"
              disabled={salvando}
              onClick={() => {
                setAberto(false);
                setErro(null);
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default NovoCodigoForm;
