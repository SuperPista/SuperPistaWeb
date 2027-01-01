import { useState } from "react";
import Image from "next/image";
import landing from "components/landing/landing.module.css";
import estilos from "components/loja/loja.module.css";
import { classeDaFoto } from "components/loja/Retrato.js";

// As fotos do produto: uma grande e, quando há mais de uma, as miniaturas
// embaixo. A arte recortada, sem fundo, aparece inteira; as fotos preenchem a
// moldura. Imagem que ainda não é a foto de verdade leva o aviso embaixo.
function Galeria({ produto, escuro = false }) {
  const { fotos } = produto;
  const [indice, setIndice] = useState(0);
  const foto = fotos[indice];

  const classeGaleria = [
    estilos.galeria,
    fotos.length > 1 ? estilos.galeriaComMiniaturas : "",
    escuro ? estilos.galeriaEscura : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classeGaleria}>
      <div className={estilos.fotoPrincipal}>
        <Image
          className={classeDaFoto(foto)}
          src={foto.src}
          alt={foto.descricao}
          fill
          sizes="(min-width: 900px) 620px, 92vw"
          preload={indice === 0}
        />
      </div>

      {foto.ilustrativa && (
        <p className={`${estilos.fotoNota} ${landing.dado}`}>
          Imagem ilustrativa: a foto deste produto ainda vai chegar.
        </p>
      )}

      {fotos.length > 1 && (
        <ul className={estilos.miniaturas}>
          {fotos.map((miniatura, posicao) => (
            <li key={miniatura.src}>
              <button
                className={estilos.miniatura}
                type="button"
                aria-label={`Foto ${posicao + 1} de ${fotos.length}`}
                aria-pressed={posicao === indice}
                onClick={() => setIndice(posicao)}
              >
                <Image
                  className={classeDaFoto(miniatura)}
                  src={miniatura.src}
                  alt=""
                  fill
                  sizes="120px"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default Galeria;
