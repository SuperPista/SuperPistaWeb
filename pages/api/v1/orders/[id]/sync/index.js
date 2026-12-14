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
  const foundOrder = await order.findOneById(request.query.id);
  const syncResult = await payment.syncOrder(foundOrder);

  await auditLog.record({
    action: "order.synced",
    actorUserId: userTryingToSync.id,
    targetOrderId: syncResult.order.id,
    metadata: {
      order_code: syncResult.order.code,
      from_status: syncResult.previousStatus,
      to_status: syncResult.order.status,
      checkout_status: syncResult.checkoutStatus,
      changed: syncResult.changed,
    },
    ip: controller.getClientIp(request),
  });

  const secureOutputValues = authorization.filterOutput(
    userTryingToSync,
    "update:order:all",
    syncResult.order,
  );

  controller.setNoStoreHeaders(response);
  return response.status(200).json(secureOutputValues);
}
