"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const game_1 = require("./core/game");
const renderer_1 = require("./render/renderer");
const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');
const info = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
const dpr = info.pixelRatio || 2;
const sw = info.screenWidth;
const sh = info.screenHeight;
canvas.width = Math.floor(sw * dpr);
canvas.height = Math.floor(sh * dpr);
const L = (0, renderer_1.makeLayout)(sw, sh);
const S = L.S;
ctx.scale(dpr * S, dpr * S);
let level = 1;
let game = new game_1.Game(level);
let overlay = 'none';
let startedAt = Date.now();
function restart(lv) {
    level = lv;
    game = new game_1.Game(lv);
    overlay = 'none';
    startedAt = Date.now();
}
function drawOverlay() {
    if (overlay === 'none')
        return;
    ctx.save();
    ctx.fillStyle = 'rgba(10,16,24,0.82)';
    ctx.fillRect(0, 0, L.W, L.H);
    const cw = 560;
    const ch = 420;
    const cx = (L.W - cw) / 2;
    const cy = (L.H - ch) / 2;
    ctx.fillStyle = renderer_1.C.panel;
    ctx.beginPath();
    const r = 24;
    ctx.moveTo(cx + r, cy);
    ctx.lineTo(cx + cw - r, cy);
    ctx.quadraticCurveTo(cx + cw, cy, cx + cw, cy + r);
    ctx.lineTo(cx + cw, cy + ch - r);
    ctx.quadraticCurveTo(cx + cw, cy + ch, cx + cw - r, cy + ch);
    ctx.lineTo(cx + r, cy + ch);
    ctx.quadraticCurveTo(cx, cy + ch, cx, cy + ch - r);
    ctx.lineTo(cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = 'center';
    if (overlay === 'win') {
        ctx.fillStyle = renderer_1.C.accent;
        ctx.font = '500 48px sans-serif';
        ctx.fillText('通关', L.W / 2, cy + 120);
        ctx.fillStyle = renderer_1.C.ink;
        ctx.font = '400 26px sans-serif';
        ctx.fillText('第 ' + level + ' 关完成', L.W / 2, cy + 180);
        ctx.fillStyle = renderer_1.C.inkDim;
        ctx.font = '400 24px sans-serif';
        ctx.fillText('下一关', L.W / 2, cy + 300);
    }
    else {
        ctx.fillStyle = renderer_1.C.danger;
        ctx.font = '500 48px sans-serif';
        ctx.fillText(game.loseReason === 'bomb' ? '炸弹爆了' : '格子塞满了', L.W / 2, cy + 120);
        ctx.fillStyle = renderer_1.C.ink;
        ctx.font = '400 26px sans-serif';
        ctx.fillText('已完成 ' + Math.round(game.progress * 100) + '%', L.W / 2, cy + 180);
        ctx.fillStyle = renderer_1.C.inkDim;
        ctx.font = '400 24px sans-serif';
        ctx.fillText('点击重来', L.W / 2, cy + 300);
    }
    ctx.restore();
}
function tick() {
    (0, renderer_1.draw)(ctx, game, L);
    drawOverlay();
    requestAnimationFrame(tick);
}
wx.onTouchStart((e) => {
    const t = e.touches && e.touches[0];
    if (!t)
        return;
    const px = t.clientX / S;
    const py = t.clientY / S;
    if (overlay !== 'none') {
        if (overlay === 'win')
            restart(level + 1);
        else {
            restart(level);
        }
        return;
    }
    const hit = (0, renderer_1.hitTest)(px, py, game, L);
    if (hit.type === 'box' && hit.itemIndex >= 0) {
        game.tapItem(hit.boxId, hit.itemIndex);
    }
    else if (hit.type === 'dock') {
        game.unlockDock(hit.index);
    }
    else if (hit.type === 'tool') {
        if (hit.index === 0)
            game.addSlot();
        else if (hit.index === 1)
            game.clearSlots();
        else if (hit.index === 2) {
            /* 重整：待接入 */
        }
        else if (hit.index === 3) {
            const idx = game.docks.findIndex((d) => d.unlocked && d.order);
            if (idx >= 0)
                game.finishOrder(idx);
        }
    }
    if (game.state === 'win')
        overlay = 'win';
    if (game.state === 'lose')
        overlay = 'lose';
});
wx.onShow(() => {
    // 切回前台 60 秒内保留，超时重置本关
    const away = wx.__awayAt || 0;
    if (away && Date.now() - away > 60000) {
        restart(level);
    }
    wx.__awayAt = 0;
});
wx.onHide(() => {
    wx.__awayAt = Date.now();
});
tick();
