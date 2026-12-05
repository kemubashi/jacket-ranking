/*!
 * 羽榜 DownRank — 共享逻辑层
 * 评分模型 / 主题切换 / 雷达图 / 对比清单 / 通用渲染
 */
window.DR = (function () {
  'use strict';

  var D = window.DOWNRANK;

  /* ---------------------------------------------------------- 基础工具 */
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function byId(id) {
    for (var i = 0; i < D.BRANDS.length; i++) if (D.BRANDS[i].id === id) return D.BRANDS[i];
    return null;
  }
  function cat(id) {
    for (var i = 0; i < D.CATEGORIES.length; i++) if (D.CATEGORIES[i].id === id) return D.CATEGORIES[i];
    return null;
  }
  function catNames(ids) {
    return (ids || []).map(function (id) { var c = cat(id); return c ? c.name : id; });
  }

  /* ---------------------------------------------------------- 评分模型 */
  var WEIGHT_KEYS = D.DIMENSIONS.map(function (d) { return d.id; });

  /** 综合分 = Σ(维度分 × 权重) / Σ权重；权重全为 0 时退化为等权平均 */
  function overall(brand, weights) {
    var w = weights || D.DEFAULT_WEIGHTS;
    var sum = 0, total = 0;
    for (var i = 0; i < WEIGHT_KEYS.length; i++) {
      var k = WEIGHT_KEYS[i];
      var wi = typeof w[k] === 'number' ? w[k] : 0;
      sum += (brand.scores[k] || 0) * wi;
      total += wi;
    }
    if (total <= 0) {
      var s = 0;
      for (var j = 0; j < WEIGHT_KEYS.length; j++) s += brand.scores[WEIGHT_KEYS[j]] || 0;
      return s / WEIGHT_KEYS.length;
    }
    return sum / total;
  }
  function fmt(n, digits) { return Number(n).toFixed(digits == null ? 1 : digits); }

  /** 返回带 rank / score 的排序结果 */
  function ranked(list, weights, sortKey) {
    var rows = (list || D.BRANDS).map(function (b) {
      return { brand: b, score: overall(b, weights) };
    });
    if (sortKey && sortKey !== 'overall') {
      rows.sort(function (a, b) {
        var d = (b.brand.scores[sortKey] || 0) - (a.brand.scores[sortKey] || 0);
        return d !== 0 ? d : b.score - a.score;
      });
    } else {
      rows.sort(function (a, b) { return b.score - a.score; });
    }
    rows.forEach(function (r, i) { r.rank = i + 1; });
    return rows;
  }

  function rankClass(rank) { return rank === 1 ? 'r1' : rank === 2 ? 'r2' : rank === 3 ? 'r3' : ''; }
  function priceText(b) {
    return '¥' + b.priceMin.toLocaleString('zh-CN') + '–' + b.priceMax.toLocaleString('zh-CN');
  }
  function priceShort(b) {
    function k(v) { return v >= 1000 ? (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + 'k' : v; }
    return '¥' + k(b.priceMin) + '–' + k(b.priceMax);
  }
  function markStyle(b, size) {
    var s = size ? 'width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.4) + 'px;' : '';
    return s + 'background:linear-gradient(140deg,' + b.color + ' 0%, ' + shade(b.color, -26) + ' 100%)';
  }
  /** 颜色加深/减淡 */
  function shade(hex, amt) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var num = parseInt(h, 16);
    var r = Math.min(255, Math.max(0, (num >> 16) + amt));
    var g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amt));
    var bl = Math.min(255, Math.max(0, (num & 255) + amt));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }

  /* ---------------------------------------------------------- 本地存储 */
  var COMPARE_KEY = 'downrank.compare.v1';
  function store(key, val) {
    try {
      if (val === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, val);
    } catch (e) { /* file:// 或隐私模式下静默降级 */ }
    return null;
  }
  function getCompare() {
    var raw = store(COMPARE_KEY);
    if (!raw) return [];
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (id) { return !!byId(id); }).slice(0, 3);
    } catch (e) { return []; }
  }
  function setCompare(ids) {
    store(COMPARE_KEY, JSON.stringify(ids.slice(0, 3)));
    emit('downrank:compare', { ids: ids });
  }
  function inCompare(id) { return getCompare().indexOf(id) > -1; }
  /** 返回 {ok:boolean, reason:string} */
  function toggleCompare(id) {
    var ids = getCompare();
    var i = ids.indexOf(id);
    if (i > -1) { ids.splice(i, 1); setCompare(ids); return { ok: true, reason: 'removed' }; }
    if (ids.length >= 3) return { ok: false, reason: 'full' };
    ids.push(id); setCompare(ids); return { ok: true, reason: 'added' };
  }
  function clearCompare() { setCompare([]); }

  /* ---------------------------------------------------------- 事件总线 */
  function emit(name, detail) {
    try { document.dispatchEvent(new CustomEvent(name, { detail: detail })); } catch (e) {}
  }
  function on(name, fn) { document.addEventListener(name, fn); }

  /* ---------------------------------------------------------- 主题 */
  var THEME_KEY = 'downrank.theme';
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    store(THEME_KEY, t);
    qsa('[data-theme-toggle]').forEach(function (btn) {
      btn.textContent = t === 'dark' ? '☀' : '☾';
      btn.setAttribute('aria-label', t === 'dark' ? '切换到浅色主题' : '切换到深色主题');
    });
    emit('downrank:theme', { theme: t });
  }
  function initTheme() {
    var saved = store(THEME_KEY);
    if (!saved) {
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      saved = prefersDark ? 'dark' : 'light';
    }
    applyTheme(saved);
    qsa('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      });
    });
  }
  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  /* ---------------------------------------------------------- 提示条 */
  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.setAttribute('role', 'status');
      toastEl.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%) translateY(12px);' +
        'background:#0a1020;color:#fff;padding:11px 20px;border-radius:999px;font-size:14px;font-weight:600;' +
        'box-shadow:0 12px 30px -10px rgba(0,0,0,.6);z-index:200;opacity:0;pointer-events:none;' +
        'transition:opacity .22s,transform .22s;max-width:90vw;text-align:center';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    requestAnimationFrame(function () {
      toastEl.style.opacity = '1';
      toastEl.style.transform = 'translateX(-50%) translateY(0)';
    });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.style.opacity = '0';
      toastEl.style.transform = 'translateX(-50%) translateY(12px)';
    }, 2200);
  }

  /* ---------------------------------------------------------- 雷达图 */
  function radar(canvas, series, opts) {
    if (!canvas || !canvas.getContext) return;
    opts = opts || {};
    var dpr = window.devicePixelRatio || 1;
    var size = opts.size || 300;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    var cx = size / 2, cy = size / 2 + 4;
    var R = size / 2 - (opts.padding || 60);
    var axes = D.DIMENSIONS.length;
    var max = 10;
    var lineColor = cssVar('--line') || '#dde4ef';
    var muteColor = cssVar('--text-mute') || '#75839b';
    var textColor = cssVar('--text') || '#101828';

    function pt(i, val) {
      var a = -Math.PI / 2 + (i * 2 * Math.PI) / axes;
      var d = (val / max) * R;
      return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
    }

    /* 网格 */
    ctx.lineWidth = 1;
    for (var lv = 2; lv <= max; lv += 2) {
      ctx.beginPath();
      for (var i = 0; i < axes; i++) {
        var p = pt(i, lv);
        if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]);
      }
      ctx.closePath();
      ctx.strokeStyle = lv === max ? lineColor : lineColor;
      ctx.globalAlpha = lv === max ? 1 : 0.55;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    /* 轴线 */
    for (var k = 0; k < axes; k++) {
      var e = pt(k, max);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(e[0], e[1]);
      ctx.strokeStyle = lineColor; ctx.globalAlpha = .6; ctx.stroke(); ctx.globalAlpha = 1;
    }
    /* 数据多边形 */
    (series || []).forEach(function (s, si) {
      var color = s.color || '#1f7ae0';
      ctx.beginPath();
      for (var i2 = 0; i2 < axes; i2++) {
        var key = D.DIMENSIONS[i2].id;
        var val = s.scores[key] || 0;
        var p2 = pt(i2, val);
        if (i2 === 0) ctx.moveTo(p2[0], p2[1]); else ctx.lineTo(p2[0], p2[1]);
      }
      ctx.closePath();
      var grd = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      grd.addColorStop(0, hexA(color, .34));
      grd.addColorStop(1, hexA(color, .12));
      ctx.fillStyle = grd; ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
      for (var i3 = 0; i3 < axes; i3++) {
        var p3 = pt(i3, s.scores[D.DIMENSIONS[i3].id] || 0);
        ctx.beginPath(); ctx.arc(p3[0], p3[1], 2.8, 0, Math.PI * 2);
        ctx.fillStyle = color; ctx.fill();
        ctx.strokeStyle = cssVar('--bg-elev') || '#fff'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      if (si === 0) { /* 只画一次标注 */ }
    });
    /* 轴标签：一律居中于轴末端，避免长标签（含数值）被画布裁切 */
    ctx.font = '600 11.5px ' + (cssVar('--font') || 'sans-serif');
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    for (var i4 = 0; i4 < axes; i4++) {
      var a4 = -Math.PI / 2 + (i4 * 2 * Math.PI) / axes;
      var lx = cx + Math.cos(a4) * (R + 26);
      var ly = cy + Math.sin(a4) * (R + 20);
      var name = D.DIMENSIONS[i4].short;
      var val0 = series && series[0] ? (series[0].scores[D.DIMENSIONS[i4].id] || 0) : null;
      var label = val0 != null && series.length === 1 ? name + ' ' + fmt(val0) : name;
      ctx.fillStyle = series.length === 1 ? textColor : muteColor;
      ctx.fillText(label, lx, ly);
    }
  }
  function hexA(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ---------------------------------------------------------- 组件渲染 */
  function brandCard(row, opts) {
    opts = opts || {};
    var b = row.brand || row;
    var w = opts.weights;
    var score = row.score != null ? row.score : overall(b, w);
    var rank = row.rank;
    return '' +
      '<article class="card brand-card">' +
      '<div class="head">' +
      '<span class="brand-mark" style="' + markStyle(b) + '">' + esc(b.mark) + '</span>' +
      '<span><span class="nm">' + esc(b.name) + '</span><span class="en" style="display:block">' + esc(b.nameEn) + '</span></span>' +
      (rank ? '<span class="rank-tag">#' + rank + '</span>' : '') +
      '</div>' +
      '<div class="spec-row">' +
      '<span>' + esc(b.fillType) + ' <b>' + b.fillPower + 'FP</b></span>' +
      '<span>绒子 <b>' + b.downRatio + '%</b></span>' +
      '<span><b>' + fmt(score) + '</b> 分</span>' +
      '</div>' +
      '<p>' + esc(b.summary.length > 62 ? b.summary.slice(0, 62) + '…' : b.summary) + '</p>' +
      '<div class="foot">' +
      '<span class="price">' + priceShort(b) + '</span>' +
      '<a class="btn btn-ghost btn-sm" style="margin-left:auto" href="brand.html?id=' + b.id + '">看详情</a>' +
      '<button class="btn btn-primary btn-sm" type="button" data-compare="' + b.id + '">' + (inCompare(b.id) ? '已在对比' : '加对比') + '</button>' +
      '</div>' +
      '</article>';
  }

  function dimList(brand, weights) {
    return '<div class="dim-list">' + D.DIMENSIONS.map(function (d) {
      var v = brand.scores[d.id] || 0;
      return '<div class="dim"><span>' + esc(d.name) + '</span>' +
        '<span class="track"><i style="width:' + (v * 10) + '%"></i></span>' +
        '<b>' + fmt(v) + '</b></div>';
    }).join('') + '</div>';
  }

  function pillList(b) {
    return (b.tags || []).map(function (t, i) {
      var cls = i === 0 ? 'pill-ice' : i === 1 ? 'pill-warm' : '';
      return '<span class="pill ' + cls + '">' + esc(t) + '</span>';
    }).join('');
  }

  function catPills(b) {
    return (b.categories || []).map(function (id) {
      var c = cat(id);
      return c ? '<span class="pill">' + esc(c.name) + '</span>' : '';
    }).join('');
  }

  /** 绑定所有 [data-compare] 按钮 */
  function bindCompareButtons(root) {
    qsa('[data-compare]', root).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = toggleCompare(btn.getAttribute('data-compare'));
        if (!res.ok) { toast('对比栏已满（最多 3 个），先移除一个吧'); return; }
        var b = byId(btn.getAttribute('data-compare'));
        toast(res.reason === 'added' ? '已加入对比：' + b.name : '已移出对比：' + b.name);
        if (res.reason === 'added') btn.textContent = '已在对比';
        else btn.textContent = '加对比';
        refreshCompareBadge();
      });
    });
    refreshCompareBadge();
  }
  function refreshCompareBadge() {
    var n = getCompare().length;
    qsa('[data-compare-count]').forEach(function (el) {
      el.textContent = n ? String(n) : '';
      el.style.display = n ? '' : 'none';
    });
  }

  /* ---------------------------------------------------------- 顶栏 */
  function initChrome() {
    initTheme();
    var t = qs('[data-nav-toggle]');
    var nav = qs('.main-nav');
    if (t && nav) {
      t.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        t.setAttribute('aria-expanded', String(open));
      });
    }
    /* 当前页高亮 */
    var here = location.pathname.split('/').pop() || 'index.html';
    qsa('.main-nav a').forEach(function (a) {
      var target = a.getAttribute('href').split('?')[0];
      if (target === here) a.setAttribute('aria-current', 'page');
    });
    var y = qs('[data-year]');
    if (y) y.textContent = String(new Date().getFullYear());
    on('downrank:compare', refreshCompareBadge);
  }

  /* 数字滚动（首屏统计用）；带兜底：动画被节流或中断时也保证落到终值 */
  function countUp(el, to, digits) {
    var d = digits || 0;
    var finalText = d === 0 && Math.abs(to) >= 10000 ? to.toLocaleString('zh-CN') : fmt(to, d);
    var start = (window.performance && performance.now) ? performance.now() : 0;
    var dur = 900, done = false;
    function finish() {
      if (done) return;
      done = true;
      el.textContent = finalText;
    }
    function tick(now) {
      if (done) return;
      var p = Math.min(1, (now - start) / dur);
      if (!(p >= 0)) p = 1;
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(to * eased, d);
      if (p < 1) requestAnimationFrame(tick); else finish();
    }
    el.textContent = fmt(0, d);
    requestAnimationFrame(tick);
    setTimeout(finish, dur + 200); /* 后台标签页 rAF 被节流时的兜底 */
  }

  return {
    data: D,
    qs: qs, qsa: qsa, esc: esc, byId: byId, cat: cat, catNames: catNames,
    overall: overall, ranked: ranked, fmt: fmt, WEIGHT_KEYS: WEIGHT_KEYS,
    rankClass: rankClass, priceText: priceText, priceShort: priceShort, markStyle: markStyle,
    getCompare: getCompare, setCompare: setCompare, toggleCompare: toggleCompare,
    inCompare: inCompare, clearCompare: clearCompare,
    on: on, emit: emit, applyTheme: applyTheme, cssVar: cssVar, toast: toast,
    radar: radar, hexA: hexA,
    brandCard: brandCard, dimList: dimList, pillList: pillList, catPills: catPills,
    bindCompareButtons: bindCompareButtons, refreshCompareBadge: refreshCompareBadge,
    initChrome: initChrome, countUp: countUp
  };
})();
