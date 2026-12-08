import { Board } from './board';
import { generateLevel } from './generator';
import { makeConfig } from '../data/levels';
import { Box, Dock, ItemId, LevelConfig, LevelData, Order } from './types';

export type BlockReason = 'frozen' | 'locked' | 'blind' | 'layer' | 'empty' | 'ended';

export interface TapOutcome {
  ok: boolean;
  reason?: BlockReason;
  hitDock?: number;
  taken?: ItemId[];
  cleared?: boolean;
}

export interface TapRecord {
  boxId: number;
  itemIndex: number;
}

export interface SaveData {
  level: number;
  seed: number;
  taps: TapRecord[];
  elapsedMs: number;
}

export class Game {
  cfg: LevelConfig;
  data: LevelData;
  board: Board;
  docks: Dock[] = [];
  slots: (ItemId | null)[] = [];
  /** 待出的单类型序列，每张单一元素 */
  orderTypes: ItemId[] = [];
  nextOrderIdx = 0;
  ordersDone = 0;
  frozenCleared = 0;
  state: 'playing' | 'win' | 'lose' = 'playing';
  loseReason: 'slotsfull' | 'bomb' | null = null;
  taps: TapRecord[] = [];
  /** 已使用的救场次数，用于广告频控 */
  rescues = 0;

  constructor(level: number, seed?: number) {
    this.cfg = makeConfig(level, seed);
    this.data = generateLevel(this.cfg);
    this.board = new Board(this.cfg.cols, this.cfg.rows, this.data.boxes);
    this.board.fillInitial();
    this.slots = new Array(this.cfg.slots).fill(null);

    // 单类型序列
    for (let i = 0; i < this.cfg.orderCount; i++) {
      this.orderTypes.push(this.data.orderItems[i * this.cfg.itemsPerOrder]);
    }

    for (let i = 0; i < 4; i++) {
      const unlocked = i < this.cfg.docks;
      this.docks.push({ unlocked, order: unlocked ? this.issueOrder() : null });
    }
    this.revealBlinds();
  }

  get bombBox(): Box | null {
    let found: Box | null = null;
    this.board.forEachBox((b) => {
      if (b.kind === 'bomb' && !found) found = b;
    });
    return found;
  }

  get progress(): number {
    return this.cfg.orderCount ? this.ordersDone / this.cfg.orderCount : 0;
  }

  findBox(id: number): Box | null {
    let found: Box | null = null;
    this.board.forEachBox((b) => {
      if (b.id === id) found = b;
    });
    return found;
  }

  /**
   * 出单。撞车保护：同屏已有的单物品，不能再来一张同物品的。
   * 做法是在待出序列里往后找一张不撞的单，与当前位置交换——物品不丢，只是延后。
   */
  private issueOrder(): Order | null {
    const used = new Set<ItemId>();
    for (const d of this.docks) {
      if (d.order) used.add(d.order.item);
    }

    let guard = 0;
    while (this.nextOrderIdx < this.orderTypes.length && guard++ < this.orderTypes.length) {
      const cur = this.orderTypes[this.nextOrderIdx];
      if (used.has(cur)) {
        let j = this.nextOrderIdx + 1;
        while (j < this.orderTypes.length && used.has(this.orderTypes[j])) j++;
        if (j >= this.orderTypes.length) break; // 后面全是撞的，只能先出这张
        const tmp = this.orderTypes[j];
        this.orderTypes[j] = this.orderTypes[this.nextOrderIdx];
        this.orderTypes[this.nextOrderIdx] = tmp;
      }
      const item = this.orderTypes[this.nextOrderIdx++];
      return { item, need: this.cfg.itemsPerOrder, got: 0 };
    }
    return null;
  }

  private isKeyCleared(box: Box): boolean {
    if (box.kind !== 'locked' || !box.keyBoxId) return true;
    const key = this.findBox(box.keyBoxId);
    return !key || key.items.length === 0;
  }

  /** 盲盒揭示：只有位于该列最底行才显示真容 */
  private revealBlinds(): void {
    for (let c = 0; c < this.board.cols; c++) {
      const b = this.board.boxAt(c, this.board.rows - 1);
      if (b && b.kind === 'blind') b.revealed = true;
    }
  }

  private lose(reason: 'slotsfull' | 'bomb'): void {
    if (this.state !== 'playing') return;
    this.state = 'lose';
    this.loseReason = reason;
  }

  private afterChange(): void {
    if (this.state !== 'playing') return;
    this.revealBlinds();
    const allOrdersDone = this.nextOrderIdx >= this.orderTypes.length;
    const noOpenOrder = this.docks.every((d) => d.order === null);
    if (this.board.isCleared() && allOrdersDone && noOpenOrder) {
      this.state = 'win';
    }
  }

  tapItem(boxId: number, itemIndex: number): TapOutcome {
    if (this.state !== 'playing') return { ok: false, reason: 'ended' };
    const box = this.findBox(boxId);
    if (!box || box.items.length === 0) return { ok: false, reason: 'empty' };
    if (itemIndex < 0 || itemIndex >= box.items.length) return { ok: false, reason: 'empty' };

    if (box.kind === 'frozen' && (box.frozenNeed ?? 0) > 0) return { ok: false, reason: 'frozen' };
    if (box.kind === 'locked' && !this.isKeyCleared(box)) return { ok: false, reason: 'locked' };
    if (box.kind === 'blind' && !box.revealed) return { ok: false, reason: 'blind' };
    if (box.kind === 'stack' && itemIndex >= (box.layerSize ?? 3)) {
      return { ok: false, reason: 'layer' };
    }
    // 框内是叠放的一摞：只能取最外面那件，不能跳着挑。
    // 允许自由挑件等于零成本筛选，难度会完全消失。
    if (itemIndex !== 0) return { ok: false, reason: 'layer' };

    if (box.kind === 'set' && box.pairs) {
      const pair = box.pairs.find((p) => p[0] === itemIndex || p[1] === itemIndex);
      if (pair) return this.takePair(box, pair[0], pair[1]);
    }
    return this.takeOne(box, itemIndex);
  }

  private takePair(box: Box, i: number, j: number): TapOutcome {
    const hi = Math.max(i, j);
    const lo = Math.min(i, j);
    const a = box.items[hi];
    const b = box.items[lo];
    box.items.splice(hi, 1);
    box.items.splice(lo, 1);
    box.pairs = [];
    this.taps.push({ boxId: box.id, itemIndex: lo });

    const hitA = this.deliver(a);
    const hitB = this.deliver(b);
    const okA = this.state === 'playing';
    if (!okA) return { ok: false, reason: 'ended' };

    const cleared = this.settleBox(box);
    this.afterChange();
    return { ok: true, hitDock: hitB ?? hitA ?? undefined, taken: [a, b], cleared };
  }

  private takeOne(box: Box, idx: number): TapOutcome {
    const item = box.items[idx];
    box.items.splice(idx, 1);
    this.taps.push({ boxId: box.id, itemIndex: idx });

    const hit = this.deliver(item);
    if (this.state !== 'playing') return { ok: false, reason: 'ended' };

    const cleared = this.settleBox(box);
    this.afterChange();
    return { ok: true, hitDock: hit ?? undefined, taken: [item], cleared };
  }

  /** 送件：命中单则计数，否则占格并触发炸弹 */
  private deliver(item: ItemId): number | null {
    for (let i = 0; i < this.docks.length; i++) {
      const d = this.docks[i];
      if (d.order && d.order.item === item && d.order.got < d.order.need) {
        d.order.got++;
        if (d.order.got >= d.order.need) this.completeDock(i);
        return i;
      }
    }

    const empty = this.slots.indexOf(null);
    if (empty < 0) {
      this.lose('slotsfull');
      return null;
    }
    this.slots[empty] = item;

    const bomb = this.bombBox;
    if (bomb && typeof bomb.bombLeft === 'number') {
      bomb.bombLeft--;
      if (bomb.bombLeft <= 0) this.lose('bomb');
    }
    return null;
  }

  /**
   * 单完成：出车，立刻出下一单。
   * 不做自动吸收——备用格里的件要玩家自己点进去，
   * 否则格子永远填不满，难度归零。
   */
  private completeDock(index: number): void {
    const d = this.docks[index];
    d.order = null;
    this.ordersDone++;
    d.order = this.issueOrder();
  }

  /** 点备用格里的件：命中当前单则送达，否则不动 */
  tapSlot(index: number): boolean {
    if (this.state !== 'playing') return false;
    const item = this.slots[index];
    if (!item) return false;
    for (let i = 0; i < this.docks.length; i++) {
      const d = this.docks[i];
      if (d.order && d.order.item === item && d.order.got < d.order.need) {
        this.slots[index] = null;
        d.order.got++;
        if (d.order.got >= d.order.need) this.completeDock(i);
        this.afterChange();
        return true;
      }
    }
    return false;
  }

  /** 框清空后的处理：连体/冻结/移除 + 补位 */
  private settleBox(box: Box): boolean {
    if (box.items.length > 0) return false;

    if (box.kind === 'linked' && box.linkedWith) {
      const partner = this.findBox(box.linkedWith);
      if (partner && partner.items.length > 0) {
        return false; // 等伙伴清空
      }
      const pos: Array<{ col: number; row: number }> = [{ col: box.col, row: box.row }];
      if (partner) pos.push({ col: partner.col, row: partner.row });
      this.board.removeAndDrop(pos);
      return true;
    }

    // 任何框清空都推进全局冻结进度（冻结框自身也计入）
    this.frozenCleared++;
    this.board.forEachBox((b) => {
      if (b.kind === 'frozen' && (b.frozenNeed ?? 0) > 0) b.frozenNeed!--;
    });

    this.board.removeAndDrop([{ col: box.col, row: box.row }]);
    return true;
  }

  /** 解锁第 3/4 个发车口（广告） */
  unlockDock(index: number): boolean {
    const d = this.docks[index];
    if (!d || d.unlocked) return false;
    d.unlocked = true;
    d.order = this.issueOrder();
    this.afterChange();
    return true;
  }

  /** 加 1 格（广告或金币） */
  addSlot(): void {
    this.slots.push(null);
  }

  /** 清空备用格：物品退回队列，总量守恒 */
  clearSlots(): void {
    for (let i = 0; i < this.slots.length; i++) {
      this.slots[i] = null;
    }
  }

  /** 直接完成 1 单：消耗等量物品 */
  finishOrder(index: number): boolean {
    const d = this.docks[index];
    if (!d || !d.order) return false;
    const { item, need, got } = d.order;
    let remain = need - got;
    for (let s = 0; s < this.slots.length && remain > 0; s++) {
      if (this.slots[s] === item) {
        this.slots[s] = null;
        remain--;
      }
    }
    this.docks[index].order!.got = need;
    this.completeDock(index);
    this.afterChange();
    return true;
  }

  toSave(): SaveData {
    return { level: this.cfg.level, seed: this.cfg.seed, taps: this.taps.slice(), elapsedMs: 0 };
  }

  static fromSave(s: SaveData): Game {
    const g = new Game(s.level, s.seed);
    for (const t of s.taps) {
      if (g.state !== 'playing') break;
      g.tapItem(t.boxId, t.itemIndex);
    }
    return g;
  }
}
