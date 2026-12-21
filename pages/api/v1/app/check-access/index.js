import { createRouter } from "next-connect";
import controller from "infra/controller.js";
import activationCode from "models/activationCode.js";

export default createRouter().get(getHandler).handler(controller.errorHandlers);

async function getHandler(request, response) {
  const rawDeviceId = request.query.device_id;
  const cleanDeviceId =
    typeof rawDeviceId === "string" && rawDeviceId.trim().length <= 256
      ? rawDeviceId.trim()
      : null;
  const boards = await activationCode.findActiveBoardsByDevice(cleanDeviceId);

  controller.setNoStoreHeaders(response);
  return response.status(200).json({
    success: true,
    device_id: cleanDeviceId || null,
    boards,
  });
}
