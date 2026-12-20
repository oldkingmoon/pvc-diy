import type { ThreeNS } from "../compat/threeCompat";
import { setTextureSRGB } from "../compat/threeCompat";

export type StudioRig = {
  envMap: import("three").Texture;
  backdrop: import("three").Mesh;
  shadowCatcher: import("three").Mesh;
  lights: import("three").Light[];
  key: import("three").DirectionalLight;
  dispose: () => void;
};

export function createStudioEnvironment(THREE: ThreeNS, renderer: import("three").WebGLRenderer): import("three").Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader?.();
  const envScene = buildEnvScene(THREE);
  const envMap = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  disposeObject(envScene);
  return envMap;
}

export function createStudioRig(THREE: ThreeNS, renderer: import("three").WebGLRenderer, scene: import("three").Scene): StudioRig {
  const envMap = createStudioEnvironment(THREE, renderer);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0xfff8f0, 0xd8d2c8, 0.42);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.15);
  key.position.set(-6.5, 8.5, 7.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0004;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 28;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 10;
  key.shadow.camera.bottom = -10;
  const rim = new THREE.DirectionalLight(0xffffff, 1.15);
  rim.position.set(7, 3, -5);
  const fill = new THREE.DirectionalLight(0xffe8d2, 0.38);
  fill.position.set(3, -1, 8);
  scene.add(hemi, key, rim, fill);

  const backdrop = createBackdrop(THREE);
  scene.add(backdrop);

  const shadowCatcher = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 28),
    new THREE.ShadowMaterial({ opacity: 0.16, transparent: true }),
  );
  shadowCatcher.position.set(0, 0, -0.6);
  shadowCatcher.receiveShadow = true;
  shadowCatcher.name = "shadow-catcher";
  scene.add(shadowCatcher);

  scene.background = new THREE.Color(0xf0efe9);

  return {
    envMap,
    backdrop,
    shadowCatcher,
    lights: [hemi, key, rim, fill],
    key,
    dispose: () => {
      envMap.dispose();
      backdrop.geometry.dispose();
      (backdrop.material as import("three").Material).dispose();
      shadowCatcher.geometry.dispose();
      (shadowCatcher.material as import("three").Material).dispose();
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
  add(0xffffff, 12, [0, 10, 0], [16, 0.22, 16]);
  add(0xfff7ee, 9, [-4, 6, 8], [2.4, 3.2, 0.18]);
  add(0xffffff, 8, [5, 5, 7], [1.8, 2.6, 0.18]);
  add(0x0d0f12, 1, [-7, 1, 3], [0.16, 9, 12]);
  add(0x15181e, 1, [7.2, 0.6, 2], [0.16, 9, 12]);
  add(0x101217, 1, [0, -8, 0], [18, 0.2, 18]);
  add(0x1a1d22, 1, [0, 1, -9], [16, 10, 0.2]);
  scene.background = new THREE.Color(0x14171c);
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
      const radial = Math.hypot(u - 0.5, v - 0.42);
      const light = 1 - radial * 0.22;
      const r = 240 * light;
      const g = 239 * light;
      const b = 233 * light;
      data[i] = clampByte(r);
      data[i + 1] = clampByte(g);
      data[i + 2] = clampByte(b);
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size);
  tex.needsUpdate = true;
  setTextureSRGB(THREE, tex);
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 48), mat);
  mesh.position.set(0, 0, -1.4);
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
