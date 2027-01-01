import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import auditLog from "models/auditLog.js";
import activationCodeAdmin from "models/activationCodeAdmin.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .get(controller.canRequest("manage:access:all"), getHandler)
  .post(controller.canRequest("manage:access:all"), postHandler)
  .handler(controller.errorHandlers);

async function getHandler(request, response) {
  const codes = await activationCodeAdmin.listAll();

  controller.setNoStoreHeaders(response);
  return response.status(200).json(codes);
}

async function postHandler(request, response) {
  const userTryingToCreate = request.context.user;
  const created = await activationCodeAdmin.createManual(request.body);

  await auditLog.record({
    action: "activation_code.created",
    actorUserId: userTryingToCreate.id,
    metadata: {
      code_id: created.id,
      code: created.code,
      boards: created.boards,
      customer_email: created.customer_email,
      note: created.note,
    },
    ip: controller.getClientIp(request),
  });

  controller.setNoStoreHeaders(response);
  return response.status(201).json(created);
}
