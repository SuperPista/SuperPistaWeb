import orchestrator from "tests/orchestrator.js";
import database from "infra/database.js";
import order from "models/order.js";
import webserver from "infra/webserver.js";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

beforeEach(async () => {
  await orchestrator.deleteAllEmails();
});

function postOrderEmail(id, body, sessionObject) {
  return fetch(`${webserver.origin}/api/v1/orders/${id}/email`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(sessionObject
        ? { Cookie: `session_id=${sessionObject.token}` }
        : undefined),
    },
    body: JSON.stringify(body),
  });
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

async function findOrderAuditLogs(orderId, action) {
  const result = await database.query({
    text: `
      SELECT *
      FROM audit_logs
      WHERE target_order_id = $1 AND action = $2
      ORDER BY created_at DESC
    ;`,
    values: [orderId, action],
  });
  return result.rows;
}

describe("POST /api/v1/orders/[id]/email", () => {
  test("Forbids anonymous and read-only users", async () => {
    const createdOrder = await orchestrator.createOrder();
    const { sessionObject } = await createUserWithFeatures(["read:order:all"]);

    const anonResponse = await postOrderEmail(createdOrder.id, {
      type: "activation",
    });
    expect(anonResponse.status).toBe(403);

    const readOnlyResponse = await postOrderEmail(
      createdOrder.id,
      { type: "activation" },
      sessionObject,
    );
    expect(readOnlyResponse.status).toBe(403);
  });

  test("Resends activation email and sends shipping email with audit logs", async () => {
    const { user, sessionObject } = await createUserWithFeatures([
      "read:order:all",
      "update:order:all",
    ]);
    const createdOrder = await orchestrator.createOrder();
    await order.transitionByCheckoutId(
      createdOrder.abacatepay_checkout_id,
      "paid",
    );

    await order.updateAdminDetailsById(createdOrder.id, {
      customer_email: "corrigido@example.com",
      fulfillment_status: "shipped",
      carrier: "Correios",
      tracking_code: "BR999888777BR",
      tracking_url: "https://rastreio.example.com/BR999888777BR",
    });

    const activationResponse = await postOrderEmail(
      createdOrder.id,
      { type: "activation" },
      sessionObject,
    );
    expect(activationResponse.status).toBe(200);
    const afterActivation = await activationResponse.json();
    expect(Date.parse(afterActivation.activation_email_sent_at)).not.toBeNaN();

    const activationEmail = await orchestrator.getLastEmail();
    expect(activationEmail.recipients).toEqual(["<corrigido@example.com>"]);
    expect(activationEmail.text).toContain(
      createdOrder.activation_codes[0].code,
    );

    const shippingResponse = await postOrderEmail(
      createdOrder.id,
      { type: "shipping" },
      sessionObject,
    );
    expect(shippingResponse.status).toBe(200);
    const afterShipping = await shippingResponse.json();
    expect(Date.parse(afterShipping.shipping_email_sent_at)).not.toBeNaN();

    const shippingEmail = await orchestrator.getLastEmail();
    expect(shippingEmail.recipients).toEqual(["<corrigido@example.com>"]);
    expect(shippingEmail.subject).toContain(createdOrder.code);
    expect(shippingEmail.text).toContain("Correios");
    expect(shippingEmail.text).toContain("BR999888777BR");
    expect(shippingEmail.text).toContain(
      "https://rastreio.example.com/BR999888777BR",
    );

    const activationLogs = await findOrderAuditLogs(
      createdOrder.id,
      "order.activation_email_resent",
    );
    expect(activationLogs).toHaveLength(1);
    expect(activationLogs[0].actor_user_id).toBe(user.id);

    const shippingLogs = await findOrderAuditLogs(
      createdOrder.id,
      "order.shipping_email_sent",
    );
    expect(shippingLogs).toHaveLength(1);
    expect(shippingLogs[0].actor_user_id).toBe(user.id);
    expect(shippingLogs[0].metadata).toMatchObject({
      order_code: createdOrder.code,
      tracking_code: "BR999888777BR",
      type: "shipping",
    });
  });

  test("Rejects invalid email type, unpaid orders and unshipped shipping emails", async () => {
    const { sessionObject } = await createUserWithFeatures([
      "update:order:all",
    ]);
    const pendingOrder = await orchestrator.createOrder();
    const paidNotShipped = await orchestrator.createOrder();
    await order.transitionByCheckoutId(
      paidNotShipped.abacatepay_checkout_id,
      "paid",
    );

    expect(
      (
        await postOrderEmail(
          paidNotShipped.id,
          { type: "unknown" },
          sessionObject,
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await postOrderEmail(
          pendingOrder.id,
          { type: "activation" },
          sessionObject,
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await postOrderEmail(
          paidNotShipped.id,
          { type: "shipping" },
          sessionObject,
        )
      ).status,
    ).toBe(400);
  });
});
