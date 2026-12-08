import Image from "next/image";
import estilos from "components/loja/loja.module.css";

// A moldura é 4:3: arte recortada ganha respiro, imagem quadrada com texto ou
// borda crítica cabe inteira sem cortar e fotos normais preenchem o quadro.
export function classeDaFoto(foto) {
  if (foto?.recortada) return estilos.conter;
  if (foto?.inteira) return estilos.inteira;
  return estilos.cobrir;
}

// A primeira foto do produto, num cartão ou numa linha da sacola. Preenche a
// moldura de quem usa, que precisa ser `position: relative`. A arte recortada,
// sem fundo, aparece inteira; a foto cobre a moldura. `decorativa` é para
// quando o nome do produto já está escrito ao lado. `adiantada` é para a foto
// que aparece logo que a página abre: carrega junto com ela, em vez de esperar
// a rolagem chegar perto.
function Retrato({ produto, sizes, decorativa = false, adiantada = false }) {
  const [foto] = produto.fotos;

  return (
    <Image
      className={classeDaFoto(foto)}
      src={foto.src}
      alt={decorativa ? "" : foto.descricao}
      fill
      sizes={sizes}
      loading={adiantada ? "eager" : undefined}
    />
  );
}

export default Retrato;
