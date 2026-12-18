// Bundles the API into a single CommonJS file that Vercel runs as a function.
// Output: <repo root>/api/index.js  (commit it; re-run after changing server code)
//
//   pnpm --filter @workspace/api-server run build:vercel
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";

const artifactDir = path.dirname(fileURLToPath(import.meta.url));
const outfile = path.resolve(artifactDir, "../../api/index.js");

await esbuild({
  entryPoints: [path.resolve(artifactDir, "src/vercel.ts")],
  platform: "node",
  target: "node20",
  bundle: true,
  format: "cjs",
  outfile,
  logLevel: "info",
  // Optional native driver that pg probes for; not installed, not needed.
  external: ["pg-native", "*.node"],
  // `export default app` becomes module.exports.default; Vercel wants the
  // handler itself, so expose it directly.
  footer: {
    js: "module.exports = module.exports.default || module.exports;",
  },
});
