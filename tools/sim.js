// 逻辑自测：贪心玩家 + 随机玩家，检查可解性与难度分布
const { Game } = require('../dist/core/game.js');

function canTap(g, b, i) {
  if (b.items.length === 0 || i >= b.items.length) return false;
  if (b.kind === 'frozen' && (b.frozenNeed || 0) > 0) return false;
  if (b.kind === 'blind' && !b.revealed) return false;
  if (b.kind === 'stack' && i >= (b.layerSize || 3)) return false;
  if (b.kind === 'locked') {
    const key = b.keyBoxId ? g.findBox(b.keyBoxId) : null;
    if (key && key.items.length > 0) return false;
  }
  return true;
}

function hitDock(g, item) {
  return g.docks.some((d) => d.order && d.order.item === item && d.order.got < d.order.need);
}

function greedy(level, maxSteps) {
  const g = new Game(level);
  let steps = 0;
  while (g.state === 'playing' && steps < maxSteps) {
    steps++;
    // 1) 备用格里能用的先送
    let done = false;
    for (let s = 0; s < g.slots.length; s++) {
      if (g.slots[s] && hitDock(g, g.slots[s])) {
        g.tapSlot(s);
        done = true;
        break;
      }
    }
    if (done) continue;

    // 2) 框里命中当前单的件
    const cands = [];
    g.board.forEachBox((b) => {
      if (b.items.length && canTap(g, b, 0)) cands.push({ b, i: 0 });
    });
    if (!cands.length) break;

    // 3) 给每个候选框打分：框内属于当前单的件越多越优先
    let best = -1;
    let pick = cands[0];
    for (const c of cands) {
      let score = 0;
      for (const it of c.b.items) { for (const d of g.docks) { if (d.order && d.order.item === it && d.order.got < d.order.need) score += 2 + d.order.got; } }
      if (score > best) { best = score; pick = c; }
    }
    g.tapItem(pick.b.id, pick.i);
  }
  return g;
}

const levels = process.argv[2]
  ? [Number(process.argv[2])]
  : Array.from({ length: 60 }, (_, i) => i + 1);

let win = 0;
let lose = 0;
let stuck = 0;
const fails = [];

for (const lv of levels) {
  const g = greedy(lv, 8000);
  if (g.state === 'win') win++;
  else if (g.state === 'lose') {
    lose++;
    fails.push([lv, g.loseReason, (g.progress * 100).toFixed(0) + '%']);
  } else {
    stuck++;
    fails.push([lv, 'stuck', (g.progress * 100).toFixed(0) + '%']);
  }
}

console.log(`贪心：共 ${levels.length} 关，通关 ${win}，失败 ${lose}，卡住 ${stuck}`);
if (fails.length) {
  console.log('未通关（前 20）:');
  for (const f of fails.slice(0, 20)) console.log('  ' + f.join('  '));
}
