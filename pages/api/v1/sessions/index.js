import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import authentication from "models/authentication.js";
import authorization from "models/authorization.js";
import devAdmin from "models/devAdmin.js";
import session from "models/session.js";
import auditLog from "models/auditLog.js";

import { ForbiddenError, UnauthorizedError } from "infra/errors.js";

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .post(controller.canRequest("create:session"), postHandler)
  .delete(deleteHandler)
  .handler(controller.errorHandlers);

async function postHandler(request, response) {
  const userInputValues = request.body || {};
  const ip = controller.getClientIp(request);

  let authenticatedUser;
  try {
    authenticatedUser = await authentication.getUser(
      userInputValues.email,
      userInputValues.password,
    );
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      await auditLog.record({ action: "session.failed", ip });
    }
    throw error;
  }

  if (!authorization.can(authenticatedUser, "create:session")) {
    await auditLog.record({
      action: "session.forbidden",
      actorUserId: authenticatedUser.id,
      ip,
    });

    // Só chega aqui quem acertou a senha, então dizer que falta ativar não
    // revela nada a quem não é dono da conta.
    if (authorization.can(authenticatedUser, "read:activation_token")) {
      throw new ForbiddenError({
        message: "Sua conta ainda não foi ativada.",
        action:
          "Abra o link de ativação que mandamos para o seu email. Se ele venceu, peça um novo em Esqueci minha senha.",
      });
    }

    throw new ForbiddenError({
      message: "Você não possui permissão para fazer login.",
      action: "Contate o suporte caso você acredite que isto seja um erro.",
    });
  }

  const [newSession] = await Promise.all([
    session.create(authenticatedUser.id),
    auditLog.record({
      action: "session.created",
      actorUserId: authenticatedUser.id,
      ip,
    }),
  ]);

  controller.setSessionCookie(newSession.token, response);
  if (devAdmin.isEnabled()) {
    devAdmin.clearLoggedOutCookie(response);
  }
  controller.setNoStoreHeaders(response);

  const secureOutputValues = authorization.filterOutput(
    authenticatedUser,
    "read:session",
    newSession,
  );

  return response.status(201).json(secureOutputValues);
}

async function deleteHandler(request, response) {
  const userTryingToDelete = request.context.user;
  const sessionObject = request.context.session;

  if (!sessionObject) {
    throw new UnauthorizedError({
      message: "Usuário não possui sessão ativa.",
      action: "Verifique se este usuário está logado e tente novamente.",
    });
  }
  const [expiredSession] = await Promise.all([
    session.expireById(sessionObject.id),
    auditLog.record({
      action: "session.deleted",
      actorUserId: userTryingToDelete.id,
      ip: controller.getClientIp(request),
    }),
  ]);
  controller.clearSessionCookie(response);
  if (devAdmin.isEnabled()) {
    devAdmin.setLoggedOutCookie(response);
  }
  controller.setNoStoreHeaders(response);

  const secureOutputValues = authorization.filterOutput(
    userTryingToDelete,
    "read:session",
    expiredSession,
  );

  return response.status(200).json(secureOutputValues);
}
