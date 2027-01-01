const crypto = require("node:crypto");
const bcryptjs = require("bcryptjs");
const { withDatabaseClient } = require("./db.js");
const { ensureDevAdminWithQuery } = require("../devAdmin.js");

const DEMO_PASSWORD = "demo1234";

const BASE_ACTIVE_FEATURES = [
  "create:session",
  "read:session",
  "update:user",
  "delete:user",
];

const DEMO_USERS = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    username: "marina",
    email: "marina.demo@superpista.dev",
    features: BASE_ACTIVE_FEATURES,
    activeSessionToken: "dev-session-marina-demo-token-0000000000000001",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    username: "carlos",
    email: "carlos.demo@superpista.dev",
    features: BASE_ACTIVE_FEATURES,
    activeSessionToken: null,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    username: "beatriz",
    email: "beatriz.demo@superpista.dev",
    features: ["read:activation_token"],
    activeSessionToken: null,
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    username: "rafael",
    email: "rafael.demo@superpista.dev",
    features: [],
    activeSessionToken: null,
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    username: "lucia",
    email: "lucia.demo@superpista.dev",
    features: [...BASE_ACTIVE_FEATURES, "read:order:all"],
    activeSessionToken: "dev-session-lucia-demo-token-0000000000000005",
  },
];

function hoursAgo(hours) {
  return new Date(Date.now() - hours * 60 * 60 * 1000);
}

const DEMO_ORDERS = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    code: "SP-DM01PG",
    status: "paid",
    fulfillment_status: "awaiting_production",
    tracking_code: null,
    tracking_url: null,
    carrier: null,
    internal_notes: null,
    items: [
      {
        slug: "tabuleiro-vermelho",
        product_name: "Tabuleiro Vermelho",
        child_name: "Celinha",
        article: "da",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
    ],
    subtotal: 24990,
    shipping: 0,
    total: 24990,
    customer_name: "Marina Albuquerque",
    customer_email: "marina.demo@superpista.dev",
    customer_phone: "11987654321",
    customer_tax_id: "52998224725",
    shipping_address: {
      zip_code: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "Apto 12",
      neighborhood: "Bela Vista",
      city: "São Paulo",
      state: "SP",
    },
    abacatepay_checkout_id: "bill_demo_sp_dm01pg",
    payment_url: "https://app.abacatepay.com/pay/bill_demo_sp_dm01pg",
    dev_mode: false,
    paid_at: hoursAgo(2),
    shipped_at: null,
    delivered_at: null,
    activation_email_sent_at: null,
    shipping_email_sent_at: null,
    created_at: hoursAgo(3),
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    code: "SP-DM02PR",
    status: "paid",
    fulfillment_status: "in_production",
    tracking_code: null,
    tracking_url: null,
    carrier: null,
    internal_notes:
      "Conferir nome personalizado no arco amarelo antes do despacho.",
    items: [
      {
        slug: "tabuleiro-vermelho",
        product_name: "Tabuleiro Vermelho",
        child_name: "Lucas",
        article: "do",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
      {
        slug: "tabuleiro-amarelo",
        product_name: "Tabuleiro Amarelo",
        child_name: "Sofia",
        article: "da",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
    ],
    subtotal: 49980,
    shipping: 0,
    total: 49980,
    customer_name: "Marina Albuquerque",
    customer_email: "marina.demo@superpista.dev",
    customer_phone: "11987654321",
    customer_tax_id: "52998224725",
    shipping_address: {
      zip_code: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "Apto 12",
      neighborhood: "Bela Vista",
      city: "São Paulo",
      state: "SP",
    },
    abacatepay_checkout_id: "bill_demo_sp_dm02pr",
    payment_url: "https://app.abacatepay.com/pay/bill_demo_sp_dm02pr",
    dev_mode: false,
    paid_at: hoursAgo(20),
    shipped_at: null,
    delivered_at: null,
    activation_email_sent_at: hoursAgo(19),
    shipping_email_sent_at: null,
    created_at: hoursAgo(22),
  },
  {
    id: "20000000-0000-4000-8000-000000000003",
    code: "SP-DM03EN",
    status: "paid",
    fulfillment_status: "shipped",
    tracking_code: "BR123456789BR",
    tracking_url: "https://rastreamento.correios.com.br/app/index.php",
    carrier: "Correios",
    internal_notes: "Enviado via SEDEX com embalagem reforçada.",
    items: [
      {
        slug: "tabuleiro-vermelho",
        product_name: "Tabuleiro Vermelho",
        child_name: "Pedro",
        article: "do",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
    ],
    subtotal: 24990,
    shipping: 0,
    total: 24990,
    customer_name: "Marina Albuquerque",
    customer_email: "marina.demo@superpista.dev",
    customer_phone: "11987654321",
    customer_tax_id: "52998224725",
    shipping_address: {
      zip_code: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "Apto 12",
      neighborhood: "Bela Vista",
      city: "São Paulo",
      state: "SP",
    },
    abacatepay_checkout_id: "bill_demo_sp_dm03en",
    payment_url: "https://app.abacatepay.com/pay/bill_demo_sp_dm03en",
    dev_mode: false,
    paid_at: hoursAgo(48),
    shipped_at: hoursAgo(24),
    delivered_at: null,
    activation_email_sent_at: hoursAgo(47),
    shipping_email_sent_at: hoursAgo(23),
    created_at: hoursAgo(50),
  },
  {
    id: "20000000-0000-4000-8000-000000000004",
    code: "SP-DM04OK",
    status: "paid",
    fulfillment_status: "delivered",
    tracking_code: "JD998877665",
    tracking_url: "https://www.jadlog.com.br/tracking",
    carrier: "Jadlog",
    internal_notes: "Entregue e confirmado pelo cliente.",
    items: [
      {
        slug: "kit-super-duplo",
        product_name: "Kit A — Combo Duplo",
        child_name: "",
        article: "",
        combination: "vermelho-amarelo",
        child_names: [
          { child_name: "Davi", article: "do" },
          { child_name: "Helena", article: "da" },
        ],
        quantity: 1,
        unit_price: 73450,
        amount: 73450,
      },
    ],
    subtotal: 73450,
    shipping: 0,
    total: 73450,
    customer_name: "Carlos Eduardo Silva",
    customer_email: "carlos.demo@superpista.dev",
    customer_phone: "21991234567",
    customer_tax_id: "11144477735",
    shipping_address: {
      zip_code: "22041-001",
      street: "Avenida Atlântica",
      number: "2500",
      complement: "Cobertura",
      neighborhood: "Copacabana",
      city: "Rio de Janeiro",
      state: "RJ",
    },
    abacatepay_checkout_id: "bill_demo_sp_dm04ok",
    payment_url: "https://app.abacatepay.com/pay/bill_demo_sp_dm04ok",
    dev_mode: false,
    paid_at: hoursAgo(120),
    shipped_at: hoursAgo(96),
    delivered_at: hoursAgo(30),
    activation_email_sent_at: hoursAgo(119),
    shipping_email_sent_at: hoursAgo(95),
    created_at: hoursAgo(122),
  },
  {
    id: "20000000-0000-4000-8000-000000000005",
    code: "SP-DM05PD",
    status: "pending",
    fulfillment_status: "awaiting_production",
    tracking_code: null,
    tracking_url: null,
    carrier: null,
    internal_notes: "Cliente informou que vai pagar o boleto amanhã.",
    items: [
      {
        slug: "tabuleiro-amarelo",
        product_name: "Tabuleiro Amarelo",
        child_name: "Theo",
        article: "do",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
    ],
    subtotal: 24990,
    shipping: 0,
    total: 24990,
    customer_name: "Carlos Eduardo Silva",
    customer_email: "carlos.demo@superpista.dev",
    customer_phone: "21991234567",
    customer_tax_id: "11144477735",
    shipping_address: {
      zip_code: "22041-001",
      street: "Avenida Atlântica",
      number: "2500",
      complement: "Cobertura",
      neighborhood: "Copacabana",
      city: "Rio de Janeiro",
      state: "RJ",
    },
    abacatepay_checkout_id: "bill_demo_sp_dm05pd",
    payment_url: "https://app.abacatepay.com/pay/bill_demo_sp_dm05pd",
    dev_mode: false,
    paid_at: null,
    shipped_at: null,
    delivered_at: null,
    activation_email_sent_at: null,
    shipping_email_sent_at: null,
    created_at: hoursAgo(5),
  },
  {
    id: "20000000-0000-4000-8000-000000000006",
    code: "SP-DM06RF",
    status: "refunded",
    fulfillment_status: "awaiting_production",
    tracking_code: null,
    tracking_url: null,
    carrier: null,
    internal_notes:
      "Pedido de teste reembolsado para validar bloqueio do código.",
    items: [
      {
        slug: "tabuleiro-vermelho",
        product_name: "Tabuleiro Vermelho",
        child_name: "",
        article: "",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
    ],
    subtotal: 24990,
    shipping: 0,
    total: 24990,
    customer_name: "Rafael Mendes",
    customer_email: "rafael.demo@superpista.dev",
    customer_phone: "31988887777",
    customer_tax_id: "52998224725",
    shipping_address: {
      zip_code: "30140-071",
      street: "Avenida Brasil",
      number: "450",
      complement: "",
      neighborhood: "Santa Efigênia",
      city: "Belo Horizonte",
      state: "MG",
    },
    abacatepay_checkout_id: "bill_demo_sp_dm06rf",
    payment_url: "https://app.abacatepay.com/pay/bill_demo_sp_dm06rf",
    dev_mode: true,
    paid_at: hoursAgo(70),
    shipped_at: null,
    delivered_at: null,
    activation_email_sent_at: hoursAgo(69),
    shipping_email_sent_at: null,
    created_at: hoursAgo(72),
  },
  {
    id: "20000000-0000-4000-8000-000000000007",
    code: "SP-DM07TS",
    status: "paid",
    fulfillment_status: "awaiting_production",
    tracking_code: null,
    tracking_url: null,
    carrier: null,
    internal_notes: "Pedido feito em modo de teste (não entra na soma paga).",
    items: [
      {
        slug: "tabuleiro-vermelho",
        product_name: "Tabuleiro Vermelho",
        child_name: "Teste",
        article: "do",
        quantity: 1,
        unit_price: 24990,
        amount: 24990,
      },
    ],
    subtotal: 24990,
    shipping: 0,
    total: 24990,
    customer_name: "Beatriz Souza",
    customer_email: "beatriz.demo@superpista.dev",
    customer_phone: "11977776666",
    customer_tax_id: "52998224725",
    shipping_address: {
      zip_code: "04543-011",
      street: "Avenida Presidente Juscelino Kubitschek",
      number: "500",
      complement: "",
      neighborhood: "Vila Nova Conceição",
      city: "São Paulo",
      state: "SP",
    },
    abacatepay_checkout_id: "bill_demo_sp_dm07ts",
    payment_url: "https://app.abacatepay.com/pay/bill_demo_sp_dm07ts",
    dev_mode: true,
    paid_at: hoursAgo(10),
    shipped_at: null,
    delivered_at: null,
    activation_email_sent_at: hoursAgo(10),
    shipping_email_sent_at: null,
    created_at: hoursAgo(11),
  },
];

const DEMO_CODES = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    code: "DM01-VM24",
    board: "vermelho",
    boards: ["vermelho"],
    order_id: "20000000-0000-4000-8000-000000000001",
    customer_email: null,
    note: null,
    revoked_at: null,
    created_at: hoursAgo(3),
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    code: "DM02-VA35",
    board: "vermelho",
    boards: ["vermelho", "amarelo"],
    order_id: "20000000-0000-4000-8000-000000000002",
    customer_email: null,
    note: null,
    revoked_at: null,
    created_at: hoursAgo(22),
  },
  {
    id: "30000000-0000-4000-8000-000000000003",
    code: "DM03-EN46",
    board: "vermelho",
    boards: ["vermelho"],
    order_id: "20000000-0000-4000-8000-000000000003",
    customer_email: null,
    note: "Cliente pediu suporte para liberar troca de celular.",
    revoked_at: null,
    created_at: hoursAgo(50),
  },
  {
    id: "30000000-0000-4000-8000-000000000004",
    code: "DM04-OK57",
    board: "vermelho",
    boards: ["vermelho", "amarelo"],
    order_id: "20000000-0000-4000-8000-000000000004",
    customer_email: null,
    note: null,
    revoked_at: null,
    created_at: hoursAgo(122),
  },
  {
    id: "30000000-0000-4000-8000-000000000005",
    code: "DM05-PD68",
    board: "amarelo",
    boards: ["amarelo"],
    order_id: "20000000-0000-4000-8000-000000000005",
    customer_email: null,
    note: null,
    revoked_at: null,
    created_at: hoursAgo(5),
  },
  {
    id: "30000000-0000-4000-8000-000000000006",
    code: "DM06-RF79",
    board: "vermelho",
    boards: ["vermelho"],
    order_id: "20000000-0000-4000-8000-000000000006",
    customer_email: null,
    note: null,
    revoked_at: null,
    created_at: hoursAgo(72),
  },
  {
    id: "30000000-0000-4000-8000-000000000007",
    code: "DM07-AV82",
    board: "vermelho",
    boards: ["vermelho", "azul"],
    order_id: null,
    customer_email: "carlos.demo@superpista.dev",
    note: "Cortesia de demonstração (venda presencial).",
    revoked_at: null,
    created_at: hoursAgo(18),
  },
  {
    id: "30000000-0000-4000-8000-000000000008",
    code: "DM08-RV93",
    board: "verde",
    boards: ["verde"],
    order_id: null,
    customer_email: null,
    note: "Código avulso revogado de exemplo.",
    revoked_at: hoursAgo(6),
    created_at: hoursAgo(36),
  },
];

const DEMO_DEVICES = [
  {
    code_id: "30000000-0000-4000-8000-000000000002",
    device_id: "iphone-15-marina-demo",
    user_id: "10000000-0000-4000-8000-000000000001",
    created_at: hoursAgo(18),
  },
  {
    code_id: "30000000-0000-4000-8000-000000000003",
    device_id: "ipad-air-celinha-demo",
    user_id: "10000000-0000-4000-8000-000000000001",
    created_at: hoursAgo(40),
  },
  {
    code_id: "30000000-0000-4000-8000-000000000003",
    device_id: "galaxy-s24-marina-demo",
    user_id: "10000000-0000-4000-8000-000000000001",
    created_at: hoursAgo(26),
  },
  {
    code_id: "30000000-0000-4000-8000-000000000004",
    device_id: "pixel-9-carlos-demo",
    user_id: "10000000-0000-4000-8000-000000000002",
    created_at: hoursAgo(90),
  },
  {
    code_id: "30000000-0000-4000-8000-000000000007",
    device_id: "tablet-cortesia-carlos-demo",
    user_id: "10000000-0000-4000-8000-000000000002",
    created_at: hoursAgo(12),
  },
];

async function runSeed() {
  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    throw new Error(
      "O seed de demonstração do painel só pode ser executado em desenvolvimento local.",
    );
  }

  const passwordHash = await bcryptjs.hash(DEMO_PASSWORD, 1);

  await withDatabaseClient(async (client) => {
    await ensureDevAdminWithQuery((queryObject) => client.query(queryObject));

    let createdUsers = 0;
    let createdSessions = 0;
    let createdOrders = 0;
    let createdCodes = 0;
    let createdDevices = 0;

    for (const demoUser of DEMO_USERS) {
      const inserted = await client.query({
        text: `
          INSERT INTO users (id, username, email, password, features, privacy_accepted_at)
          VALUES ($1, $2, $3, $4, $5, timezone('utc', now()))
          ON CONFLICT DO NOTHING
          RETURNING id
        ;`,
        values: [
          demoUser.id,
          demoUser.username,
          demoUser.email,
          passwordHash,
          demoUser.features,
        ],
      });
      if (inserted.rowCount > 0) {
        createdUsers += 1;
      }

      if (demoUser.activeSessionToken) {
        const userFound = await client.query({
          text: "SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1;",
          values: [demoUser.email],
        });
        if (userFound.rowCount > 0) {
          const insertedSession = await client.query({
            text: `
              INSERT INTO sessions (token, user_id, expires_at)
              VALUES ($1, $2, NOW() + INTERVAL '15 days')
              ON CONFLICT (token) DO NOTHING
              RETURNING id
            ;`,
            values: [demoUser.activeSessionToken, userFound.rows[0].id],
          });
          if (insertedSession.rowCount > 0) {
            createdSessions += 1;
          }
        }
      }
    }

    for (const demoOrder of DEMO_ORDERS) {
      const inserted = await client.query({
        text: `
          INSERT INTO orders (
            id, code, status, fulfillment_status, tracking_code, tracking_url,
            carrier, internal_notes, items, subtotal, shipping, total,
            customer_name, customer_email, customer_phone, customer_tax_id,
            shipping_address, abacatepay_checkout_id, payment_url, dev_mode,
            paid_at, shipped_at, delivered_at, activation_email_sent_at,
            shipping_email_sent_at, created_at, updated_at
          )
          VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11, $12,
            $13, $14, $15, $16,
            $17, $18, $19, $20,
            $21, $22, $23, $24,
            $25, $26, $26
          )
          ON CONFLICT DO NOTHING
          RETURNING id
        ;`,
        values: [
          demoOrder.id,
          demoOrder.code,
          demoOrder.status,
          demoOrder.fulfillment_status,
          demoOrder.tracking_code,
          demoOrder.tracking_url,
          demoOrder.carrier,
          demoOrder.internal_notes,
          JSON.stringify(demoOrder.items),
          demoOrder.subtotal,
          demoOrder.shipping,
          demoOrder.total,
          demoOrder.customer_name,
          demoOrder.customer_email,
          demoOrder.customer_phone,
          demoOrder.customer_tax_id,
          JSON.stringify(demoOrder.shipping_address),
          demoOrder.abacatepay_checkout_id,
          demoOrder.payment_url,
          demoOrder.dev_mode,
          demoOrder.paid_at,
          demoOrder.shipped_at,
          demoOrder.delivered_at,
          demoOrder.activation_email_sent_at,
          demoOrder.shipping_email_sent_at,
          demoOrder.created_at,
        ],
      });
      if (inserted.rowCount > 0) {
        createdOrders += 1;
      }
    }

    for (const demoCode of DEMO_CODES) {
      const inserted = await client.query({
        text: `
          INSERT INTO activation_codes (
            id, code, board, boards, order_id, customer_email, note, revoked_at, created_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT DO NOTHING
          RETURNING id
        ;`,
        values: [
          demoCode.id,
          demoCode.code,
          demoCode.board,
          demoCode.boards,
          demoCode.order_id,
          demoCode.customer_email,
          demoCode.note,
          demoCode.revoked_at,
          demoCode.created_at,
        ],
      });
      if (inserted.rowCount > 0) {
        createdCodes += 1;
      }
    }

    for (const demoDevice of DEMO_DEVICES) {
      const inserted = await client.query({
        text: `
          INSERT INTO activation_code_devices (id, code_id, device_id, user_id, created_at)
          VALUES ($1, $2, $3, $4, $5)
          ON CONFLICT (code_id, device_id) DO NOTHING
          RETURNING id
        ;`,
        values: [
          crypto.randomUUID(),
          demoDevice.code_id,
          demoDevice.device_id,
          demoDevice.user_id,
          demoDevice.created_at,
        ],
      });
      if (inserted.rowCount > 0) {
        createdDevices += 1;
      }
    }

    console.log(
      `🟢 Seed do painel concluído: +${createdUsers} usuários, +${createdSessions} sessões, +${createdOrders} pedidos, +${createdCodes} códigos, +${createdDevices} aparelhos (senha das contas demo: ${DEMO_PASSWORD}).`,
    );
  });
}

runSeed().catch((error) => {
  console.error("🔴 Falha ao popular dados de demonstração do painel:", error);
  process.exit(1);
});
