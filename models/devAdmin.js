import * as cookie from "cookie";
import database from "infra/database.js";
import {
  DEV_LOGGED_OUT_COOKIE,
  ensureDevAdminWithQuery,
  isDevAutoAdminEnabled,
} from "infra/devAdmin.js";
import session from "models/session.js";

async function createSession() {
  const { user } = await ensureDevAdminWithQuery((queryObject) =>
    database.query(queryObject),
  );
  const newSession = await session.create(user.id);
  return { user, session: newSession };
}

function appendSetCookie(response, serialized) {
  const current = response.getHeader("Set-Cookie");

  if (!current) {
    response.setHeader("Set-Cookie", serialized);
    return;
  }

  const list = Array.isArray(current) ? current : [current];
  response.setHeader("Set-Cookie", [...list, serialized]);
}

function setLoggedOutCookie(response) {
  appendSetCookie(
    response,
    cookie.serialize(DEV_LOGGED_OUT_COOKIE, "1", {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
    }),
  );
}

function clearLoggedOutCookie(response) {
  appendSetCookie(
    response,
    cookie.serialize(DEV_LOGGED_OUT_COOKIE, "", {
      path: "/",
      maxAge: -1,
      httpOnly: true,
      sameSite: "lax",
    }),
  );
}

function isManuallyLoggedOut(request) {
  return request.cookies?.[DEV_LOGGED_OUT_COOKIE] === "1";
}

const devAdmin = {
  isEnabled: isDevAutoAdminEnabled,
  createSession,
  setLoggedOutCookie,
  clearLoggedOutCookie,
  isManuallyLoggedOut,
};

export default devAdmin;
