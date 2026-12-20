import type { ThreeNS } from "../compat/threeCompat";
import { setTextureSRGB } from "../compat/threeCompat";

export type StudioRig = {
  envMap: import("three").Texture;
  backdrop: import("three").Mesh;
  lights: import("three").Light[];
  dispose: () => void;
};

export function createStudioRig(THREE: ThreeNS, renderer: import("three").WebGLRenderer, scene: import("three").Scene): StudioRig {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader?.();
  const envScene = buildEnvScene(THREE);
  const envMap = pmrem.fromScene(envScene, 0.035).texture;
  scene.environment = envMap;
  pmrem.dispose();
  disposeObject(envScene);

  const hemi = new THREE.HemisphereLight(0xfff6ea, 0xcfc6b8, 0.58);
  const key = new THREE.DirectionalLight(0xfff4e4, 1.85);
  key.position.set(8, 12, 14);
  const rim = new THREE.DirectionalLight(0xffffff, 2.35);
  rim.position.set(-10, 4, -8);
  const fill = new THREE.DirectionalLight(0xffe8d2, 0.42);
  fill.position.set(-4, -2, 10);
  const kick = new THREE.PointLight(0xffffff, 0.7, 40);
  kick.position.set(2, 8, 10);
  scene.add(hemi, key, rim, fill, kick);

  const backdrop = createBackdrop(THREE);
  scene.add(backdrop);

  return {
    envMap,
    backdrop,
    lights: [hemi, key, rim, fill, kick],
    dispose: () => {
      envMap.dispose();
      backdrop.geometry.dispose();
      (backdrop.material as import("three").Material).dispose();
    },
  };
}

function buildEnvScene(THREE: ThreeNS): import("three").Scene {
  const scene = new THREE.Scene();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const add = (color: number, intensity: number, pos: [number, number, number], scale: [number, number, number]) => {
    const mat = new THREE.MeshBasicMaterial({ color });
    mat.color.multiplyScalar(intensity);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    scene.add(mesh);
  };
  add(0xfff7ee, 9.5, [0, 10, 0], [18, 0.25, 18]);
  add(0xffffff, 7.2, [3.5, 6, 8], [3.2, 2.2, 0.2]);
  add(0xfff1dd, 4.4, [-8, 3, 2], [0.2, 10, 14]);
  add(0xf4f7ff, 3.6, [8, 2, -1], [0.2, 10, 14]);
  add(0x111318, 1, [-6.5, 1.2, 4], [0.18, 8, 10]);
  add(0x22262e, 1, [6.8, 0.4, 3], [0.18, 8, 10]);
  add(0x111318, 1, [0, -8, 0], [18, 0.2, 18]);
  add(0x22262e, 1, [0, 1, -9], [16, 10, 0.2]);
  scene.background = new THREE.Color(0x1a1d22);
  return scene;
}

function createBackdrop(THREE: ThreeNS): import("three").Mesh {
  const size = 1024;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const u = x / size;
      const v = y / size;
      let r = 245;
      let g = 243;
      let b = 238;
      const diag = u * 0.78 + v * 0.42;
      const band = Math.sin(diag * Math.PI * 11);
      if (band > 0.28) {
        r += 16;
        g += 13;
        b += 7;
      } else if (band < -0.22) {
        r -= 18;
        g -= 18;
        b -= 16;
      }
      const shadow = Math.exp(-((u - 0.52) ** 2) / 0.045 - ((v - 0.62) ** 2) / 0.08);
      r -= shadow * 28;
      g -= shadow * 26;
      b -= shadow * 22;
      const vignette = 1 - Math.hypot(u - 0.5, v - 0.48) * 0.18;
      data[i] = clampByte(r * vignette);
      data[i + 1] = clampByte(g * vignette);
      data[i + 2] = clampByte(b * vignette);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  setTextureSRGB(THREE, tex);
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(42, 56), mat);
  mesh.position.set(0, -1, -9.5);
  mesh.name = "studio-backdrop";
  return mesh;
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function disposeObject(root: import("three").Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as import("three").Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as import("three").Material | import("three").Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
    else mat?.dispose();
  });
}
