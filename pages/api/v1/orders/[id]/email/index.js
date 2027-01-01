import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import { ValidationError } from "infra/errors.js";
import auditLog from "models/auditLog.js";
import authorization from "models/authorization.js";
import order from "models/order.js";
import orderEmail from "models/orderEmail.js";

const ALLOWED_EMAIL_TYPES = ["activation", "shipping"];

export default createRouter()
  .use(controller.injectAnonymousOrUser)
  .post(controller.canRequest("update:order:all"), postHandler)
  .handler(controller.errorHandlers);

async function postHandler(request, response) {
  const userTryingToSend = request.context.user;
  const type =
    typeof request.body?.type === "string" ? request.body.type.trim() : "";

  if (!ALLOWED_EMAIL_TYPES.includes(type)) {
    throw new ValidationError({
      message: "Informe qual e-mail deseja enviar.",
      action: 'Envie `type` como "activation" ou "shipping".',
    });
  }

  const ip = controller.getClientIp(request);

  if (type === "activation") {
    const sent = await orderEmail.resendActivationCodes(request.query.id);

    await auditLog.record({
      action: "order.activation_email_resent",
      actorUserId: userTryingToSend.id,
      targetOrderId: sent.id,
      metadata: {
        order_code: sent.code,
        customer_email: sent.customer_email,
        type: "activation",
      },
      ip,
    });
  } else {
    const sent = await orderEmail.sendShippingNotification(request.query.id);

    await auditLog.record({
      action: "order.shipping_email_sent",
      actorUserId: userTryingToSend.id,
      targetOrderId: sent.id,
      metadata: {
        order_code: sent.code,
        customer_email: sent.customer_email,
        tracking_code: sent.tracking_code ?? null,
        type: "shipping",
      },
      ip,
    });
  }

  const updatedOrder = await order.findOneById(request.query.id);
  const secureOutputValues = authorization.filterOutput(
    userTryingToSend,
    "update:order:all",
    updatedOrder,
  );

  controller.setNoStoreHeaders(response);
  return response.status(200).json(secureOutputValues);
}
