// db/schema.ts
// This file defines your database structure (tables, columns, constraints)
// in TypeScript. Drizzle reads this to generate SQL migrations and to
// give you typed query primitives.

import {
  pgTable,        // define a Postgres table
  text, varchar,  // column types
  boolean, timestamp,
  primaryKey,     // composite PK helper
  uuid,
} from "drizzle-orm/pg-core";

import { relations } from "drizzle-orm";

// ---------------------
// POSTS
// ---------------------
export const posts = pgTable("posts", {
  // Using a UUID primary key with an auto-generated value.
  id: uuid("id").primaryKey().defaultRandom(),

  // varchar with a max length; .notNull() means the column cannot be NULL in DB.
  title: varchar("title", { length: 200 }).notNull(),

  // a URL-friendly version of the title; unique() enforces no duplicates.
  slug: varchar("slug", { length: 220 }).notNull().unique(),

  // full content (markdown or rich text serialized)
  content: text("content").notNull(),

  // simple publish flag with a default of false
  published: boolean("published").notNull().default(false),

  // timestamps with defaults (NOW())
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------
// CATEGORIES
// ---------------------
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 140 }).notNull().unique(),

  // No `.notNull()` -> this column is allowed to be NULL in DB.
  // That's what we informally call "optional" here.
  description: text("description"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------
// POSTS <-> CATEGORIES (Many-to-Many join table)
// ---------------------
// WHY this table? Because one post can have many categories,
// and one category can have many posts.
// Relational DBs represent that with a separate table that stores pairs of IDs.
// Each row means "this post belongs to that category".
export const postsToCategories = pgTable(
  "posts_to_categories",
  {
    postId: uuid("post_id").notNull(),     // FK to posts.id (you can add .references(() => posts.id) if you want hard FK)
    categoryId: uuid("category_id").notNull(), // FK to categories.id
  },
  (t) => ({
    // Composite Primary Key: together (postId, categoryId) must be unique.
    // This prevents assigning the same category to the same post twice.
    pk: primaryKey({ columns: [t.postId, t.categoryId] }),
  })
);

// ---------------------
// Optional relation helpers for nicer typed joins later.
// These DO NOT create tables; they just help Drizzle type inference when querying.
export const postsRelations = relations(posts, ({ many }) => ({
  postCategories: many(postsToCategories),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  postCategories: many(postsToCategories),
}));

export const postsToCategoriesRelations = relations(
  postsToCategories,
  ({ one }) => ({
    post: one(posts, {
      fields: [postsToCategories.postId],
      references: [posts.id],
    }),
    category: one(categories, {
      fields: [postsToCategories.categoryId],
      references: [categories.id],
    }),
  })
);
