// trpc/routers/posts.ts
// tRPC procedures for managing posts and their category links.

import { router, procedure } from "../trpc";
import { posts, postsToCategories, categories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Context } from "../context";

type PostRow = typeof posts.$inferSelect;
type CategoryRow = typeof categories.$inferSelect;
type PostWithCategories = PostRow & { categories: CategoryRow[] };

function slugify(raw: string) {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 200);
}

async function ensureUniqueSlug(base: string, ctx: Context, excludeId?: string) {
  let slug = base;
  let counter = 1;

  while (true) {
    const potential = await ctx.db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, slug))
      .limit(1);

    const match = potential.at(0);
    if (!match || (excludeId && match.id === excludeId)) {
      return slug;
    }

    slug = `${base}-${counter}`.slice(0, 220);
    counter += 1;
  }
}

async function getPost(ctx: Context, postId: string) {
  const row = await ctx.db.query.posts.findFirst({
    where: (table, { eq }) => eq(table.id, postId),
    with: {
      postCategories: {
        columns: {},
        with: { category: true },
      },
    },
  });

  if (!row) {
    return null;
  }

  return {
    ...row,
    categories: row.postCategories.map((item) => item.category),
  } satisfies PostWithCategories;
}

async function getPosts(ctx: Context) {
  const rows = await ctx.db.query.posts.findMany({
    orderBy: (table, { desc }) => [desc(table.createdAt)],
    with: {
      postCategories: {
        columns: {},
        with: { category: true },
      },
    },
  });

  return rows.map((row) => ({
    ...row,
    categories: row.postCategories.map((item) => item.category),
  })) as PostWithCategories[];
}

async function getPostsByCategory(ctx: Context, categoryId: string) {
  const rows = await ctx.db.query.postsToCategories.findMany({
    where: (table, { eq }) => eq(table.categoryId, categoryId),
    with: {
      post: {
        with: {
          postCategories: {
            columns: {},
            with: { category: true },
          },
        },
      },
    },
  });

  const unique = new Map<string, PostWithCategories>();
  for (const entry of rows) {
    const post = entry.post;
    if (!post) {
      continue;
    }

    unique.set(post.id, {
      ...post,
      categories: post.postCategories.map((item) => item.category),
    });
  }

  return Array.from(unique.values()).sort((a, b) =>
    a.createdAt > b.createdAt ? -1 : 1
  );
}

const createPostInput = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  published: z.boolean().optional(),
  categoryIds: z.array(z.string().uuid()).optional(),
});

const updatePostInput = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1).optional(),
  published: z.boolean().optional(),
  categoryIds: z.array(z.string().uuid()).optional(),
});

const slugInput = z.object({ slug: z.string().min(1) });
const idInput = z.object({ id: z.string().uuid() });
const filterInput = z.object({ categoryId: z.string().uuid() });

export const postsRouter = router({
  list: procedure.query(async ({ ctx }) => {
    return getPosts(ctx);
  }),

  bySlug: procedure.input(slugInput).query(async ({ ctx, input }) => {
    const row = await ctx.db.query.posts.findFirst({
      where: (table, { eq }) => eq(table.slug, input.slug),
      with: {
        postCategories: {
          columns: {},
          with: { category: true },
        },
      },
    });

    if (!row) {
      throw new Error("Post not found");
    }

    return {
      ...row,
      categories: row.postCategories.map((item) => item.category),
    } satisfies PostWithCategories;
  }),

  create: procedure.input(createPostInput).mutation(async ({ ctx, input }) => {
    const baseSlug = slugify(input.title);
    const slug = await ensureUniqueSlug(baseSlug, ctx);

    const created = await ctx.db.transaction(async (tx) => {
      const [post] = await tx
        .insert(posts)
        .values({
          title: input.title,
          content: input.content,
          slug,
          published: input.published ?? false,
        })
        .returning();

      if (input.categoryIds?.length) {
        await tx.insert(postsToCategories).values(
          input.categoryIds.map((categoryId) => ({
            postId: post.id,
            categoryId,
          }))
        );
      }

      return post;
    });

    const fullPost = await getPost(ctx, created.id);
    if (!fullPost) {
      throw new Error("Failed to reload created post");
    }

    return fullPost;
  }),

  update: procedure.input(updatePostInput).mutation(async ({ ctx, input }) => {
    return ctx.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(posts)
        .where(eq(posts.id, input.id))
        .limit(1);

      if (!existing) {
        throw new Error("Post not found");
      }

      const nextTitle = input.title ?? existing.title;
      const baseSlug = slugify(nextTitle);
      const slug = await ensureUniqueSlug(baseSlug, ctx, input.id);

      await tx
        .update(posts)
        .set({
          title: nextTitle,
          content: input.content ?? existing.content,
          slug,
          published: input.published ?? existing.published,
          updatedAt: new Date(),
        })
        .where(eq(posts.id, input.id));

      if (input.categoryIds) {
        await tx
          .delete(postsToCategories)
          .where(eq(postsToCategories.postId, input.id));

        if (input.categoryIds.length) {
          await tx.insert(postsToCategories).values(
            input.categoryIds.map((categoryId) => ({
              postId: input.id,
              categoryId,
            }))
          );
        }
      }

      const refreshed = await getPost(ctx, input.id);
      if (!refreshed) {
        throw new Error("Failed to reload updated post");
      }

      return refreshed;
    });
  }),

  delete: procedure.input(idInput).mutation(async ({ ctx, input }) => {
    return ctx.db.transaction(async (tx) => {
      await tx
        .delete(postsToCategories)
        .where(eq(postsToCategories.postId, input.id));

      const [deleted] = await tx
        .delete(posts)
        .where(eq(posts.id, input.id))
        .returning();

      return deleted;
    });
  }),

  filterByCategory: procedure.input(filterInput).query(async ({ ctx, input }) => {
    return getPostsByCategory(ctx, input.categoryId);
  }),
});
