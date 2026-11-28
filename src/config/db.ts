import { Pool, PoolClient } from "pg";
import { env } from "./env";
import { schemaSql } from "./schema";

export const pool = new Pool({ connectionString: env.DATABASE_URL });

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err.message);
});

/** Either the shared pool or a client that is part of a transaction. */
export type Queryable = Pool | PoolClient;

export async function initDb(): Promise<void> {
  await pool.query(schemaSql);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
