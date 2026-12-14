import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import authorization from "models/authorization.js";
import order from "models/order.js";
import payment from "models/payment.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .post(controller.canRequest("update:order:all"), postHandler)
  .handler(controller.errorHandlers);

async function postHandler(request, response) {
  const userTryingToSync = request.context.user;
  const ip = controller.getClientIp(request);
  const syncResult = await payment.syncPendingOrders();

  await Promise.all(
    syncResult.changes.map((item) =>
      auditLog.record({
        action: "order.synced",
        actorUserId: userTryingToSync.id,
        targetOrderId: item.order.id,
        metadata: {
          order_code: item.order.code,
          from_status: item.previousStatus,
          to_status: item.order.status,
          checkout_status: item.checkoutStatus,
          changed: true,
        },
        ip,
      }),
    ),
  );

  const orders = await order.findAll();
  const secureOrders = authorization.filterOutput(
    userTryingToSync,
    "update:order:all",
    orders,
  );

  controller.setNoStoreHeaders(response);
  return response.status(200).json({
    orders: secureOrders,
    summary: {
      checked: syncResult.checked,
      updated: syncResult.updated,
      failed: syncResult.failed,
    },
  });
}
