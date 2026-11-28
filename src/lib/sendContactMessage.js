import { API_URL } from "@/lib/api";

/** @typedef {import("@/types/api").components["schemas"]["ContactRequest"]} ContactRequest */

/**
 * Sends the contact form to the API, which emails the visitor and the site owner.
 * @param {ContactRequest} message
 */
export async function sendContactMessage(message) {
  const res = await fetch(`${API_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  });
  if (!res.ok) throw new Error(`Failed to send message: ${res.status}`);
}
