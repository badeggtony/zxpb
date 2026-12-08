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

const lv = Number(process.argv[2] || 11);
const g = new Game(lv);
let steps = 0;
while (g.state === 'playing' && steps < 8000) {
  steps++;
  const cands = [];
  g.board.forEachBox((b) => {
    if (b.items.length && canTap(g, b, 0)) cands.push({ b, i: 0 });
  });
  if (!cands.length) break;
  let pick = null;
  for (const c of cands) {
    const item = c.b.items[c.i];
    if (g.docks.some((d) => d.order && d.order.item === item && d.order.got < d.order.need)) {
      pick = c;
      break;
    }
  }
  if (!pick) pick = cands[0];
  g.tapItem(pick.b.id, pick.i);
}

console.log('关卡', lv, '状态', g.state, '步数', steps, '进度', (g.progress * 100).toFixed(0) + '%');
console.log('队列剩余', g.board.pending, '已被移除框数', g.board.removed, '/', g.board.total);
console.log('备用格', JSON.stringify(g.slots));
console.log('发车口', g.docks.map((d) => (d.order ? d.order.item + ' ' + d.order.got + '/' + d.order.need : d.unlocked ? '空' : '锁')).join(' | '));
console.log('盘面:');
for (let c = 0; c < g.board.cols; c++) {
  const cells = [];
  for (let r = 0; r < g.board.rows; r++) {
    const b = g.board.boxAt(c, r);
    cells.push(b ? b.kind[0] + b.items.length : '.');
  }
  console.log('  列' + c + ': ' + cells.join(' '));
}
