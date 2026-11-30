import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "edge-runtime",
    server: { deps: { inline: ["convex-test"] } },
    env: {
      // Convex Auth signs test tokens against this issuer. It only has to be a
      // well-formed URL; nothing is fetched during these tests.
      CONVEX_CLOUD_URL: "https://test-deployment.convex.cloud",
    },
  },
});
