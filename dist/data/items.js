"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ITEMS = void 0;
exports.itemDef = itemDef;
exports.itemsOfKinds = itemsOfKinds;
/**
 * 8 类物品，按解锁顺序排列。
 * 每类只有 1 个可被订单选中的单品，避免"同类不同物"造成的订单歧义。
 */
exports.ITEMS = [
    { id: 'phone', name: '手机', cat: 0, color: '#3b82f6', glyph: 'phone' },
    { id: 'shampoo', name: '洗发水', cat: 1, color: '#14b8a6', glyph: 'bottle' },
    { id: 'milktea', name: '奶茶', cat: 2, color: '#f59e0b', glyph: 'cup' },
    { id: 'lipstick', name: '口红', cat: 3, color: '#ec4899', glyph: 'tube' },
    { id: 'shaver', name: '剃须刀', cat: 4, color: '#8b5cf6', glyph: 'blade' },
    { id: 'sneaker', name: '球鞋', cat: 5, color: '#22c55e', glyph: 'shoe' },
    { id: 'bibi', name: '奶瓶', cat: 6, color: '#f97316', glyph: 'bibi' },
    { id: 'dumbbell', name: '哑铃', cat: 7, color: '#ef4444', glyph: 'bell' },
];
const BY_ID = new Map();
for (const it of exports.ITEMS)
    BY_ID.set(it.id, it);
function itemDef(id) {
    const d = BY_ID.get(id);
    if (!d)
        throw new Error('unknown item: ' + id);
    return d;
}
/** 前 n 类物品 */
function itemsOfKinds(n) {
    return exports.ITEMS.slice(0, Math.max(2, Math.min(exports.ITEMS.length, n)));
}
