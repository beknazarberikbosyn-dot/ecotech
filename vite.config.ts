import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { devApi } from "./dev-api";

// BASE_PATH is set by the GitHub Pages workflow (e.g. "/scotch/").
// Vercel and local dev serve from the root.
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [react(), devApi()],
});
