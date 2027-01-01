# Super Pista

Plataforma web da **Super Pista** — o tabuleiro/brinquedo com Realidade Aumentada.

O site não é o jogo: ele existe para **autenticação de contas** e para a **loja**, onde o
tabuleiro é vendido. A experiência de Realidade Aumentada acontece no aplicativo, que usa
a conta criada aqui.

> **Produção:** [https://superpista.com](https://superpista.com)

## Escopo

- **Login e contas** — cadastro, ativação por e-mail, login, recuperação de senha e a
  área Minha conta (trocar senha, baixar os dados e excluir a conta).
- **Loja** — vitrine, sacola, checkout e pedido, com o pagamento na
  [AbacatePay](https://www.abacatepay.com/) (Pix, boleto e cartão).

Qualquer coisa fora disso (gameplay, rastreamento de marcadores, AR) fica no aplicativo.

## Stack

- [Next.js](https://nextjs.org/) + React (páginas e API Routes)
- PostgreSQL com migrations via [node-pg-migrate](https://github.com/salsita/node-pg-migrate)
- [Zustand](https://zustand.docs.pmnd.rs/) para o que fica guardado no navegador (sacola e nome da criança)
- [AbacatePay](https://docs.abacatepay.com/) (API v2) para o pagamento, no checkout hospedado dela
- Docker Compose para os serviços de desenvolvimento (banco e servidor de e-mail)
- Jest para testes unitários e de integração

## Requisitos

- Node.js 24 (a versão exata está no `.nvmrc`)
- Docker e Docker Compose

## Como rodar

O `.env.development` é versionado de propósito: ele só guarda credenciais locais,
então nenhum segredo entra nele. Segredo de verdade vive apenas no painel de deploy.

```bash
npm install
npm run dev
```

O comando `dev` sobe os serviços no Docker, aguarda o Postgres ficar pronto, aplica as
migrations e inicia o Next.js em <http://localhost:3000>.

Os e-mails de ativação enviados em desenvolvimento não saem para a internet: eles caem no
MailCatcher, que pode ser aberto em <http://localhost:1080>.

Os pedidos feitos em desenvolvimento usam a chave do Dev mode da AbacatePay que está no
`.env.development` (veja [Pagamento](#pagamento)), e os pagamentos são simulados. Esse
arquivo vai para o git, então a chave de produção nunca entra nele. Sem a chave, o botão
"Ir para o pagamento" responde com erro e nada é gravado.

## Scripts

| Script                                        | O que faz                                               |
| --------------------------------------------- | ------------------------------------------------------- |
| `npm run dev`                                 | Sobe os serviços, roda as migrations e inicia o site    |
| `npm test`                                    | Roda a suíte completa de testes                         |
| `npm run test:watch`                          | Roda os testes em modo watch                            |
| `npm run services:up`                         | Sobe apenas os containers                               |
| `npm run services:stop`                       | Para os containers                                      |
| `npm run services:down`                       | Remove os containers                                    |
| `npm run migrations:create`                   | Cria uma nova migration                                 |
| `npm run migrations:up:dev`                   | Aplica as migrations pendentes no banco local           |
| `npm run migrations:up`                       | Aplica as migrations com o ambiente do deploy           |
| `npm run orders:grant-access:dev -- <e-mail>` | Libera a página de vendas para uma conta no banco local |
| `npm run orders:grant-access -- <e-mail>`     | O mesmo, com o ambiente do deploy                       |
| `npm run lint:prettier:fix`                   | Formata o código                                        |
| `npm run commit`                              | Commit guiado pelo Commitizen                           |

## Testes

```bash
npm test
```

Os testes de integração sobem o Next.js e conversam com a API de verdade, então precisam
dos serviços do Docker rodando — o próprio `npm test` cuida disso.

Eles nunca falam com a AbacatePay nem com a ViaCEP: o `npm test` sobe o Next com
`ABACATEPAY_API_URL` e `VIACEP_API_URL` apontando para versões de mentira
(`tests/abacatepayFake.js`, na porta 4010, e `tests/viacepFake.js`, na 4011), que cada
teste liga e desliga. Por isso os testes da loja não passam no `npm run test:watch`
com o servidor do `npm run dev`, que aponta para a AbacatePay de verdade.

## Commits

O projeto segue [Conventional Commits](https://www.conventionalcommits.org/pt-br/), validados
pelo commitlint. O hook `commit-msg` do husky barra a mensagem fora do padrão, e o mesmo
check roda no CI sobre todos os commits do pull request.

```bash
npm run commit   # commit guiado pelo Commitizen
```

## CI

Todo pull request dispara dois workflows no GitHub Actions:

- **Linting** — `prettier --check`, `eslint --max-warnings 0` e `commitlint`
- **Automated Tests** — a suíte completa do Jest

## Páginas da conta

| Página                        | O que faz                                              |
| ----------------------------- | ------------------------------------------------------ |
| `/login`                      | Entrar com e-mail e senha                              |
| `/cadastro`                   | Criar conta, com aceite dos termos                     |
| `/cadastro/ativar/[token_id]` | Link de ativação enviado por e-mail                    |
| `/recuperar-senha`            | Pedir por e-mail o link para criar uma senha nova      |
| `/recuperar-senha/[token]`    | Link enviado por e-mail para criar a senha nova        |
| `/conta`                      | Minha conta: sair, trocar senha, baixar dados, excluir |
| `/privacidade`                | Termos de Uso e Política de Privacidade                |

## Páginas da loja

| Página         | O que faz                                                |
| -------------- | -------------------------------------------------------- |
| `/`            | Home, que é a loja: um produto no topo e a prateleira    |
| `/loja`        | A prateleira sozinha, com todos os produtos              |
| `/loja/[slug]` | Página do produto: fotos, preço, nome da criança, compra |
| `/sacola`      | Sacola de compras, guardada no navegador                 |
| `/checkout`    | Dados de quem recebe e entrega; leva ao pagamento        |
| `/pedido/[id]` | O pedido: botão de pagar e o caminho até a entrega       |
| `/aplicativo`  | Como ativar o aplicativo, para quem já comprou           |
| `/duvidas`     | As perguntas de antes da compra                          |
| `/tabuleiro`   | Landing do tabuleiro, que termina pondo ele na sacola    |
| `/conta`       | Área logada; para administradores, abre direto o painel  |

O catálogo está em `components/loja/catalogo.js`: quatro tabuleiros, cada um com uma
cidade diferente, e dois kits, todos na mesma prateleira. Ainda não há API de produtos, e o
servidor lê o mesmo arquivo para calcular o pedido. A sacola fica no navegador. Só o
tabuleiro vermelho tem fotos de verdade; as imagens em `public/loja` são ilustrativas,
feitas da arte dele e de uma foto que o site já tinha, e as telas avisam disso.

Só o tabuleiro vermelho está à venda. Os outros produtos levam `emBreve: true` no
catálogo: aparecem na vitrine com o selo "Em breve", sem preço e sem botão de compra, e o
servidor recusa o pedido que vier com eles.

## Pagamento

O checkout grava o pedido (`POST /api/v1/orders`) e manda a pessoa para o checkout
hospedado da AbacatePay, onde ela paga com Pix, boleto ou cartão em até 12x (no mínimo
R$ 10,00 por parcela). De lá ela volta para `/pedido/[id]`. A sacola esvazia quando o
pedido é gravado; enquanto falta pagar, a página do pedido tem o botão para pagar.

- **Preço:** quem calcula o total é o servidor, a partir do catálogo. O navegador manda só
  produto, quantidade e nome da criança.
- **Produtos na AbacatePay:** cada produto à venda é cadastrado à mão no painel dela, e o
  id de lá vai no ambiente, numa variável com o nome do produto
  (`ABACATEPAY_PRODUCT_TABULEIRO_VERMELHO`). Antes do primeiro pedido, o servidor confere
  se o preço do painel é o mesmo do `catalogo.js`. Se não for, ou se a soma do checkout
  não bater com o total do site, o pedido é recusado: um preço novo muda nos dois lugares.
- **Confirmação:** chega pelo webhook. Enquanto o pedido espera, a página dele também
  pergunta à AbacatePay a cada 5 segundos, o que cobre o webhook atrasado e o
  desenvolvimento local, onde o webhook não chega.
- **Endereço pelo CEP:** quando o CEP fica completo, o checkout pergunta a
  `GET /api/v1/zip-codes/[zip_code]` e preenche rua, bairro, cidade e estado. Só mudam os
  campos vazios ou os que o CEP anterior preencheu: o que a pessoa ou o navegador
  escreveram fica. Quem consulta a ViaCEP é o servidor, então ela vê só o CEP, e não o IP
  de quem compra. Se a ViaCEP não achar o CEP ou não responder, a pessoa escreve o
  endereço à mão.
- **Dados do cliente:** o site cadastra o cliente na AbacatePay com nome, e-mail, celular
  e CPF, e o checkout dela já abre com isso preenchido. O endereço não vai: o link de
  pagamento leva `skip_address=true`, que tira a etapa de endereço do checkout (Pix e
  boleto não usam endereço; no cartão, a cobrança sai sem ele). A entrega usa o endereço
  gravado no pedido. A AbacatePay guarda um cliente por CPF: quem compra de novo com o
  mesmo CPF vê lá o cadastro da primeira compra.

### Configuração

| Variável                                           | O que é                                                          |
| -------------------------------------------------- | ---------------------------------------------------------------- |
| `ABACATEPAY_API_KEY`                               | Chave de API. A do Dev mode simula os pagamentos                 |
| `ABACATEPAY_WEBHOOK_SECRET`                        | O secret cadastrado no webhook; sem ele, todo webhook é recusado |
| `ABACATEPAY_PRODUCT_TABULEIRO_VERMELHO`            | Id do Tabuleiro Vermelho no painel (muda entre Dev e produção)   |
| `ABACATEPAY_PRODUCT_TABULEIRO_AMARELO`             | Id do Tabuleiro Amarelo no painel                                |
| `ABACATEPAY_PRODUCT_KIT_SUPER_DUPLO`               | Id do Kit A — Combo Duplo no painel                              |
| `ABACATEPAY_PRODUCT_KIT_TABULEIRO_VERMELHO`        | Id do Kit B — Tabuleiro Vermelho no painel                       |
| `ABACATEPAY_PRODUCT_KIT_TABULEIRO_AMARELO`         | Id do Kit C — Tabuleiro Amarelo no painel                        |
| `ABACATEPAY_PRODUCT_KIT_DE_CARRINHOS`              | Id do Kit 5 Carrinhos Hot Wheels no painel                       |
| `ABACATEPAY_PRODUCT_CARRINHO_HOT_WHEELS`           | Id do Carrinho Hot Wheels (1 unidade) no painel                  |
| `ABACATEPAY_PRODUCT_KIT_CARRINHOS_LIGA_DA_JUSTICA` | Id do Kit 5 Carrinhos Liga da Justiça no painel                  |
| `ABACATEPAY_PRODUCT_KIT_DE_BLOCOS`                 | Id do Kit Blocos de Montar no painel                             |

A chave precisa das permissões `PRODUCT:READ`, `CUSTOMER:CREATE`, `CHECKOUT:CREATE` e
`CHECKOUT:READ`. As permissões de uma chave não mudam depois de criada.

O webhook é cadastrado no painel da AbacatePay com a URL
`https://superpista.com/api/v1/webhooks/abacatepay`, os eventos `checkout.completed` e
`checkout.refunded`, e um secret, que vai também em `ABACATEPAY_WEBHOOK_SECRET`. A
AbacatePay só aceita URL HTTPS pública.

### Painel admin (`/conta`)

Quando uma conta com permissão administrativa entra em `/conta` (após o login ou pelo
cabeçalho), o layout já abre diretamente no painel administrativo, com as abas liberadas
conforme o perfil da conta (**Pedidos**, **Acessos**, **Usuários** e **Minha conta**). Os
atalhos antigos `/vendas` e `/admin` redirecionam para `/conta`. Na aba **Pedidos**, a
lista traz os pedidos do mais novo para o mais antigo, com quem comprou (e-mail, celular
e CPF, para a nota), o endereço de entrega, o nome que sai em cada peça, filtros por
situação e etapa de entrega e busca por pedido/cliente/rastreio. O topo soma o que foi
pago; pedido de teste aparece marcado e fica fora da soma.

O site não tem conta de administrador fixa. Quem cuida da loja cria uma conta normal, ativa
pelo e-mail e recebe as permissões pelo script, uma conta de cada vez:

```bash
npm run admin:grant-access:dev -- voce@exemplo.com   # banco local (acesso completo)
npm run admin:grant-access -- voce@exemplo.com       # deploy (acesso completo)
npm run orders:grant-access:dev -- voce@exemplo.com  # somente leitura dos pedidos
```

Com `update:order:all`, o painel libera o controle global de pausa da loja, cancelamento
manual de pedidos pendentes, reembolso manual em pedidos pagos, ressincronização sob
demanda com a AbacatePay, acompanhamento de produção/envio/rastreio, observações internas,
correção de e-mail/endereço e reenvio de e-mails. Com `manage:access:all`, libera a aba
**Acessos** (emissão de códigos avulsos, revogação/reativação e remoção de aparelhos
vinculados). Com `read:user:all`, `update:user:others` e `delete:user:others`, libera a
aba **Usuários** (listagem com pedidos e códigos vinculados, edição, ativação manual,
reenvio de ativação ou redefinição de senha, troca de papel, encerramento de sessões,
suspensão e exclusão). Todas as ações administrativas ficam registradas em `audit_logs`.

Em desenvolvimento local (`npm run dev`), o script sobe automaticamente uma conta
administradora de dev (`admin@superpista.dev` / `admin1234`, controlada por
`DEV_AUTO_ADMIN=true` apenas no comando `dev`) e já inicia a sessão ao abrir o site.
Se clicar em **Sair**, a sessão permanece deslogada até entrar novamente ou reiniciar o
navegador. Isso não é ativado em produção, preview nem nos testes. A lista vem inteira,
sem paginação.

### Não verificado

Os testes automáticos rodam contra a AbacatePay de mentira. Com a de verdade, no Dev mode,
já se viu que ela aceita `returnUrl` e `completionUrl` em `http://localhost:3000` e que o
checkout pedia o endereço de novo antes do `skip_address`. Ainda falta conferir:

- se o checkout abre com os dados do cliente já preenchidos;
- se o `skip_address=true` tira a etapa de endereço com o cartão (a flag não vale em conta
  cujo cartão ainda passa pelo processador antigo da AbacatePay);
- se a volta pelo `completionUrl` acontece depois do Pix, do cartão e do boleto.

O catálogo mostra o tabuleiro em "12x de R$ 24,30", que soma mais que o preço. Sem repasse
de taxa (`card.passFeesToCustomer`), a AbacatePay parcela o preço sem juros: 12x de cerca
de R$ 20,83.

## API

| Endpoint                                                   | Descrição                                                                  |
| ---------------------------------------------------------- | -------------------------------------------------------------------------- |
| `GET /api/v1/status`                                       | Status do sistema e do banco                                               |
| `GET /api/v1/users`                                        | Lista contas no painel admin (`read:user:all`)                             |
| `POST /api/v1/users`                                       | Cria uma conta                                                             |
| `GET /api/v1/users/[username]`                             | Dados de um usuário (com sessão)                                           |
| `PATCH /api/v1/users/[username]`                           | Atualiza username ou e-mail                                                |
| `DELETE /api/v1/users/[username]`                          | Exclui a conta                                                             |
| `PATCH /api/v1/admin/users/[id]`                           | Edita, ativa, suspende ou altera papel de usuário (`update:user:others`)   |
| `DELETE /api/v1/admin/users/[id]`                          | Exclui conta pelo painel admin (`delete:user:others`)                      |
| `DELETE /api/v1/admin/users/[id]/sessions`                 | Encerra sessões ativas do usuário (`update:user:others`)                   |
| `POST /api/v1/admin/users/[id]/email`                      | Envia link de ativação ou redefinição de senha (`update:user:others`)      |
| `GET /api/v1/user`                                         | Usuário da sessão atual                                                    |
| `POST /api/v1/user/password`                               | Troca a senha, pedindo a atual                                             |
| `GET /api/v1/user/export`                                  | Baixa os dados da conta (LGPD)                                             |
| `POST /api/v1/sessions`                                    | Login                                                                      |
| `DELETE /api/v1/sessions`                                  | Logout                                                                     |
| `PATCH /api/v1/activations/[token_id]`                     | Ativa a conta pelo token do e-mail                                         |
| `POST /api/v1/password-resets`                             | Envia o link de senha nova                                                 |
| `PATCH /api/v1/password-resets/[token]`                    | Grava a senha nova pelo link                                               |
| `GET /api/v1/store`                                        | Estado atual de pausa da loja                                              |
| `PATCH /api/v1/store`                                      | Pausa ou reativa vendas na loja (`update:order:all`)                       |
| `POST /api/v1/orders`                                      | Grava o pedido e abre o pagamento                                          |
| `GET /api/v1/orders`                                       | Lista os pedidos (`read:order:all`)                                        |
| `POST /api/v1/orders/sync`                                 | Confere pendentes na AbacatePay e atualiza (`update:order:all`)            |
| `GET /api/v1/orders/[id]`                                  | Pedido, para quem tem o link                                               |
| `PATCH /api/v1/orders/[id]`                                | Atualiza status, produção, rastreio, notas ou entrega (`update:order:all`) |
| `POST /api/v1/orders/[id]/email`                           | Reenvia e-mail de ativação ou envia rastreamento (`update:order:all`)      |
| `POST /api/v1/orders/[id]/sync`                            | Ressincroniza pedido com a AbacatePay (`update:order:all`)                 |
| `GET /api/v1/activation-codes`                             | Lista códigos do app e aparelhos vinculados (`manage:access:all`)          |
| `POST /api/v1/activation-codes`                            | Gera código avulso do app (`manage:access:all`)                            |
| `PATCH /api/v1/activation-codes/[id]`                      | Edita, revoga ou reativa código do app (`manage:access:all`)               |
| `DELETE /api/v1/activation-codes/[id]/devices/[device_id]` | Remove aparelho vinculado para liberar vaga (`manage:access:all`)          |
| `POST /api/v1/webhooks/abacatepay`                         | Avisos de pagamento da AbacatePay                                          |
| `GET /api/v1/zip-codes/[zip_code]`                         | Endereço de um CEP, pela ViaCEP                                            |
| `POST /api/v1/migrations`                                  | Aplica migrations                                                          |

O cadastro e o pedido de senha nova respondem igual exista a conta ou não, para não
revelar quem é cliente. Os dois mandam no máximo um e-mail a cada 5 minutos por conta.

## Deploy

O build da Vercel roda `vercel-build`, que aplica as migrations antes do `next build`.
Ele usa as variáveis `POSTGRES_*` do ambiente do deploy, inclusive nos deploys de
preview: confira que o preview não aponta para o banco de produção.

As variáveis `ABACATEPAY_*` também vivem no painel do deploy. No preview, use a chave do
Dev mode: com a chave de produção, um pedido de teste cobra de verdade. O id do produto
acompanha a chave: o do Dev mode só existe no Dev mode, e a produção precisa do produto
cadastrado no painel de produção.

## Licença

MIT — veja [LICENSE](LICENSE).

## Códigos de ativação por pedido

Novos pedidos com tabuleiros recebem **um único código**, independentemente da
quantidade de unidades, nomes personalizados ou cores. O código libera somente
as cores dos tabuleiros comprados: vermelho + amarelo libera essas duas cidades;
duas unidades vermelhas continuam liberando apenas vermelho. Kits não concedem
acesso ao app nem geram código quando comprados sozinhos.

O código é reservado junto com o pedido em uma transação e entregue ao cliente
após a confirmação de pagamento, por e-mail para o endereço informado na compra.
O envio inclui os códigos, os tabuleiros liberados, as instruções de ativação e
o link do pedido. A página de vendas permite consultar o código,
os tabuleiros vinculados e a quantidade de aparelhos cadastrados. A página do
pedido e a conta do comprador mostram a mesma lista de tabuleiros.

A migração `1795089600000_add-activation-email-to-orders.js` registra a data de
envio em `orders.activation_email_sent_at`. Execute as migrações antes de subir
esta versão; o `vercel-build` já executa essa etapa. O envio usa as mesmas
variáveis `EMAIL_SMTP_*` dos e-mails de cadastro e senha.

O webhook de pagamento e a consulta do pedido tentam o envio, sob trava no
pedido. Uma falha de e-mail mantém o pagamento confirmado e permite nova
tentativa: o webhook retorna 500 para reentrega, e a página continua mostrando
o código e tenta novamente nas próximas consultas. Notificações repetidas ou
simultâneas não reenviam e-mails já registrados. Pedidos não pagos, reembolsados
ou sem código não geram esse e-mail. Não há envio em lote para pedidos antigos;
um pedido pago sem registro de envio pode recebê-lo na próxima consulta ou
notificação de pagamento.

O registro confirma a aceitação pelo SMTP, não a chegada à caixa de entrada.
Como SMTP e PostgreSQL não compartilham uma transação, uma interrupção depois
da aceitação e antes da gravação pode causar reenvio; o `Message-ID` permanece
o mesmo por pedido. Falhas persistentes dependem das reentregas do webhook ou
de uma nova consulta do pedido; não há uma fila com processamento agendado.

Cada código mantém o limite de **dois aparelhos**, compartilhado entre todos os
seus tabuleiros. Reativar no mesmo aparelho não gasta outra vaga. As travas no
banco impedem duplicação de códigos e ultrapassagem do limite em chamadas
simultâneas. A ativação e a consulta de acesso exigem pedido pago; códigos
avulsos sem pedido continuam aceitos.

A migração `1794300000000_add-boards-to-activation-codes.js` acrescenta `boards`
à tabela de códigos e preenche os códigos antigos com `[board]`. Não troca os
códigos já entregues, não agrupa pedidos antigos e não amplia seus direitos.
Execute as migrações antes de iniciar a nova versão do servidor. A geração de
novos códigos deve usar `activationCode.createForOrder`.

`POST /api/v1/app/activate` retorna `boards` com a lista completa. O campo `board`
permanece com a primeira cor para compatibilidade. `GET /api/v1/app/check-access`
retorna a união das cores dos códigos ativos do aparelho, sem repetições.
Publicar o app com leitura de `boards` é necessário para liberar todas as cores
imediatamente: a versão anterior lê apenas `board` na ativação. A degustação de
três dias do app continua separada dos direitos permanentes comprados. O cache
local de direitos do app não é removido automaticamente por um estorno.

Testes das regras: `npx jest --runInBand tests/unit/models/activationCode.test.js`.
Testes com PostgreSQL, usando um banco exclusivo de testes e as variáveis
`POSTGRES_*` correspondentes:
`npx jest --runInBand tests/integration/models/activationCode.test.js`.
Essa suíte reinicia o schema do banco de testes, como as demais integrações do
projeto, e cobre geração concorrente, limite de aparelhos, confirmação/estorno
e rollback de pedidos quando a geração do código falha.
