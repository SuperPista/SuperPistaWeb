import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import authorization from "models/authorization.js";
import userAdmin from "models/userAdmin.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .delete(controller.canRequest("update:user:others"), deleteHandler)
  .handler(controller.errorHandlers);

async function deleteHandler(request, response) {
  const actorUser = request.context.user;
  const { user, expiredCount } = await userAdmin.revokeSessionsById(
    request.query.id,
    actorUser,
  );

  await auditLog.record({
    action: "user.sessions_revoked",
    actorUserId: actorUser.id,
    targetUserId: user.id,
    metadata: {
      username: user.username,
      expired_count: expiredCount,
    },
    ip: controller.getClientIp(request),
  });

  const secureOutput = authorization.filterOutput(
    actorUser,
    "read:user:all",
    user,
  );

  controller.setNoStoreHeaders(response);
  return response.status(200).json({
    user: secureOutput,
    expired_count: expiredCount,
  });
}
