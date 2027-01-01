import { Client, Pool } from "pg";
import { ServiceError } from "./errors.js";

function getClientConfig() {
  return {
    host: process.env.POSTGRES_HOST,
    port: process.env.POSTGRES_PORT,
    user: process.env.POSTGRES_USER,
    database: process.env.POSTGRES_DB,
    password: process.env.POSTGRES_PASSWORD,
    ssl: getSSLValues(),
  };
}

function getPool() {
  if (!globalThis.__superpistaPgPool) {
    globalThis.__superpistaPgPool = new Pool({
      ...getClientConfig(),
      max: 5,
      idleTimeoutMillis: 10000,
    });
  }
  return globalThis.__superpistaPgPool;
}

async function query(queryObject) {
  if (process.env.NODE_ENV === "production") {
    try {
      return await getPool().query(queryObject);
    } catch (error) {
      throw new ServiceError({
        message: "Erro na conexão com Banco ou na Query.",
        cause: error,
      });
    }
  }

  let client;
  try {
    client = await getNewClient();
    const result = await client.query(queryObject);
    return result;
  } catch (error) {
    const serviceErrorObject = new ServiceError({
      message: "Erro na conexão com Banco ou na Query.",
      cause: error,
    });
    throw serviceErrorObject;
  } finally {
    await client?.end();
  }
}

async function getNewClient() {
  const client = new Client(getClientConfig());

  await client.connect();
  return client;
}

// Todas as operações usam a mesma conexão: pedido/código e limite de aparelhos
// precisam ser confirmados juntos, inclusive quando chegam pedidos simultâneos.
async function transaction(work) {
  const usePool = process.env.NODE_ENV === "production";
  const client = usePool ? await getPool().connect() : await getNewClient();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserva o erro original se a conexão cair durante o rollback.
    }
    throw error;
  } finally {
    if (usePool) {
      client.release();
    } else {
      await client.end();
    }
  }
}

const database = {
  query,
  getNewClient,
  transaction,
};

export default database;

function getSSLValues() {
  if (process.env.POSTGRES_CA) {
    return {
      ca: process.env.POSTGRES_CA,
    };
  }

  return process.env.NODE_ENV === "production" ? true : false;
}
