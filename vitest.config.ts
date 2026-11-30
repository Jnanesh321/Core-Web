import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  esbuild: {
    jsx: "automatic",
  },
  test: {
    environment: "node",
    globals: true,
    fileParallelism: false,
    env: {
      DATABASE_URL:
        process.env.DATABASE_URL ||
        "postgresql://postgres@localhost:5433/core_dev?schema=public",
      DIRECT_URL:
        process.env.DIRECT_URL ||
        "postgresql://postgres@localhost:5433/core_dev?schema=public",
      NEXTAUTH_SECRET:
        process.env.NEXTAUTH_SECRET ||
        "f39e8a7192bc58a184c7e6c927f8a32b",
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
