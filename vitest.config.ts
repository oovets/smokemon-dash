import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.ts", "**/*.test.tsx"],
    exclude: ["e2e/**", "node_modules/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      // `server-only` throws at import time (it resolves to its client entry
      // under jsdom). The directive is a no-op at test time, so alias it to an
      // empty stub to allow unit-testing server modules.
      "server-only": path.resolve(__dirname, "test/stubs/server-only.ts"),
    },
  },
});
