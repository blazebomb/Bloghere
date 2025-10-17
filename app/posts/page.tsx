// app/posts/page.tsx
// Public posts listing page with hero styling.

"use client";

import { trpc } from "@/trpc/client";

export default function PostsPage() {
  const postsQuery = trpc.posts.list.useQuery();
  const posts = postsQuery.data ?? [];

  return (
    <main className="bg-slate-50">
      <section className="border-b border-slate-200 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-12 text-white sm:px-6">
          <p className="text-xs uppercase tracking-[0.3em] text-white/80">Insights</p>
          <h1 className="text-3xl font-bold sm:text-4xl">Latest Posts</h1>
          <p className="max-w-2xl text-sm text-white/80 sm:text-base">
            Explore newly published articles from every author. Drafts appear here too so you can preview upcoming work.
          </p>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
        {postsQuery.isLoading ? (
          <p className="text-sm text-slate-600">Loading posts...</p>
        ) : postsQuery.error ? (
          <p className="text-sm text-red-600">{postsQuery.error.message}</p>
        ) : posts.length === 0 ? (
          <div className="rounded border border-dashed border-slate-300 bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">No posts yet</h2>
            <p className="mt-2 text-sm text-slate-600">Once you publish content it will appear here for everyone to read.</p>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2">
            {posts.map((post) => (
              <li
                key={post.id}
                className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-xl font-semibold text-slate-900 group-hover:text-blue-600">
                    {post.title}
                  </h2>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      post.published ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {post.published ? "Published" : "Draft"}
                  </span>
                </div>

                <p className="mt-4 flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {post.content.slice(0, 220)}{post.content.length > 220 ? "..." : ""}
                </p>

                <div className="mt-6 flex flex-wrap gap-2 text-xs">
                  {post.categories.length > 0 ? (
                    post.categories.map((category) => (
                      <span
                        key={category.id}
                        className="rounded-full bg-blue-50 px-3 py-1 font-semibold text-blue-700"
                      >
                        {category.name}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-600">
                      No categories
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
