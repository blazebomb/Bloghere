// trpc/provider.tsx
// Wraps parts of the React tree so tRPC + React Query work client-side.

"use client";

import { ReactNode, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { trpc } from "./client";

type Props = {
  children: ReactNode;
};

export function TRPCProvider({ children }: Props) {
  // QueryClient manages caching/retries; we memoize it per session.
  const [queryClient] = useState(() => new QueryClient());

  // tRPC client handles talking to our /api/trpc endpoint.
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: "/api/trpc",
        }),
      ],
    })
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </trpc.Provider>
  );
}
