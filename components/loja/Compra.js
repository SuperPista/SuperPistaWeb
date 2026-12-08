import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import landing from "components/landing/landing.module.css";
import estilos from "components/loja/loja.module.css";
import Preco from "components/loja/Preco.js";
import Quantidade from "components/loja/Quantidade.js";
import useSacola from "components/loja/useSacola.js";
import { nomeNaPeca } from "components/loja/sacola.js";
import { SLUG_DO_TABULEIRO, produtoPorSlug } from "components/loja/catalogo.js";
import { LINK_SACOLA, linkDoProduto } from "components/loja/links.js";
import CampoDoNome from "components/nome/CampoDoNome.js";
import Medalhao from "components/nome/Medalhao.js";
import useNomeDaCrianca from "components/nome/useNomeDaCrianca.js";
import AvisoDoApp from "components/loja/AvisoDoApp.js";

// A coluna da compra na página do produto: nome, preço, o aplicativo quando o
// produto vem com ele, o nome da criança quando o produto aceita, a quantidade
// e o botão. O quadro do aplicativo leva para a explicação inteira, mais
// abaixo na mesma página. O nome da criança é o mesmo
// da prévia da home e da landing: quem já escreveu lá encontra o campo
// preenchido, e ele continua lá ao passar de um tabuleiro para outro. O que
// ainda não está à venda fica sem preço e sem compra: no lugar, o aviso de que
// vem em breve e o link para o tabuleiro vermelho, que já está.
function Compra({ produto, compacto = false }) {
  const { nome, artigo, mudarNome, escolherArtigo } = useNomeDaCrianca();
  const adicionar = useSacola((estado) => estado.adicionar);
  const [quantidade, setQuantidade] = useState(1);
  const [colocado, setColocado] = useState(null);

  function colocarNaSacola() {
    const linha = {
      slug: produto.slug,
      quantidade,
      nome: produto.aceitaNome ? nome : "",
      artigo: produto.aceitaNome ? artigo : "",
    };
    const peca = nomeNaPeca(linha);

    adicionar(linha);
    setColocado(
      peca
        ? `${quantidade} × ${produto.nome}, com o nome ${peca}.`
        : `${quantidade} × ${produto.nome}.`,
    );
    setQuantidade(1);
  }

  return (
    <div className={estilos.compra}>
      {!compacto && (
        <>
          <h2 className={estilos.produtoTitulo}>{produto.nome}</h2>
          <p className={estilos.compraResumo}>{produto.resumo}</p>
        </>
      )}
      {produto.emBreve ? (
        <EmBreve produto={produto} />
      ) : (
        <Preco produto={produto} grande />
      )}

      {produto.comAplicativo && !compacto && (
        <a className={estilos.appDestaque} href="#aplicativo">
          <span className={estilos.appDestaqueFoto}>
            <Image
              className={estilos.cobrir}
              src="/home/app-semaforo-poster.webp"
              alt=""
              fill
              sizes="110px"
            />
          </span>
          <span className={estilos.appDestaqueTexto}>
            <strong>Vem com o aplicativo de Realidade Aumentada</strong>
            <span>
              Disponível no momento apenas para Android na Google Play Store
              (versão para Apple em breve). Ative em até 2 aparelhos permanentes
              com o código do pedido; funciona offline após ativado e outros
              aparelhos Android podem testar grátis por 3 dias.
            </span>
            <span className={estilos.appDestaqueLink}>Ver como funciona</span>
          </span>
        </a>
      )}

      {produto.comAplicativo && <AvisoDoApp variante="amarelo" compacto />}

      {produto.aceitaNome && !produto.emBreve && (
        <div className={estilos.nomeCaixa}>
          <div>
            <h2 className={estilos.nomeCaixaTitulo}>
              Quer o nome da criança na cidade?
            </h2>
            <p className={estilos.nomeCaixaTexto}>
              É opcional e não custa nada. Sem nome, a peça vem só com a marca
              Super Pista.
            </p>
          </div>
          <div className={estilos.nomeCampo}>
            <CampoDoNome
              nome={nome}
              artigo={artigo}
              aoMudar={mudarNome}
              aoEscolherArtigo={escolherArtigo}
            />
          </div>
          <div className={estilos.nomePrevia}>
            <Medalhao nome={nome} artigo={artigo} />
          </div>
        </div>
      )}

      {!produto.emBreve && (
        <div className={estilos.compraAcao}>
          <div className={estilos.compraLinha}>
            <Quantidade valor={quantidade} aoMudar={setQuantidade} />
            <button
              className={landing.botao}
              type="button"
              onClick={colocarNaSacola}
            >
              Colocar no carrinho
            </button>
          </div>

          {/* a região existe desde o começo, para o leitor de tela anunciar o
              que entra nela */}
          <div role="status">
            {colocado && (
              <div className={estilos.naSacola}>
                <p>Está no carrinho: {colocado}</p>
                <Link href={LINK_SACOLA}>Ver o carrinho</Link>
              </div>
            )}
          </div>
        </div>
      )}

      {produto.garantias && !compacto && (
        <ul className={`${estilos.garantias} ${landing.dado}`}>
          {produto.garantias.map((garantia) => (
            <li key={garantia}>{garantia}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EmBreve({ produto }) {
  const tabuleiro = produtoPorSlug(SLUG_DO_TABULEIRO);
  const lancamento = produto?.avisoLancamento;

  if (lancamento) {
    const corTema = produto.cor?.tinta;

    return (
      <div
        className={estilos.emBreveLancamento}
        style={corTema ? { "--cor-tema": corTema } : undefined}
      >
        <div className={estilos.emBreveLancamentoCabeca}>
          <p className={estilos.emBreveLancamentoTitulo}>{lancamento.titulo}</p>
          <p className={estilos.emBreveLancamentoTexto}>{lancamento.texto}</p>
        </div>

        <div className={estilos.emBreveAtencao} role="note">
          <p>
            <strong>{lancamento.atencaoTitulo}</strong>{" "}
            {lancamento.atencaoTexto}
          </p>
        </div>

        <div className={estilos.emBreveRodape}>
          <span>Este produto ainda não está à venda.</span>
          <Link href={linkDoProduto(tabuleiro.slug)}>
            Ver o {tabuleiro.nomeCurto}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={estilos.emBreve}>
      <p>Em breve na loja: este produto ainda não está à venda.</p>
      <Link href={linkDoProduto(tabuleiro.slug)}>
        Ver o {tabuleiro.nomeCurto}
      </Link>
    </div>
  );
}

export default Compra;
