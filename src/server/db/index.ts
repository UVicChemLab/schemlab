import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { env } from "~/env";
import * as schema from "./schema";

/**
 * Cache the database connection in development. This avoids creating a new connection on every HMR
 * update.
 */
const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

const conn = globalForDb.conn ?? postgres(env.DATABASE_URL, {
  // Neon compatibility: their pooler runs in transaction mode, which breaks
  // named prepared statements. Disabling them works everywhere (local
  // postgres included) at a negligible cost.
  prepare: false,
  // Serverless deploys spawn many instances — keep each instance's pool small.
  max: 5,
  idle_timeout: 20,
  connect_timeout: 10,
});
if (env.NODE_ENV !== "production") globalForDb.conn = conn;

export const db = drizzle(conn, { schema });
