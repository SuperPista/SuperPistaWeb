import orchestrator from "tests/orchestrator.js";
import database from "infra/database.js";
import order from "models/order.js";
import webserver from "infra/webserver.js";

beforeAll(async () => {
  await orchestrator.waitForAllServices();
  await orchestrator.clearDatabase();
  await orchestrator.runPendingMigrations();
});

function patchOrder(id, body, sessionObject) {
  return fetch(`${webserver.origin}/api/v1/orders/${id}`, {
    method: "PATCH",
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

const FORBIDDEN = {
  name: "ForbiddenError",
  message: "Você não possui permissão para executar esta ação.",
  action: 'Verifique se o seu usuário possui a feature "update:order:all"',
  status_code: 403,
};

describe("PATCH /api/v1/orders/[id]", () => {
  describe("Anonymous user", () => {
    test("Cancelling an order", async () => {
      const createdOrder = await orchestrator.createOrder();

      const response = await patchOrder(createdOrder.id, {
        status: "cancelled",
      });

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual(FORBIDDEN);
    });
  });

  describe("Default or read-only user", () => {
    test("With default features", async () => {
      const { sessionObject } = await createUserWithFeatures();
      const createdOrder = await orchestrator.createOrder();

      const response = await patchOrder(
        createdOrder.id,
        { status: "cancelled" },
        sessionObject,
      );

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual(FORBIDDEN);
    });

    test("With only `read:order:all`", async () => {
      const { sessionObject } = await createUserWithFeatures([
        "read:order:all",
      ]);
      const createdOrder = await orchestrator.createOrder();

      const response = await patchOrder(
        createdOrder.id,
        { status: "cancelled" },
        sessionObject,
      );

      expect(response.status).toBe(403);
      expect(await response.json()).toEqual(FORBIDDEN);
    });
  });

  describe("Admin user (`update:order:all`)", () => {
    test("Cancels a pending order, keeps code blocked and records audit log", async () => {
      const { user, sessionObject } = await createUserWithFeatures([
        "read:order:all",
        "update:order:all",
      ]);
      const createdOrder = await orchestrator.createOrder();
      const code = createdOrder.activation_codes[0].code;

      const response = await patchOrder(
        createdOrder.id,
        { status: "cancelled" },
        sessionObject,
      );

      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.status).toBe("cancelled");
      expect(body).not.toHaveProperty("payment_url");
      expect(body.activation_codes).toHaveLength(1);

      const activateResponse = await fetch(
        `${webserver.origin}/api/v1/app/activate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, device_id: "cancelled-device" }),
        },
      );
      expect(activateResponse.status).toBe(403);

      const logs = await findOrderAuditLogs(createdOrder.id, "order.cancelled");
      expect(logs).toHaveLength(1);
      expect(logs[0].actor_user_id).toBe(user.id);
      expect(logs[0].metadata).toEqual({
        order_code: createdOrder.code,
        from_status: "pending",
        to_status: "cancelled",
      });
    });

    test("Refunds a paid order, revokes app access and records audit log", async () => {
      const { user, sessionObject } = await createUserWithFeatures([
        "update:order:all",
      ]);
      const createdOrder = await orchestrator.createOrder();
      await order.transitionByCheckoutId(
        createdOrder.abacatepay_checkout_id,
        "paid",
      );

      const code = createdOrder.activation_codes[0].code;
      const deviceId = "refund-admin-device";
      const firstActivate = await fetch(
        `${webserver.origin}/api/v1/app/activate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, device_id: deviceId }),
        },
      );
      expect(firstActivate.status).toBe(200);

      const response = await patchOrder(
        createdOrder.id,
        { status: "refunded" },
        sessionObject,
      );

      expect(response.status).toBe(200);
      expect((await response.json()).status).toBe("refunded");

      const checkResponse = await fetch(
        `${webserver.origin}/api/v1/app/check-access?device_id=${deviceId}`,
      );
      expect(await checkResponse.json()).toEqual({
        success: true,
        device_id: deviceId,
        boards: [],
      });

      const reactivateResponse = await fetch(
        `${webserver.origin}/api/v1/app/activate`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, device_id: deviceId }),
        },
      );
      expect(reactivateResponse.status).toBe(403);

      const logs = await findOrderAuditLogs(createdOrder.id, "order.refunded");
      expect(logs).toHaveLength(1);
      expect(logs[0].actor_user_id).toBe(user.id);
      expect(logs[0].metadata).toEqual({
        order_code: createdOrder.code,
        from_status: "paid",
        to_status: "refunded",
      });
    });

    test("Rejects invalid transitions and invalid status values", async () => {
      const { sessionObject } = await createUserWithFeatures([
        "update:order:all",
      ]);
      const pendingOrder = await orchestrator.createOrder();
      const paidOrder = await orchestrator.createOrder();
      await order.transitionByCheckoutId(
        paidOrder.abacatepay_checkout_id,
        "paid",
      );

      const refundPending = await patchOrder(
        pendingOrder.id,
        { status: "refunded" },
        sessionObject,
      );
      expect(refundPending.status).toBe(400);

      const cancelPaid = await patchOrder(
        paidOrder.id,
        { status: "cancelled" },
        sessionObject,
      );
      expect(cancelPaid.status).toBe(400);

      const forcePaid = await patchOrder(
        pendingOrder.id,
        { status: "paid" },
        sessionObject,
      );
      expect(forcePaid.status).toBe(400);

      await patchOrder(pendingOrder.id, { status: "cancelled" }, sessionObject);
      const cancelAgain = await patchOrder(
        pendingOrder.id,
        { status: "cancelled" },
        sessionObject,
      );
      expect(cancelAgain.status).toBe(400);
    });

    test("Returns 404 for unknown order id", async () => {
      const { sessionObject } = await createUserWithFeatures([
        "update:order:all",
      ]);

      const response = await patchOrder(
        "6f1c2a8e-3b5d-4e7f-9a0b-1c2d3e4f5a6b",
        { status: "cancelled" },
        sessionObject,
      );

      expect(response.status).toBe(404);
    });

    test("Updates fulfillment, tracking, internal notes, email and address with audit log", async () => {
      const { user, sessionObject } = await createUserWithFeatures([
        "read:order:all",
        "update:order:all",
      ]);
      const createdOrder = await orchestrator.createOrder();
      await order.transitionByCheckoutId(
        createdOrder.abacatepay_checkout_id,
        "paid",
      );

      // Corrige e-mail e endereço antes do despacho.
      const correctionResponse = await patchOrder(
        createdOrder.id,
        {
          customer_email: "marina.corrigido@example.com",
          shipping_address: {
            zip_code: "01310-100",
            street: "Avenida Paulista",
            number: "1500",
            complement: "Bloco B",
            neighborhood: "Bela Vista",
            city: "São Paulo",
            state: "SP",
          },
        },
        sessionObject,
      );

      expect(correctionResponse.status).toBe(200);
      const corrected = await correctionResponse.json();
      expect(corrected.customer_email).toBe("marina.corrigido@example.com");
      expect(corrected.shipping_address.number).toBe("1500");
      expect(corrected.shipping_address.complement).toBe("Bloco B");

      // Avança para enviado com rastreio e nota interna.
      const shipResponse = await patchOrder(
        createdOrder.id,
        {
          fulfillment_status: "shipped",
          carrier: "Correios",
          tracking_code: "BR123456789BR",
          tracking_url: "https://rastreio.example.com/BR123456789BR",
          internal_notes: "Caixa reforçada para presente",
        },
        sessionObject,
      );

      expect(shipResponse.status).toBe(200);
      const shipped = await shipResponse.json();
      expect(shipped).toMatchObject({
        fulfillment_status: "shipped",
        carrier: "Correios",
        tracking_code: "BR123456789BR",
        tracking_url: "https://rastreio.example.com/BR123456789BR",
        internal_notes: "Caixa reforçada para presente",
      });
      expect(Date.parse(shipped.shipped_at)).not.toBeNaN();
      expect(shipped.delivered_at).toBeNull();

      // Página pública mostra rastreamento mas nunca expõe internal_notes.
      const publicResponse = await fetch(
        `${webserver.origin}/api/v1/orders/${createdOrder.id}`,
      );
      expect(publicResponse.status).toBe(200);
      const publicOrder = await publicResponse.json();
      expect(publicOrder).toMatchObject({
        fulfillment_status: "shipped",
        carrier: "Correios",
        tracking_code: "BR123456789BR",
        tracking_url: "https://rastreio.example.com/BR123456789BR",
      });
      expect(publicOrder).not.toHaveProperty("internal_notes");
      expect(publicOrder).not.toHaveProperty("customer_email");

      // Endereço fica bloqueado após o envio.
      const blockedAddress = await patchOrder(
        createdOrder.id,
        {
          shipping_address: {
            ...corrected.shipping_address,
            number: "1600",
          },
        },
        sessionObject,
      );
      expect(blockedAddress.status).toBe(400);

      // Marca como entregue preservando shipped_at.
      const deliverResponse = await patchOrder(
        createdOrder.id,
        { fulfillment_status: "delivered" },
        sessionObject,
      );
      expect(deliverResponse.status).toBe(200);
      const delivered = await deliverResponse.json();
      expect(delivered.fulfillment_status).toBe("delivered");
      expect(delivered.shipped_at).toBe(shipped.shipped_at);
      expect(Date.parse(delivered.delivered_at)).not.toBeNaN();

      const logs = await findOrderAuditLogs(createdOrder.id, "order.updated");
      expect(logs).toHaveLength(3);
      expect(logs[0].actor_user_id).toBe(user.id);
      expect(logs[0].metadata).toEqual({
        order_code: createdOrder.code,
        changed_fields: ["fulfillment_status"],
        from_fulfillment_status: "shipped",
        to_fulfillment_status: "delivered",
        tracking_code: "BR123456789BR",
      });
    });

    test("Rejects invalid operational updates and mixing status with details", async () => {
      const { sessionObject } = await createUserWithFeatures([
        "update:order:all",
      ]);
      const pendingOrder = await orchestrator.createOrder();
      const paidOrder = await orchestrator.createOrder();
      await order.transitionByCheckoutId(
        paidOrder.abacatepay_checkout_id,
        "paid",
      );

      const unpaidShip = await patchOrder(
        pendingOrder.id,
        { fulfillment_status: "shipped" },
        sessionObject,
      );
      expect(unpaidShip.status).toBe(400);

      const mixedPayload = await patchOrder(
        pendingOrder.id,
        { status: "cancelled", internal_notes: "Nota junto" },
        sessionObject,
      );
      expect(mixedPayload.status).toBe(400);

      const badUrl = await patchOrder(
        paidOrder.id,
        { tracking_url: "javascript:alert(1)" },
        sessionObject,
      );
      expect(badUrl.status).toBe(400);

      const emptyBody = await patchOrder(paidOrder.id, {}, sessionObject);
      expect(emptyBody.status).toBe(400);
    });
  });

  describe("Legacy /vendas and /admin routes", () => {
    test("Redirects /vendas and /admin to /conta", async () => {
      const vendasResponse = await fetch(`${webserver.origin}/vendas`, {
        redirect: "manual",
      });
      expect(vendasResponse.status).toBe(307);
      expect(vendasResponse.headers.get("location")).toMatch(/\/conta$/);

      const adminResponse = await fetch(`${webserver.origin}/admin`, {
        redirect: "manual",
      });
      expect(adminResponse.status).toBe(307);
      expect(adminResponse.headers.get("location")).toMatch(/\/conta$/);
    });
  });
});
