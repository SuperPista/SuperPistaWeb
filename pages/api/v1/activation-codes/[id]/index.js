import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import activationCodeAdmin from "models/activationCodeAdmin.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .patch(controller.canRequest("manage:access:all"), patchHandler)
  .handler(controller.errorHandlers);

async function patchHandler(request, response) {
  const userTryingToUpdate = request.context.user;
  const { code, changedFields } = await activationCodeAdmin.updateById(
    request.query.id,
    request.body,
  );

  if (changedFields.length > 0) {
    let action = "activation_code.updated";
    if (changedFields.includes("revoked")) {
      action = code.revoked_at
        ? "activation_code.revoked"
        : "activation_code.restored";
    }

    await auditLog.record({
      action,
      actorUserId: userTryingToUpdate.id,
      targetOrderId: code.order_id || null,
      metadata: {
        code_id: code.id,
        code: code.code,
        changed_fields: changedFields,
        boards: code.boards,
        revoked: Boolean(code.revoked_at),
      },
      ip: controller.getClientIp(request),
    });
  }

  controller.setNoStoreHeaders(response);
  return response.status(200).json(code);
}
