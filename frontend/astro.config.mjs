// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

// Static site: project data is fetched from the C# API at build time.
// React is used only for the interactive islands (projects carousel, contact form).
export default defineConfig({
  integrations: [react()],
});
