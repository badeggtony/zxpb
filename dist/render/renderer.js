"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.C = void 0;
exports.makeLayout = makeLayout;
exports.drawItem = drawItem;
exports.draw = draw;
exports.hitTest = hitTest;
const items_1 = require("../data/items");
exports.C = {
    bg: '#18222e',
    panel: '#243244',
    panel2: '#2e3f55',
    box: '#c9a578',
    boxDark: '#9a7749',
    boxEdge: '#7d5e36',
    ink: '#f2f5f8',
    inkDim: '#9aa9bb',
    accent: '#ffd23f',
    danger: '#e94b4b',
    ok: '#3fbf7f',
    slot: '#33465e',
    slotEdge: '#4a6585',
};
function makeLayout(sw, sh) {
    const S = sw / 750;
    const W = 750;
    const H = sh / S;
    const hudH = 250;
    const slotH = 120;
    const barH = 170;
    const boardY = hudH + 10;
    const boardH = H - hudH - slotH - barH - 30;
    return {
        W,
        H,
        S,
        hudH,
        boardY,
        boardH,
        cols: 6,
        rows: 4,
        cellW: W / 6,
        cellH: boardH / 4,
        slotY: boardY + boardH + 10,
        slotH,
        barY: boardY + boardH + slotH + 20,
        barH,
    };
}
const SHAPES = {};
function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
}
/** 8 类物品用 8 种形状 + 8 种颜色，双重区分 */
function drawGlyph(ctx, cat, cx, cy, r) {
    ctx.beginPath();
    switch (cat) {
        case 0:
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            break;
        case 1:
            ctx.rect(cx - r * 0.85, cy - r * 0.85, r * 1.7, r * 1.7);
            break;
        case 2:
            ctx.moveTo(cx, cy - r);
            ctx.lineTo(cx + r, cy + r * 0.8);
            ctx.lineTo(cx - r, cy + r * 0.8);
            ctx.closePath();
            break;
        case 3:
            ctx.moveTo(cx, cy - r);
            ctx.lineTo(cx + r, cy);
            ctx.lineTo(cx, cy + r);
            ctx.lineTo(cx - r, cy);
            ctx.closePath();
            break;
        case 4:
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI / 3) * i - Math.PI / 2;
                const px = cx + Math.cos(a) * r;
                const py = cy + Math.sin(a) * r;
                if (i === 0)
                    ctx.moveTo(px, py);
                else
                    ctx.lineTo(px, py);
            }
            ctx.closePath();
            break;
        case 5:
            for (let i = 0; i < 5; i++) {
                const a = (Math.PI * 2) / 5 * i - Math.PI / 2;
                const px = cx + Math.cos(a) * r;
                const py = cy + Math.sin(a) * r;
                if (i === 0)
                    ctx.moveTo(px, py);
                else
                    ctx.lineTo(px, py);
            }
            ctx.closePath();
            break;
        case 6:
            ctx.moveTo(cx - r, cy);
            ctx.lineTo(cx - r * 0.35, cy - r);
            ctx.lineTo(cx + r * 0.35, cy - r);
            ctx.lineTo(cx + r, cy);
            ctx.lineTo(cx + r * 0.35, cy + r);
            ctx.lineTo(cx - r * 0.35, cy + r);
            ctx.closePath();
            break;
        default:
            ctx.moveTo(cx - r, cy - r * 0.45);
            ctx.lineTo(cx + r, cy - r * 0.45);
            ctx.lineTo(cx + r, cy + r * 0.45);
            ctx.lineTo(cx - r, cy + r * 0.45);
            ctx.closePath();
            break;
    }
    ctx.fill();
}
function drawItem(ctx, id, cx, cy, size) {
    const d = (0, items_1.itemDef)(id);
    ctx.save();
    ctx.fillStyle = d.color;
    drawGlyph(ctx, d.cat, cx, cy, size * 0.5);
    ctx.restore();
}
function drawBoxShape(ctx, shape, x, y, w, h) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.beginPath();
    switch (shape) {
        case 'circle':
            ctx.arc(cx, cy, Math.min(w, h) / 2, 0, Math.PI * 2);
            break;
        case 'triangle':
            ctx.moveTo(cx, y + 4);
            ctx.lineTo(x + w - 4, y + h - 4);
            ctx.lineTo(x + 4, y + h - 4);
            ctx.closePath();
            break;
        case 'hex':
            for (let i = 0; i < 6; i++) {
                const a = (Math.PI / 3) * i - Math.PI / 2;
                const px = cx + Math.cos(a) * (w / 2 - 4);
                const py = cy + Math.sin(a) * (h / 2 - 4);
                if (i === 0)
                    ctx.moveTo(px, py);
                else
                    ctx.lineTo(px, py);
            }
            ctx.closePath();
            break;
        case 'square':
            ctx.rect(x + 6, y + 6, w - 12, h - 12);
            break;
        default:
            roundRect(ctx, x, y, w, h, 14);
            break;
    }
}
function kindTint(kind) {
    switch (kind) {
        case 'frozen':
            return '#9fd8ff';
        case 'bomb':
            return '#ff8a8a';
        case 'blind':
            return '#b9a8f0';
        case 'locked':
            return '#8c8c8c';
        case 'key':
            return '#ffd23f';
        case 'linked':
            return '#8ee6b8';
        case 'set':
            return '#ffc48a';
        case 'stack':
            return '#d8b98c';
        default:
            return exports.C.box;
    }
}
function draw(ctx, g, L) {
    ctx.fillStyle = exports.C.bg;
    ctx.fillRect(0, 0, L.W, L.H);
    drawHud(ctx, g, L);
    drawBoard(ctx, g, L);
    drawSlots(ctx, g, L);
    drawBar(ctx, g, L);
}
function drawHud(ctx, g, L) {
    // 顶部信息条
    ctx.fillStyle = exports.C.panel;
    ctx.fillRect(0, 0, L.W, 56);
    ctx.fillStyle = exports.C.ink;
    ctx.font = '500 26px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('第 ' + g.cfg.level + ' 关', 24, 38);
    ctx.textAlign = 'right';
    ctx.fillStyle = exports.C.inkDim;
    ctx.font = '400 22px sans-serif';
    ctx.fillText(g.ordersDone + ' / ' + g.cfg.orderCount + ' 单', L.W - 24, 37);
    // 进度条
    const pw = L.W - 48;
    ctx.fillStyle = exports.C.panel2;
    ctx.fillRect(24, 52, pw, 8);
    ctx.fillStyle = exports.C.accent;
    ctx.fillRect(24, 52, pw * g.progress, 8);
    // 4 个发车口
    const cardW = (L.W - 40 - 24) / 4;
    const cardH = 140;
    const y0 = 80;
    for (let i = 0; i < 4; i++) {
        const x = 20 + i * (cardW + 8);
        const d = g.docks[i];
        ctx.fillStyle = d.unlocked ? exports.C.panel : '#1d2836';
        roundRect(ctx, x, y0, cardW, cardH, 12);
        ctx.fill();
        if (!d.unlocked) {
            ctx.fillStyle = exports.C.inkDim;
            ctx.font = '400 20px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('待解锁', x + cardW / 2, y0 + cardH / 2);
            continue;
        }
        if (!d.order) {
            ctx.fillStyle = exports.C.inkDim;
            ctx.font = '400 20px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('出车中', x + cardW / 2, y0 + cardH / 2);
            continue;
        }
        drawItem(ctx, d.order.item, x + cardW / 2, y0 + 46, 46);
        ctx.fillStyle = exports.C.ink;
        ctx.font = '500 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.order.got + '/' + d.order.need, x + cardW / 2, y0 + 100);
    }
}
function drawBoard(ctx, g, L) {
    for (let c = 0; c < g.board.cols; c++) {
        for (let r = 0; r < g.board.rows; r++) {
            const b = g.board.boxAt(c, r);
            if (!b)
                continue;
            const w = L.cellW - 18;
            const h = L.cellH - 14;
            const x = c * L.cellW + 9 + b.jitterX;
            const y = L.boardY + r * L.cellH + 7 + b.jitterY;
            ctx.save();
            if (b.kind === 'frozen')
                ctx.globalAlpha = 0.75;
            ctx.fillStyle = kindTint(b.kind);
            ctx.strokeStyle = exports.C.boxEdge;
            ctx.lineWidth = 2;
            drawBoxShape(ctx, b.shape, x, y, w, h);
            ctx.fill();
            if (b.shape !== 'circle' && b.shape !== 'triangle')
                ctx.stroke();
            if (b.kind === 'blind' && !b.revealed) {
                ctx.fillStyle = '#6b5b8a';
                ctx.font = '500 34px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('?', x + w / 2, y + h / 2 + 12);
                ctx.restore();
                continue;
            }
            const n = b.items.length;
            if (n > 0) {
                const size = Math.min(30, (w - 20) / Math.max(n, 1) - 6);
                const gap = 6;
                const totalW = n * size + (n - 1) * gap;
                const sx = x + (w - totalW) / 2;
                const sy = y + h / 2;
                for (let i = 0; i < n; i++) {
                    drawItem(ctx, b.items[i], sx + i * (size + gap) + size / 2, sy, size);
                }
            }
            ctx.restore();
        }
    }
}
function drawSlots(ctx, g, L) {
    const n = Math.max(g.slots.length, 7);
    const gap = 10;
    const w = (L.W - 40 - gap * (n - 1)) / n;
    const h = 96;
    const y = L.slotY + 6;
    for (let i = 0; i < n; i++) {
        const x = 20 + i * (w + gap);
        const filled = i < g.slots.length ? g.slots[i] : null;
        const usable = i < g.slots.length;
        ctx.beginPath();
        roundRect(ctx, x, y, w, h, 12);
        ctx.fillStyle = usable ? exports.C.slot : '#16202b';
        ctx.fill();
        ctx.strokeStyle = usable ? exports.C.slotEdge : '#22303f';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (filled)
            drawItem(ctx, filled, x + w / 2, y + h / 2, Math.min(w, h) * 0.5);
    }
}
function drawBar(ctx, g, L) {
    const labels = ['加格', '清空', '重整', '完成单'];
    const n = 4;
    const gap = 12;
    const w = (L.W - 40 - gap * (n - 1)) / n;
    const h = 108;
    const y = L.barY;
    for (let i = 0; i < n; i++) {
        const x = 20 + i * (w + gap);
        ctx.beginPath();
        roundRect(ctx, x, y, w, h, 16);
        ctx.fillStyle = exports.C.panel2;
        ctx.fill();
        ctx.strokeStyle = '#3d5470';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = exports.C.accent;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + 34, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = exports.C.panel2;
        ctx.beginPath();
        ctx.moveTo(x + w / 2 - 5, y + 28);
        ctx.lineTo(x + w / 2 + 7, y + 34);
        ctx.lineTo(x + w / 2 - 5, y + 40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = exports.C.ink;
        ctx.font = '400 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], x + w / 2, y + 82);
    }
}
function hitTest(px, py, g, L) {
    // 发车口
    const cardW = (L.W - 40 - 24) / 4;
    const cardH = 140;
    const y0 = 80;
    for (let i = 0; i < 4; i++) {
        const x = 20 + i * (cardW + 8);
        if (px >= x && px <= x + cardW && py >= y0 && py <= y0 + cardH) {
            return { type: 'dock', index: i };
        }
    }
    // 框
    for (let c = 0; c < g.board.cols; c++) {
        for (let r = 0; r < g.board.rows; r++) {
            const b = g.board.boxAt(c, r);
            if (!b)
                continue;
            const w = L.cellW - 18;
            const h = L.cellH - 14;
            const x = c * L.cellW + 9;
            const y = L.boardY + r * L.cellH + 7;
            if (px >= x && px <= x + w && py >= y && py <= y + h) {
                // 横排物品，反算点击了第几个
                const n = b.items.length;
                if (n === 0)
                    return { type: 'box', boxId: b.id, itemIndex: -1 };
                const size = Math.min(30, (w - 20) / Math.max(n, 1) - 6);
                const gap = 6;
                const totalW = n * size + (n - 1) * gap;
                const sx = x + (w - totalW) / 2;
                let idx = 0;
                for (let i = 0; i < n; i++) {
                    const ix = sx + i * (size + gap) + size / 2;
                    if (Math.abs(px - ix) <= size / 2 + 2) {
                        idx = i;
                        break;
                    }
                }
                return { type: 'box', boxId: b.id, itemIndex: idx };
            }
        }
    }
    // 备用格
    const n = Math.max(g.slots.length, 7);
    const gap = 10;
    const sw = (L.W - 40 - gap * (n - 1)) / n;
    const sy = L.slotY + 6;
    for (let i = 0; i < n; i++) {
        const x = 20 + i * (sw + gap);
        if (px >= x && px <= x + sw && py >= sy && py <= sy + 96) {
            return { type: 'slot', index: i };
        }
    }
    // 道具
    const gap2 = 12;
    const tw = (L.W - 40 - gap2 * 3) / 4;
    for (let i = 0; i < 4; i++) {
        const x = 20 + i * (tw + gap2);
        if (px >= x && px <= x + tw && py >= L.barY && py <= L.barY + 108) {
            return { type: 'tool', index: i };
        }
    }
    return { type: 'none' };
}
