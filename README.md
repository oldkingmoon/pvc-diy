# PVC 挂件 DIY

V1 of a transparent PVC charm DIY product: a WeChat mini-program plus a mobile web preview that share the same 3D geometry, PBR lighting, physics, catalog, cutout flow, and tactile UI.

The owner can open `web-preview` on an iPhone and immediately drag the hanging charm, swap clasps / lanyards / mini charms, and walk through checkout and factory order files.

## Repository layout

| Path | Role |
| --- | --- |
| `packages/core` | Shared PVC contour extrusion, `MeshPhysicalMaterial` lighting rig, multi-link physics, accessory catalog, cutout client, factory export |
| `web-preview` | Mobile-first Vite app using modern Three.js (`transmission` / `thickness` / `ior` / `clearcoat`) |
| `miniprogram` | WeChat mini-program V1 (`pages/diy`, `pages/checkout`, `pages/order`) wired to `three-platformize` and the shared core |

## Setup

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Web preview: [http://127.0.0.1:4173/](http://127.0.0.1:4173/)

On a phone, open the same host on your LAN, or use the deployed preview URL when one is published.

### WeChat mini-program

1. `npm run build -w miniprogram` to bundle `miniprogram/lib/runtime.js`
2. Open the `miniprogram/` folder in WeChat Developer Tools
3. Add `https://api.aibeesheet.com` to the mini-program **uploadFile** legal domain list  
   (`request` domain is not enough; cutout uses `wx.uploadFile`)

`project.config.json` uses `touristappid` for local preview. Replace it with the real AppID before submitting.

## Real-world scale

The scene uses **1 Three.js unit = 1 cm**.

- Main transparent PVC charm: about **5.0 cm** max dimension, **3.5 mm** thickness, **3.5 mm** clear margin
- Split key ring: about **3.0 cm** diameter
- Elongated coated carabiner: about **5.0 cm** tall
- Lobster clasp + split ring: about **6.0–6.5 cm**
- Braided lanyard loop: about **15–16 cm** below the clasp

Every strand hangs from the top clasp / main ring in parallel: main PVC charm, optional lanyard, and each selected mini charm.

## Board colors

The green `传图` tray has two pills: `传图/换图` and `板材颜色`.

1. 高透无色
2. 炫彩幻彩
3. 荧光黄
4. 海蓝色
5. 琥珀橙
6. 玫红色
7. 祖母绿
8. 黑茶色

Board color updates the PVC material, edge tint, backdrop shadow tint, checkout line `底板颜色：xxx`, and factory BOM.

## 3D PVC lighting

Web preview uses current Three.js with:

- `MeshPhysicalMaterial.transmission = 1`
- `thickness`, `ior ≈ 1.50`, low `roughness`
- `clearcoat = 1`, `clearcoatRoughness`
- studio PMREM environment plus key / rim / fill lights

The charm mesh is generated from any RGBA cutout:

1. Trace the outer alpha contour
2. Dilate and add a top hanging tab with a punch hole
3. `ExtrudeGeometry` with bevels
4. Front/back artwork planes over an opaque white-ink backing

`threejs-miniprogram` is not used. It is frozen on Three.js 0.108 and has no `transmission` / `thickness`.

## Interactive physics

The hanging assembly is a multi-strand Verlet system. The top clasp / main ring is the shared hub. The main PVC charm, braided lanyard or metal chain, and every mini charm hang from that hub side by side.

- Drag the charm or accessories to pull, tilt, and twist
- Release to swing back with gravity, inertia, and damping
- Changing clasp / lanyard or adding a mini charm injects a settle impulse
- Dragging empty backdrop orbits the camera, then eases back

## Accessory catalog

Defined in `packages/core/src/catalog.ts`.

- 扣件: 登山扣 钴蓝 / 酷黑 / 樱花粉 / 荧光绿 / 珊瑚红; 龙虾扣 电镀金色 / 电镀银色; 钥匙圈 银色圈 / 金色圈 / 黑色圈
- 挂绳: 编织绳 蓝白 / 绿黄 / 黑灰 / 粉白 缠绕结+布标; 金属链 银色短链 / 金色细链; 无 不配挂绳
- 挂件 (stackable, hung from the top clasp): 00 清空; 01 透明镂空花+铃铛 +¥8; 02 三文鱼寿司 +¥9; 03 透明小酒瓶 +¥8; 04 迷你咖啡杯 +¥8; 05 迷你网球拍 +¥9

Live price = ¥29.9 base charm + selected clasp + lanyard + every attached mini charm. Board color does not change price.

## Cutout API

Existing sticker backend:

`POST https://api.aibeesheet.com/img/cutout`  
`multipart/form-data`, field `file`, **always** `lite=1`, `mask_max=512` (or `1024`). No auth header.

Client rules:

1. Resize on device to long edge `<= 1024px` JPEG quality ~0.88 before upload
2. Never send raw 12MP photos
3. Composite the returned 1-bit `mask_png` locally with edge feathering
4. One in-flight cutout per user; repeated taps are ignored
5. `422` / `429` / `503` / timeout show Chinese feedback and fall back to a local cutout

Web preview cannot rely on CORS from `api.aibeesheet.com`, so Vite proxies `/api/cutout` → `https://api.aibeesheet.com/img/cutout`. If the proxy or upstream is unreachable, the same local fallback runs.

WeChat uses:

```js
wx.uploadFile({
  url: "https://api.aibeesheet.com/img/cutout",
  name: "file",
  formData: { lite: "1", mask_max: "512" },
})
```

Built-in demo artworks (dog / cat / bear) load on first paint so the 3D stage is never empty.

## three-platformize verification

Commands run in this repo:

```bash
npm install three-platformize@1.133.3
node scripts/verify-three-platformize.mjs
```

Honest results:

| Check | Result |
| --- | --- |
| `npm install three-platformize@1.133.3` | Succeeded. Latest published version is **1.133.3** (last published 2022-05-21) |
| Bundled Three revision | **`THREE.REVISION === "133"`** (`three@0.133.1` is baked into `three-platformize/build`) |
| `MeshPhysicalMaterial.transmission/thickness/ior/clearcoat` | Present on the bundled r133 build |
| `PMREMGenerator`, `ExtrudeGeometry` | Present |
| `SRGBColorSpace` | **Absent** on r133; core uses `sRGBEncoding` fallback |
| Install `three@0.187.0` beside `three-platformize` | Does **not** upgrade the mini-program renderer. `three-platformize` still reports revision 133 |
| Rebuild `three-platformize` against `three@0.187` | **Not viable** with the published package. Modern Three no longer ships `utils/build/rollup.config.js`, which the platformize upgrade notes expect |
| `threejs-miniprogram` | Not used |

Conclusion: the mini-program must use `three-platformize`'s bundled Three r133. That build does include transmission / thickness / ior / clearcoat, but it is older than the web preview's Three r187. Real-device WeChat transmission quality still needs Developer Tools + iPhone / Android verification.

Full log: `docs/three-platformize-verification.txt`

## Screens

1. **DIY 主页** — maximized 3D stage, empty top-right for the WeChat capsule, right-edge candy rail (`传图`/`换图`, `扣件`, `挂绳`, `挂件`), compact 2-level tray, live `¥XX 支付`
2. **结算支付** — snapshot, itemized lines, quantity, address, mock `立即微信支付`. No size or thickness selectors
3. **订单进度** — `已付款` → `工厂制作中` → `已发货`, plus factory package preview (300 dpi print PNG, contour, white-ink mask, BOM JSON)

## Verification status

Verified in this environment:

- `npm install`, typecheck, and production build of `web-preview` and `miniprogram`
- `three-platformize@1.133.3` install and API probe
- Headless Chrome screenshots of default PVC dog charm, stacked mini charms with live price, mid-drag swing, checkout, and order

Still needs WeChat Developer Tools and a real WeChat client:

- WebGL canvas + `WechatPlatform` on iOS / Android
- `wx.uploadFile` after the legal domain is configured
- r133 transmission pass on device GPUs
- Mock pay stub replaced with a real merchant backend
