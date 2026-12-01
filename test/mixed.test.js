'use strict';

const assert = require('assert/strict');
const { loadWords, buildQuestions, buildQuestion, meaningCards, assertQuestionShape } = require('../src/wordBank');

const words = loadWords();
const POS_OPTION = /^(?:v|vt|vi|aux|n|pron|num|adj|a|adv|ad|prep|conj|int|art|pl)\.\s/;
const ENGLISH_WORD = /^[a-z]+$/;
const LISTEN_LABEL = '点击喇叭听发音，选择正确的英文单词';

const totals = { en2zh: 0, zh2en: 0, listen: 0 };

function countTypes(questions) {
  return questions.reduce(
    (counts, question) => {
      counts[question.type] += 1;
      return counts;
    },
    { en2zh: 0, zh2en: 0, listen: 0 }
  );
}

for (let round = 0; round < 2000; round += 1) {
  const questions = buildQuestions(words, 10, 'CET4');
  assert.equal(new Set(questions.map((question) => question.word)).size, 10);
  const counts = countTypes(questions);
  assert.equal(counts.en2zh, 5, '10 题局必须固定 5 道英译中');
  assert.equal(counts.zh2en, 3, '10 题局必须固定 3 道中译英');
  assert.equal(counts.listen, 2, '10 题局必须固定 2 道听音选词');

  for (const question of questions) {
    assertQuestionShape(question);
    totals[question.type] += 1;

    if (question.type === 'en2zh') {
      assert(ENGLISH_WORD.test(question.prompt), '英译中题干必须是英文单词');
      assert.equal(question.promptLabel, '选择正确的中文释义');
      assert(question.options.every((option) => POS_OPTION.test(option)));
      assert(question.options.every((option) => !ENGLISH_WORD.test(option)));
    } else if (question.type === 'zh2en') {
      assert(POS_OPTION.test(question.prompt), '中译英题干必须是带词性的中文');
      assert.equal(question.promptLabel, '选择正确的英文单词');
      assert(question.options.every((option) => ENGLISH_WORD.test(option)));
      assert(question.options.every((option) => !POS_OPTION.test(option)));
      assert(question.options.includes(question.word));
    } else {
      assert.equal(question.type, 'listen');
      assert.equal(question.prompt, '', '听音选词不得显示题干文字');
      assert.equal(question.promptLabel, LISTEN_LABEL);
      assert(question.options.every((option) => ENGLISH_WORD.test(option)));
      assert(question.options.every((option) => !POS_OPTION.test(option)));
      assert(question.options.includes(question.word), '发声单词必须在选项中');
      assert.equal(question.correctText, question.word);
    }
  }
}

for (let round = 0; round < 500; round += 1) {
  const questions = buildQuestions(words, 25, 'CET4');
  assert.equal(new Set(questions.map((question) => question.word)).size, 25);
  const counts = countTypes(questions);
  assert.equal(counts.listen, 5, '25 题局必须固定 5 道听音选词');
  assert([12, 13].includes(counts.en2zh), '25 题局英译中数量必须是 12 或 13');
  assert.equal(
    counts.zh2en,
    25 - counts.en2zh - counts.listen,
    '25 题局中译英数量必须与英译中互补'
  );
  questions.forEach(assertQuestionShape);
  totals.en2zh += counts.en2zh;
  totals.zh2en += counts.zh2en;
  totals.listen += counts.listen;
}

const totalQuestions = Object.values(totals).reduce((sum, value) => sum + value, 0);
assert(totalQuestions > 30000);
assert(totals.listen > 0);

// ---------------------------------------------------------------
// 词库体检：防止机械数据错误回潮（2026-11-30 清洗后新增）
// ---------------------------------------------------------------
const byWord = new Map(words.map((entry) => [entry.word, entry]));
const normPos = (pos) => String(pos || '').replace(/\.$/, '').trim().toLowerCase();
const meaningKey = (item) =>
  `${normPos(item.pos)}|${String(item.meaning || '').replace(/\s+/g, '').replace(/,/g, '，')}`;

for (const entry of words) {
  assert.ok(Array.isArray(entry.meanings) && entry.meanings.length >= 2, `${entry.word}: 至少 2 个义项`);
  const ranks = entry.meanings.map((m) => m.frequencyRank).sort((a, b) => a - b);
  ranks.forEach((rank, index) => {
    assert.equal(rank, index + 1, `${entry.word}: frequencyRank 必须从 1 连续`);
  });
  const seen = new Set();
  for (const meaning of entry.meanings) {
    const key = meaningKey(meaning);
    assert.ok(!seen.has(key), `${entry.word}: 不允许同一词内出现完全相同的释义（${meaning.pos} ${meaning.meaning}）`);
    seen.add(key);
  }
}
console.log('  ✓ 全库 2868 词：义项 ≥2、frequencyRank 连续、同词无完全重复释义');

for (const [word, expectedPos] of [['advisable', 'a'], ['respective', 'a']]) {
  const entry = byWord.get(word);
  assert.ok(entry, `${word} 必须存在`);
  const primary = entry.meanings.find((m) => m.frequencyRank === 1);
  assert.equal(normPos(primary.pos), expectedPos, `${word} 首位词性应为 ${expectedPos}.`);
}
console.log('  ✓ advisable / respective 首位词性已修正为 a.');

for (const word of ['sacrifice', 'voyage']) {
  const entry = byWord.get(word);
  assert.ok(entry, `${word} 必须存在`);
  const text = entry.meanings.map((m) => m.meaning).join('|');
  assert.ok(!text.includes('南祭'), `${word} 不应包含乱码「南祭」`);
  assert.ok(!text.includes('航空字'), `${word} 不应包含乱码「航空字」`);
}
console.log('  ✓ sacrifice / voyage 已修掉「南祭」「航空字」');

// 已知的核心排序修正：这些词的首位必须是表中的核心义
const expectedPrimary = {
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
for (const [word, meaning] of Object.entries(expectedPrimary)) {
  const entry = byWord.get(word);
  assert.ok(entry, `${word} 必须存在`);
  const primary = entry.meanings.find((m) => m.frequencyRank === 1);
  assert.equal(primary.meaning, meaning, `${word} 的首位释义应为「${meaning}」`);
}
console.log(`  ✓ ${Object.keys(expectedPrimary).length} 个核心词的首位释义已按规则修正`);

// 错别字防回潮：这些字符串严禁再出现在任何释义里
const FORBIDDEN_MEANINGS = [
  '消像', '密蜂', '办界', '装钉', '包箱', '遮敝', '剌穿', '顶蓬',
  '拆苦', '娇揉', '帐目', '浆湖', '英磅', '搭挡', '麦杆', '不象',
  '映象', '被褥', '咖啡茶',
];
for (const entry of words) {
  for (const meaning of entry.meanings) {
    for (const bad of FORBIDDEN_MEANINGS) {
      assert.ok(
        !meaning.meaning.includes(bad),
        `${entry.word}: 释义「${meaning.meaning}」仍含错误串「${bad}」`
      );
    }
  }
}
console.log(`  ✓ 全库 ${words.length} 词扫描：${FORBIDDEN_MEANINGS.length} 个历史错别字串均未复活`);

// 词性修正防回潮
for (const [word, expectedPos] of [
  ['gratitude', 'n'],
  ['magnificent', 'a'],
  ['naval', 'a'],
  ['stale', 'a'],
  ['reception', 'n'],
]) {
  const entry = byWord.get(word);
  assert.ok(entry, `${word} 必须存在`);
  const primary = entry.meanings.find((item) => item.frequencyRank === 1);
  assert.equal(normPos(primary.pos), expectedPos, `${word} 首位词性应为 ${expectedPos}.`);
}
console.log('  ✓ gratitude / magnificent / naval / stale / reception 词性正确（n./a./a./a./n.）');

// 「考点拆分」：英译中选项里，本词只能出现一张卡（否则会出现多个正确答案）
let checkedCards = 0;
for (let i = 0; i < 3000; i += 1) {
  const entry = words[Math.floor(Math.random() * words.length)];
  const question = buildQuestion(entry, words, 'en2zh');
  const ownCards = meaningCards(entry).map((card) => card.text);
  const hits = question.options.filter((option) => ownCards.includes(option));
  assert.equal(hits.length, 1, `${entry.word}: 选项里出现了本词的 ${hits.length} 张卡片（多重正确答案）`);
  checkedCards += 1;
}
console.log(`  ✓ 随机 ${checkedCards} 道英译中：正确项恒为本词唯一一张词性卡片，干扰项不撞同词其他义项`);

// 多义词的多个词性都应有机会成为考点（随机抽取覆盖）
const overall = byWord.get('overall');
const overallCards = meaningCards(overall).map((card) => card.text);
assert(overallCards.length >= 2, 'overall 必须按词性拆成多张卡片');
const seenCards = new Set();
for (let i = 0; i < 60; i += 1) {
  const question = buildQuestion(overall, words, 'en2zh');
  const hit = question.options.find((option) => overallCards.includes(option));
  assert(hit, 'overall 的卡片必须出现在选项里');
  seenCards.add(hit);
}
assert.equal(seenCards.size, overallCards.length, 'overall 的所有词性卡片都应有机会被抽中');
console.log(`  ✓ 多义词（overall）的 ${overallCards.length} 张词性卡片均会作为考点出现：${[...seenCards].join(' / ')}`);

console.log(
  `  ✓ 混合题型压力测试：${totalQuestions} 道题（英译中 ${totals.en2zh} / 中译英 ${totals.zh2en} / 听音选词 ${totals.listen}），题干与选项零错配`
);
console.log('  ✓ 10 题固定 5/3/2；25 题固定 5 道听音选词，英译中 12/13 道随机');
console.log('\n混合题型测试全部通过。');
