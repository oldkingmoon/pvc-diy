const runtime = require("../../lib/runtime");

const app = getApp();

Page({
  data: {
    tab: "",
    groupId: "",
    groups: [],
    cards: [],
    uploaded: false,
    charmCount: 0,
    priceText: "¥29.9",
    toast: "",
  },

  onReady() {
    this.engine = null;
    this.platform = null;
    this.busy = false;
    this.initCanvas();
    this.syncUi();
  },

  onUnload() {
    if (this.engine) this.engine.dispose();
    if (this.platform) this.platform.dispose();
    const THREE = runtime.THREE;
    if (THREE.PLATFORM) THREE.PLATFORM.dispose();
  },

  initCanvas() {
    const query = wx.createSelectorQuery();
    query
      .select("#webgl")
      .fields({ node: true, size: true })
      .exec((res) => {
        const canvas = res[0].node;
        const width = res[0].width;
        const height = res[0].height;
        const info = wx.getSystemInfoSync();
        const dpr = info.pixelRatio || 2;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        const THREE = runtime.THREE;
        const platform = new runtime.WechatPlatform(canvas, canvas.width, canvas.height);
        THREE.PLATFORM.set(platform);
        this.platform = platform;
        this.canvas = canvas;
        this.stageSize = { width, height };
        const engine = new runtime.CharmEngine({
          THREE,
          canvas,
          width,
          height,
          pixelRatio: dpr,
          OrbitControls: runtime.OrbitControls,
        });
        engine.setArtwork(runtime.createDemoArtwork("dog"));
        engine.setSelection(app.globalData.selection, false);
        engine.start();
        this.engine = engine;
      });
  },

  touchPoint(e) {
    const t = e.touches[0] || e.changedTouches[0];
    return { x: t.x, y: t.y };
  },

  onTouchStart(e) {
    if (!this.engine) return;
    const p = this.touchPoint(e);
    this.engine.handlePointer({ ...p, phase: "down" });
  },
  onTouchMove(e) {
    if (!this.engine) return;
    const p = this.touchPoint(e);
    this.engine.handlePointer({ ...p, phase: "move" });
  },
  onTouchEnd(e) {
    if (!this.engine) return;
    const p = this.touchPoint(e);
    this.engine.handlePointer({ ...p, phase: "up" });
  },

  onTab(e) {
    const tab = e.currentTarget.dataset.tab;
    const next = this.data.tab === tab ? "" : tab;
    this.setData({ tab: next });
    if (next === "upload") this.setData({ groupId: "photo" });
    else if (next) {
      const groups = runtime.groupsForTab(next);
      this.setData({ groupId: groups[0].id });
    }
    this.syncUi();
  },

  collapse() {
    this.setData({ tab: "" });
    this.syncUi();
  },

  onGroup(e) {
    this.setData({ groupId: e.currentTarget.dataset.id });
    this.syncUi();
  },

  onCard(e) {
    const id = e.currentTarget.dataset.id;
    const tab = this.data.tab;
    const sel = app.globalData.selection;
    if (tab === "upload") {
      if (this.data.groupId === "board") {
        sel.boardColorId = id;
        if (this.engine) this.engine.setBoardColor(id);
        this.syncUi();
        return;
      }
      if (id === "upload-photo") {
        this.onUpload();
        return;
      }
      if (id === "demo-dog" || id === "demo-cat" || id === "demo-bear") {
        const art = runtime.createDemoArtwork(id.replace("demo-", ""));
        app.globalData.artwork = art;
        app.globalData.uploaded = true;
        if (this.engine) this.engine.setArtwork(art);
        this.syncUi();
        return;
      }
    }
    const item = runtime.getItem(id);
    if (tab === "clasp") sel.claspId = id;
    if (tab === "lanyard") sel.lanyardId = id;
    if (tab === "charm") {
      if (item.miniKind === "clear") sel.charmIds = [];
      else if (sel.charmIds.indexOf(id) >= 0) sel.charmIds = sel.charmIds.filter((x) => x !== id);
      else sel.charmIds = sel.charmIds.concat([id]);
    }
    if (this.engine) this.engine.setSelection(sel, true);
    this.syncUi();
  },

  onUpload() {
    if (this.busy) {
      this.toast("正在抠图，请稍候");
      return;
    }
    wx.chooseMedia({
      count: 1,
      mediaType: ["image"],
      success: (res) => this.handleFile(res.tempFiles[0].tempFilePath),
    });
  },

  async handleFile(filePath) {
    this.busy = true;
    this.toast("正在压缩并抠图…");
    try {
      const resizedPath = await compressToJpeg(filePath);
      const api = await uploadCutout(resizedPath);
      const original = await readRgba(resizedPath);
      const mask = await dataUrlToRgba(api.mask_png);
      const cut = runtime.compositeMask(original, mask);
      app.globalData.artwork = cut;
      app.globalData.uploaded = true;
      if (this.engine) this.engine.setArtwork(cut);
      this.toast("抠图完成，已生成透明 PVC 挂件");
    } catch (err) {
      const status = err && err.status;
      let message = "网络或服务不可用，已改用本地简易抠图";
      if (status === 422) message = "没有识别到主体，已改用本地简易抠图";
      if (status === 429) message = "抠图请求太频繁，已改用本地简易抠图";
      if (status === 503) message = "抠图服务繁忙，已改用本地简易抠图";
      try {
        const original = await readRgba(filePath);
        const resized = runtime.resizeLongEdge(original, 1024);
        const cut = runtime.localFallbackCutout(resized);
        app.globalData.artwork = cut;
        app.globalData.uploaded = true;
        if (this.engine) this.engine.setArtwork(cut);
      } catch (e) {}
      this.toast(message);
    } finally {
      this.busy = false;
      this.syncUi();
    }
  },

  goCheckout() {
    if (this.engine) app.globalData.snapshot = this.engine.snapshot();
    app.globalData.artwork = this.engine ? this.engine.getArtwork() : app.globalData.artwork;
    wx.navigateTo({ url: "/pages/checkout/checkout" });
  },

  syncUi() {
    const sel = app.globalData.selection;
    const price = runtime.computePrice(sel, 1);
    const tab = this.data.tab;
    let groups = [];
    let cards = [];
    if (tab === "upload") {
      groups = [
        { id: "photo", label: app.globalData.uploaded ? "换图" : "传图" },
        { id: "board", label: "板材颜色" },
      ];
      if (this.data.groupId === "board") {
        cards = runtime.BOARD_COLORS.map((c) => ({
          id: c.id,
          code: c.code,
          name: c.name,
          swatch: c.swatch,
          selected: sel.boardColorId === c.id,
        }));
      } else {
        cards = [
          { id: "upload-photo", code: "+", name: "相册上传", swatch: "#3ecf8e", selected: false },
          { id: "demo-dog", code: "01", name: "示例小狗", swatch: "#e84040", selected: false },
          { id: "demo-cat", code: "02", name: "示例小猫", swatch: "#ffba5c", selected: false },
          { id: "demo-bear", code: "03", name: "示例小熊", swatch: "#d69658", selected: false },
        ];
      }
    } else if (tab) {
      groups = runtime.groupsForTab(tab);
      const group = groups.find((g) => g.id === this.data.groupId) || groups[0];
      cards = group.items.map((item) => ({
        ...item,
        selected:
          item.kind === "clasp"
            ? sel.claspId === item.id
            : item.kind === "lanyard"
              ? sel.lanyardId === item.id
              : item.miniKind === "clear"
                ? sel.charmIds.length === 0
                : sel.charmIds.indexOf(item.id) >= 0,
      }));
    }
    this.setData({
      groups,
      cards,
      uploaded: !!app.globalData.uploaded,
      charmCount: sel.charmIds.length,
      priceText: runtime.formatYuan(price.unit),
    });
  },

  toast(message) {
    this.setData({ toast: message });
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => this.setData({ toast: "" }), 2200);
  },
});

function compressToJpeg(filePath) {
  return new Promise((resolve, reject) => {
    wx.getImageInfo({
      src: filePath,
      success: (info) => {
        const long = Math.max(info.width, info.height);
        const scale = long > 1024 ? 1024 / long : 1;
        const width = Math.round(info.width * scale);
        const height = Math.round(info.height * scale);
        const canvas = wx.createOffscreenCanvas({ type: "2d", width, height });
        const ctx = canvas.getContext("2d");
        const img = canvas.createImage();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, width, height);
          wx.canvasToTempFilePath({
            canvas,
            fileType: "jpg",
            quality: 0.88,
            success: (r) => resolve(r.tempFilePath),
            fail: reject,
          });
        };
        img.onerror = reject;
        img.src = filePath;
      },
      fail: reject,
    });
  });
}

function uploadCutout(filePath) {
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: "https://api.aibeesheet.com/img/cutout",
      filePath,
      name: "file",
      formData: { lite: "1", mask_max: "512" },
      timeout: 25000,
      success: (res) => {
        if (res.statusCode !== 200) {
          const err = new Error("cutout " + res.statusCode);
          err.status = res.statusCode;
          reject(err);
          return;
        }
        try {
          resolve(JSON.parse(res.data));
        } catch (e) {
          reject(e);
        }
      },
      fail: reject,
    });
  });
}

function readRgba(filePath) {
  return new Promise((resolve, reject) => {
    wx.getImageInfo({
      src: filePath,
      success: (info) => {
        const canvas = wx.createOffscreenCanvas({ type: "2d", width: info.width, height: info.height });
        const ctx = canvas.getContext("2d");
        const img = canvas.createImage();
        img.onload = () => {
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, info.width, info.height);
          resolve({ width: info.width, height: info.height, data: data.data });
        };
        img.onerror = reject;
        img.src = filePath;
      },
      fail: reject,
    });
  });
}

function dataUrlToRgba(dataUrl) {
  const fs = wx.getFileSystemManager();
  const comma = dataUrl.indexOf(",");
  const base64 = (comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl).replace(/\s/g, "");
  const path = `${wx.env.USER_DATA_PATH}/mask.png`;
  fs.writeFileSync(path, base64, "base64");
  return readRgba(path);
}
