import { getCollection, type CollectionEntry } from "astro:content";

export type Word = CollectionEntry<"words">;

export async function getWords(): Promise<Word[]> {
  const words = await getCollection("words");
  return words.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export function splitSenses(definition: string): string[] {
  return definition
    .split(/\s+(?=\[\d+\])/)
    .map((s) => s.trim())
    .filter(Boolean);
}
