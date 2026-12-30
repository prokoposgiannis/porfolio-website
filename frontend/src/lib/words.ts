export function splitSenses(definition: string): string[] {
  return definition
    .split(/\s+(?=\[\d+\])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function formatWordDate(date: string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
