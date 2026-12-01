'use strict';

/**
 * 词库体检脚本（只读，可在部署前跑）。
 *
 * 用法：node scripts/check_words.js
 * 退出码：0 = 全部通过；1 = 有问题（会打印具体词条）。
 *
 * 检查项：
 * 1. 每词至少 2 个义项，frequencyRank 从 1 连续；
 * 2. 同一词内不允许「同词性 + 同释义」的完全重复；
 * 3. 每词能按词性拆出至少一张「考点卡片」，且卡片文本符合「词性 + 空格 + 释义」格式；
 * 4. 已知的历史修正在位：advisable/respective 首位是 a.、sacrifice/voyage 无乱码、
 *    15 个核心词的首位释义未被改回。
 */

const path = require('path');
const {
  WORDS_PATH,
  loadWords,
  meaningCards,
} = require(path.join(__dirname, '..', 'src', 'wordBank'));

const POS_OPTION = /^(?:v|vt|vi|aux|n|pron|num|adj|a|adv|ad|prep|conj|int|art|pl)\.\s/;
const EXPECTED_PRIMARY = {
  overall: '全面的',
  suit: '适合',
  post: '贴出',
  mark: '记号',
  plot: '密谋',
  seal: '印记',
  spray: '喷雾',
  elastic: '有弹性的',
  perspective: '观点',
  nurse: '护士',
  witness: '证人',
  profit: '利润',
  brand: '烙印',
  button: '按钮',
  grave: '严重的',
};

const problems = [];
const report = (message) => problems.push(message);

// 历史错别字串：任何释义里再出现都算回潮
const FORBIDDEN_MEANINGS = [
  '消像', '密蜂', '办界', '装钉', '包箱', '遮敝', '剌穿', '顶蓬',
  '拆苦', '娇揉', '帐目', '浆湖', '英磅', '搭挡', '麦杆', '不象',
  '映象', '被褥', '咖啡茶', '南祭', '航空字',
];
const EXPECTED_POS = [
  ['gratitude', 'n'],
  ['magnificent', 'a'],
  ['naval', 'a'],
  ['stale', 'a'],
  ['reception', 'n'],
];

const words = loadWords();
const byWord = new Map(words.map((entry) => [entry.word, entry]));
const normPos = (pos) => String(pos || '').replace(/\.$/, '').trim().toLowerCase();
const meaningKey = (item) =>
  `${normPos(item.pos)}|${String(item.meaning || '').replace(/\s+/g, '').replace(/,/g, '，')}`;

for (const entry of words) {
  if (!Array.isArray(entry.meanings) || entry.meanings.length < 2) {
    report(`${entry.word}: 义项少于 2 条`);
    continue;
  }
  const ranks = entry.meanings.map((item) => item.frequencyRank).sort((a, b) => a - b);
  ranks.forEach((rank, index) => {
    if (rank !== index + 1) report(`${entry.word}: frequencyRank 不连续（${ranks.join(',')}）`);
  });
  const seen = new Set();
  for (const item of entry.meanings) {
    const key = meaningKey(item);
    if (seen.has(key)) report(`${entry.word}: 同词性重复释义「${item.pos} ${item.meaning}」`);
    seen.add(key);
  }
  const cards = meaningCards(entry);
  if (!cards.length) report(`${entry.word}: 拆不出考点卡片`);
  for (const card of cards) {
    if (!POS_OPTION.test(card.text)) report(`${entry.word}: 卡片格式不合法「${card.text}」`);
    if (!card.meaning) report(`${entry.word}: 卡片释义为空`);
  }
  for (const item of entry.meanings) {
    for (const bad of FORBIDDEN_MEANINGS) {
      if (String(item.meaning || '').includes(bad)) {
        report(`${entry.word}: 释义「${item.meaning}」含历史错误串「${bad}」`);
      }
    }
  }
}

for (const [word, expectedPos] of EXPECTED_POS) {
  const entry = byWord.get(word);
  if (!entry) { report(`${word}: 词条缺失`); continue; }
  const primary = entry.meanings.find((item) => item.frequencyRank === 1);
  if (!primary || normPos(primary.pos) !== expectedPos) {
    report(`${word}: 首位词性应为 ${expectedPos}.（实际 ${primary ? primary.pos : '无'}）`);
  }
}

for (const [word, expectedPos] of [['advisable', 'a'], ['respective', 'a']]) {
  const entry = byWord.get(word);
  if (!entry) { report(`${word}: 词条缺失`); continue; }
  const primary = entry.meanings.find((item) => item.frequencyRank === 1);
  if (!primary || normPos(primary.pos) !== expectedPos) {
    report(`${word}: 首位词性应为 ${expectedPos}.（实际 ${primary ? primary.pos : '无'}）`);
  }
}

for (const word of ['sacrifice', 'voyage']) {
  const entry = byWord.get(word);
  if (!entry) { report(`${word}: 词条缺失`); continue; }
  const text = entry.meanings.map((item) => item.meaning).join('|');
  if (text.includes('南祭')) report(`${word}: 仍含乱码「南祭」`);
  if (text.includes('航空字')) report(`${word}: 仍含乱码「航空字」`);
}

for (const [word, meaning] of Object.entries(EXPECTED_PRIMARY)) {
  const entry = byWord.get(word);
  if (!entry) { report(`${word}: 词条缺失`); continue; }
  const primary = entry.meanings.find((item) => item.frequencyRank === 1);
  if (!primary || primary.meaning !== meaning) {
    report(`${word}: 首位释义应为「${meaning}」（实际「${primary ? primary.meaning : '无'}」）`);
  }
}

const cardCount = words.reduce((sum, entry) => sum + meaningCards(entry).length, 0);
console.log(`词库文件: ${WORDS_PATH}`);
console.log(`词条数: ${words.length}｜考点卡片数: ${cardCount}`);
console.log(`体检结果: ${problems.length === 0 ? '通过 ✅' : `${problems.length} 个问题 ❌`}`);

if (problems.length) {
  for (const problem of problems) console.error('  - ' + problem);
  process.exit(1);
}
