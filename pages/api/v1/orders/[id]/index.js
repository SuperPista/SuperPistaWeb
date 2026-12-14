import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import authorization from "models/authorization.js";
import order from "models/order.js";
import payment from "models/payment.js";

// O GET é lido por quem tem o link do pedido, sem conta (models/order.js,
// toPublic). O PATCH é exclusivo do painel administrativo.
export default createRouter()
  .get(getHandler)
  .patch(
    controller.injectAnonymousOrUser,
    controller.canRequest("update:order:all"),
    patchHandler,
  )
  .handler(controller.errorHandlers);

async function getHandler(request, response) {
  const foundOrder = await order.findOneById(request.query.id);
  const currentOrder = await payment.refresh(foundOrder);

  controller.setNoStoreHeaders(response);
  return response.status(200).json(order.toPublic(currentOrder));
}

async function patchHandler(request, response) {
  const userTryingToUpdate = request.context.user;
  const nextStatus =
    typeof request.body?.status === "string" ? request.body.status.trim() : "";

  const { order: updatedOrder, previousStatus } = await order.updateStatusById(
    request.query.id,
    nextStatus,
  );

  await auditLog.record({
    action: `order.${updatedOrder.status}`,
    actorUserId: userTryingToUpdate.id,
    targetOrderId: updatedOrder.id,
    metadata: {
      order_code: updatedOrder.code,
      from_status: previousStatus,
      to_status: updatedOrder.status,
    },
    ip: controller.getClientIp(request),
  });

  const secureOutputValues = authorization.filterOutput(
    userTryingToUpdate,
    "update:order:all",
    updatedOrder,
  );

  controller.setNoStoreHeaders(response);
  return response.status(200).json(secureOutputValues);
}
