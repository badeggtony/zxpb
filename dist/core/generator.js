"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLevel = generateLevel;
const rng_1 = require("./rng");
const items_1 = require("../data/items");
/**
 * 生成器。三条硬约束：
 * 1) 总量守恒：所有框内物品数 === 配送单需求总数
 * 2) 有限可解：同框物品最多跨 W 张单，W 由 scramble 决定，避免无限占格
 * 3) 同屏单不撞车：单物品按类别轮换，轮换周期 >= 同时打开的发车口数
 */
const NORMAL_SHAPES = ['rect', 'rect', 'rect', 'square'];
const ODD_SHAPES = ['rect', 'square', 'circle', 'triangle', 'hex'];
let boxSeq = 0;
function makeBox(items, rng, odd) {
    const shapes = odd ? ODD_SHAPES : NORMAL_SHAPES;
    const box = {
        id: ++boxSeq,
        col: 0,
        row: 0,
        kind: 'normal',
        shape: rng.pick(shapes),
        items,
        jitterX: rng.range(-7, 7),
        jitterY: rng.range(-5, 5),
        dropT: 1,
    };
    return box;
}
/**
 * 温和档（W=2）：段 = 2 张单，装 2 个框，每框"2 件主单 + 1 件邻单"。
 * 点一个框至少能拿到 2 件命中件，装一单只产生 3 件中转垃圾，5 格扛得住。
 * 这是前中期的默认手感。
 */
function packPair(seq, perOrder, rng) {
    const out = [];
    const segItems = perOrder * 2;
    for (let i = 0; i < seq.length; i += segItems) {
        const seg = seq.slice(i, i + segItems);
        const a = seg.slice(0, perOrder);
        const b = seg.slice(perOrder);
        if (!a.length)
            break;
        const box0 = [];
        for (let k = 0; k < perOrder - 1 && a.length; k++)
            box0.push(a.shift());
        if (b.length)
            box0.push(b.shift());
        const box1 = [...a, ...b];
        out.push(...box0, ...box1);
        rng.shuffle(box1);
    }
    return out;
}
/**
 * 困难档（W>=3）：轮转分配，每框的件尽量来自不同单。
 * 点一个框大概率只命中 1 件，垃圾产生速度最快。
 */
function packRotate(seq, perOrder, W, rng) {
    const out = [];
    const segItems = W * perOrder;
    for (let i = 0; i < seq.length; i += segItems) {
        const seg = seq.slice(i, i + segItems);
        const orders = [];
        for (let k = 0; k < seg.length; k += perOrder)
            orders.push(seg.slice(k, k + perOrder));
        if (!orders.length)
            break;
        const m = orders.length;
        for (let b = 0; b < m; b++) {
            for (let t = 0; t < perOrder; t++) {
                let o = orders[(b + t) % m];
                let probe = 0;
                while (o.length === 0 && probe < m) {
                    probe++;
                    o = orders[(b + t + probe) % m];
                }
                if (o.length === 0)
                    continue;
                out.push(o.splice(rng.int(o.length), 1)[0]);
            }
        }
        for (const o of orders)
            while (o.length)
                out.push(o.pop());
    }
    return out;
}
function scatterByWindow(seq, perOrder, W, rng) {
    return W <= 2 ? packPair(seq, perOrder, rng) : packRotate(seq, perOrder, W, rng);
}
function pickDistinct(boxes, n, rng) {
    const pool = boxes.filter((b) => b.kind === 'normal');
    rng.shuffle(pool);
    return pool.slice(0, Math.min(n, pool.length));
}
function applyMechanism(boxes, cfg, rng) {
    const list = [];
    if (cfg.mechanism !== 'none')
        list.push(cfg.mechanism);
    for (const m of cfg.extraMechanisms) {
        if (!list.includes(m))
            list.push(m);
    }
    if (!list.length)
        return;
    for (const m of list) {
        switch (m) {
            case 'frozen': {
                for (const b of pickDistinct(boxes, rng.range(2, 3), rng)) {
                    b.kind = 'frozen';
                    // 固定为 2：非冻结框永远够清，否则会自锁
                    b.frozenNeed = 2;
                }
                break;
            }
            case 'blind': {
                for (const b of pickDistinct(boxes, rng.range(2, 3), rng)) {
                    b.kind = 'blind';
                    b.revealed = false;
                }
                break;
            }
            case 'bomb': {
                const [b] = pickDistinct(boxes, 1, rng);
                if (b) {
                    b.kind = 'bomb';
                    b.bombLeft = b.items.length + 5;
                }
                break;
            }
            case 'linked': {
                const two = pickDistinct(boxes, 2, rng);
                if (two.length === 2) {
                    two[0].kind = 'linked';
                    two[1].kind = 'linked';
                    two[0].linkedWith = two[1].id;
                    two[1].linkedWith = two[0].id;
                }
                break;
            }
            case 'locked': {
                const two = pickDistinct(boxes, 2, rng);
                if (two.length === 2) {
                    two[0].kind = 'key';
                    two[1].kind = 'locked';
                    two[1].keyBoxId = two[0].id;
                }
                break;
            }
            case 'stack': {
                // 3 个连续框合并成一沓：逻辑占 1 格，视觉渲染成 3 层高
                if (boxes.length < 3)
                    break;
                const i = rng.int(boxes.length - 2);
                const group = boxes.slice(i, i + 3);
                if (group.some((b) => b.kind !== 'normal'))
                    break;
                const merged = {
                    ...group[0],
                    id: ++boxSeq,
                    items: [...group[0].items, ...group[1].items, ...group[2].items],
                    kind: 'stack',
                    layerSize: 3,
                    stackLayers: 3,
                };
                boxes.splice(i, 3, merged);
                break;
            }
            case 'set': {
                const [b] = pickDistinct(boxes, 1, rng);
                if (b) {
                    b.kind = 'set';
                    b.pairs = [[0, 1]];
                }
                break;
            }
            default:
                break;
        }
    }
}
function generateLevel(cfg) {
    boxSeq = 0;
    const rng = new rng_1.Rng(cfg.seed);
    const kinds = (0, items_1.itemsOfKinds)(cfg.kinds);
    // 1) 单物品序列：按类别轮换，周期 >= 同时打开的发车口数
    const cycle = Math.max(cfg.docks, kinds.length);
    const orderItems = [];
    for (let i = 0; i < cfg.orderCount; i++) {
        const item = kinds[i % cycle < kinds.length ? i % cycle : i % kinds.length].id;
        for (let k = 0; k < cfg.itemsPerOrder; k++)
            orderItems.push(item);
    }
    // 2) 按窗口打散。W 最少 2：一框里必须混进"下一张单"的件，
    //    否则玩家只点命中的件就能零代价通关，难度归零。
    const W = Math.max(2, Math.min(4, Math.round(2 + cfg.scramble * 2)));
    const scattered = scatterByWindow(orderItems, cfg.itemsPerOrder, W, rng);
    // 3) 装箱，容量 = 每单件数，保证整除
    const boxes = [];
    const odd = !!cfg.oddShapes;
    for (let i = 0; i < scattered.length; i += cfg.itemsPerOrder) {
        const items = scattered.slice(i, i + cfg.itemsPerOrder);
        if (!items.length)
            break;
        boxes.push(makeBox(items, rng, odd));
    }
    // 4) 机制
    applyMechanism(boxes, cfg, rng);
    // 5) 断言守恒
    const total = boxes.reduce((s, b) => s + b.items.length, 0);
    if (total !== orderItems.length) {
        throw new Error(`总量不守恒: boxes=${total} orders=${orderItems.length}`);
    }
    return { config: cfg, boxes, orderItems, itemsPerOrder: cfg.itemsPerOrder };
}
