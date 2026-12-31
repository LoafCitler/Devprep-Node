import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function virtualSandboxModule(virtualId, fileName, extract) {
  const resolvedId = "\0" + virtualId;
  const sourcePath = path.resolve(import.meta.dirname, fileName);
  return {
    name: `devprep-${virtualId.replace(/[^a-z0-9-]/gi, "-")}`,
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      this.addWatchFile(sourcePath);
      const code = fs.readFileSync(sourcePath, "utf8");
      const sandbox = { window: {} };
      vm.runInNewContext(code, sandbox, { timeout: 2000 });
      return extract(sandbox.window);
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    virtualSandboxModule("virtual:arena-problems", "arena-problems.js", (w) => {
      const problems = Array.isArray(w.ARENA_PROBLEMS) ? w.ARENA_PROBLEMS : [];
      return `export const ARENA_PROBLEMS = ${JSON.stringify(problems)};\nexport default ARENA_PROBLEMS;\n`;
    }),
    virtualSandboxModule("virtual:opportunities-data", "opportunities-data.js", (w) => {
      const hackathons = Array.isArray(w.OPP_HACKATHONS) ? w.OPP_HACKATHONS : [];
      const jobs = Array.isArray(w.OPP_JOBS) ? w.OPP_JOBS : [];
      return `export const OPP_HACKATHONS = ${JSON.stringify(hackathons)};\nexport const OPP_JOBS = ${JSON.stringify(jobs)};\n`;
    }),
  ],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor-react",
              test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: `http://localhost:${process.env.PORT || 4173}`,
        changeOrigin: true,
      },
    },
  },
});
