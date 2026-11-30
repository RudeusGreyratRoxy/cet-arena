'use strict';

/**
 * 每日进房次数 / 游玩时长统计测试。
 *
 * 覆盖：
 * - recordEntry 累加、recordPlayTime 累加
 * - 跨天重置（注入时钟：23:59 → 次日 00:01）
 * - 本地日期（禁止 toISOString 的 UTC 偏移）
 * - 落盘与跨实例（模拟重启）读回
 * - 非法入参（空 deviceHash、负数时长）
 * - 后端埋点接线：建房/加入各记 1 次进房，房间销毁时结算时长
 *
 * 全部读写写在系统临时目录，不碰项目 data/。
 */

const assert = require('assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { io } = require('socket.io-client');
const { createPlayStatsStore, dayKey } = require('../src/playStats');
const { createArenaServer } = require('../src/app');
const { APP_VERSION } = require('../src/version');

const DEVICE_A = 'stats-device-aaaa-0001';
const DEVICE_B = 'stats-device-bbbb-0002';
const hashOf = (token) => crypto.createHash('sha256').update(token).digest('hex');

let passed = 0;
function ok(label, condition, detail) {
  assert.ok(condition, detail === undefined ? label : `${label}（实际：${detail}）`);
  passed += 1;
  console.log('  ✓ ' + label);
}

function connect(url, deviceToken) {
  return new Promise((resolve, reject) => {
    const socket = io(url, {
      forceNew: true,
      reconnection: false,
      auth: { clientVersion: APP_VERSION, deviceToken },
      timeout: 5000,
      transports: ['websocket', 'polling'],
    });
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', reject);
  });
}

function call(socket, event, payload) {
  return new Promise((resolve) => {
    socket.timeout(5000).emit(event, payload, (error, response) => {
      resolve(error ? { ok: false, error: 'timeout' } : response || { ok: false, error: 'empty' });
    });
  });
}

function testStore(dir) {
  const file = path.join(dir, 'play_stats.json');
  let clock = new Date(2026, 10, 30, 10, 0, 0);
  const store = createPlayStatsStore({ file, now: () => clock });

  console.log('=== 1. 日期键使用本地时区 ===');
  ok('dayKey 输出 YYYY-MM-DD', /^\d{4}-\d{2}-\d{2}$/.test(dayKey(new Date(2026, 10, 30, 10, 0))));
  ok('dayKey 取本地日期（凌晨 00:30）', dayKey(new Date(2026, 11, 1, 0, 30)) === '2026-12-01');
  const sample = new Date(2026, 11, 1, 0, 30);
  if (sample.getTimezoneOffset() < 0) {
    ok('本地日期与 UTC 日期在凌晨不同（证明没用 toISOString）', dayKey(sample) !== sample.toISOString().slice(0, 10));
  }

  console.log('=== 2. recordEntry 累加 ===');
  const keyA = hashOf(DEVICE_A);
  ok('初始进房次数为 0', store.getDaily(keyA).sessions === 0);
  ok('第 1 次进房 → 1', store.recordEntry(keyA).sessions === 1);
  ok('第 2 次进房 → 2', store.recordEntry(keyA).sessions === 2);
  ok('查询也是 2', store.getDaily(keyA).sessions === 2);
  ok('记录里 day 是今天', store.getDaily(keyA).day === '2026-11-30');

  console.log('=== 3. recordPlayTime 累加 ===');
  ok('初始时长为 0', store.getDaily(keyA).playMs === 0);
  ok('累加 1500ms', store.recordPlayTime(keyA, 1500).playMs === 1500);
  ok('再累加 2500ms → 4000ms', store.recordPlayTime(keyA, 2500).playMs === 4000);
  ok('时长不会影响进房次数', store.getDaily(keyA).sessions === 2);
  ok('非法时长（负数）不增加', store.recordPlayTime(keyA, -500).playMs === 4000);
  ok('非法时长（非数字）不增加', store.recordPlayTime(keyA, 'abc').playMs === 4000);

  console.log('=== 4. 不同设备互不影响 ===');
  const keyB = hashOf(DEVICE_B);
  store.recordEntry(keyB);
  ok('设备 B 独立计数', store.getDaily(keyB).sessions === 1 && store.getDaily(keyA).sessions === 2);
  ok('设备 B 时长为 0', store.getDaily(keyB).playMs === 0);

  console.log('=== 5. 落盘与重启读回 ===');
  ok('统计文件已生成', fs.existsSync(file));
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  ok('文件结构含 version/devices', raw.version === 1 && typeof raw.devices === 'object');
  ok('记录含 day/sessions/playMs', raw.devices[keyA].sessions === 2 && raw.devices[keyA].playMs === 4000);
  const reopened = createPlayStatsStore({ file, now: () => clock });
  ok('新实例（模拟重启）读到同一统计', reopened.getDaily(keyA).sessions === 2 && reopened.getDaily(keyA).playMs === 4000);

  console.log('=== 6. 跨天重置 ===');
  clock = new Date(2026, 11, 1, 0, 1, 0);
  ok('跨天后进房次数归零', store.getDaily(keyA).sessions === 0);
  ok('跨天后时长归零', store.getDaily(keyA).playMs === 0);
  const afterMidnight = store.recordEntry(keyA);
  ok('跨天后重新计数 → 1', afterMidnight.sessions === 1 && afterMidnight.day === '2026-12-01');
  ok('跨天后时长也可以重新累加', store.recordPlayTime(keyA, 600).playMs === 600);

  console.log('=== 7. 异常输入 ===');
  ok('空 deviceHash 返回 null', store.recordEntry('') === null);
  ok('空 deviceHash 记时长返回 null', store.recordPlayTime('', 1000) === null);
  ok('空 deviceHash 查询为 0', store.getDaily('').sessions === 0);
}

async function testBackendWiring(dir) {
  console.log('=== 8. 后端埋点接线（建房/加入/销毁） ===');
  const file = path.join(dir, 'wiring.json');
  let clock = new Date(2026, 10, 30, 12, 0, 0);
  const arena = createArenaServer({
    vipRequired: false,
    playStatsOptions: { file, now: () => clock },
  });
  await new Promise((resolve) => arena.httpServer.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${arena.httpServer.address().port}`;

  const host = await connect(url, DEVICE_A);
  const created = await call(host, 'room:create', { nickname: '房主' });
  ok('建房成功', created.ok === true && /^\d{6}$/.test(created.room.code));

  const store = createPlayStatsStore({ file, now: () => clock });
  ok('房主进房次数 +1', store.getDaily(hashOf(DEVICE_A)).sessions === 1);

  const joiner = await connect(url, DEVICE_B);
  const joined = await call(joiner, 'room:join', { nickname: '队友', code: created.room.code });
  ok('加入成功', joined.ok === true && joined.room.players.length === 2);
  ok('加入者进房次数 +1', createPlayStatsStore({ file, now: () => clock }).getDaily(hashOf(DEVICE_B)).sessions === 1);

  // 未开局的房间销毁：不应产生任何游玩时长
  await call(host, 'room:leave', {});
  await call(joiner, 'room:leave', {});
  const afterLeave = createPlayStatsStore({ file, now: () => clock });
  ok('未开局的房间不记游玩时长', afterLeave.getDaily(hashOf(DEVICE_A)).playMs === 0);

  host.close();
  joiner.close();
  await arena.close();
}

/** 打一盘「加速版」抢答（每题 30ms），验证销毁房间时把游玩时长记到两个设备上。 */
async function testPlayTimeSettlement(dir) {
  console.log('=== 9. 对局结束后结算游玩时长 ===');
  const file = path.join(dir, 'settle.json');
  const arena = createArenaServer({
    vipRequired: false,
    questionMs: 30,
    revealMs: 30,
    startDelayMs: 5,
    emptyRoomGraceMs: 50,
    playStatsOptions: { file },
  });
  await new Promise((resolve) => arena.httpServer.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${arena.httpServer.address().port}`;

  const host = await connect(url, DEVICE_A);
  const created = await call(host, 'room:create', { nickname: '房主' });
  const joiner = await connect(url, DEVICE_B);
  const joined = await call(joiner, 'room:join', { nickname: '队友', code: created.room.code });
  ok('两人都在房间里', created.ok === true && joined.ok === true);

  const over = new Promise((resolve) => host.once('game:over', resolve));
  await call(host, 'player:ready', { ready: true });
  await call(joiner, 'player:ready', { ready: true });
  const started = await call(host, 'game:start', {});
  ok('对局开始成功', started.ok === true);

  const final = await Promise.race([
    over,
    new Promise((resolve) => setTimeout(() => resolve(null), 8000)),
  ]);
  ok('抢答对局在预期时间内结束（收到 game:over）', Boolean(final && final.mode === 'quiz'));

  ok('房主退出房间', (await call(host, 'room:leave', {})).ok === true);
  ok('队友退出房间', (await call(joiner, 'room:leave', {})).ok === true);
  await new Promise((resolve) => setTimeout(resolve, 100));

  const store = createPlayStatsStore({ file });
  const hostStats = store.getDaily(hashOf(DEVICE_A));
  const joinerStats = store.getDaily(hashOf(DEVICE_B));
  ok('房主记入游玩时长', hostStats.playMs > 0, 'playMs=' + hostStats.playMs);
  ok('队友记入游玩时长', joinerStats.playMs > 0, 'playMs=' + joinerStats.playMs);
  ok('时长在合理范围内（< 10 秒）', hostStats.playMs < 10_000, 'playMs=' + hostStats.playMs);
  ok('两人时长一致（同一局）', hostStats.playMs === joinerStats.playMs);
  ok('结算不影响进房次数', hostStats.sessions === 1 && joinerStats.sessions === 1);

  host.close();
  joiner.close();
  await arena.close();
}

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cet-playstats-'));
  try {
    testStore(dir);
    await testBackendWiring(dir);
    await testPlayTimeSettlement(dir);
    console.log('');
    console.log(`游玩统计测试全部通过（${passed} 项断言）。`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
