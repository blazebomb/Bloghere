// trpc/client.ts
// Creates the browser-side tRPC client and React Query helpers.

"use client";

import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "@/trpc/router";

// tRPC gives us a React hook factory for the whole router.
export const trpc = createTRPCReact<AppRouter>();
