/**
 * Types are generated from the C# API's OpenAPI spec (npm run api:types).
 * @typedef {import("@/types/api").components["schemas"]["ProjectDto"]} Project
 */

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5080").replace(/\/$/, "");

/** @returns {Promise<Project[]>} */
export async function fetchProjects() {
  const res = await fetch(`${API_URL}/api/projects`);
  if (!res.ok) throw new Error(`Failed to fetch projects: ${res.status}`);
  return res.json(); // already sorted by index
}

/**
 * @param {string} slug
 * @returns {Promise<Project | null>}
 */
export async function fetchProject(slug) {
  const res = await fetch(`${API_URL}/api/projects/${encodeURIComponent(slug)}`);
  if (res.status === 404) {
    console.log("No matching project found");
    return null;
  }
  if (!res.ok) throw new Error(`Failed to fetch project: ${res.status}`);
  return res.json();
}
