import { ItemId } from '../core/types';

export interface ItemDef {
  id: ItemId;
  name: string;
  /** 分类序号 0..7，解锁顺序即此顺序 */
  cat: number;
  /** 主色，取自设计系统的 8 个系列色位 */
  color: string;
  /** 简笔图形 key，占位美术用它画图形 */
  glyph: 'phone' | 'bottle' | 'cup' | 'tube' | 'blade' | 'shoe' | 'bibi' | 'bell';
}

/**
 * 8 类物品，按解锁顺序排列。
 * 每类只有 1 个可被订单选中的单品，避免"同类不同物"造成的订单歧义。
 */
export const ITEMS: ItemDef[] = [
  { id: 'phone',    name: '手机',   cat: 0, color: '#3b82f6', glyph: 'phone' },
  { id: 'shampoo',  name: '洗发水', cat: 1, color: '#14b8a6', glyph: 'bottle' },
  { id: 'milktea',  name: '奶茶',   cat: 2, color: '#f59e0b', glyph: 'cup' },
  { id: 'lipstick', name: '口红',   cat: 3, color: '#ec4899', glyph: 'tube' },
  { id: 'shaver',   name: '剃须刀', cat: 4, color: '#8b5cf6', glyph: 'blade' },
  { id: 'sneaker',  name: '球鞋',   cat: 5, color: '#22c55e', glyph: 'shoe' },
  { id: 'bibi',     name: '奶瓶',   cat: 6, color: '#f97316', glyph: 'bibi' },
  { id: 'dumbbell', name: '哑铃',   cat: 7, color: '#ef4444', glyph: 'bell' },
];

const BY_ID = new Map<ItemId, ItemDef>();
for (const it of ITEMS) BY_ID.set(it.id, it);

export function itemDef(id: ItemId): ItemDef {
  const d = BY_ID.get(id);
  if (!d) throw new Error('unknown item: ' + id);
  return d;
}

/** 前 n 类物品 */
export function itemsOfKinds(n: number): ItemDef[] {
  return ITEMS.slice(0, Math.max(2, Math.min(ITEMS.length, n)));
}
