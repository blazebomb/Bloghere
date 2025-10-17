// db/client.ts
// Creates a Drizzle client backed by the node-postgres pool so we get transaction support.

import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required.");
}

type GlobalWithPool = typeof globalThis & {
  __drizzlePool?: Pool;
};

const globalWithPool = globalThis as GlobalWithPool;

const pool =
  globalWithPool.__drizzlePool ??
  new Pool({
    connectionString,
    ssl: connectionString.includes("localhost")
      ? undefined
      : { rejectUnauthorized: false },
  });

if (process.env.NODE_ENV !== "production") {
  globalWithPool.__drizzlePool = pool;
}

export const db = drizzle(pool, { schema });
