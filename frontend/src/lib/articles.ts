import { getCollection, type CollectionEntry } from "astro:content";

export type Article = CollectionEntry<"articles">;

/** Published articles, newest first. Drafts are included only in dev. */
export async function getArticles(): Promise<Article[]> {
  const articles = await getCollection("articles", ({ data }) => import.meta.env.DEV || !data.draft);
  return articles.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** Rough reading time at ~220 words per minute. */
export function readingTime(markdown: string | undefined): string {
  const words = markdown?.trim().split(/\s+/).length ?? 0;
  return `${Math.max(1, Math.round(words / 220))} min read`;
}
