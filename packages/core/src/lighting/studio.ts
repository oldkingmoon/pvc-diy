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
  const envMap = pmrem.fromScene(envScene, 0.04).texture;
  scene.environment = envMap;
  pmrem.dispose();
  disposeObject(envScene);

  const hemi = new THREE.HemisphereLight(0xf7fbff, 0xd9cfc0, 0.72);
  const key = new THREE.DirectionalLight(0xffffff, 1.55);
  key.position.set(2.4, 3.6, 4.2);
  const rim = new THREE.DirectionalLight(0xd7ecff, 1.85);
  rim.position.set(-3.2, 1.4, -2.6);
  const fill = new THREE.DirectionalLight(0xfff1dd, 0.55);
  fill.position.set(-1.2, -0.4, 3.4);
  const kick = new THREE.PointLight(0xffffff, 0.55, 12);
  kick.position.set(0.4, 1.8, 2.2);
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
  add(0xffffff, 6.5, [0, 6, 0], [12, 0.2, 12]);
  add(0xf2f6ff, 3.2, [0, 0, 7], [12, 8, 0.2]);
  add(0xfff4e8, 2.4, [7, 1, 0], [0.2, 8, 12]);
  add(0xdcecff, 2.8, [-7, 1.5, 0], [0.2, 8, 12]);
  add(0xffffff, 4.2, [2.5, 3.5, 4], [1.4, 1.4, 0.2]);
  add(0xeaf3ff, 1.4, [0, -5, 0], [12, 0.2, 12]);
  scene.background = new THREE.Color(0xcfd6de);
  return scene;
}

function createBackdrop(THREE: ThreeNS): import("three").Mesh {
  const size = 512;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const gx = x / size;
      const gy = y / size;
      const vignette = 1 - Math.hypot(gx - 0.5, gy - 0.48) * 0.35;
      let r = 236 * vignette;
      let g = 240 * vignette;
      let b = 246 * vignette;
      const grid = x % 32 < 1 || y % 32 < 1;
      const dot = (x % 32 < 3 && y % 32 < 3) || ((x + 16) % 32 < 2 && (y + 16) % 32 < 2);
      if (grid) {
        r -= 18;
        g -= 16;
        b -= 12;
      }
      if (dot) {
        r -= 28;
        g -= 22;
        b -= 10;
      }
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 3.2);
  setTextureSRGB(THREE, tex);
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), mat);
  mesh.position.set(0, 0, -1.35);
  mesh.name = "studio-backdrop";
  return mesh;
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
