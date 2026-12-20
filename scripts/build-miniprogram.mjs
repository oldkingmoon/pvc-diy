import * as esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mini = path.join(root, "miniprogram");
const lib = path.join(mini, "lib");
fs.mkdirSync(lib, { recursive: true });

await esbuild.build({
  entryPoints: [path.join(mini, "src/runtime.ts")],
  bundle: true,
  format: "cjs",
  platform: "browser",
  mainFields: ["module", "main"],
  outfile: path.join(lib, "runtime.js"),
  alias: {
    three: "three-platformize",
    "@pvc-diy/core": path.join(root, "packages/core/src/index.ts"),
  },
  external: [],
  logLevel: "info",
  banner: {
    js: "/* PVC DIY shared runtime: three-platformize + @pvc-diy/core */",
  },
});

console.log("miniprogram runtime bundled");
