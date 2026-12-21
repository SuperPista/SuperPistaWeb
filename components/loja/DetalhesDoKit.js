import Link from "next/link";
import landing from "components/landing/landing.module.css";
import estilos from "components/loja/descricao.module.css";
import AvisoDoApp from "components/loja/AvisoDoApp.js";
import { LINK_ENTREGA, LINK_MANUAL } from "components/loja/links.js";

const SPEC_HOT_WHEELS_1 = {
  titulo: "Carrinho Hot Wheels Sortido (1 unidade)",
  fichas: [
    { rotulo: "Marca", valor: "Mattel" },
    { rotulo: "Escala", valor: "1:64" },
    { rotulo: "Conteúdo", valor: "1 veículo sortido (fechado e original)" },
    { rotulo: "Medidas aprox. da embalagem", valor: "16,60 × 10,80 × 3,50 cm" },
    { rotulo: "Peso aproximado", valor: "0,1 kg" },
    { rotulo: "Idade recomendada", valor: "A partir de 3 anos" },
    { rotulo: "Baterias / montagem", valor: "Não requer" },
  ],
  descricao: [
    "Produto novo, fechado e original. Contém 1 veículo de brinquedo sortido (não é possível escolher cores ou modelos).",
    "Feito com material resistente, cada carrinho traz cores vibrantes e detalhes autênticos da linha Hot Wheels na escala 1:64, perfeito para estimular a imaginação e as corridas nas pistas Super Pista.",
  ],
  atencao:
    "Não recomendável para menores de 3 anos por conter peças pequenas que podem ser engolidas. Não é possível escolher cores ou modelos.",
};

const SPEC_HOT_WHEELS_5 = {
  titulo: "5 Carrinhos Hot Wheels Sortidos",
  fichas: [
    { rotulo: "Marca", valor: "Mattel" },
    { rotulo: "Escala", valor: "1:64" },
    { rotulo: "Conteúdo", valor: "5 veículos sortidos (fechado e original)" },
    { rotulo: "Medidas aprox. da embalagem", valor: "27 × 11 × 4 cm" },
    { rotulo: "Peso aproximado", valor: "230 g" },
    { rotulo: "Idade recomendada", valor: "A partir de 3 anos" },
    { rotulo: "Baterias / montagem", valor: "Não requer" },
  ],
  descricao: [
    "Produto novo, fechado e original. Os pacotes com 5 carrinhos Hot Wheels oferecem cinco vezes mais ação para brincar ou colecionar.",
    "Pode vir em temas variados como X-Raycers, Track Builder, HW Hot Trucks, HW Exotics, Nightburnerz, Snow Stormers e outros, sujeito à disponibilidade. As cores e decorações podem variar.",
  ],
  atencao:
    "Não recomendável para menores de 3 anos por conter peças pequenas que podem ser engolidas. Não é possível escolher cores ou modelos.",
};

const SPEC_LIGA_JUSTICA_5 = {
  titulo: "Kit 5 Carrinhos Fricção Metal Liga da Justiça",
  fichas: [
    { rotulo: "Marca", valor: "Candide (Hero Machine 5 Pack)" },
    { rotulo: "Mecanismo", valor: "Fricção pull back em metal" },
    { rotulo: "Escala", valor: "1:64" },
    { rotulo: "Conteúdo", valor: "5 veículos sortidos (fechado e original)" },
    { rotulo: "Medidas aprox. da embalagem", valor: "16 × 13 × 4 cm" },
    { rotulo: "Peso aproximado", valor: "360 g" },
    { rotulo: "Idade recomendada", valor: "A partir de 3 anos" },
  ],
  descricao: [
    "Com mecanismo pull back em metal: basta puxar o carrinho para trás e soltar para vê-lo acelerar pelas pistas.",
    "Inspirado nos heróis da Liga da Justiça: Batman, Superman, Flash, Aquaman e Lanterna Verde.",
  ],
  atencao:
    "Não recomendável para menores de 3 anos por conter peças pequenas que podem ser engolidas. Não é possível escolher cores ou modelos.",
};

const SPEC_BLOCOS_284 = {
  titulo: "Bloquinhos de Montar Educativos 284 Peças (Pacotão Matrix)",
  fichas: [
    { rotulo: "Marca", valor: "Matrix" },
    { rotulo: "Quantidade", valor: "284 peças plásticas atóxicas" },
    { rotulo: "Inclui", valor: "Boneco, rodas, eixos e olhinhos adesivos" },
    { rotulo: "Medidas aproximadas", valor: "Menor peça: 2 cm · Maior: 10 cm" },
    { rotulo: "Peso aproximado", valor: "650 g" },
    { rotulo: "Registro INMETRO", valor: "005609/2022" },
    { rotulo: "Idade recomendada", valor: "A partir de 3 anos" },
  ],
  descricao: [
    "Pacotão educativo com cores sortidas, pinos grandes e encaixe fácil para montar casas, prédios, carrinhos e trenzinhos sobre o tabuleiro.",
    "Estimula a criatividade e a coordenação motora, ideal para brincar em família ou em sala de aula. Produto plástico atóxico com garantia de fábrica de 7 dias.",
  ],
  atencao:
    "As imagens podem ser ilustrativas e as formas das peças variam conforme o fornecedor. Atenção, evite acidentes: crianças menores de 6 anos devem ser assistidas por um adulto responsável durante o manuseio.",
};

const DETALHES_KITS = {
  "kit-super-duplo": {
    conteudo: [
      "1 Tabuleiro Tema Vermelho + 1 Tabuleiro Tema Amarelo (ou 2 tabuleiros do mesmo tema selecionável)",
      "2 sacolas reforçadas (1 para cada tabuleiro), com QR Code de acesso ao manual",
      "1 pacote com 284 bloquinhos de montar educativos Matrix (INMETRO 005609/2022)",
      "5 carrinhos originais Hot Wheels Mattel (sortidos)",
      "5 carrinhos originais Liga da Justiça Candide em metal",
      "Código único de ativação no App Super Pista válido em até 2 dispositivos",
    ],
    observacoes: [
      "O estoque para os carrinhos Liga da Justiça é limitado (a fábrica encerrou a produção): caso acabe, enviaremos 5 carrinhos Hot Wheels originais sortidos no lugar.",
      "Você pode optar pelo Kit A com 1 Vermelho + 1 Amarelo ou 2 tabuleiros do mesmo tema (2× Vermelho ou 2× Amarelo) e personalizar nomes diferentes para cada um.",
    ],
    brinquedos: [SPEC_HOT_WHEELS_5, SPEC_LIGA_JUSTICA_5, SPEC_BLOCOS_284],
    comTabuleiro: true,
  },
  "kit-tabuleiro-vermelho": {
    conteudo: [
      "1 Tabuleiro Tema Vermelho em 4 peças de MDF (76 × 76 cm montado)",
      "1 sacola reforçada para guardar e transportar, com QR Code do manual",
      "5 carrinhos originais Hot Wheels Mattel (sortidos)",
      "1 pacote com 284 bloquinhos de montar educativos Matrix (INMETRO 005609/2022)",
      "Código único de ativação no App Super Pista válido em até 2 dispositivos",
    ],
    observacoes: [
      "Confira as artes impressas e os prédios 3D do Tema Vermelho nas fotos antes da compra para não escolher o tema errado.",
    ],
    brinquedos: [SPEC_HOT_WHEELS_5, SPEC_BLOCOS_284],
    comTabuleiro: true,
  },
  "kit-tabuleiro-amarelo": {
    conteudo: [
      "1 Tabuleiro Tema Amarelo em 4 peças de MDF (76 × 76 cm montado)",
      "1 sacola reforçada para guardar e transportar, com QR Code do manual",
      "5 carrinhos originais Hot Wheels Mattel (sortidos)",
      "1 pacote com 284 bloquinhos de montar educativos Matrix (INMETRO 005609/2022)",
      "Código único de ativação no App Super Pista válido em até 2 dispositivos",
    ],
    observacoes: [
      "Confira as artes impressas e os prédios 3D do Tema Amarelo nas fotos antes da compra para não escolher o tema errado.",
    ],
    brinquedos: [SPEC_HOT_WHEELS_5, SPEC_BLOCOS_284],
    comTabuleiro: true,
  },
  "kit-de-carrinhos": { brinquedos: [SPEC_HOT_WHEELS_5], comTabuleiro: false },
  "carrinho-hot-wheels": {
    brinquedos: [SPEC_HOT_WHEELS_1],
    comTabuleiro: false,
  },
  "kit-carrinhos-liga-da-justica": {
    brinquedos: [SPEC_LIGA_JUSTICA_5],
    comTabuleiro: false,
  },
  "kit-de-blocos": { brinquedos: [SPEC_BLOCOS_284], comTabuleiro: false },
};

export function temDetalhesDoKit(slug) {
  return Boolean(DETALHES_KITS[slug]);
}

function BlocoEspecificacao({ spec }) {
  return (
    <section className={estilos.bloco}>
      <h3>{spec.titulo}</h3>
      <dl className={estilos.fichaTecnica}>
        {spec.fichas.map((item) => (
          <div key={item.rotulo}>
            <dt>{item.rotulo}</dt>
            <dd>{item.valor}</dd>
          </div>
        ))}
      </dl>
      {spec.descricao.map((paragrafo) => (
        <p key={paragrafo}>{paragrafo}</p>
      ))}
      <p className={estilos.alertaSimples}>
        <strong>Importante:</strong> {spec.atencao}
      </p>
    </section>
  );
}

// Detalhes técnicos, conteúdo e orientações dos kits e brinquedos conforme
// documentação oficial dos produtos, alinhados às regras do site.
function DetalhesDoKit({ produto }) {
  const detalhes = DETALHES_KITS[produto.slug];
  if (!detalhes) return null;

  return (
    <section
      className={estilos.secao}
      id="descricao-completa"
      aria-labelledby="titulo-detalhes-kit"
    >
      <div className={`${landing.container} ${estilos.descricao}`}>
        <header className={estilos.cabecalho}>
          <h2 id="titulo-detalhes-kit" className={landing.h2}>
            Descrição completa e especificações
          </h2>
          {detalhes.comTabuleiro && (
            <nav className={estilos.indice} aria-label="Seções do kit">
              <a href="#conteudo-kit">Conteúdo do kit</a>
              <a href="#detalhes-tabuleiros">Sobre os tabuleiros</a>
              <a href="#devolucao">Devolução e atendimento</a>
              <Link href={LINK_ENTREGA}>Entrega e envio</Link>
              <Link href={LINK_MANUAL}>Manual completo</Link>
            </nav>
          )}
        </header>

        {detalhes.conteudo && (
          <section className={estilos.bloco} id="conteudo-kit">
            <h3>O que vem neste kit</h3>
            <ul className={estilos.lista}>
              {detalhes.conteudo.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {detalhes.observacoes.map((obs) => (
              <p className={estilos.alertaSimples} key={obs}>
                <strong>Atenção:</strong> {obs}
              </p>
            ))}
          </section>
        )}

        {detalhes.comTabuleiro && (
          <section className={estilos.bloco} id="detalhes-tabuleiros">
            <h3>Sobre os tabuleiros, personalização e app 3D</h3>
            <AvisoDoApp variante="amarelo" />
            <div className={estilos.instrucoes}>
              <div className={estilos.instrucao}>
                <h4>Medidas, produção e montagem</h4>
                <p>
                  Cada tabuleiro tem 4 peças de 38 × 38 cm (76 × 76 cm montado),
                  acompanha 1 sacola reforçada com QR Code para o manual e é
                  produzido sob encomenda (até 2 dias úteis para fabricação,
                  preparação e despacho após a confirmação do pagamento; sem
                  estoque em lojas físicas).
                </p>
              </div>
              <div className={estilos.instrucao}>
                <h4>Como funciona a cidade em Realidade Aumentada</h4>
                <p>
                  O app não é um jogo e não tem custo extra: aponte a câmera
                  para a peça 1 e veja os prédios em 3D (elementos automáticos
                  como semáforos; não interativos). Após o primeiro acesso,
                  funciona sem internet em até 2 aparelhos.
                </p>
              </div>
              <div className={estilos.instrucao}>
                <h4>Nome da criança gratuito</h4>
                <p>
                  Opcional e sem custo extra: até 10 letras (de A a Z, com ou
                  sem acento, sem números ou símbolos), com cerca de 3 cm em
                  cores sortidas na peça 4. Sem nome, vai com a marca Super
                  Pista.
                </p>
              </div>
              <div className={estilos.instrucao}>
                <h4>Idade recomendada, material e conservação</h4>
                <p>
                  A partir de 4 anos sem tela e a partir de 6 anos com celular
                  ou tablet sempre com um adulto. MDF de reflorestamento 3 mm
                  com tinta PVA atóxica e vinil laminado. Guarde deitado em
                  local seco, longe da umidade.
                </p>
              </div>
            </div>
            <p>
              Acesse também o{" "}
              <Link href={LINK_MANUAL}>manual completo dos tabuleiros</Link>{" "}
              para ver os requisitos de celular compatível com Realidade
              Aumentada.
            </p>
          </section>
        )}

        {detalhes.brinquedos.map((spec) => (
          <BlocoEspecificacao key={spec.titulo} spec={spec} />
        ))}

        <section
          className={`${estilos.bloco} ${estilos.devolucao}`}
          id="devolucao"
        >
          <h3>Devolução e atendimento ao cliente</h3>
          <p>
            Você tem até 7 dias corridos após o recebimento para devolver o
            produto e receber o reembolso integral, inclusive o frete.
          </p>
          <p>
            Fale com a equipe Super Pista pelo e-mail{" "}
            <a href="mailto:contato@superpista.com">contato@superpista.com</a>{" "}
            (retorno em até 2 dias úteis). Consulte também a nossa{" "}
            <Link href={LINK_ENTREGA}>
              Política de Entrega e Prazo de Envio
            </Link>
            .
          </p>
        </section>
      </div>
    </section>
  );
}

export default DetalhesDoKit;
