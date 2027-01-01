import user from "models/user.js";
import password from "models/password.js";
import { NotFoundError, UnauthorizedError } from "infra/errors.js";

let dummyHashPromise;

// Evita enumeração de e-mail por tempo mantendo custo de bcrypt equivalente.
function getDummyHash() {
  dummyHashPromise ??= password.hash("superpista-dummy-timing-guard");
  return dummyHashPromise;
}

async function getUser(providedEmail, providedPassword) {
  try {
    const storedUser = await findUserByEmail(providedEmail);
    await validatePassword(providedPassword, storedUser.password);

    return storedUser;
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw new UnauthorizedError({
        message: "Dados de autenticação não conferem.",
        action: "Verifique se os dados enviados estão corretos.",
      });
    }

    throw error;
  }

  async function findUserByEmail(providedEmail) {
    let storedUser;

    try {
      storedUser = await user.findOneByEmail(providedEmail);
    } catch (error) {
      if (error instanceof NotFoundError) {
        const candidate =
          typeof providedPassword === "string" ? providedPassword : "";
        await password.compare(candidate, await getDummyHash());
        throw new UnauthorizedError({
          message: "Email não confere.",
          action: "Verifique se este dado está correto.",
        });
      }

      throw error;
    }

    return storedUser;
  }

  async function validatePassword(providedPassword, storedPassword) {
    const candidate =
      typeof providedPassword === "string" ? providedPassword : "";
    const correctPasswordMatch = await password.compare(
      candidate,
      storedPassword,
    );

    if (!correctPasswordMatch) {
      throw new UnauthorizedError({
        message: "Senha não confere.",
        action: "Verifique se este dado está correto.",
      });
    }
  }
}

const authentication = {
  getUser,
};

export default authentication;
