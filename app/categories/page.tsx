// app/categories/page.tsx
// Category overview page with prominent hero.

"use client";

import { useMemo } from "react";
import { trpc } from "@/trpc/client";

export default function CategoriesPage() {
  const categoriesQuery = trpc.categories.list.useQuery();
  const postsQuery = trpc.posts.list.useQuery();

  const categories = categoriesQuery.data ?? [];
  const posts = postsQuery.data;

  const postCounts = useMemo(() => {
    const source = posts ?? [];
    const tally: Record<string, number> = {};
    for (const post of source) {
      for (const category of post.categories) {
        tally[category.id] = (tally[category.id] ?? 0) + 1;
      }
    }
    return tally;
  }, [posts]);

  return (
    <main className="bg-slate-50">
      <section className="border-b border-slate-200 bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-500">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-12 text-white sm:px-6">
          <p className="text-xs uppercase tracking-[0.3em] text-white/80">Organization</p>
          <h1 className="text-3xl font-bold sm:text-4xl">Categories</h1>
          <p className="max-w-2xl text-sm text-white/80 sm:text-base">
            Keep track of how your content is organized. Each category shows a live count of how many posts reference it.
          </p>
        </div>
      </section>

      <section className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-10 sm:px-6">
        {(categoriesQuery.isLoading || postsQuery.isLoading) ? (
          <p className="text-sm text-slate-600">Loading categories...</p>
        ) : categoriesQuery.error ? (
          <p className="text-sm text-red-600">{categoriesQuery.error.message}</p>
        ) : postsQuery.error ? (
          <p className="text-sm text-red-600">{postsQuery.error.message}</p>
        ) : categories.length === 0 ? (
          <div className="rounded border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">No categories yet</h2>
            <p className="mt-2 text-sm text-slate-600">Create categories from the admin dashboard to see them here.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {categories.map((category) => (
              <li
                key={category.id}
                className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">{category.name}</h2>
                  {category.description ? (
                    <p className="text-sm text-slate-700">{category.description}</p>
                  ) : (
                    <p className="text-sm text-slate-500">No description provided.</p>
                  )}
                  <p className="text-xs uppercase tracking-wide text-slate-500">slug: {category.slug}</p>
                </div>

                <div className="flex items-center gap-2 text-sm">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 font-semibold text-indigo-700">
                    {postCounts[category.id] ?? 0} posts
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
