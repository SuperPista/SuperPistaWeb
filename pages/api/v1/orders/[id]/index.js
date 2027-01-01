import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import { ValidationError } from "infra/errors.js";
import auditLog from "models/auditLog.js";
import authorization from "models/authorization.js";
import order from "models/order.js";
import payment from "models/payment.js";

// O GET é lido por quem tem o link do pedido, sem conta (models/order.js,
// toPublic). O PATCH é exclusivo do painel administrativo.
export default createRouter()
  .get(getHandler)
  .patch(
    controller.injectAnonymousOrUser,
    controller.canRequest("update:order:all"),
    patchHandler,
  )
  .handler(controller.errorHandlers);

async function getHandler(request, response) {
  const foundOrder = await order.findOneById(request.query.id);
  const currentOrder = await payment.refresh(foundOrder);

  controller.setNoStoreHeaders(response);
  return response.status(200).json(order.toPublic(currentOrder));
}

async function patchHandler(request, response) {
  const userTryingToUpdate = request.context.user;
  const body = request.body;
  const ip = controller.getClientIp(request);

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError({
      message: "Informe os dados que deseja atualizar no pedido.",
      action: "Revise os dados enviados e tente novamente.",
    });
  }

  let updatedOrder;

  if ("status" in body) {
    const otherFields = Object.keys(body).filter((key) => key !== "status");

    if (otherFields.length > 0) {
      throw new ValidationError({
        message:
          "Altere a situação de pagamento separadamente dos dados de entrega e notas.",
        action:
          "Envie apenas `status` para cancelar/reembolsar ou atualize os dados operacionais em outra requisição.",
      });
    }

    const nextStatus =
      typeof body.status === "string" ? body.status.trim() : "";

    const statusUpdate = await order.updateStatusById(
      request.query.id,
      nextStatus,
    );
    updatedOrder = statusUpdate.order;

    await auditLog.record({
      action: `order.${updatedOrder.status}`,
      actorUserId: userTryingToUpdate.id,
      targetOrderId: updatedOrder.id,
      metadata: {
        order_code: updatedOrder.code,
        from_status: statusUpdate.previousStatus,
        to_status: updatedOrder.status,
      },
      ip,
    });
  } else {
    const detailsUpdate = await order.updateAdminDetailsById(
      request.query.id,
      body,
    );
    updatedOrder = detailsUpdate.order;

    if (detailsUpdate.changedFields.length > 0) {
      await auditLog.record({
        action: "order.updated",
        actorUserId: userTryingToUpdate.id,
        targetOrderId: updatedOrder.id,
        metadata: {
          order_code: updatedOrder.code,
          changed_fields: detailsUpdate.changedFields,
          from_fulfillment_status:
            detailsUpdate.previousOrder.fulfillment_status ||
            "awaiting_production",
          to_fulfillment_status:
            updatedOrder.fulfillment_status || "awaiting_production",
          tracking_code: updatedOrder.tracking_code ?? null,
        },
        ip,
      });
    }
  }

  const secureOutputValues = authorization.filterOutput(
    userTryingToUpdate,
    "update:order:all",
    updatedOrder,
  );

  controller.setNoStoreHeaders(response);
  return response.status(200).json(secureOutputValues);
}
