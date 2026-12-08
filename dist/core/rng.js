"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Rng = void 0;
// 可复现随机数。同一 seed 生成同一关卡，保证玩家重开时盘面一致。
class Rng {
    constructor(seed) {
        this.s = seed >>> 0;
    }
    next() {
        this.s = (this.s + 0x6d2b79f5) >>> 0;
        let t = this.s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    int(n) {
        return Math.floor(this.next() * n);
    }
    range(a, b) {
        return a + this.int(b - a + 1);
    }
    pick(arr) {
        return arr[this.int(arr.length)];
    }
    shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = this.int(i + 1);
            const t = arr[i];
            arr[i] = arr[j];
            arr[j] = t;
        }
        return arr;
    }
}
exports.Rng = Rng;
