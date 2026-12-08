import Icone from "components/midia/Icone.js";
import { REDES_SOCIAIS } from "components/loja/links.js";

// Lista compartilhada de ícones das redes sociais: abre link quando a URL
// existe e mantém apenas o ícone visual quando a rede ainda não tem página.
function RedesSociais({ classeLista, classeBotao, tamanho }) {
  return (
    <ul className={classeLista}>
      {REDES_SOCIAIS.map((rede) => (
        <li key={rede.nome}>
          {rede.url ? (
            <a
              className={classeBotao}
              style={{ "--cor-rede": rede.cor }}
              href={rede.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={rede.nome}
            >
              <Icone nome={rede.icone} tamanho={tamanho} />
            </a>
          ) : (
            <span
              className={classeBotao}
              role="img"
              aria-label={`${rede.nome} (em breve)`}
              title={`${rede.nome} (em breve)`}
            >
              <Icone nome={rede.icone} tamanho={tamanho} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default RedesSociais;
