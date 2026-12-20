const runtime = require("../../lib/runtime");
const app = getApp();

Page({
  data: { step: 0, lines: [], totalText: "", factory: null, bomText: "" },
  onShow() {
    const g = app.globalData;
    const price = runtime.computePrice(g.selection, g.quantity);
    this.setData({
      step: 0,
      lines: price.lines.map((line) => ({ ...line, amountText: runtime.formatYuan(line.amount) })),
      totalText: runtime.formatYuan(price.total),
      factory: g.factory,
      bomText: g.factory ? JSON.stringify(g.factory.bom, null, 2) : "",
    });
    setTimeout(() => this.setData({ step: 1 }), 1200);
    setTimeout(() => this.setData({ step: 2 }), 2800);
  },
});
