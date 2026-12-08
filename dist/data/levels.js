"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderCountFor = orderCountFor;
exports.kindsFor = kindsFor;
exports.mechanismPool = mechanismPool;
exports.difficultyFor = difficultyFor;
exports.makeConfig = makeConfig;
const rng_1 = require("../core/rng");
/** 单数曲线。20 关整好 20 单，45 关后稳定 30 单。 */
function orderCountFor(level) {
    if (level <= 3)
        return 3;
    if (level <= 6)
        return 5;
    if (level <= 10)
        return 8;
    if (level <= 13)
        return 11;
    if (level <= 16)
        return 14;
    if (level <= 19)
        return 17;
    if (level <= 24)
        return 20;
    if (level <= 29)
        return 22;
    if (level <= 34)
        return 24;
    if (level <= 39)
        return 26;
    if (level <= 44)
        return 28;
    return 30;
}
/** 物品种类：6 关 4 类，21 关 5 类，41 关 6 类，61 关 7 类，81 关 8 类 */
function kindsFor(level) {
    if (level < 6)
        return 3;
    if (level < 21)
        return 4;
    if (level < 41)
        return 5;
    if (level < 61)
        return 6;
    if (level < 81)
        return 7;
    return 8;
}
/** 机制池：解锁后常驻，后续关卡从池中随机选 */
function mechanismPool(level) {
    const p = [];
    if (level >= 31)
        p.push('frozen');
    if (level >= 51)
        p.push('stack');
    if (level >= 71)
        p.push('blind');
    if (level >= 91)
        p.push('locked');
    if (level >= 101)
        p.push('linked');
    if (level >= 111)
        p.push('set');
    if (level >= 121)
        p.push('bomb');
    return p;
}
/** 每 10 关：3 保送（不相邻）+ 1 轻量 + 1~2 困难 + 其余常规 */
function difficultyFor(level) {
    if (level === 1)
        return 'easy';
    if (level <= 5)
        return 'normal';
    const block = Math.floor((level - 1) / 10);
    const idx = (level - 1) % 10;
    const rng = new rng_1.Rng(block * 104729 + 7);
    const pos = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    rng.shuffle(pos);
    const easy = [];
    for (const p of pos) {
        if (easy.length >= 3)
            break;
        if (easy.some((e) => Math.abs(e - p) === 1))
            continue;
        easy.push(p);
    }
    const light = [];
    for (const p of pos) {
        if (light.length >= 1)
            break;
        if (easy.includes(p))
            continue;
        if (easy.some((e) => Math.abs(e - p) === 1))
            continue;
        light.push(p);
    }
    // 前 10 关是教学期，不出困难关
    const hardCount = block === 0 ? 0 : block % 2 === 0 ? 1 : 2;
    const hard = [];
    for (const p of pos) {
        if (hard.length >= hardCount)
            break;
        if (easy.includes(p) || light.includes(p))
            continue;
        hard.push(p);
    }
    if (easy.includes(idx))
        return 'easy';
    if (light.includes(idx))
        return 'light';
    if (hard.includes(idx))
        return 'hard';
    return 'normal';
}
function makeConfig(level, seed) {
    var _a;
    const diff = difficultyFor(level);
    const pool = mechanismPool(level);
    const rng = new rng_1.Rng((seed !== null && seed !== void 0 ? seed : level) * 7919 + 13);
    const shuffled = rng.shuffle(pool.slice());
    const want = diff === 'hard' ? (level >= 81 ? 3 : 2) : 1;
    const picks = shuffled.slice(0, Math.min(want, shuffled.length));
    const base = Math.min(1, 0.05 + level * 0.007);
    const scramble = diff === 'easy'
        ? base * 0.4
        : diff === 'light'
            ? base * 0.7
            : diff === 'hard'
                ? Math.min(1, base * 1.3)
                : base;
    return {
        level,
        orderCount: orderCountFor(level),
        itemsPerOrder: 3,
        kinds: kindsFor(level),
        // 保送关直给 7 格、轻量关 6 格：等效于"零广告可通 / 一次广告可通"
        slots: diff === 'easy' ? 8 : diff === 'light' ? 6 : 5,
        docks: 2,
        mechanism: (_a = picks[0]) !== null && _a !== void 0 ? _a : 'none',
        extraMechanisms: picks.slice(1),
        difficulty: diff,
        cols: 6,
        rows: 4,
        scramble,
        seed: seed !== null && seed !== void 0 ? seed : level,
        oddShapes: level >= 11,
    };
}
