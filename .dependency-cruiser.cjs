/**
 * Reglas de arquitectura (Clean Architecture por módulos). Se verifican con `npm run arch` y en CI.
 * Explicación de cada capa: docs/arquitectura.md.
 *
 * Capas, de adentro hacia afuera:
 *   shared/kernel → modules/<m>/domain → modules/<m>/application
 *     → modules/<m>/{infrastructure,presentation} → content → app
 * Las dependencias solo apuntan hacia adentro.
 */

const TEST_FILE = "\\.test\\.ts$";

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment: "Los ciclos impiden entender y probar los módulos por separado.",
      from: {},
      to: { circular: true },
    },
    {
      name: "kernel-is-pure",
      severity: "error",
      comment: "El núcleo compartido solo usa la librería estándar.",
      from: { path: "^src/shared/kernel/", pathNot: TEST_FILE },
      to: { pathNot: "^src/shared/kernel/" },
    },
    {
      name: "domain-depends-only-on-kernel",
      severity: "error",
      comment: "El dominio de un módulo solo conoce su propio dominio y el núcleo compartido.",
      from: { path: "^src/modules/([^/]+)/domain/", pathNot: TEST_FILE },
      to: { pathNot: ["^src/modules/$1/domain/", "^src/shared/kernel/"] },
    },
    {
      name: "application-depends-inward",
      severity: "error",
      comment: "Los casos de uso dependen del dominio y de sus puertos, nunca de implementaciones.",
      from: { path: "^src/modules/([^/]+)/application/", pathNot: TEST_FILE },
      to: { pathNot: ["^src/modules/$1/(domain|application)/", "^src/shared/kernel/"] },
    },
    {
      name: "tests-respect-layers",
      severity: "error",
      comment: "Las pruebas de dominio y casos de uso usan dobles, no adaptadores reales.",
      from: { path: "^src/modules/[^/]+/(domain|application)/.*\\.test\\.ts$" },
      to: { path: ["^src/modules/[^/]+/(infrastructure|presentation)/", "^src/(content|app)/"] },
    },
    {
      name: "infrastructure-not-to-outer-layers",
      severity: "error",
      comment: "Los adaptadores implementan puertos; no conocen la presentación ni la composición.",
      from: { path: "^src/modules/[^/]+/infrastructure/" },
      to: {
        path: ["^src/modules/[^/]+/presentation/", "^src/(content|app)/", "^src/shared/ui/"],
      },
    },
    {
      name: "presentation-not-to-infrastructure",
      severity: "error",
      comment: "La presentación recibe datos y casos de uso ya conectados; no crea adaptadores.",
      from: { path: "^src/modules/[^/]+/presentation/" },
      to: { path: ["^src/modules/[^/]+/infrastructure/", "^src/(content|app)/"] },
    },
    {
      name: "modules-are-independent",
      severity: "error",
      comment: "Un módulo no conoce a otro: los une la composición en src/app.",
      from: { path: "^src/modules/([^/]+)/" },
      to: { path: "^src/modules/", pathNot: "^src/modules/$1/" },
    },
    {
      name: "shared-does-not-know-features",
      severity: "error",
      comment: "Lo compartido no depende de módulos, contenido ni composición.",
      from: { path: "^src/shared/" },
      to: { path: "^src/(modules|content|app)/" },
    },
    {
      name: "content-is-data",
      severity: "error",
      comment: "El contenido solo conoce el núcleo y los tipos públicos de los módulos.",
      from: { path: "^src/content/", pathNot: TEST_FILE },
      to: { pathNot: ["^src/content/", "^src/shared/kernel/", "^src/modules/[^/]+/index\\.ts$"] },
    },
    {
      name: "content-uses-modules-only-for-types",
      severity: "error",
      comment: "De los módulos, el contenido solo toma tipos.",
      from: { path: "^src/content/", pathNot: TEST_FILE },
      to: { path: "^src/modules/", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "app-uses-public-api",
      severity: "error",
      comment: "La composición usa cada módulo por su index.ts.",
      from: { path: "^src/app/" },
      to: { path: "^src/modules/", pathNot: "^src/modules/[^/]+/index\\.ts$" },
    },
    {
      name: "three-stays-in-its-adapter",
      severity: "error",
      comment: "Three.js solo se usa dentro del adaptador del escenario.",
      from: { path: "^src/", pathNot: "^src/modules/stage/infrastructure/three/" },
      to: { path: "node_modules/(three|@types/three)/" },
    },
    {
      name: "no-test-code-in-production",
      severity: "error",
      comment: "El código de la página no importa pruebas ni librerías de pruebas.",
      from: { path: "^src/", pathNot: TEST_FILE },
      to: { path: [TEST_FILE, "node_modules/(vitest|@playwright)/"] },
    },
    {
      name: "not-to-dev-dependency",
      severity: "error",
      comment: "El código que se despliega no puede depender de devDependencies.",
      from: { path: "^src/", pathNot: TEST_FILE },
      to: { dependencyTypes: ["npm-dev"], pathNot: "node_modules/@types/" },
    },
    { name: "no-unresolvable", severity: "error", from: {}, to: { couldNotResolve: true } },
    {
      name: "no-orphans",
      severity: "warn",
      comment: "Archivo que nadie importa: probablemente código muerto.",
      from: { orphan: true, pathNot: [TEST_FILE, "\\.d\\.ts$", "^src/app/"] },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".js", ".mjs", ".cjs", ".json", ".css"],
    },
  },
};
