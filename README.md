# 纸箱瀑布

快递分拣消除类微信小游戏（纯 IAA，个人主体）。原生 Canvas + TypeScript，无引擎。

## 怎么跑

```bash
npm install          # 只装 typescript
npm run build        # 编译 src -> dist
```

然后用微信开发者工具「导入项目」，目录选本仓库根目录，AppID 填你自己的（或先用测试号）。

入口是 `game.js`，它 require `dist/main.js`。

## 目录

```
src/core/        纯逻辑，不碰 canvas，可单独跑 node 测试
  types.ts       类型
  rng.ts         种子随机（同 seed 生成同一关）
  board.ts       框阵列 + 重力补位
  generator.ts   关卡生成（总量守恒 + 2+1 装箱 / 轮转装箱）
  game.ts        状态机：出单、取件、机制、失败判定
src/data/
  items.ts       8 类物品
  levels.ts      单数曲线、解锁点、难度分布
src/render/
  renderer.ts    Canvas 绘制 + 命中测试
src/main.ts      入口、触摸事件、切后台计时
tools/
  sim.js         逻辑自测（贪心玩家跑 1-60 关）
  probe.js       单关诊断，打印盘面与失败原因
```

## 自测

```bash
node tools/sim.js        # 跑 1-60 关，看通关率
node tools/probe.js 41   # 诊断某一关为什么过不去
```

当前结果：60/60 通（完美策略）。真人的失败率要上线后用真实数据看。

## 关键设计约束

- 物品总数 === 配送单需求总数，一件不多一件不少
- 框内只能取最外面那件，不能跳着挑
- 同一屏不出现两张同物品的配送单（出单时做撞车交换）
- 保送关 8 格、轻量关 6 格、常规/困难 5 格
- 切后台 60 秒内保留，超时重置本关

## 未完成

- 激励视频广告接入（`src/ad/` 空着）
- 金币 / 签到 / 外观池
- 音效
- 美术资源（现在是纯色几何占位）
- 存档（现在靠 taps 重放，接口已留）
