// Articles are Markdown files in src/content/articles/; the file name is the URL slug.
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

export const collections = { articles };
