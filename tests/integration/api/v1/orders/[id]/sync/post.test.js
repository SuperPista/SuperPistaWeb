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

function postSync(id, sessionObject) {
  return fetch(`${webserver.origin}/api/v1/orders/${id}/sync`, {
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
      ORDER BY created_at DESC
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

describe("POST /api/v1/orders/[id]/sync", () => {
  test("Forbids anonymous and read-only users", async () => {
    const { order: created } = await createOrderThroughApi();

    const anonResponse = await postSync(created.id);
    expect(anonResponse.status).toBe(403);
    expect(await anonResponse.json()).toEqual(FORBIDDEN);

    const { sessionObject } = await createUserWithFeatures(["read:order:all"]);
    const readOnlyResponse = await postSync(created.id, sessionObject);
    expect(readOnlyResponse.status).toBe(403);
    expect(await readOnlyResponse.json()).toEqual(FORBIDDEN);
  });

  test("Recovers missed refund on a paid order and blocks app access", async () => {
    const { user, sessionObject } = await createUserWithFeatures([
      "read:order:all",
      "update:order:all",
    ]);
    const { order: created, checkoutId } = await createOrderThroughApi();

    abacatepay.setCheckoutStatus(checkoutId, "PAID");
    const firstSync = await postSync(created.id, sessionObject);
    expect(firstSync.status).toBe(200);
    const paidBody = await firstSync.json();
    expect(paidBody.status).toBe("paid");
    expect(paidBody.activation_codes).toHaveLength(1);
    expect(await orchestrator.getAllEmails()).toHaveLength(1);

    const logsAfterFirst = await findSyncLogs(created.id);
    expect(logsAfterFirst).toHaveLength(1);
    expect(logsAfterFirst[0].actor_user_id).toBe(user.id);
    expect(logsAfterFirst[0].metadata).toEqual({
      order_code: created.code,
      from_status: "pending",
      to_status: "paid",
      checkout_status: "PAID",
      changed: true,
    });

    const code = paidBody.activation_codes[0].code;
    const deviceId = "sync-refund-device";
    const activateResponse = await fetch(
      `${webserver.origin}/api/v1/app/activate`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, device_id: deviceId }),
      },
    );
    expect(activateResponse.status).toBe(200);

    // Simula estorno na AbacatePay cujo webhook não chegou ao servidor.
    abacatepay.setCheckoutStatus(checkoutId, "REFUNDED");
    const refundSync = await postSync(created.id, sessionObject);
    expect(refundSync.status).toBe(200);
    expect((await refundSync.json()).status).toBe("refunded");

    const checkResponse = await fetch(
      `${webserver.origin}/api/v1/app/check-access?device_id=${deviceId}`,
    );
    expect((await checkResponse.json()).boards).toEqual([]);

    const logs = await findSyncLogs(created.id);
    expect(logs).toHaveLength(2);
    const refundLog = logs.find(
      (log) => log.metadata?.to_status === "refunded",
    );
    expect(refundLog).toBeDefined();
    expect(refundLog.actor_user_id).toBe(user.id);
    expect(refundLog.metadata).toEqual({
      order_code: created.code,
      from_status: "paid",
      to_status: "refunded",
      checkout_status: "REFUNDED",
      changed: true,
    });
  });

  test("Records unchanged status when AbacatePay matches local status", async () => {
    const { sessionObject } = await createUserWithFeatures([
      "update:order:all",
    ]);
    const { order: created } = await createOrderThroughApi();

    const response = await postSync(created.id, sessionObject);

    expect(response.status).toBe(200);
    expect((await response.json()).status).toBe("pending");

    const logs = await findSyncLogs(created.id);
    expect(logs).toHaveLength(1);
    expect(logs[0].metadata).toEqual({
      order_code: created.code,
      from_status: "pending",
      to_status: "pending",
      checkout_status: "PENDING",
      changed: false,
    });
  });

  test("Returns 404 for unknown order id and 500 when AbacatePay fails", async () => {
    const { sessionObject } = await createUserWithFeatures([
      "update:order:all",
    ]);

    const notFound = await postSync(
      "6f1c2a8e-3b5d-4e7f-9a0b-1c2d3e4f5a6b",
      sessionObject,
    );
    expect(notFound.status).toBe(404);

    const localOnly = await orchestrator.createOrder();
    await order.transitionByCheckoutId(
      localOnly.abacatepay_checkout_id,
      "paid",
    );
    abacatepay.failRoute("GET /checkouts/get");

    const failed = await postSync(localOnly.id, sessionObject);
    expect(failed.status).toBe(500);
  });
});
