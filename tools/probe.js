const { Game } = require('../dist/core/game.js');

function canTap(g, b) {
  if (b.items.length === 0) return false;
  if (b.kind === 'frozen' && (b.frozenNeed || 0) > 0) return false;
  if (b.kind === 'blind' && !b.revealed) return false;
  if (b.kind === 'locked') {
    const key = b.keyBoxId ? g.findBox(b.keyBoxId) : null;
    if (key && key.items.length > 0) return false;
  }
  return true;
}

function hitDock(g, item) {
  return g.docks.some((d) => d.order && d.order.item === item && d.order.got < d.order.need);
}

const lv = Number(process.argv[2] || 60);
const g = new Game(lv);
const cfg = g.cfg;
console.log('关卡', lv, '难度', cfg.difficulty, '格', g.slots.length, '机制', cfg.mechanism, '额外', JSON.stringify(cfg.extraMechanisms));

let steps = 0;
while (g.state === 'playing' && steps < 8000) {
  steps++;
  let done = false;
  for (let s = 0; s < g.slots.length; s++) {
    if (g.slots[s] && hitDock(g, g.slots[s])) {
      g.tapSlot(s);
      done = true;
      break;
    }
  }
  if (done) continue;

  const cands = [];
  g.board.forEachBox((b) => {
    if (canTap(g, b)) cands.push(b);
  });
  if (!cands.length) break;

  let best = -1;
  let pick = cands[0];
  for (const b of cands) {
    let score = 0;
    for (const it of b.items) if (hitDock(g, it)) score += 2;
    if (score > best) {
      best = score;
      pick = b;
    }
  }
  g.tapItem(pick.id, 0);
}

console.log('结果', g.state, g.loseReason, '步', steps, '进度', (g.progress * 100).toFixed(0) + '%');
console.log('备用格', JSON.stringify(g.slots));
console.log('发车口', g.docks.map((d) => (d.order ? d.order.item + d.order.got + '/' + d.order.need : d.unlocked ? '空' : 'X')).join(' | '));
console.log('剩余单', g.orderTypes.slice(g.nextOrderIdx).join(','));
console.log('队列', g.board.pending, '盘面:');
for (let c = 0; c < g.board.cols; c++) {
  const cells = [];
  for (let r = 0; r < g.board.rows; r++) {
    const b = g.board.boxAt(c, r);
    cells.push(b ? b.kind[0] + '[' + b.items.join('|') + ']' : '.');
  }
  console.log('  ' + c + ': ' + cells.join(' '));
}
