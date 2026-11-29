// Client for the C# API (backend/PortfolioApi).
// Types come from its OpenAPI spec: run `npm run api:types` after changing the API.
import type { components } from "@/types/api";

export type Project = components["schemas"]["ProjectDto"];
export type ProjectStatus = components["schemas"]["ProjectStatus"];
export type ContactRequest = components["schemas"]["ContactRequest"];

export const API_URL = (import.meta.env.PUBLIC_API_URL ?? "http://localhost:5080").replace(/\/$/, "");

/** All projects, ordered by index. Called at build time. */
export async function getProjects(): Promise<Project[]> {
  const res = await fetch(`${API_URL}/api/projects`);
  if (!res.ok) throw new Error(`Failed to fetch projects from ${API_URL}: ${res.status}`);
  return (await res.json()) as Project[];
}

/** Sends the contact form; the API emails the visitor and the site owner. Called in the browser. */
export async function sendContactMessage(message: ContactRequest): Promise<void> {
  const res = await fetch(`${API_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!res.ok) throw new Error(`Failed to send message: ${res.status}`);
}
