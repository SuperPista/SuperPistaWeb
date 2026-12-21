import orchestrator from "tests/orchestrator.js";
import createAbacatepayFake from "tests/abacatepayFake.js";
import database from "infra/database.js";
import order from "models/order.js";
import webserver from "infra/webserver.js";

const abacatepay = createAbacatepayFake();

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
  await abacatepay.start();
});

afterAll(async () => {
  await abacatepay.stop();
});

beforeEach(async () => {
  abacatepay.reset();
  await orchestrator.deleteAllEmails();
});

async function createOrderThroughApi() {
  const response = await fetch(`${webserver.origin}/api/v1/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(orchestrator.buildOrderInput()),
  });
  const created = await response.json();
  const checkoutId = new URL(created.payment_url).pathname.split("/").pop();
  return { order: created, checkoutId };
}

async function createUserWithFeatures(features = []) {
  const createdUser = await orchestrator.createUser();
  const activatedUser = await orchestrator.activateUser(createdUser);
  if (features.length > 0) {
    await orchestrator.addFeaturesToUser(createdUser, features);
  }
  const sessionObject = await orchestrator.createSession(activatedUser);
  return { user: activatedUser, sessionObject };
}

function postBulkSync(sessionObject) {
  return fetch(`${webserver.origin}/api/v1/orders/sync`, {
    method: "POST",
    headers: sessionObject
      ? { Cookie: `session_id=${sessionObject.token}` }
      : undefined,
  });
}

async function findSyncLogs(orderId) {
  const result = await database.query({
    text: `
      SELECT *
      FROM audit_logs
      WHERE target_order_id = $1 AND action = 'order.synced'
    ;`,
    values: [orderId],
  });
  return result.rows;
}

const FORBIDDEN = {
  name: "ForbiddenError",
  message: "Você não possui permissão para executar esta ação.",
  action: 'Verifique se o seu usuário possui a feature "update:order:all"',
  status_code: 403,
};

describe("POST /api/v1/orders/sync", () => {
  test("Forbids anonymous and read-only users", async () => {
    const anonResponse = await postBulkSync();
    expect(anonResponse.status).toBe(403);
    expect(await anonResponse.json()).toEqual(FORBIDDEN);

    const { sessionObject } = await createUserWithFeatures(["read:order:all"]);
    const readOnlyResponse = await postBulkSync(sessionObject);
    expect(readOnlyResponse.status).toBe(403);
    expect(await readOnlyResponse.json()).toEqual(FORBIDDEN);
  });

  test("Syncs pending orders in bulk, tolerates individual failures and audits changed orders", async () => {
    const { user, sessionObject } = await createUserWithFeatures([
      "read:order:all",
      "update:order:all",
    ]);

    const paidFlow = await createOrderThroughApi();
    const expiredFlow = await createOrderThroughApi();
    const stillPendingFlow = await createOrderThroughApi();
    // Pedido criado direto no banco (sem existir no fake da AbacatePay) simula falha pontual.
    const failingPending = await orchestrator.createOrder();

    const alreadyPaid = await createOrderThroughApi();
    abacatepay.setCheckoutStatus(alreadyPaid.checkoutId, "PAID");
    await order.transitionByCheckoutId(alreadyPaid.checkoutId, "paid");

    abacatepay.setCheckoutStatus(paidFlow.checkoutId, "PAID");
    abacatepay.setCheckoutStatus(expiredFlow.checkoutId, "EXPIRED");

    const response = await postBulkSync(sessionObject);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.summary).toEqual({
      checked: 4,
      updated: 2,
      failed: 1,
    });
    expect(body.orders).toHaveLength(5);

    const byId = new Map(body.orders.map((item) => [item.id, item]));
    expect(byId.get(paidFlow.order.id).status).toBe("paid");
    expect(byId.get(expiredFlow.order.id).status).toBe("expired");
    expect(byId.get(stillPendingFlow.order.id).status).toBe("pending");
    expect(byId.get(failingPending.id).status).toBe("pending");
    expect(byId.get(alreadyPaid.order.id).status).toBe("paid");

    expect(await orchestrator.getAllEmails()).toHaveLength(1);

    const paidLogs = await findSyncLogs(paidFlow.order.id);
    expect(paidLogs).toHaveLength(1);
    expect(paidLogs[0].actor_user_id).toBe(user.id);
    expect(paidLogs[0].metadata).toEqual({
      order_code: paidFlow.order.code,
      from_status: "pending",
      to_status: "paid",
      checkout_status: "PAID",
      changed: true,
    });

    expect(await findSyncLogs(expiredFlow.order.id)).toHaveLength(1);
    expect(await findSyncLogs(stillPendingFlow.order.id)).toHaveLength(0);
  });
});
