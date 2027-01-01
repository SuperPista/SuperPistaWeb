import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import authorization from "models/authorization.js";
import userAdmin from "models/userAdmin.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .patch(controller.canRequest("update:user:others"), patchHandler)
  .delete(controller.canRequest("delete:user:others"), deleteHandler)
  .handler(controller.errorHandlers);

async function patchHandler(request, response) {
  const actorUser = request.context.user;
  const { user, previousUser, changedFields, expiredSessionsCount } =
    await userAdmin.updateById(request.query.id, request.body, actorUser);

  if (changedFields.length > 0) {
    let action = "user.admin_updated";
    if (changedFields.includes("status")) {
      action =
        user.status === "suspended" ? "user.suspended" : "user.activated";
    } else if (changedFields.includes("role")) {
      action = "user.role_updated";
    }

    await auditLog.record({
      action,
      actorUserId: actorUser.id,
      targetUserId: user.id,
      metadata: {
        changed_fields: changedFields,
        from_status: userAdmin.deriveUserStatus(previousUser.features),
        to_status: user.status,
        from_role: userAdmin.deriveUserRole(previousUser.features),
        to_role: user.role,
        expired_sessions_count: expiredSessionsCount,
      },
      ip: controller.getClientIp(request),
    });
  }

  const secureOutput = authorization.filterOutput(
    actorUser,
    "read:user:all",
    user,
  );

  controller.setNoStoreHeaders(response);
  return response.status(200).json(secureOutput);
}

async function deleteHandler(request, response) {
  const actorUser = request.context.user;
  const removed = await userAdmin.deleteById(request.query.id, actorUser);

  await auditLog.record({
    action: "user.deleted_by_admin",
    actorUserId: actorUser.id,
    targetUserId: removed.id,
    metadata: {
      username: removed.username,
      email: removed.email,
    },
    ip: controller.getClientIp(request),
  });

  controller.setNoStoreHeaders(response);
  return response.status(204).end();
}
