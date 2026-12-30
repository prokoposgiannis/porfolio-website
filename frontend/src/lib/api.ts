import type { components } from "@/types/api";

export type Project = components["schemas"]["ProjectDto"];
export type ProjectStatus = components["schemas"]["ProjectStatus"];
export type Word = components["schemas"]["WordDto"];
export type WordPage = components["schemas"]["WordPage"];
export type WordOfTheDay = components["schemas"]["WordOfTheDayDto"];
export type ContactRequest = components["schemas"]["ContactRequest"];

export const API_URL = (import.meta.env.PUBLIC_API_URL ?? "http://localhost:5080").replace(/\/$/, "");

export async function getProjects(): Promise<Project[]> {
  const res = await fetch(`${API_URL}/api/projects`);
  if (!res.ok) throw new Error(`Failed to fetch projects from ${API_URL}: ${res.status}`);
  return (await res.json()) as Project[];
}

export async function getWordOfTheDay(): Promise<WordOfTheDay | null> {
  const res = await fetch(`${API_URL}/api/words/today`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to fetch the word of the day: ${res.status}`);
  return (await res.json()) as WordOfTheDay;
}

export async function getWords(page: number): Promise<WordPage> {
  const res = await fetch(`${API_URL}/api/words?page=${page}&pageSize=50`);
  if (!res.ok) throw new Error(`Failed to fetch words: ${res.status}`);
  return (await res.json()) as WordPage;
}

export async function sendContactMessage(message: ContactRequest): Promise<void> {
  const res = await fetch(`${API_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!res.ok) throw new Error(`Failed to send message: ${res.status}`);
}
