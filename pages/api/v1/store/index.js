import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import storeStatus from "models/storeStatus.js";

// GET é público para que o navegador saiba em tempo real se as compras estão
// pausadas. O PATCH exige permissão administrativa `update:order:all`.
export default createRouter()
  .get(getHandler)
  .patch(
    controller.injectAnonymousOrUser,
    controller.canRequest("update:order:all"),
    patchHandler,
  )
  .handler(controller.errorHandlers);

async function getHandler(request, response) {
  const status = await storeStatus.get();

  controller.setNoStoreHeaders(response);
  return response.status(200).json(status);
}

async function patchHandler(request, response) {
  const userTryingToUpdate = request.context.user;
  const updated = await storeStatus.setPaused(
    request.body?.sales_paused,
    userTryingToUpdate.id,
  );

  await auditLog.record({
    action: updated.sales_paused ? "store.sales_paused" : "store.sales_resumed",
    actorUserId: userTryingToUpdate.id,
    metadata: {
      sales_paused: updated.sales_paused,
    },
    ip: controller.getClientIp(request),
  });

  controller.setNoStoreHeaders(response);
  return response.status(200).json(updated);
}
