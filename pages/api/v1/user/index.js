import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import { UnauthorizedError } from "infra/errors.js";
import authorization from "models/authorization.js";
import devAdmin from "models/devAdmin.js";
import session from "models/session";

export default createRouter()
  .use(injectUserOrDevAdmin)
  .get(controller.canRequest("read:session"), getHandler)
  .handler(controller.errorHandlers);

async function injectUserOrDevAdmin(request, response, next) {
  if (!devAdmin.isEnabled()) {
    return controller.injectAnonymousOrUser(request, response, next);
  }

  if (request.cookies?.session_id) {
    try {
      await controller.injectAnonymousOrUser(request, response, () => {});
      return next();
    } catch (error) {
      if (
        !(error instanceof UnauthorizedError) ||
        devAdmin.isManuallyLoggedOut(request)
      ) {
        throw error;
      }
    }
  }

  if (!devAdmin.isManuallyLoggedOut(request)) {
    const { user: adminUser, session: adminSession } =
      await devAdmin.createSession();

    request.context = {
      ...request.context,
      user: adminUser,
      session: adminSession,
    };

    return next();
  }

  return controller.injectAnonymousOrUser(request, response, next);
}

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
