import prettier from "eslint-config-prettier/flat";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "inline-type-imports" }],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "always"],
      "no-restricted-syntax": [
        "error",
        { selector: "ExportDefaultDeclaration", message: "Exporta con nombre." },
      ],
    },
  },
  {
    // Las herramientas exigen un export default en su archivo de configuración.
    files: ["*.config.{js,ts}"],
    rules: { "no-restricted-syntax": "off" },
  },
  {
    // Las reglas de negocio no conocen el navegador ni el motor 3D (ver docs/arquitectura.md).
    files: ["src/modules/*/domain/**", "src/modules/*/application/**", "src/shared/kernel/**"],
    ignores: ["**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["three", "three/*"], message: "Three.js es un detalle externo." }] },
      ],
      "no-restricted-globals": [
        "error",
        "window",
        "document",
        "navigator",
        "location",
        "fetch",
        "localStorage",
        "sessionStorage",
      ],
    },
  },
  prettier,
  globalIgnores(["dist/**", "coverage/**", "playwright-report/**", "test-results/**"]),
]);
