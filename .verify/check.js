/* 羽榜 DownRank — 无浏览器验证脚本
 * A) 数据完整性  B) 评分数学  C) 页面 id 契约（HTML ↔ JS）
 * 运行：node .verify/check.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
let fails = 0, warns = 0;
const ok = (m) => console.log('  ok   ' + m);
const bad = (m) => { fails++; console.log('  FAIL ' + m); };
const warn = (m) => { warns++; console.log('  warn ' + m); };
const head = (m) => console.log('\n== ' + m + ' ==');

/* ---------------------------------------------------- 装载环境 */
const storeData = {};
const sandbox = {
  console,
  window: {},
  document: {
    documentElement: { setAttribute() {}, getAttribute: () => 'light' },
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    createElement: () => ({ style: {}, setAttribute() {}, appendChild() {} }),
    body: { appendChild() {} },
    dispatchEvent() {}
  },
  localStorage: {
    getItem: (k) => (k in storeData ? storeData[k] : null),
    setItem: (k, v) => { storeData[k] = String(v); }
  },
  getComputedStyle: () => ({ getPropertyValue: () => '' }),
  requestAnimationFrame: (fn) => fn(0),
  performance: { now: () => 0 },
  matchMedia: () => ({ matches: false }),
  CustomEvent: function () {},
  URLSearchParams,
  location: { pathname: '/index.html', search: '' },
  history: { replaceState() {} }
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
const ctx = vm.createContext(sandbox);
for (const f of ['assets/js/data.js', 'assets/js/ui.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
}
const D = sandbox.DOWNRANK;
const DR = sandbox.DR;

/* ---------------------------------------------------- A) 数据完整性 */
head('A. 数据完整性');
const catIds = new Set(D.CATEGORIES.map(c => c.id));
const dimIds = new Set(D.DIMENSIONS.map(d => d.id));
const seen = new Set();
let priceMin = Infinity, priceMax = 0;
D.BRANDS.forEach(b => {
  const tag = b.name || b.id;
  if (seen.has(b.id)) bad('重复 id: ' + b.id); else seen.add(b.id);
  ['name', 'nameEn', 'mark', 'color', 'country', 'founded', 'summary', 'flagship', 'bestFor', 'specNote']
    .forEach(k => { if (!b[k]) bad(tag + ' 缺少字段 ' + k); });
  if (!/^#[0-9a-f]{6}$/i.test(b.color)) bad(tag + ' color 格式异常: ' + b.color);
  if (!(b.priceMin > 0 && b.priceMin <= b.priceMax)) bad(tag + ' 价格区间异常');
  if (!(b.fillPower >= 400 && b.fillPower <= 1000)) bad(tag + ' 蓬松度异常: ' + b.fillPower);
  if (!(b.downRatio >= 50 && b.downRatio <= 100)) bad(tag + ' 绒子含量异常');
  if (!['鹅绒', '鸭绒'].includes(b.fillType)) bad(tag + ' 羽绒类型异常: ' + b.fillType);
  if (!b.categories.length) bad(tag + ' 未绑定场景');
  b.categories.forEach(c => { if (!catIds.has(c)) bad(tag + ' 未知场景 ' + c); });
  Object.keys(b.scores).forEach(k => {
    if (!dimIds.has(k)) bad(tag + ' 未知维度 ' + k);
    const v = b.scores[k];
    if (!(v >= 0 && v <= 10)) bad(tag + ' 维度分数越界 ' + k + '=' + v);
  });
  dimIds.forEach(k => { if (typeof b.scores[k] !== 'number') bad(tag + ' 缺少维度 ' + k); });
  if (!Array.isArray(b.pros) || !b.pros.length) bad(tag + ' 缺少优点');
  if (!Array.isArray(b.cons) || !b.cons.length) bad(tag + ' 缺少缺点');
  if (!Array.isArray(b.models) || !b.models.length) bad(tag + ' 缺少型号');
  priceMin = Math.min(priceMin, b.priceMin);
  priceMax = Math.max(priceMax, b.priceMax);
});
const wSum = Object.values(D.DEFAULT_WEIGHTS).reduce((a, b) => a + b, 0);
if (Math.abs(wSum - 1) > 1e-9) bad('默认权重合计 ≠ 1：' + wSum);
if (Object.keys(D.DEFAULT_WEIGHTS).length !== D.DIMENSIONS.length) bad('权重维度数与维度表不一致');
D.BOARDS.forEach(b => {
  if (!b.weights) return;
  const s = Object.values(b.weights).reduce((a, c) => a + c, 0);
  if (Math.abs(s - 1) > 1e-9) bad('榜单「' + b.name + '」权重合计 ≠ 1：' + s);
  Object.keys(b.weights).forEach(k => { if (!dimIds.has(k)) bad('榜单「' + b.name + '」未知维度 ' + k); });
});
ok('品牌数 ' + D.BRANDS.length + ' · 场景 ' + D.CATEGORIES.length + ' · 维度 ' + D.DIMENSIONS.length +
   ' · 榜单 ' + D.BOARDS.length + ' · 价格跨度 ¥' + priceMin + '–' + priceMax);

/* ---------------------------------------------------- B) 评分数学 */
head('B. 评分数学');
const bos = DR.byId('bosideng');
const manual = (9.2 * .30 + 8.8 * .22 + 8.4 * .20 + 8.2 * .16 + 8.6 * .12) / 1;
if (Math.abs(DR.overall(bos) - manual) > 1e-9) bad('overall 加权计算错误：' + DR.overall(bos) + ' ≠ ' + manual);
else ok('加权公式正确：波司登 = ' + DR.fmt(DR.overall(bos)));

// 归一化：权重整体放大 10 倍，结果应不变
const ten = {}; Object.keys(D.DEFAULT_WEIGHTS).forEach(k => ten[k] = D.DEFAULT_WEIGHTS[k] * 10);
if (Math.abs(DR.overall(bos, ten) - manual) > 1e-9) bad('权重未正确归一化');
else ok('权重自动归一化正确（×10 后结果不变）');

// 全 0 权重退化为等权平均
const zero = { warmth: 0, material: 0, value: 0, design: 0, service: 0 };
const eq = (9.2 + 8.8 + 8.4 + 8.2 + 8.6) / 5;
if (Math.abs(DR.overall(bos, zero) - eq) > 1e-9) bad('零权重未退化为等权平均');
else ok('零权重退化为等权平均 = ' + DR.fmt(eq));

// 排序单调性 & 名次连续
const ranked = DR.ranked(D.BRANDS, D.DEFAULT_WEIGHTS, 'overall');
let mono = true;
for (let i = 1; i < ranked.length; i++) if (ranked[i].score > ranked[i - 1].score + 1e-9) mono = false;
ranked.forEach((r, i) => { if (r.rank !== i + 1) bad('名次不连续 @' + i); });
if (!mono) bad('综合分未按降序排列'); else ok('排序降序 · 名次 1–' + ranked.length + ' 连续');
ok('默认权重 Top 5：' + ranked.slice(0, 5).map(r => r.rank + '.' + r.brand.name + '(' + DR.fmt(r.score) + ')').join('  '));

// 不同榜单视角应产生不同第一名（验证「换视角换冠军」这一核心卖点）
const champs = D.BOARDS.map(b => {
  const r = DR.ranked(D.BRANDS, b.weights || D.DEFAULT_WEIGHTS, 'overall')[0];
  return b.name + ' → ' + r.brand.name;
});
const uniq = new Set(champs.map(c => c.split('→')[1].trim()));
if (uniq.size < 3) bad('榜单视角区分度过低，只有 ' + uniq.size + ' 个不同冠军');
else ok('六套权重产生 ' + uniq.size + ' 个不同冠军');
champs.forEach(c => console.log('       ' + c));

// 维度排序
const byWarmth = DR.ranked(D.BRANDS, D.DEFAULT_WEIGHTS, 'warmth');
let w = true;
for (let i = 1; i < byWarmth.length; i++) if (byWarmth[i].brand.scores.warmth > byWarmth[i - 1].brand.scores.warmth + 1e-9) w = false;
if (!w) bad('按保暖排序失败'); else ok('按单维度排序正确，保暖第一 = ' + byWarmth[0].brand.name);

/* ---------------------------------------------------- C) 对比清单 */
head('C. 对比清单（本地存储）');
DR.clearCompare();
ok('加入 1：' + DR.toggleCompare('bosideng').reason);
DR.toggleCompare('canadagoose'); DR.toggleCompare('monz');
let blocked = DR.toggleCompare('arcteryx');
if (DR.getCompare().length !== 3) bad('对比上限未生效，当前 ' + DR.getCompare().length);
else ok('上限 3 生效：' + DR.getCompare().join(','));
DR.toggleCompare('bosideng');
if (DR.getCompare().includes('bosideng')) bad('移除失败'); else ok('移除后剩余 ' + DR.getCompare().length + ' 个');
DR.clearCompare();
if (DR.getCompare().length !== 0) bad('清空失败'); else ok('清空成功');

/* ---------------------------------------------------- D) HTML ↔ JS id 契约 */
head('D. 页面 id 契约');
const DYNAMIC = new Set(['catAll', 'radar1']); // 由脚本运行时注入的元素
const pages = [
  ['index.html', ['assets/js/index.js']],
  ['ranking.html', ['assets/js/ranking.js']],
  ['brand.html', ['assets/js/brand.js']],
  ['compare.html', ['assets/js/compare.js']],
  ['about.html', []]
];
pages.forEach(([html, scripts]) => {
  const h = fs.readFileSync(path.join(root, html), 'utf8');
  const htmlIds = new Set([...h.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
  const refs = new Set();
  ['assets/js/ui.js', ...scripts].forEach(s => {
    const js = fs.readFileSync(path.join(root, s), 'utf8');
    [...js.matchAll(/\[id="([^"'+]+)"\]/g)].forEach(m => refs.add(m[1]));
  });
  const missing = [...refs].filter(id => !htmlIds.has(id) && !DYNAMIC.has(id));
  if (missing.length) bad(html + ' 缺少脚本引用的 id：' + missing.join(', '));
  else ok(html + ' · 脚本引用 ' + refs.size + ' 个 id 全部存在');

  // 资源与内链检查
  [...h.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1]).forEach(u => {
    if (/^(https?:|data:|#|mailto:)/.test(u)) return;
    const target = u.split('?')[0].split('#')[0];
    if (!target) return;
    if (!fs.existsSync(path.join(root, target))) bad(html + ' 死链：' + u);
  });
  // 每个页面都必须有脚本标签、页脚免责声明、对比计数占位
  if (!/<script src="assets\/js\/data\.js">/.test(h)) bad(html + ' 缺少 data.js 引用');
  if (!/免责|演示|非官方|不销售/.test(h)) warn(html + ' 未发现免责声明文案');
});

/* ---------------------------------------------------- E) HTML 标签闭合 */
head('E. HTML 标签闭合');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr', 'path', 'rect', 'circle', 'text', 'use', 'stop',
  'polygon', 'line', 'polyline', 'ellipse']);
function balance(html, file) {
  const s = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/"[^"]*"/g, '""')
    .replace(/'[^']*'/g, "''");
  const stack = [];
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(s))) {
    const closing = m[1] === '/';
    const name = m[2].toLowerCase();
    if (VOID.has(name) || m[4] === '/') continue;
    if (!closing) stack.push(name);
    else if (!stack.length) return '<' + file + '> 多余的闭合标签 </' + name + '>';
    else if (stack[stack.length - 1] !== name) {
      return '<' + file + '> 闭合不匹配：期望 </' + stack[stack.length - 1] + '>，实际 </' + name + '>';
    } else stack.pop();
  }
  return stack.length ? '<' + file + '> 未闭合标签：' + stack.join(' > ') : null;
}
['index.html', 'ranking.html', 'brand.html', 'compare.html', 'about.html'].forEach(f => {
  const err = balance(fs.readFileSync(path.join(root, f), 'utf8'), f);
  if (err) bad(err); else ok(f + ' 标签闭合正确');
});

/* ---------------------------------------------------- 汇总 */
console.log('\n' + '='.repeat(48));
console.log(fails === 0 ? '全部通过 ✅  （警告 ' + warns + ' 条）' : '存在 ' + fails + ' 个问题 ❌');
process.exit(fails === 0 ? 0 : 1);
