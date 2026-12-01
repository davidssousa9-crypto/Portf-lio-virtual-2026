import { defineConfig } from "vite";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

/* Only bundle pages that exist: the author may add or remove a page
   without breaking `npm run build` for everyone else. */
const PAGES = {
  main: "index.html",
  areas: "areas-de-conhecimento.html",
  linguagens: "areas/linguagens/index.html",
  natureza: "areas/natureza/index.html",
  matematica: "areas/matematica/index.html",
  humanas: "areas/humanas/index.html",
  senai: "areas/senai/index.html",
  curriculo: "curriculo.html",
  anexos: "anexos.html",
  ppe: "ppe.html"
};

const input = Object.fromEntries(
  Object.entries(PAGES)
    .filter(([, file]) => existsSync(resolve(process.cwd(), file)))
    .map(([name, file]) => [name, resolve(process.cwd(), file)])
);

export default defineConfig({
  appType: "mpa",
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    open: "/",
    hmr: true,
    watch: {
      ignored: ["**/node_modules/**", "**/.git/**", "**/test-results/**"]
    }
  },
  build: {
    target: "es2020",
    rollupOptions: { input }
  }
});
