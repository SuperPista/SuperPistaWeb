import crypto from "node:crypto";
import database from "infra/database.js";
import email from "infra/email.js";
import { NotFoundError, ValidationError } from "infra/errors.js";
import webserver from "infra/webserver.js";
import { linkDoPedido } from "components/loja/links.js";
import { tabuleirosDoCodigo } from "components/loja/tabuleirosDoCodigo.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function buildActivationEmail(paidOrder, codes, { resend = false } = {}) {
  const access = codes
    .map((item) => `Código: ${item.code}\n${tabuleirosDoCodigo(item)}`)
    .join("\n\n");

  const messageId = resend
    ? `<ativacao.${paidOrder.id}.${crypto.randomUUID()}@superpista.com>`
    : `<ativacao.${paidOrder.id}@superpista.com>`;

  return {
    from: "Super Pista <contato@superpista.com>",
    to: paidOrder.customer_email,
    subject: `Seu acesso ao aplicativo Super Pista — pedido ${paidOrder.code}`,
    messageId,
    text: `Olá, ${paidOrder.customer_name}!

O pagamento do seu pedido ${paidOrder.code} foi confirmado. Aqui está o acesso ao aplicativo Super Pista:

${access}

Como ativar:
1. Baixe o aplicativo Super Pista na loja de aplicativos indicada na página do produto (consulte os aparelhos compatíveis na descrição do produto ou em ${webserver.origin}/aplicativo).
2. Entre com sua conta. Se ainda não tiver uma, cadastre-se em ${webserver.origin}/cadastro usando o mesmo e-mail da compra e confirme seu cadastro pelo link recebido.
3. No aplicativo, digite o código de ativação. Cada código libera os tabuleiros indicados em até 2 aparelhos.

Você também encontra o código em Minha conta e na página do pedido:
${webserver.origin}${linkDoPedido(paidOrder.id)}

Guarde este e-mail e não compartilhe seu código com terceiros.
Se perder ou trocar de aparelho, solicite um novo acesso pelo e-mail contato@superpista.com, informando o número do pedido ou o código de ativação.

Atenciosamente,
Equipe Super Pista`,
  };
}

function buildShippingEmail(foundOrder) {
  const entregue = foundOrder.fulfillment_status === "delivered";
  const linhasRastreio = [];

  if (foundOrder.carrier) {
    linhasRastreio.push(`Transportadora: ${foundOrder.carrier}`);
  }
  if (foundOrder.tracking_code) {
    linhasRastreio.push(`Código de rastreamento: ${foundOrder.tracking_code}`);
  }
  if (foundOrder.tracking_url) {
    linhasRastreio.push(`Acompanhe a entrega: ${foundOrder.tracking_url}`);
  }

  const blocoRastreio =
    linhasRastreio.length > 0 ? `\n\n${linhasRastreio.join("\n")}` : "";

  const introducao = entregue
    ? `Seu pedido ${foundOrder.code} foi marcado como entregue.`
    : `Boa notícia! Seu pedido ${foundOrder.code} foi enviado e está a caminho.`;

  return {
    from: "Super Pista <contato@superpista.com>",
    to: foundOrder.customer_email,
    subject: entregue
      ? `Seu pedido ${foundOrder.code} foi entregue — Super Pista`
      : `Seu pedido ${foundOrder.code} está a caminho — Super Pista`,
    messageId: `<envio.${foundOrder.id}.${crypto.randomUUID()}@superpista.com>`,
    text: `Olá, ${foundOrder.customer_name}!

${introducao}${blocoRastreio}

Você pode consultar todos os detalhes e o caminho do seu pedido em:
${webserver.origin}${linkDoPedido(foundOrder.id)}

Se tiver qualquer dúvida sobre a entrega, responda este e-mail ou escreva para contato@superpista.com informando o número do pedido.

Atenciosamente,
Equipe Super Pista`,
  };
}

function assertValidOrderId(orderId) {
  if (typeof orderId !== "string" || !UUID_REGEX.test(orderId)) {
    throw new NotFoundError({
      message: "O pedido não foi encontrado.",
      action: "Confira o link do pedido.",
    });
  }
}

// O pagamento já foi gravado antes de tentar enviar. A trava serializa webhook,
// consulta do pedido e estorno; só marca o envio depois de o SMTP aceitar.
async function sendActivationCodes(checkoutId) {
  return database.transaction(async (client) => {
    const result = await client.query({
      text: `
        SELECT id, code, customer_name, customer_email
        FROM orders
        WHERE abacatepay_checkout_id = $1
          AND status = 'paid'
          AND activation_email_sent_at IS NULL
        FOR UPDATE
      ;`,
      values: [checkoutId],
    });
    const paidOrder = result.rows[0];
    if (!paidOrder) return false;

    const codes = await client.query({
      text: `
        SELECT code, board, boards
        FROM activation_codes
        WHERE order_id = $1
        ORDER BY created_at ASC, id ASC
      ;`,
      values: [paidOrder.id],
    });
    // Pedidos só com kits não incluem acesso ao aplicativo.
    if (codes.rowCount === 0) return false;

    await email.send(buildActivationEmail(paidOrder, codes.rows));

    await client.query({
      text: `UPDATE orders SET activation_email_sent_at = NOW() WHERE id = $1;`,
      values: [paidOrder.id],
    });
    return true;
  });
}

// Reenvio manual acionado pelo painel administrativo, útil após corrigir o
// e-mail do cliente ou quando a primeira mensagem se perdeu.
async function resendActivationCodes(orderId) {
  assertValidOrderId(orderId);

  return database.transaction(async (client) => {
    const result = await client.query({
      text: `
        SELECT id, code, status, customer_name, customer_email
        FROM orders
        WHERE id = $1
        FOR UPDATE
      ;`,
      values: [orderId],
    });

    if (result.rowCount === 0) {
      throw new NotFoundError({
        message: "O pedido não foi encontrado.",
        action: "Confira o pedido selecionado.",
      });
    }

    const foundOrder = result.rows[0];

    if (foundOrder.status !== "paid") {
      throw new ValidationError({
        message:
          "Só é possível reenviar o e-mail de ativação para pedidos pagos.",
        action: "Confirme o pagamento antes de reenviar o acesso.",
      });
    }

    const codes = await client.query({
      text: `
        SELECT code, board, boards
        FROM activation_codes
        WHERE order_id = $1
        ORDER BY created_at ASC, id ASC
      ;`,
      values: [foundOrder.id],
    });

    if (codes.rowCount === 0) {
      throw new ValidationError({
        message: "Este pedido não possui código de ativação do aplicativo.",
        action: "Apenas pedidos com tabuleiros recebem código de ativação.",
      });
    }

    await email.send(
      buildActivationEmail(foundOrder, codes.rows, { resend: true }),
    );

    const updated = await client.query({
      text: `
        UPDATE orders
        SET
          activation_email_sent_at = timezone('utc', now()),
          updated_at = timezone('utc', now())
        WHERE id = $1
        RETURNING id, code, customer_email, activation_email_sent_at
      ;`,
      values: [foundOrder.id],
    });

    return updated.rows[0];
  });
}

// Envio (ou reenvio) manual do e-mail com informações de envio/rastreamento.
async function sendShippingNotification(orderId) {
  assertValidOrderId(orderId);

  return database.transaction(async (client) => {
    const result = await client.query({
      text: `
        SELECT
          id,
          code,
          status,
          fulfillment_status,
          customer_name,
          customer_email,
          tracking_code,
          tracking_url,
          carrier
        FROM orders
        WHERE id = $1
        FOR UPDATE
      ;`,
      values: [orderId],
    });

    if (result.rowCount === 0) {
      throw new NotFoundError({
        message: "O pedido não foi encontrado.",
        action: "Confira o pedido selecionado.",
      });
    }

    const foundOrder = result.rows[0];

    if (foundOrder.status !== "paid") {
      throw new ValidationError({
        message:
          "Só é possível enviar e-mail de rastreamento para pedidos pagos.",
        action: "Confirme o pagamento antes de avisar sobre o envio.",
      });
    }

    if (
      foundOrder.fulfillment_status !== "shipped" &&
      foundOrder.fulfillment_status !== "delivered"
    ) {
      throw new ValidationError({
        message:
          "Marque o pedido como 'A caminho' ou 'Entregue' antes de avisar o cliente sobre o envio.",
        action: "Atualize a etapa de entrega do pedido e tente novamente.",
      });
    }

    await email.send(buildShippingEmail(foundOrder));

    const updated = await client.query({
      text: `
        UPDATE orders
        SET
          shipping_email_sent_at = timezone('utc', now()),
          updated_at = timezone('utc', now())
        WHERE id = $1
        RETURNING id, code, customer_email, tracking_code, shipping_email_sent_at
      ;`,
      values: [foundOrder.id],
    });

    return updated.rows[0];
  });
}

const orderEmail = {
  sendActivationCodes,
  resendActivationCodes,
  sendShippingNotification,
};

export default orderEmail;
