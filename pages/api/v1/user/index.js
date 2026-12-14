import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import session from "models/session";
import authorization from "models/authorization.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .get(controller.canRequest("read:session"), getHandler)
  .handler(controller.errorHandlers);

async function getHandler(request, response) {
  const userTryingToGet = request.context.user;
  const sessionObject = request.context.session;
  const renewedSessionObject = await session.renew(sessionObject.id);
  controller.setSessionCookie(renewedSessionObject.token, response);
  controller.setNoStoreHeaders(response);

  const secureOutputValues = authorization.filterOutput(
    userTryingToGet,
    "read:user:self",
    userTryingToGet,
  );

  return response.status(200).json(secureOutputValues);
}
