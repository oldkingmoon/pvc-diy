const runtime = require("../../lib/runtime");
const app = getApp();

Page({
  data: {
    snapshot: "",
    lines: [],
    quantity: 1,
    contact: "",
    address: "",
    totalText: "",
  },
  onShow() {
    this.refresh();
  },
  refresh() {
    const g = app.globalData;
    const price = runtime.computePrice(g.selection, g.quantity);
    this.setData({
      snapshot: g.snapshot,
      quantity: g.quantity,
      contact: g.contact,
      address: g.address,
      totalText: runtime.formatYuan(price.total),
      lines: price.lines.map((line) => ({ ...line, amountText: runtime.formatYuan(line.amount) })),
    });
  },
  minus() {
    app.globalData.quantity = Math.max(1, app.globalData.quantity - 1);
    this.refresh();
  },
  plus() {
    app.globalData.quantity += 1;
    this.refresh();
  },
  onContact(e) {
    app.globalData.contact = e.detail.value;
  },
  onAddress(e) {
    app.globalData.address = e.detail.value;
  },
  pay() {
    const artwork = app.globalData.artwork;
    if (artwork) {
      app.globalData.factory = runtime.buildFactoryPackage(artwork, app.globalData.selection, null);
    }
    wx.showToast({ title: "模拟支付成功", icon: "success" });
    setTimeout(() => wx.navigateTo({ url: "/pages/order/order" }), 400);
  },
});
