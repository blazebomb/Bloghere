import {db } from "../db/client";

import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";

type CreateContextOptions = FetchCreateContextFnOptions

export async function createContext(_opts: CreateContextOptions) {
  void _opts; // request metadata not needed yet, but keeping the hook for later
  return { db };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
