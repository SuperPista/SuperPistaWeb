import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import activationCodeAdmin from "models/activationCodeAdmin.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .delete(controller.canRequest("manage:access:all"), deleteHandler)
  .handler(controller.errorHandlers);

async function deleteHandler(request, response) {
  const userTryingToRemove = request.context.user;
  const { code, removedDevice } = await activationCodeAdmin.removeDevice(
    request.query.id,
    request.query.device_id,
  );

  await auditLog.record({
    action: "activation_code.device_removed",
    actorUserId: userTryingToRemove.id,
    targetOrderId: code.order_id || null,
    metadata: {
      code_id: code.id,
      code: code.code,
      removed_device_record_id: removedDevice.id,
      removed_device_id: removedDevice.device_id,
      removed_user_id: removedDevice.user_id,
    },
    ip: controller.getClientIp(request),
  });

  controller.setNoStoreHeaders(response);
  return response.status(200).json(code);
}
