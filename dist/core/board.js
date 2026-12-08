"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Board = void 0;
/**
 * 框阵列。逻辑上是一个 cols x rows 的网格，row 0 在顶部、row rows-1 在底部。
 * 重力方向向下：框从底部往上堆，清空后上方整体下压，顶部从队列补入新框。
 * 视觉上的"不整齐"由 Box.jitterX / jitterY 提供，逻辑层保持规整。
 */
class Board {
    constructor(cols, rows, boxes) {
        this.removedCount = 0;
        this.totalCount = 0;
        this.cols = cols;
        this.rows = rows;
        this.queue = boxes.slice();
        this.totalCount = boxes.length;
        this.grid = [];
        for (let c = 0; c < cols; c++) {
            this.grid.push(new Array(rows).fill(null));
        }
    }
    /** 初始铺满：每列从底部往上取队列 */
    fillInitial() {
        for (let c = 0; c < this.cols; c++) {
            for (let r = this.rows - 1; r >= 0; r--) {
                const b = this.queue.shift();
                if (!b)
                    break;
                b.col = c;
                b.row = r;
                b.dropT = 1;
                this.grid[c][r] = b;
            }
        }
    }
    boxAt(col, row) {
        if (col < 0 || col >= this.cols || row < 0 || row >= this.rows)
            return null;
        return this.grid[col][row];
    }
    /** 队列里还剩多少框没补进来 */
    get pending() {
        return this.queue.length;
    }
    /** 场上还剩多少框（含空框，空框要等机制触发才消失） */
    get occupied() {
        let n = 0;
        for (let c = 0; c < this.cols; c++) {
            for (let r = 0; r < this.rows; r++) {
                if (this.grid[c][r])
                    n++;
            }
        }
        return n;
    }
    /**
     * 移除若干位置的框，触发重力下压并从队列补满顶部。
     * 返回本次新补入的框（用于播放下落动画）。
     */
    removeAndDrop(positions) {
        const added = [];
        const byCol = new Map();
        for (const p of positions) {
            const list = byCol.get(p.col);
            if (list)
                list.push(p.row);
            else
                byCol.set(p.col, [p.row]);
        }
        byCol.forEach((rowList, col) => {
            const line = this.grid[col];
            const removeSet = new Set(rowList);
            // 保留未被删除的框，维持从上到下的相对顺序
            const kept = [];
            for (let r = 0; r < this.rows; r++) {
                const b = line[r];
                if (b && !removeSet.has(r))
                    kept.push(b);
            }
            this.removedCount += rowList.length;
            // 底部对齐重排
            const newLine = new Array(this.rows).fill(null);
            const start = this.rows - kept.length;
            for (let i = 0; i < kept.length; i++) {
                const b = kept[i];
                const target = start + i;
                if (b.row !== target)
                    b.dropT = 0;
                b.col = col;
                b.row = target;
                newLine[target] = b;
            }
            // 顶部补入新框
            for (let r = start - 1; r >= 0; r--) {
                const nb = this.queue.shift();
                if (!nb)
                    break;
                nb.col = col;
                nb.row = r;
                nb.dropT = 0;
                newLine[r] = nb;
                added.push(nb);
            }
            this.grid[col] = newLine;
        });
        return added;
    }
    /** 所有框（含队列）是否已清空 */
    isCleared() {
        if (this.queue.length > 0)
            return false;
        for (let c = 0; c < this.cols; c++) {
            for (let r = 0; r < this.rows; r++) {
                if (this.grid[c][r])
                    return false;
            }
        }
        return true;
    }
    get removed() {
        return this.removedCount;
    }
    get total() {
        return this.totalCount;
    }
    /** 遍历场上所有框 */
    forEachBox(fn) {
        for (let c = 0; c < this.cols; c++) {
            for (let r = 0; r < this.rows; r++) {
                const b = this.grid[c][r];
                if (b)
                    fn(b);
            }
        }
    }
    all() {
        const out = [];
        this.forEachBox((b) => out.push(b));
        return out;
    }
}
exports.Board = Board;
