import type { components } from "@/types/api";

export type Project = components["schemas"]["ProjectDto"];
export type ProjectStatus = components["schemas"]["ProjectStatus"];
export type ContactRequest = components["schemas"]["ContactRequest"];

export const API_URL = (import.meta.env.PUBLIC_API_URL ?? "http://localhost:5080").replace(/\/$/, "");

// CI builds against an API started inside the runner, while the browser talks to the public one.
const BUILD_API_URL = (import.meta.env.BUILD_API_URL ?? API_URL).replace(/\/$/, "");

export async function getProjects(): Promise<Project[]> {
  const res = await fetch(`${BUILD_API_URL}/api/projects`);
  if (!res.ok) throw new Error(`Failed to fetch projects from ${BUILD_API_URL}: ${res.status}`);
  return (await res.json()) as Project[];
}

export async function sendContactMessage(message: ContactRequest): Promise<void> {
  const res = await fetch(`${API_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!res.ok) throw new Error(`Failed to send message: ${res.status}`);
}
