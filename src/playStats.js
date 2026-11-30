'use strict';

/**
 * 卡密/设备每日进房次数与游玩时长统计。
 *
 * 结构：`data/play_stats.json`（已 gitignore）
 * `{ version: 1, devices: { "<deviceHash>": { day: "YYYY-MM-DD", sessions: 1, playMs: 90000 } } }`
 *
 * 规则：
 * - 进房（房主建房 / 玩家加入）→ `recordEntry()` 当日 sessions +1；
 * - 一局结束（房间销毁）→ `recordPlayTime()` 当日 playMs 累加；
 * - 跨天：读到时若 `day` 不是今天，sessions / playMs 一律归零；
 * - 日期用**本地时区**（`getFullYear/getMonth/getDate`）拼 `YYYY-MM-DD`，
 *   与 `dailyLimits.js` 保持同一口径，**禁止 `toISOString`**（UTC 在 UTC+8 会差一天）。
 *
 * 关联键：`deviceHash = sha256(deviceToken)`，与 `vipCodes` 的 `boundDevice` 哈希、
 * `dailyLimits`、`marathon` 完全一致；后台可用同一算法把卡密绑定设备与统计对上。
 */

const fs = require('fs');
const path = require('path');

const VERSION = 1;

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    return fallback;
  }
}

function writeJsonAtomic(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

/** 本地日期键 `YYYY-MM-DD`（刻意不用 toISOString）。 */
function dayKey(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeHash(deviceHash) {
  return String(deviceHash == null ? '' : deviceHash).trim();
}

function createPlayStatsStore(options = {}) {
  const dataDir = options.dataDir || path.join(__dirname, '..', 'data');
  const file = options.file || path.join(dataDir, 'play_stats.json');
  const now = options.now || (() => new Date());

  let db = readJson(file, null);
  if (!db || typeof db !== 'object' || Array.isArray(db)) {
    db = { version: VERSION, devices: {} };
  }
  if (!db.devices || typeof db.devices !== 'object' || Array.isArray(db.devices)) {
    db.devices = {};
  }

  function persist() {
    writeJsonAtomic(file, db);
  }

  /** 取今天的记录；跨天则返回一个已归零的新记录（不写盘，等到真正记账时才写）。 */
  function todayRecord(deviceHash, today) {
    const record = db.devices[deviceHash];
    if (!record || record.day !== today) {
      return { day: today, sessions: 0, playMs: 0 };
    }
    return {
      day: today,
      sessions: Math.max(0, Number(record.sessions) || 0),
      playMs: Math.max(0, Number(record.playMs) || 0),
    };
  }

  /** 当日进房次数 +1。返回记账后的当日统计。 */
  function recordEntry(deviceHash) {
    const key = normalizeHash(deviceHash);
    if (!key) return null;
    const today = dayKey(now());
    const record = todayRecord(key, today);
    record.sessions += 1;
    db.devices[key] = {
      day: today,
      sessions: record.sessions,
      playMs: record.playMs,
      updatedAt: now().toISOString(),
    };
    persist();
    return { ...record };
  }

  /** 当日游玩时长累加（毫秒，负数/非数字按 0 处理）。返回记账后的当日统计。 */
  function recordPlayTime(deviceHash, durationMs) {
    const key = normalizeHash(deviceHash);
    if (!key) return null;
    const delta = Math.max(0, Math.round(Number(durationMs) || 0));
    if (delta === 0) return { ...todayRecord(key, dayKey(now())) };

    const today = dayKey(now());
    const record = todayRecord(key, today);
    record.playMs += delta;
    db.devices[key] = {
      day: today,
      sessions: record.sessions,
      playMs: record.playMs,
      updatedAt: now().toISOString(),
    };
    persist();
    return { ...record };
  }

  /** 只读：当日统计（跨天自动归零，不写盘）。 */
  function getDaily(deviceHash) {
    const key = normalizeHash(deviceHash);
    if (!key) return { day: dayKey(now()), sessions: 0, playMs: 0 };
    return { ...todayRecord(key, dayKey(now())) };
  }

  /** 读全量（后台统计用），返回「今天」口径的副本，不暴露内部对象。 */
  function snapshot() {
    const today = dayKey(now());
    const devices = {};
    for (const [key, record] of Object.entries(db.devices)) {
      devices[key] = record && record.day === today
        ? {
            day: today,
            sessions: Math.max(0, Number(record.sessions) || 0),
            playMs: Math.max(0, Number(record.playMs) || 0),
          }
        : { day: today, sessions: 0, playMs: 0 };
    }
    return { day: today, devices };
  }

  return { recordEntry, recordPlayTime, getDaily, snapshot, file };
}

module.exports = {
  createPlayStatsStore,
  dayKey,
  VERSION,
};
