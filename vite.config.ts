import path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import { svelte } from "@sveltejs/vite-plugin-svelte"

const root = path.dirname(fileURLToPath(import.meta.url))
const pagesBase = "/orbit-rhythm/"

export default defineConfig({
  base: process.env.GITHUB_PAGES === "true" ? pagesBase : "/",
  plugins: [svelte()],
  resolve: {
    alias: {
      $lib: path.resolve(root, "src/lib"),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
})
