'use strict';

/**
 * 站长后台「卡密列表」渲染测试（假 DOM 真跑 public/admin.js）。
 *
 * 重点回归：只要 revokedDeviceCount > 0，无论状态是 available / used / revoked，
 * 状态列都必须渲染「拉黑 N 台」——否则「允许换机」后站长就看不到历史拉黑记录了。
 */

const assert = require('assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const adminSource = fs.readFileSync(
  path.join(__dirname, '..', 'public', 'admin.js'),
  'utf8'
);

function createElement(id) {
  const listeners = new Map();
  const node = {
    id,
    hidden: false,
    className: '',
    value: '',
    disabled: false,
    dataset: {},
    style: {},
    children: [],
    classList: {
      _set: new Set(),
      add(...names) {
        names.forEach((name) => this._set.add(name));
      },
      remove(...names) {
        names.forEach((name) => this._set.delete(name));
      },
      toggle(name, force) {
        const on = force === undefined ? !this._set.has(name) : Boolean(force);
        if (on) this._set.add(name);
        else this._set.delete(name);
        return on;
      },
      contains(name) {
        return this._set.has(name);
      },
    },
    appendChild(child) {
      this.children.push(child);
      return child;
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    removeChild(child) {
      this.children = this.children.filter((item) => item !== child);
    },
    setAttribute() {},
    getAttribute() {
      return null;
    },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    focus() {},
    select() {},
    remove() {},
    /** 触发已登记的事件监听器（假 DOM 没有真实事件派发）。 */
    fire(type, event) {
      const fn = listeners.get(type);
      if (fn) fn(event);
    },
  };

  // textContent 置空时同步清空子节点：真实 DOM 就是这个语义，
  // renderMessages() 靠 `textContent = ''` 清列表，假 DOM 必须照做，否则子节点只增不减。
  let text = '';
  Object.defineProperty(node, 'textContent', {
    get() {
      return text;
    },
    set(value) {
      text = value;
      if (value === '') node.children.length = 0;
    },
    enumerable: true,
    configurable: true,
  });

  return node;
}

function createEnv(codes, options = {}) {
  const elements = new Map();
  const document = {
    hidden: false,
    activeElement: null,
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, createElement(id));
      return elements.get(id);
    },
    createElement(tag) {
      const node = createElement(`created-${tag}`);
      node.tag = tag;
      return node;
    },
    body: {
      appendChild() {},
      removeChild() {},
      classList: { add() {}, remove() {} },
    },
    addEventListener() {},
    removeEventListener() {},
    execCommand() {
      return true;
    },
  };

  const responses = {
    '/api/admin/session': { ok: true, authed: true },
    '/api/admin/state': {
      ok: true,
      codes,
      stats: { total: codes.length, available: 0, used: 0, revoked: 0, unlimited: 0 },
      live: { rooms: 0, players: 0 },
      messages: { total: 0, pending: 0 },
      announcement: { content: '', updatedAt: null },
    },
    ...(options.responses || {}),
  };

  const fetchCounts = new Map();
  let pollCallback = null;

  const sandbox = {
    console,
    JSON,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    Promise,
    Error,
    RegExp,
    document,
    location: { search: '', reload() {} },
    navigator: { userAgent: 'node-test' },
    setTimeout() {
      return 0;
    },
    clearTimeout() {},
    setInterval(fn) {
      pollCallback = fn;
      return 0;
    },
    clearInterval() {},
    fetch: async (url) => {
      const key = String(url);
      fetchCounts.set(key, (fetchCounts.get(key) || 0) + 1);
      const body = responses[key] || { ok: false, message: 'no stub' };
      return {
        ok: body.ok !== false,
        status: body.ok === false ? 400 : 200,
        json: async () => body,
      };
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(adminSource, sandbox, { filename: 'admin.js' });

  return {
    document,
    elements,
    fetchCounts,
    /** 手动触发一次 30 秒轮询回调（接上 startPolling 里注册的那个函数）。 */
    runPoll() {
      if (pollCallback) pollCallback();
    },
  };
}

const flush = async (rounds = 10) => {
  for (let i = 0; i < rounds; i += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
};

/** 递归收集节点文本（含子节点）。 */
function textOf(node) {
  if (!node) return '';
  let text = typeof node.textContent === 'string' ? node.textContent : '';
  for (const child of node.children || []) {
    text += ' ' + textOf(child);
  }
  return text;
}

function makeCode(overrides) {
  return {
    code: 'TESTCODE1',
    kind: 'once',
    label: '单人码',
    status: 'available',
    boundDevicePrefix: null,
    boundIp: null,
    lastIp: null,
    usedAt: null,
    revokedAt: null,
    revokedDeviceCount: 0,
    deletable: true,
    ...overrides,
  };
}

(async () => {
  console.log('=== 拉黑数渲染（任何状态都必须显示） ===');
  const cases = [
    { label: '未使用 + 拉黑 1 台', status: 'available', count: 1, expect: '拉黑 1 台' },
    { label: '已绑定 + 拉黑 1 台', status: 'used', count: 1, expect: '拉黑 1 台' },
    { label: '已封禁 + 拉黑 2 台', status: 'revoked', count: 2, expect: '拉黑 2 台' },
  ];

  for (const item of cases) {
    const env = createEnv([
      makeCode({
        status: item.status,
        revokedDeviceCount: item.count,
        boundDevicePrefix: item.status === 'used' ? 'abcd1234' : null,
      }),
    ]);
    await flush();
    const rows = env.document.getElementById('codeRows').children;
    assert.equal(rows.length, 1, `${item.label}: 应渲染 1 行`);
    const rowText = textOf(rows[0]);
    assert(
      rowText.includes(item.expect),
      `${item.label}: 期望包含「${item.expect}」，实际: ${rowText}`
    );
    console.log(`  ✓ ${item.label} → 「${item.expect}」`);
  }

  console.log('=== 未拉黑时不显示提示 ===');
  const envZero = createEnv([makeCode({ revokedDeviceCount: 0 })]);
  await flush();
  const zeroText = textOf(envZero.document.getElementById('codeRows').children[0]);
  assert(!zeroText.includes('拉黑'), `未拉黑不应出现「拉黑」，实际: ${zeroText}`);
  console.log('  ✓ 拉黑 0 台时无提示');

  console.log('=== 操作按钮仍然按状态渲染 ===');
  const envRevoked = createEnv([
    makeCode({ status: 'revoked', revokedDeviceCount: 1 }),
  ]);
  await flush();
  const revokedText = textOf(envRevoked.document.getElementById('codeRows').children[0]);
  assert(revokedText.includes('允许换机'), '封禁行应有「允许换机」');
  assert(revokedText.includes('彻底删除'), '可删码应有「彻底删除」');
  console.log('  ✓ 封禁行含「允许换机」「彻底删除」');

  const envUsed = createEnv([
    makeCode({ status: 'used', boundDevicePrefix: 'abcd1234', revokedDeviceCount: 1 }),
  ]);
  await flush();
  const usedText = textOf(envUsed.document.getElementById('codeRows').children[0]);
  assert(usedText.includes('解绑 / 封禁'), '已绑定行应有「解绑 / 封禁」');
  console.log('  ✓ 已绑定行含「解绑 / 封禁」');

  console.log('=== 回复草稿不因列表重建而丢失（vip18 修复回归） ===');
  const nowIso = new Date().toISOString();
  const messagesPayload = {
    ok: true,
    messages: [
      {
        id: 'm1',
        content: '听不到声音',
        devicePrefix: 'aaaa0000',
        ip: '10.0.0.1',
        createdAt: nowIso,
        status: 'new',
        reply: null,
        repliedAt: null,
      },
      {
        id: 'm2',
        content: '有回复的留言',
        devicePrefix: 'bbbb1111',
        ip: '10.0.0.2',
        createdAt: nowIso,
        status: 'handled',
        reply: '已修复',
        repliedAt: nowIso,
      },
    ],
    stats: { total: 2, pending: 1 },
  };

  const envDraft = createEnv([makeCode({})], {
    responses: { '/api/admin/messages': messagesPayload },
  });
  await flush();

  // 切到「留言管理」触发首次加载
  envDraft.document.getElementById('tabMessages').fire('click');
  await flush();

  const messageList = envDraft.document.getElementById('messageList');
  assert.equal(messageList.children.length, 2, '应渲染 2 条留言');

  const findReplyInput = (item) => {
    const row = (item.children || []).find(
      (child) =>
        typeof child.className === 'string' && child.className.includes('msg-reply-row')
    );
    if (!row) return null;
    return (row.children || []).find((child) => child.tag === 'input') || null;
  };

  const firstInput = findReplyInput(messageList.children[0]);
  assert(firstInput, '第一条留言应有回复输入框');
  assert(firstInput.className.includes('reply-input'), '输入框应带 reply-input 类');
  assert.equal(firstInput.value, '', '既无草稿也无已存回复时应为空');
  assert.equal(
    findReplyInput(messageList.children[1]).value,
    '已修复',
    '已有回复且无草稿时应回填已保存回复'
  );

  // 模拟站长打字（真实 DOM 由 input 事件驱动草稿表）
  firstInput.value = '这是正在打的草稿';
  firstInput.fire('input');

  // 触发整表重建：点过滤按钮 → setMessageFilter → renderMessages
  envDraft.document.getElementById('filterAll').fire('click');
  await flush();

  const rebuiltList = envDraft.document.getElementById('messageList');
  assert.equal(rebuiltList.children.length, 2, '重绘后仍应是 2 条，不能重复累积');
  assert.equal(
    findReplyInput(rebuiltList.children[0]).value,
    '这是正在打的草稿',
    '重绘后必须保留草稿（修复前这里会被清空）'
  );

  // 轮询：正在回复框输入时跳过 loadMessages
  const beforeTypingPoll = envDraft.fetchCounts.get('/api/admin/messages') || 0;
  envDraft.document.activeElement = findReplyInput(rebuiltList.children[0]);
  envDraft.runPoll();
  await flush();
  assert.equal(
    envDraft.fetchCounts.get('/api/admin/messages') || 0,
    beforeTypingPoll,
    '正在输入时轮询不应重新拉留言列表'
  );

  // 轮询：未输入时照常刷新
  envDraft.document.activeElement = null;
  envDraft.runPoll();
  await flush();
  assert(
    (envDraft.fetchCounts.get('/api/admin/messages') || 0) > beforeTypingPoll,
    '空闲时轮询应重新拉留言列表'
  );

  console.log('  ✓ 输入草稿后整表重建仍保留');
  console.log('  ✓ 无草稿时回填已保存回复');
  console.log('  ✓ 输入中轮询跳过刷新、空闲时照常刷新');

  console.log('');
  console.log('=== 今日次数 / 今日时长列 ===');
  const envStats = createEnv([
    makeCode({
      code: 'STATS0001',
      status: 'used',
      boundDevicePrefix: 'abcd1234',
      todaySessions: 3,
      todayPlayMs: 150000,
    }),
    makeCode({
      code: 'STATS0002',
      status: 'used',
      boundDevicePrefix: 'efgh5678',
      todaySessions: 0,
      todayPlayMs: 0,
    }),
  ]);
  await flush();
  const statRows = envStats.document.getElementById('codeRows').children;
  assert.equal(statRows.length, 2, '两行都应渲染');
  const playedText = textOf(statRows[0]);
  const idleText = textOf(statRows[1]);
  assert.equal(statRows[0].children.length, 9, '每行应有 9 列（新增今日次数/今日时长）');
  assert(playedText.includes('3 分钟'), '150000ms 应显示为 3 分钟');
  assert(!idleText.includes('分钟'), '无游玩时长时不应显示「分钟」');
  assert(idleText.includes('—'), '无数据时显示占位符');
  console.log('  ✓ 今日次数/时长按毫秒渲染为分钟，0 显示占位符');

  console.log('');
  console.log('后台列表渲染测试通过。');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
