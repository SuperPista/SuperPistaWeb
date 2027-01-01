import retry from "async-retry";
import { faker } from "@faker-js/faker";

import database from "infra/database.js";
import migrator from "models/migrator.js";
import user from "models/user.js";
import session from "models/session.js";
import activation from "models/activation.js";
import order from "models/order.js";
import webserver from "infra/webserver.js";
import { SLUG_DO_TABULEIRO } from "components/loja/catalogo.js";

const emailHttpUrl = `http://${process.env.EMAIL_HTTP_HOST}:${process.env.EMAIL_HTTP_PORT}`;

async function waitForAllServices() {
  await waitForWebServer();
  await waitForEmailServer();

  async function waitForWebServer() {
    return retry(fetchStatusPage, {
      retries: 100,
      maxTimeout: 1000,
    });

    async function fetchStatusPage() {
      const response = await fetch(`${webserver.origin}/api/v1/status`);

      if (response.status !== 200) {
        throw Error();
      }
    }
  }

  async function waitForEmailServer() {
    return retry(fetchEmailPage, {
      retries: 100,
      maxTimeout: 1000,
    });

    async function fetchEmailPage() {
      const response = await fetch(emailHttpUrl);

      if (response.status !== 200) {
        throw Error();
      }
    }
  }
}

async function clearDatabase() {
  await database.query("drop schema public cascade; create schema public;");
}

async function runPendingMigrations() {
  await migrator.runPendingMigrations();
}

async function createUser(userObject) {
  return await user.create({
    username:
      userObject?.username ||
      faker.internet.username().replace(/[_.-]/g, "").slice(0, 30),
    email: userObject?.email || faker.internet.email(),
    password: userObject?.password || "validpassword",
    privacy_accepted: true,
  });
}

async function createSession(userObject) {
  return await session.create(userObject.id);
}

async function deleteAllEmails() {
  await fetch(`${emailHttpUrl}/messages`, {
    method: "DELETE",
  });
}

async function getAllEmails() {
  const emailListResponse = await fetch(`${emailHttpUrl}/messages`);
  return await emailListResponse.json();
}

async function getLastEmail() {
  const emailListResponse = await fetch(`${emailHttpUrl}/messages`);
  const emailListBody = await emailListResponse.json();
  const lastEmailItem = emailListBody.pop();

  if (!lastEmailItem) {
    return null;
  }

  const emailTextResponse = await fetch(
    `${emailHttpUrl}/messages/${lastEmailItem.id}.plain`,
  );
  const emailTextBody = await emailTextResponse.text();

  lastEmailItem.text = emailTextBody;
  return lastEmailItem;
}

function extractUUID(text) {
  const match = text.match(/[0-9a-fA-F-]{36}/);
  return match ? match[0] : null;
}

function extractPasswordResetToken(text) {
  const match = text.match(/\/recuperar-senha\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : null;
}

// Um link de ativação de antes do intervalo de reenvio, como o de quem se
// cadastrou há uma hora e nunca abriu o email.
async function createOldActivationToken(userObject) {
  const results = await database.query({
    text: `
      INSERT INTO
        user_activation_tokens (user_id, expires_at, created_at)
      VALUES
        ($1, NOW() - INTERVAL '45 minutes', NOW() - INTERVAL '1 hour')
      RETURNING
        *
    ;`,
    values: [userObject.id],
  });

  return results.rows[0];
}

async function activateUser(inactiveUser) {
  return await activation.activateUserByUserId(inactiveUser.id);
}

async function addFeaturesToUser(userObject, features) {
  const updatedUser = await user.addFeatures(userObject.id, features);
  return updatedUser;
}

// O corpo de um POST /api/v1/orders que passa em todas as conferências.
function buildOrderInput(overrides) {
  return {
    customer: {
      name: "Marina Albuquerque",
      email: "marina@example.com",
      phone: "(11) 98765-4321",
      tax_id: "529.982.247-25",
    },
    shipping_address: {
      zip_code: "01310-100",
      street: "Avenida Paulista",
      number: "1000",
      complement: "Apto 12",
      neighborhood: "Bela Vista",
      city: "São Paulo",
      state: "SP",
    },
    items: [
      {
        slug: SLUG_DO_TABULEIRO,
        quantity: 1,
        child_name: "Celinha",
        article: "da",
      },
      {
        slug: SLUG_DO_TABULEIRO,
        quantity: 1,
        child_name: "Daniel",
        article: "do",
      },
      { slug: SLUG_DO_TABULEIRO, quantity: 2, child_name: "", article: "" },
    ],
    ...overrides,
  };
}

// Um pedido gravado direto no banco, sem passar pela AbacatePay, com o id de
// checkout que o teste escolher.
async function createOrder({ checkoutId } = {}) {
  const prepared = order.prepare(buildOrderInput());
  const id = checkoutId || `bill_${prepared.id}`;

  return await order.create(prepared, {
    id,
    url: `https://app.abacatepay.com/pay/${id}`,
    devMode: true,
  });
}

const orchestrator = {
  waitForAllServices,
  clearDatabase,
  runPendingMigrations,
  createUser,
  createSession,
  deleteAllEmails,
  getAllEmails,
  getLastEmail,
  extractUUID,
  extractPasswordResetToken,
  createOldActivationToken,
  activateUser,
  addFeaturesToUser,
  buildOrderInput,
  createOrder,
};

export default orchestrator;
