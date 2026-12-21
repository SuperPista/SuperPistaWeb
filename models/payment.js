import abacatepay from "infra/abacatepay.js";
import webserver from "infra/webserver.js";
import { ServiceError } from "infra/errors.js";
import order from "models/order.js";
import orderEmail from "models/orderEmail.js";
import { produtoPorSlug } from "components/loja/catalogo.js";
import { formatarCelular, formatarCpf } from "components/loja/campos.js";
import { linkDoPedido } from "components/loja/links.js";

// O pagamento acontece no checkout hospedado da AbacatePay: o site cria a
// cobrança, a pessoa paga na página dela e volta para a página do pedido. A
// confirmação chega pelo webhook e, como reforço, pela consulta que a página
// do pedido faz enquanto falta pagar.

const METHODS = ["PIX", "CARD", "BOLETO"];

// A AbacatePay parcela em até 12x, com no mínimo R$ 10,00 por parcela.
const MAX_INSTALLMENTS = 12;
const MIN_INSTALLMENT = 1000;

// Situação do checkout na AbacatePay → situação do pedido. PENDING não muda
// nada. REDEEMED (cupom de 100%) também não: a loja não oferece cupom, então
// um checkout fechado sem pagar não pode virar pedido pago.
const STATUS_FROM_CHECKOUT = {
  PAID: "paid",
  EXPIRED: "expired",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
};

const STATUS_FROM_EVENT = {
  "checkout.completed": "paid",
  "checkout.refunded": "refunded",
};

function maxInstallments(total) {
  return Math.max(
    1,
    Math.min(MAX_INSTALLMENTS, Math.floor(total / MIN_INSTALLMENT)),
  );
}

// Cada produto à venda é cadastrado à mão no painel da AbacatePay, e o id de
// lá muda entre o Dev mode e a produção. Por isso ele vem do ambiente, numa
// variável com o nome do produto: ABACATEPAY_PRODUCT_TABULEIRO_VERMELHO.
function productIdVariable(produto) {
  return `ABACATEPAY_PRODUCT_${produto.slug.toUpperCase().replaceAll("-", "_")}`;
}

// id do produto na AbacatePay → preço já conferido, para não perguntar de novo
// a cada pedido. Vale enquanto a instância do servidor estiver de pé.
const checkedPrices = new Map();

// O preço que vale é o do catálogo do site, mas a AbacatePay cobra o do
// produto dela. Se os dois não baterem, o pedido é recusado: a pessoa pagaria
// um valor diferente do que viu.
async function productIdFor(produto) {
  const variable = productIdVariable(produto);
  const id = process.env[variable];

  if (!id) {
    throw new ServiceError({
      message: "O produto da loja não está ligado a um produto da AbacatePay.",
      action: `Defina ${variable} no ambiente.`,
      context: { slug: produto.slug },
    });
  }

  if (checkedPrices.get(id) === produto.preco) {
    return id;
  }

  const product = await abacatepay.getProduct(id);

  if (!product) {
    throw new ServiceError({
      message: "O produto não existe na AbacatePay.",
      action: `Confira ${variable}: o id é o do painel, no mesmo modo da chave.`,
      context: { id },
    });
  }

  if (product.price !== produto.preco) {
    throw new ServiceError({
      message: "O preço do produto na AbacatePay não confere com o da loja.",
      action: `Confira o produto ${id} no painel da AbacatePay.`,
      context: { id, price: product.price, expected: produto.preco },
    });
  }

  checkedPrices.set(id, produto.preco);
  return id;
}

// Com o cliente cadastrado, o checkout da AbacatePay já abre com os dados que
// a pessoa digitou no site, e ela não precisa digitar tudo de novo. O endereço
// não vai: a etapa de endereço sai do checkout (paymentUrlFor), e a entrega
// usa o que fica gravado no pedido.
function customerFor(prepared) {
  const { customer } = prepared;

  return {
    email: customer.email,
    name: customer.name,
    cellphone: formatarCelular(customer.phone),
    taxId: formatarCpf(customer.tax_id),
  };
}

// O endereço de entrega já foi digitado no site, mas o checkout da AbacatePay
// pede um de novo quando aceita cartão. A flag na URL tira essa etapa: PIX e
// boleto não usam endereço, e no cartão a cobrança sai sem ele.
function paymentUrlFor(checkoutUrl) {
  const url = new URL(checkoutUrl);
  url.searchParams.set("skip_address", "true");
  return url.toString();
}

// Abre a cobrança de um pedido preparado (order.prepare). Dois tabuleiros com
// nomes diferentes são o mesmo produto para a AbacatePay: o nome de cada peça
// fica só no pedido.
async function openCheckout(prepared) {
  const quantities = new Map();

  for (const item of prepared.items) {
    quantities.set(item.slug, (quantities.get(item.slug) || 0) + item.quantity);
  }

  const items = await Promise.all(
    [...quantities].map(async ([slug, quantity]) => ({
      id: await productIdFor(produtoPorSlug(slug)),
      quantity,
    })),
  );

  const customer = await abacatepay.createCustomer(customerFor(prepared));
  const orderUrl = `${webserver.origin}${linkDoPedido(prepared.id)}`;

  const checkout = await abacatepay.createCheckout({
    items,
    customerId: customer.id,
    externalId: prepared.id,
    returnUrl: orderUrl,
    completionUrl: orderUrl,
    methods: METHODS,
    card: {
      maxInstallments: maxInstallments(prepared.total),
      passFeesToCustomer: true,
    },
    metadata: { pedido: prepared.code },
  });

  // A AbacatePay soma o total a partir dos produtos dela. Se a soma não bater
  // com a do site, a pessoa pagaria um valor diferente do que viu.
  if (checkout.amount !== prepared.total) {
    throw new ServiceError({
      message: "O valor da cobrança não confere com o total do pedido.",
      action: "Confira os produtos da loja no painel da AbacatePay.",
      context: { expected: prepared.total, received: checkout.amount },
    });
  }

  return {
    id: checkout.id,
    url: paymentUrlFor(checkout.url),
    devMode: checkout.devMode,
  };
}

async function sendPendingActivationEmail(orderObject) {
  if (orderObject.status !== "paid" || orderObject.activation_email_sent_at) {
    return;
  }

  try {
    await orderEmail.sendActivationCodes(orderObject.abacatepay_checkout_id);
  } catch (error) {
    // A página continua mostrando o pagamento confirmado e o código.
    // Outra consulta ou a reentrega do webhook pode tentar o envio de novo.
    console.error({
      name: "ActivationEmailError",
      orderId: orderObject.id,
      underlyingErrorName: error?.name,
    });
  }
}

async function applyCheckoutStatus(foundOrder) {
  const checkout = await abacatepay.getCheckout(
    foundOrder.abacatepay_checkout_id,
  );
  const status = STATUS_FROM_CHECKOUT[checkout?.status];
  let currentOrder = foundOrder;

  if (status) {
    currentOrder =
      (await order.transitionByCheckoutId(
        foundOrder.abacatepay_checkout_id,
        status,
      )) || (await order.findOneById(foundOrder.id));
  }

  return {
    order: currentOrder,
    checkoutStatus: checkout?.status || null,
  };
}

// Pergunta à AbacatePay como está o pagamento de um pedido que ainda espera
// por ele. O webhook não chega ao localhost e pode atrasar, então a página do
// pedido não depende só dele. Uma falha aqui não impede de mostrar o pedido.
async function refresh(foundOrder) {
  let currentOrder = foundOrder;

  if (foundOrder.status === "pending") {
    try {
      ({ order: currentOrder } = await applyCheckoutStatus(foundOrder));
    } catch (error) {
      console.error({
        name: "PaymentRefreshError",
        underlyingErrorName: error?.name,
      });
    }
  }

  await sendPendingActivationEmail(currentOrder);

  return currentOrder;
}

// Consulta a AbacatePay sob demanda no painel administrativo, inclusive para
// pedidos já pagos (por exemplo, para recuperar um webhook de estorno perdido).
async function syncOrder(foundOrder) {
  const previousStatus = foundOrder.status;
  const { order: currentOrder, checkoutStatus } =
    await applyCheckoutStatus(foundOrder);

  await sendPendingActivationEmail(currentOrder);

  return {
    order: currentOrder,
    previousStatus,
    checkoutStatus,
    changed: currentOrder.status !== previousStatus,
  };
}

const BULK_SYNC_BATCH_SIZE = 5;

// Confere na AbacatePay todos os pedidos que ainda estão como `pending`.
// Útil em desenvolvimento (sem webhook) e para recuperar confirmações em lote.
async function syncPendingOrders() {
  const pendingOrders = await order.findByStatus("pending");
  const changes = [];
  let failed = 0;

  for (let i = 0; i < pendingOrders.length; i += BULK_SYNC_BATCH_SIZE) {
    const batch = pendingOrders.slice(i, i + BULK_SYNC_BATCH_SIZE);
    const results = await Promise.allSettled(
      batch.map((pendingOrder) => syncOrder(pendingOrder)),
    );

    for (const result of results) {
      if (result.status === "fulfilled") {
        if (result.value.changed) {
          changes.push(result.value);
        }
      } else {
        failed += 1;
      }
    }
  }

  return {
    checked: pendingOrders.length,
    updated: changes.length,
    failed,
    changes,
  };
}

// Trata um evento do webhook, já autenticado. Evento de outro tipo, ou de um
// checkout que não é de pedido nenhum, termina sem erro: responder com erro só
// faria a AbacatePay tentar de novo por horas. Eventos repetidos não mudam
// nada duas vezes, porque order.transitionByCheckoutId só anda para frente.
async function handleWebhookEvent(event) {
  const status = STATUS_FROM_EVENT[event?.event];
  const checkout = event?.data?.checkout;

  if (!status || typeof checkout?.id !== "string") {
    return;
  }

  if (status === "paid" && checkout.status !== "PAID") {
    return;
  }

  await order.transitionByCheckoutId(checkout.id, status);

  // Mesmo um evento repetido pode estar retomando um envio que falhou.
  // O registro de envio no banco evita repetir os e-mails já aceitos pelo SMTP.
  if (status === "paid") {
    await orderEmail.sendActivationCodes(checkout.id);
  }
}

const payment = {
  openCheckout,
  refresh,
  syncOrder,
  syncPendingOrders,
  handleWebhookEvent,
  maxInstallments,
  productIdVariable,
};

export default payment;
