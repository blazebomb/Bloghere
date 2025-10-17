// trpc/routers/categories.ts
// All the API actions for categories (list, add, edit, delete).

import { router, procedure } from "../trpc";
import { categories, postsToCategories } from "@/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Context } from "../context";

// Simple slug helper for categories (same idea as posts).
function slugify(raw: string) {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 120); // keep under DB limit so we can add suffixes later
}

// Reuse slugs until we find one nobody else uses.
// `excludeId` lets us keep the slug when editing the same category.
async function ensureUniqueSlug(base: string, ctx: Context, excludeId?: string) {
  let slug = base;
  let counter = 1;

  while (true) {
    const existing = await ctx.db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);

    if (existing.length === 0 || (excludeId && existing[0].id === excludeId)) {
      return slug;
    }

    const suffix = `-${counter++}`;
    slug = `${base}${suffix}`.slice(0, 140);
  }
}

// Zod schemas describe allowed inputs for create/update/delete actions.
const createCategoryInput = z.object({
  name: z.string().min(1).max(120),
  description: z.string().optional(),
});

const updateCategoryInput = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(120).optional(),
  description: z.string().optional(),
});

const deleteCategoryInput = z.object({
  id: z.string().uuid(),
});

// Everything below gets attached to `appRouter.categories`.
export const categoriesRouter = router({
  // GET /api/trpc/categories.list → all categories sorted by name.
  list: procedure.query(async ({ ctx }) => {
    return ctx.db.select().from(categories).orderBy(categories.name);
  }),

  // POST /api/trpc/categories.create → add a new category.
  create: procedure
    .input(createCategoryInput)
    .mutation(async ({ ctx, input }) => {
      const baseSlug = slugify(input.name);
      const slug = await ensureUniqueSlug(baseSlug, ctx);

      const [newCategory] = await ctx.db
        .insert(categories)
        .values({
          name: input.name,
          description: input.description,
          slug,
        })
        .returning();

      return newCategory;
    }),

  // PATCH /api/trpc/categories.update → change name/description.
  update: procedure
    .input(updateCategoryInput)
    .mutation(async ({ ctx, input }) => {
      // make sure the category exists before editing
      const [existing] = await ctx.db
        .select()
        .from(categories)
        .where(eq(categories.id, input.id))
        .limit(1);

      if (!existing) {
        throw new Error("Category not found");
      }

      const nextName = input.name ?? existing.name;
      const baseSlug = slugify(nextName);
      const slug = await ensureUniqueSlug(baseSlug, ctx, input.id);

      const [updated] = await ctx.db
        .update(categories)
        .set({
          name: nextName,
          description: input.description ?? existing.description ?? null,
          slug,
        })
        .where(eq(categories.id, input.id))
        .returning();

      return updated;
    }),

  // DELETE /api/trpc/categories.delete → remove a category and its links.
  delete: procedure
    .input(deleteCategoryInput)
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction(async (tx) => {
        // remove any post→category connections first so the delete succeeds
        await tx
          .delete(postsToCategories)
          .where(eq(postsToCategories.categoryId, input.id));

        // then delete the category itself
        const [deleted] = await tx
          .delete(categories)
          .where(eq(categories.id, input.id))
          .returning();

        return deleted;
      });
    }),
});
