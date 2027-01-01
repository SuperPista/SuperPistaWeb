import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import authorization from "models/authorization.js";
import userAdmin from "models/userAdmin.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .post(controller.canRequest("update:user:others"), postHandler)
  .handler(controller.errorHandlers);

async function postHandler(request, response) {
  const actorUser = request.context.user;
  const { user, type } = await userAdmin.sendAccessEmailById(
    request.query.id,
    request.body?.type,
  );

  await auditLog.record({
    action:
      type === "activation"
        ? "user.activation_email_sent"
        : "user.password_reset_email_sent",
    actorUserId: actorUser.id,
    targetUserId: user.id,
    metadata: {
      username: user.username,
      email: user.email,
      type,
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
    type,
  });
}
