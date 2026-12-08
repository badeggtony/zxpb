"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Game = void 0;
const board_1 = require("./board");
const generator_1 = require("./generator");
const levels_1 = require("../data/levels");
class Game {
    constructor(level, seed) {
        this.docks = [];
        this.slots = [];
        /** 待出的单类型序列，每张单一元素 */
        this.orderTypes = [];
        this.nextOrderIdx = 0;
        this.ordersDone = 0;
        this.frozenCleared = 0;
        this.state = 'playing';
        this.loseReason = null;
        this.taps = [];
        /** 已使用的救场次数，用于广告频控 */
        this.rescues = 0;
        this.cfg = (0, levels_1.makeConfig)(level, seed);
        this.data = (0, generator_1.generateLevel)(this.cfg);
        this.board = new board_1.Board(this.cfg.cols, this.cfg.rows, this.data.boxes);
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
    get bombBox() {
        let found = null;
        this.board.forEachBox((b) => {
            if (b.kind === 'bomb' && !found)
                found = b;
        });
        return found;
    }
    get progress() {
        return this.cfg.orderCount ? this.ordersDone / this.cfg.orderCount : 0;
    }
    findBox(id) {
        let found = null;
        this.board.forEachBox((b) => {
            if (b.id === id)
                found = b;
        });
        return found;
    }
    /**
     * 出单。撞车保护：同屏已有的单物品，不能再来一张同物品的。
     * 做法是在待出序列里往后找一张不撞的单，与当前位置交换——物品不丢，只是延后。
     */
    issueOrder() {
        const used = new Set();
        for (const d of this.docks) {
            if (d.order)
                used.add(d.order.item);
        }
        let guard = 0;
        while (this.nextOrderIdx < this.orderTypes.length && guard++ < this.orderTypes.length) {
            const cur = this.orderTypes[this.nextOrderIdx];
            if (used.has(cur)) {
                let j = this.nextOrderIdx + 1;
                while (j < this.orderTypes.length && used.has(this.orderTypes[j]))
                    j++;
                if (j >= this.orderTypes.length)
                    break; // 后面全是撞的，只能先出这张
                const tmp = this.orderTypes[j];
                this.orderTypes[j] = this.orderTypes[this.nextOrderIdx];
                this.orderTypes[this.nextOrderIdx] = tmp;
            }
            const item = this.orderTypes[this.nextOrderIdx++];
            return { item, need: this.cfg.itemsPerOrder, got: 0 };
        }
        return null;
    }
    isKeyCleared(box) {
        if (box.kind !== 'locked' || !box.keyBoxId)
            return true;
        const key = this.findBox(box.keyBoxId);
        return !key || key.items.length === 0;
    }
    /** 盲盒揭示：只有位于该列最底行才显示真容 */
    revealBlinds() {
        for (let c = 0; c < this.board.cols; c++) {
            const b = this.board.boxAt(c, this.board.rows - 1);
            if (b && b.kind === 'blind')
                b.revealed = true;
        }
    }
    lose(reason) {
        if (this.state !== 'playing')
            return;
        this.state = 'lose';
        this.loseReason = reason;
    }
    afterChange() {
        if (this.state !== 'playing')
            return;
        this.revealBlinds();
        const allOrdersDone = this.nextOrderIdx >= this.orderTypes.length;
        const noOpenOrder = this.docks.every((d) => d.order === null);
        if (this.board.isCleared() && allOrdersDone && noOpenOrder) {
            this.state = 'win';
        }
    }
    tapItem(boxId, itemIndex) {
        var _a, _b;
        if (this.state !== 'playing')
            return { ok: false, reason: 'ended' };
        const box = this.findBox(boxId);
        if (!box || box.items.length === 0)
            return { ok: false, reason: 'empty' };
        if (itemIndex < 0 || itemIndex >= box.items.length)
            return { ok: false, reason: 'empty' };
        if (box.kind === 'frozen' && ((_a = box.frozenNeed) !== null && _a !== void 0 ? _a : 0) > 0)
            return { ok: false, reason: 'frozen' };
        if (box.kind === 'locked' && !this.isKeyCleared(box))
            return { ok: false, reason: 'locked' };
        if (box.kind === 'blind' && !box.revealed)
            return { ok: false, reason: 'blind' };
        if (box.kind === 'stack' && itemIndex >= ((_b = box.layerSize) !== null && _b !== void 0 ? _b : 3)) {
            return { ok: false, reason: 'layer' };
        }
        // 框内是叠放的一摞：只能取最外面那件，不能跳着挑。
        // 允许自由挑件等于零成本筛选，难度会完全消失。
        if (itemIndex !== 0)
            return { ok: false, reason: 'layer' };
        if (box.kind === 'set' && box.pairs) {
            const pair = box.pairs.find((p) => p[0] === itemIndex || p[1] === itemIndex);
            if (pair)
                return this.takePair(box, pair[0], pair[1]);
        }
        return this.takeOne(box, itemIndex);
    }
    takePair(box, i, j) {
        var _a;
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
        if (!okA)
            return { ok: false, reason: 'ended' };
        const cleared = this.settleBox(box);
        this.afterChange();
        return { ok: true, hitDock: (_a = hitB !== null && hitB !== void 0 ? hitB : hitA) !== null && _a !== void 0 ? _a : undefined, taken: [a, b], cleared };
    }
    takeOne(box, idx) {
        const item = box.items[idx];
        box.items.splice(idx, 1);
        this.taps.push({ boxId: box.id, itemIndex: idx });
        const hit = this.deliver(item);
        if (this.state !== 'playing')
            return { ok: false, reason: 'ended' };
        const cleared = this.settleBox(box);
        this.afterChange();
        return { ok: true, hitDock: hit !== null && hit !== void 0 ? hit : undefined, taken: [item], cleared };
    }
    /** 送件：命中单则计数，否则占格并触发炸弹 */
    deliver(item) {
        for (let i = 0; i < this.docks.length; i++) {
            const d = this.docks[i];
            if (d.order && d.order.item === item && d.order.got < d.order.need) {
                d.order.got++;
                if (d.order.got >= d.order.need)
                    this.completeDock(i);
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
            if (bomb.bombLeft <= 0)
                this.lose('bomb');
        }
        return null;
    }
    /**
     * 单完成：出车，立刻出下一单。
     * 不做自动吸收——备用格里的件要玩家自己点进去，
     * 否则格子永远填不满，难度归零。
     */
    completeDock(index) {
        const d = this.docks[index];
        d.order = null;
        this.ordersDone++;
        d.order = this.issueOrder();
    }
    /** 点备用格里的件：命中当前单则送达，否则不动 */
    tapSlot(index) {
        if (this.state !== 'playing')
            return false;
        const item = this.slots[index];
        if (!item)
            return false;
        for (let i = 0; i < this.docks.length; i++) {
            const d = this.docks[i];
            if (d.order && d.order.item === item && d.order.got < d.order.need) {
                this.slots[index] = null;
                d.order.got++;
                if (d.order.got >= d.order.need)
                    this.completeDock(i);
                this.afterChange();
                return true;
            }
        }
        return false;
    }
    /** 框清空后的处理：连体/冻结/移除 + 补位 */
    settleBox(box) {
        if (box.items.length > 0)
            return false;
        if (box.kind === 'linked' && box.linkedWith) {
            const partner = this.findBox(box.linkedWith);
            if (partner && partner.items.length > 0) {
                return false; // 等伙伴清空
            }
            const pos = [{ col: box.col, row: box.row }];
            if (partner)
                pos.push({ col: partner.col, row: partner.row });
            this.board.removeAndDrop(pos);
            return true;
        }
        // 任何框清空都推进全局冻结进度（冻结框自身也计入）
        this.frozenCleared++;
        this.board.forEachBox((b) => {
            var _a;
            if (b.kind === 'frozen' && ((_a = b.frozenNeed) !== null && _a !== void 0 ? _a : 0) > 0)
                b.frozenNeed--;
        });
        this.board.removeAndDrop([{ col: box.col, row: box.row }]);
        return true;
    }
    /** 解锁第 3/4 个发车口（广告） */
    unlockDock(index) {
        const d = this.docks[index];
        if (!d || d.unlocked)
            return false;
        d.unlocked = true;
        d.order = this.issueOrder();
        this.afterChange();
        return true;
    }
    /** 加 1 格（广告或金币） */
    addSlot() {
        this.slots.push(null);
    }
    /** 清空备用格：物品退回队列，总量守恒 */
    clearSlots() {
        for (let i = 0; i < this.slots.length; i++) {
            this.slots[i] = null;
        }
    }
    /** 直接完成 1 单：消耗等量物品 */
    finishOrder(index) {
        const d = this.docks[index];
        if (!d || !d.order)
            return false;
        const { item, need, got } = d.order;
        let remain = need - got;
        for (let s = 0; s < this.slots.length && remain > 0; s++) {
            if (this.slots[s] === item) {
                this.slots[s] = null;
                remain--;
            }
        }
        this.docks[index].order.got = need;
        this.completeDock(index);
        this.afterChange();
        return true;
    }
    toSave() {
        return { level: this.cfg.level, seed: this.cfg.seed, taps: this.taps.slice(), elapsedMs: 0 };
    }
    static fromSave(s) {
        const g = new Game(s.level, s.seed);
        for (const t of s.taps) {
            if (g.state !== 'playing')
                break;
            g.tapItem(t.boxId, t.itemIndex);
        }
        return g;
    }
}
exports.Game = Game;
