import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const report = [];

function log(line) {
  report.push(line);
  console.log(line);
}

const tpPkgPath = require.resolve("three-platformize/package.json", { paths: [root, path.join(root, "miniprogram")] });
const tpPkg = JSON.parse(fs.readFileSync(tpPkgPath, "utf8"));
log(`three-platformize version: ${tpPkg.version}`);
log(`three-platformize main: ${tpPkg.main}`);
log(`three-platformize module: ${tpPkg.module}`);
log(`published three-platformize lists three as a runtime dependency: ${Boolean(tpPkg.dependencies && tpPkg.dependencies.three)}`);
log(`published three-platformize bundles Three via its own build (devDependency historically three@0.133.1)`);

const THREE = await import(path.join(path.dirname(tpPkgPath), "build/three.module.js"));
log(`three-platformize THREE.REVISION: ${THREE.REVISION}`);
const mat = new THREE.MeshPhysicalMaterial({
  transmission: 1,
  thickness: 0.8,
  ior: 1.5,
  roughness: 0.06,
  clearcoat: 1,
  clearcoatRoughness: 0.08,
});
log(`r133 MeshPhysicalMaterial.transmission = ${mat.transmission}`);
log(`r133 MeshPhysicalMaterial.thickness = ${mat.thickness}`);
log(`r133 MeshPhysicalMaterial.ior = ${mat.ior}`);
log(`r133 MeshPhysicalMaterial.clearcoat = ${mat.clearcoat}`);
log(`r133 PMREMGenerator: ${typeof THREE.PMREMGenerator}`);
log(`r133 ExtrudeGeometry: ${typeof THREE.ExtrudeGeometry}`);
log(`r133 SRGBColorSpace present: ${typeof THREE.SRGBColorSpace !== "undefined"}`);
log(`r133 sRGBEncoding: ${THREE.sRGBEncoding}`);

let modernRevision = "not installed";
try {
  const modern = await import("three");
  modernRevision = modern.REVISION;
} catch (err) {
  modernRevision = String(err);
}
log(`workspace three REVISION (web-preview): ${modernRevision}`);
log("Installing three@latest beside three-platformize does not change three-platformize.REVISION; the published package ships a prebuilt Three r133 bundle.");

const threePkgCandidates = [
  path.join(root, "node_modules/three/package.json"),
  path.join(root, "web-preview/node_modules/three/package.json"),
];
for (const p of threePkgCandidates) {
  if (fs.existsSync(p)) {
    const pkg = JSON.parse(fs.readFileSync(p, "utf8"));
    log(`found three@${pkg.version} at ${path.relative(root, p)}`);
    log(`three@${pkg.version} has utils/build/rollup.config.js: ${fs.existsSync(path.join(path.dirname(p), "utils/build/rollup.config.js"))}`);
  }
}

log("Upgrade conclusion: three-platformize@1.133.3 requires its bundled Three r133.1. Rebuilding against three@0.187 is not supported by the published package layout (modern Three no longer ships the old rollup config the platformize docs expect). Mini-program therefore uses r133 transmission/thickness/ior/clearcoat; web-preview uses modern Three with the same material parameters.");

const out = path.join(root, "docs");
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "three-platformize-verification.txt"), report.join("\n") + "\n");
