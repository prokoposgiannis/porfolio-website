import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    /** Drafts are shown in `npm run dev` only, never in the built site. */
    draft: z.boolean().default(false),
  }),
});

const words = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/words" }),
  schema: z.object({
    word: z.string(),
    definition: z.string(),
    note: z.string().optional(),
    source: z.url().optional(),
    date: z.coerce.date(),
    image: z.string().optional(),
  }),
});

export const collections = { articles, words };
