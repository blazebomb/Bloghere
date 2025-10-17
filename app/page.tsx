// app/page.tsx
// Simple management page for posts and categories.

"use client";

import { FormEvent, useEffect, useState } from "react";
import { trpc } from "@/trpc/client";
import { useBlogStore } from "@/stores/blogStore";

type CategorySummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

type PostCategory = {
  id: string;
  name: string;
  slug: string;
};

type PostSummary = {
  id: string;
  title: string;
  slug: string;
  content: string;
  published: boolean;
  categories: PostCategory[];
};

export default function Home() {
  const utils = trpc.useUtils();
  const {
    selectedCategoryId,
    setSelectedCategoryId,
    editingPostId,
    setEditingPostId,
    isCategoryManagerOpen,
    setCategoryManagerOpen,
  } = useBlogStore();

  const categoriesQuery = trpc.categories.list.useQuery();
  const categories = categoriesQuery.data ?? [];

  const postsQuery = trpc.posts.list.useQuery(undefined, {
    enabled: !selectedCategoryId,
  });

  const filteredPostsQuery = trpc.posts.filterByCategory.useQuery(
    { categoryId: selectedCategoryId ?? "" },
    { enabled: Boolean(selectedCategoryId) }
  );

  const posts = (selectedCategoryId
    ? (filteredPostsQuery.data as PostSummary[] | undefined)
    : (postsQuery.data as PostSummary[] | undefined)) ?? [];

  const postsLoading = selectedCategoryId
    ? filteredPostsQuery.isLoading
    : postsQuery.isLoading;

  const postsError = selectedCategoryId
    ? filteredPostsQuery.error
    : postsQuery.error;

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [published, setPublished] = useState(true);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);

  const editingPost = posts.find((post) => post.id === editingPostId) ?? null;

  useEffect(() => {
    if (editingPost) {
      setTitle(editingPost.title);
      setContent(editingPost.content);
      setPublished(editingPost.published);
      setSelectedCategoryIds(editingPost.categories.map((category) => category.id));
    } else {
      setTitle("");
      setContent("");
      setPublished(true);
      setSelectedCategoryIds([]);
    }
  }, [editingPost]);

  const createPost = trpc.posts.create.useMutation({
    onSuccess: async () => {
      await utils.posts.invalidate();
    },
  });

  const updatePost = trpc.posts.update.useMutation({
    onSuccess: async (result) => {
      await utils.posts.invalidate();
      if (result) {
        setEditingPostId(result.id);
      }
    },
  });

  const deletePost = trpc.posts.delete.useMutation({
    onSuccess: async () => {
      await utils.posts.invalidate();
      setEditingPostId(null);
    },
  });

  async function handlePostSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();
    if (!trimmedTitle || !trimmedContent) {
      return;
    }

    const payload = {
      title: trimmedTitle,
      content: trimmedContent,
      published,
      categoryIds: selectedCategoryIds,
    };

    if (editingPost) {
      updatePost.mutate({ id: editingPost.id, ...payload });
    } else {
      createPost.mutate(payload);
    }
  }

  function toggleCategory(categoryId: string) {
    setSelectedCategoryIds((current) => {
      return current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId];
    });
  }

  function handleDelete(postId: string) {
    if (!window.confirm("Delete this post?")) {
      return;
    }
    deletePost.mutate({ id: postId });
  }

  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 bg-slate-50 p-6 sm:p-10">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Blog admin</h1>
          <p className="text-sm text-slate-700">Create, edit, and tag posts.</p>
        </div>

        <button
          type="button"
          className="rounded border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
          onClick={() => setCategoryManagerOpen(!isCategoryManagerOpen)}
        >
          {isCategoryManagerOpen ? "Hide category tools" : "Manage categories"}
        </button>
      </header>

      <section className="rounded border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          {editingPost ? "Edit post" : "Create a post"}
        </h2>

        <form onSubmit={handlePostSubmit} className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6">
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-800">Title</span>
            <input
              className="rounded border border-slate-300 bg-white p-2 text-slate-900"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="A short headline"
              required
            />
          </label>

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-800">Published?</span>
            <select
              className="rounded border border-slate-300 bg-white p-2 text-slate-900"
              value={published ? "yes" : "no"}
              onChange={(event) => setPublished(event.target.value === "yes")}
            >
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </label>

          <label className="sm:col-span-2 flex flex-col gap-2">
            <span className="text-sm font-medium text-slate-800">Content</span>
            <textarea
              className="min-h-[160px] rounded border border-slate-300 bg-white p-2 text-slate-900"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write your story here..."
              required
            />
          </label>

          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-slate-800">Categories</legend>

            {categoriesQuery.isLoading ? (
              <p className="mt-2 text-sm text-slate-700">Loading categories...</p>
            ) : categories.length === 0 ? (
              <p className="mt-2 text-sm text-slate-700">
                No categories yet. Use the manager to create one.
              </p>
            ) : (
              <div className="mt-2 flex flex-wrap gap-2">
                {categories.map((category) => {
                  const isChecked = selectedCategoryIds.includes(category.id);
                  return (
                    <label
                      key={category.id}
                      className={`flex items-center gap-2 rounded border px-3 py-1 text-sm transition-colors ${
                        isChecked
                          ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCategory(category.id)}
                      />
                      {category.name}
                    </label>
                  );
                })}
              </div>
            )}
          </fieldset>

          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button
              type="submit"
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
              disabled={createPost.isPending || updatePost.isPending}
            >
              {editingPost
                ? updatePost.isPending
                  ? "Saving..."
                  : "Save changes"
                : createPost.isPending
                ? "Publishing..."
                : "Publish post"}
            </button>

            {editingPost ? (
              <button
                type="button"
                className="rounded border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                onClick={() => setEditingPostId(null)}
                disabled={updatePost.isPending}
              >
                Cancel edit
              </button>
            ) : null}

            {(createPost.error || updatePost.error) && (
              <p className="text-sm text-red-600">
                {(createPost.error ?? updatePost.error)?.message}
              </p>
            )}
          </div>
        </form>
      </section>

      <section className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <div className="rounded border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Posts</h2>

            <div className="flex flex-wrap gap-2 text-sm">
              <button
                type="button"
                className={`rounded border px-2 py-1 text-sm font-medium transition-colors ${
                  selectedCategoryId === null
                    ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
                onClick={() => setSelectedCategoryId(null)}
              >
                All posts
              </button>

              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`rounded border px-2 py-1 text-sm font-medium transition-colors ${
                    selectedCategoryId === category.id
                      ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                  onClick={() =>
                    setSelectedCategoryId(
                      selectedCategoryId === category.id ? null : category.id
                    )
                  }
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          {postsLoading ? (
            <p className="mt-4 text-sm text-slate-700">Loading posts...</p>
          ) : postsError ? (
            <p className="mt-4 text-sm text-red-600">{postsError.message}</p>
          ) : posts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-700">
              No posts yet. Use the form above to create one.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {posts.map((post) => (
                <li key={post.id} className="rounded border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{post.title}</h3>
                      <p className="text-sm text-slate-700">
                        slug: {post.slug} - {post.published ? "published" : "draft"}
                      </p>
                    </div>

                    <div className="flex gap-2 text-sm">
                      <button
                        type="button"
                        className="rounded border border-slate-300 px-3 py-1 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        onClick={() => setEditingPostId(post.id)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="rounded border border-red-300 px-3 py-1 text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
                        onClick={() => handleDelete(post.id)}
                        disabled={deletePost.isPending}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm text-slate-800">{post.content}</p>

                  {post.categories.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      {post.categories.map((category) => (
                        <span
                          key={category.id}
                          className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"
                        >
                          {category.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-600">No categories linked yet.</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="rounded border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="text-lg font-semibold text-slate-900">Category tools</h2>
          <p className="text-sm text-slate-700">
            Add, rename, or remove categories. Slugs update automatically.
          </p>

          <CategoryManager
            categories={categories}
            isOpen={isCategoryManagerOpen}
            onClose={() => setCategoryManagerOpen(false)}
          />

          {categoriesQuery.error ? (
            <p className="mt-4 text-sm text-red-600">{categoriesQuery.error.message}</p>
          ) : null}
        </aside>
      </section>
    </main>
  );
}

type CategoryManagerProps = {
  categories: CategorySummary[];
  isOpen: boolean;
  onClose: () => void;
};

function CategoryManager({ categories, isOpen, onClose }: CategoryManagerProps) {
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const createCategory = trpc.categories.create.useMutation({
    onSuccess: async () => {
      setName("");
      setDescription("");
      await utils.categories.invalidate();
      await utils.posts.invalidate();
    },
  });

  const updateCategory = trpc.categories.update.useMutation({
    onSuccess: async () => {
      setEditingId(null);
      setName("");
      setDescription("");
      await utils.categories.invalidate();
      await utils.posts.invalidate();
    },
  });

  const deleteCategory = trpc.categories.delete.useMutation({
    onSuccess: async () => {
      await utils.categories.invalidate();
      await utils.posts.invalidate();
    },
  });

  useEffect(() => {
    if (!editingId) {
      return;
    }

    const match = categories.find((category) => category.id === editingId);
    if (match) {
      setName(match.name);
      setDescription(match.description ?? "");
    }
  }, [editingId, categories]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    if (!trimmedName) {
      return;
    }

    if (editingId) {
      updateCategory.mutate({
        id: editingId,
        name: trimmedName,
        description: trimmedDescription || undefined,
      });
      return;
    }

    createCategory.mutate({
      name: trimmedName,
      description: trimmedDescription || undefined,
    });
  }

  function handleDelete(categoryId: string) {
    if (!window.confirm("Delete this category?")) {
      return;
    }
    deleteCategory.mutate({ id: categoryId });
  }

  if (!isOpen) {
    return <p className="mt-4 text-sm text-gray-600">Use the button above to open category management.</p>;
  }

  return (
    <div className="mt-4 space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3 rounded border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900">
          {editingId ? "Edit category" : "Create category"}
        </h3>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-800">Name</span>
          <input
            className="rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Announcements"
            required
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-slate-800">Description</span>
          <textarea
            className="min-h-[80px] rounded border border-slate-300 bg-white p-2 text-sm text-slate-900"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Optional helper text..."
          />
        </label>

        <div className="flex flex-wrap gap-2 text-sm">
          <button
            type="submit"
            className="rounded bg-blue-600 px-3 py-1 text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            disabled={createCategory.isPending || updateCategory.isPending}
          >
            {editingId
              ? updateCategory.isPending
                ? "Saving..."
                : "Save changes"
              : createCategory.isPending
              ? "Creating..."
              : "Add category"}
          </button>

          {editingId ? (
            <button
              type="button"
              className="rounded border border-slate-300 px-3 py-1 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
              onClick={resetForm}
              disabled={updateCategory.isPending}
            >
              Cancel edit
            </button>
          ) : null}

          {(createCategory.error || updateCategory.error) && (
            <p className="text-sm text-red-600">
              {(createCategory.error ?? updateCategory.error)?.message}
            </p>
          )}
        </div>
      </form>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-900">Existing categories</h3>

        {categories.length === 0 ? (
          <p className="text-sm text-slate-700">No categories yet. Create one above to get started.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {categories.map((category) => (
              <li key={category.id} className="flex flex-col gap-2 rounded border border-gray-200 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900">{category.name}</p>
                    <p className="text-xs text-gray-500">slug: {category.slug}</p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="rounded border border-slate-300 px-3 py-1 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                      onClick={() => setEditingId(editingId === category.id ? null : category.id)}
                    >
                      {editingId === category.id ? "Cancel" : "Edit"}
                    </button>
                    <button
                      type="button"
                      className="rounded border border-red-300 px-3 py-1 text-red-600 transition-colors hover:bg-red-50 hover:text-red-700"
                      onClick={() => handleDelete(category.id)}
                      disabled={deleteCategory.isPending}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {category.description ? (
                  <p className="text-xs text-gray-600">{category.description}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>

      {deleteCategory.error ? (
        <p className="text-sm text-red-600">{deleteCategory.error.message}</p>
      ) : null}

      <button type="button" className="text-xs text-gray-500 underline" onClick={onClose}>
        Close category tools
      </button>
    </div>
  );
}
