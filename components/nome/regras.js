// O que pode ser impresso no círculo da peça: um nome só, com letras de A a Z
// (incluindo acentos e cedilha do português), até o limite, e o "da" ou "do"
// que vai antes dele. Vale para o campo e para a conferência no servidor.
export const LIMITE_DE_LETRAS = 10;
export const ARTIGOS = ["da", "do"];

const CARACTERE_NAO_PERMITIDO = /[^A-Za-zÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüç]/g;
const PADRAO_IMPRIMIVEL = /^[A-Za-zÁÀÂÃÉÊÍÓÔÕÚÜÇáàâãéêíóôõúüç]+$/;

// Normaliza para NFC antes de filtrar e contar, evitando que acentos em NFD
// sejam descartados ou contados como duas letras.
export function limparNome(texto) {
  return texto
    .normalize("NFC")
    .replace(CARACTERE_NAO_PERMITIDO, "")
    .slice(0, LIMITE_DE_LETRAS);
}

export function nomeImprimivel(nome) {
  if (typeof nome !== "string") return false;
  const normalizado = nome.normalize("NFC");
  return (
    PADRAO_IMPRIMIVEL.test(normalizado) &&
    normalizado.length <= LIMITE_DE_LETRAS
  );
}
