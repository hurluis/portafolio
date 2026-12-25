import { defineConfig } from "vitest/config";

// Las reglas y los adaptadores corren en Node puro; la presentación y el 3D los cubre Playwright.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    clearMocks: true,
    restoreMocks: true,
    unstubGlobals: true,
    include: ["src/**/*.test.ts", "build/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: [
        "src/modules/*/{domain,application}/**/*.ts",
        "src/modules/portfolio/infrastructure/**/*.ts",
        "src/shared/kernel/**/*.ts",
      ],
      exclude: ["**/*.test.ts", "**/ports.ts"],
      thresholds: { lines: 95, functions: 95, branches: 90, statements: 95 },
    },
  },
});
