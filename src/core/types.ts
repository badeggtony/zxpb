// 纸箱瀑布 - 核心类型定义
// 逻辑层规整（列 x 行），渲染层打散（每框有随机偏移），
// 这样既保证补位算法简单，又不会看起来是死板网格。

export type ItemId = string;

/** 机制类型。normal 表示普通框 */
export type BoxKind =
  | 'normal'
  | 'frozen'   // 冻结：需全局清空 N 框后解冻
  | 'stack'    // 摞叠：整沓清空才消失，沓内不下落
  | 'blind'    // 盲盒：到该列最底行才揭示
  | 'locked'   // 上锁：需先清空钥匙框
  | 'key'      // 钥匙框：清空它解锁对应锁框
  | 'linked'   // 连体：两框全空才一起消失
  | 'set'      // 套装：框内有 1 组 2 件绑定
  | 'bomb';    // 炸弹：点错 -1，归零爆炸

export type BoxShape = 'rect' | 'circle' | 'triangle' | 'square' | 'hex';

export interface Box {
  id: number;
  col: number;
  row: number;
  kind: BoxKind;
  shape: BoxShape;
  items: ItemId[];

  /** 冻结：解冻还需全局清空多少框 */
  frozenNeed?: number;
  /** 上锁：对应钥匙框 id */
  keyBoxId?: number;
  /** 连体：配对框 id */
  linkedWith?: number;
  /** 套装：两两绑定的物品索引对 [i, j] */
  pairs?: Array<[number, number]>;
  /** 炸弹剩余计数 */
  bombLeft?: number;
  /** 盲盒是否已揭示 */
  revealed?: boolean;
  /** 摞沓 id，同沓的框共享 */
  stackId?: number;
  /** 摞沓：每层物品数。取件只能取最上一层 */
  layerSize?: number;
  /** 摞沓：总层数，用于渲染 */
  stackLayers?: number;

  /** 渲染用：相对格位的像素偏移 */
  jitterX: number;
  jitterY: number;
  /** 渲染用：落下动画进度 0..1（1 = 归位） */
  dropT: number;
}

export interface Order {
  item: ItemId;
  need: number;
  got: number;
}

export interface Dock {
  /** 未解锁的发车口为 null */
  order: Order | null;
  unlocked: boolean;
}

export type LevelDifficulty = 'easy' | 'light' | 'normal' | 'hard';

export interface LevelConfig {
  level: number;
  /** 本关配送单总数 */
  orderCount: number;
  /** 每单所需件数，默认 3 */
  itemsPerOrder: number;
  /** 物品种类数 3..8 */
  kinds: number;
  /** 初始备用格数 */
  slots: number;
  /** 初始发车口数 */
  docks: number;
  /** 本关启用的机制；'none' 表示纯普通框 */
  mechanism: BoxKind | 'none';
  /** 异形框（形状不规整）是否启用。11 关起为 true，之后常驻 */
  oddShapes: boolean;
  /** 困难关可叠 2-3 种机制 */
  extraMechanisms: BoxKind[];
  difficulty: LevelDifficulty;
  /** 列数、每列可见行数 */
  cols: number;
  rows: number;
  /** 打散度 0..1：越高，同一框内跨配送单越严重 */
  scramble: number;
  seed: number;
}

export interface LevelData {
  config: LevelConfig;
  /** 按补入顺序排列的框序列 */
  boxes: Box[];
  /** 按出单顺序排列的物品需求 */
  orderItems: ItemId[];
  /** 每单件数 */
  itemsPerOrder: number;
}

export interface GameResult {
  win: boolean;
  reason?: 'slotsfull' | 'bomb';
  ordersDone: number;
}
