/*!
 * 羽榜 DownRank — 首页逻辑
 */
(function () {
  'use strict';

  var D = window.DR.data;
  var $ = window.DR.qs;
  var boardId = 'overall';
  var weights = assign({}, D.DEFAULT_WEIGHTS);

  function assign(a, b) {
    for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) a[k] = b[k];
    return a;
  }
  function findBoard(id) {
    for (var i = 0; i < D.BOARDS.length; i++) if (D.BOARDS[i].id === id) return D.BOARDS[i];
    return null;
  }

  /* -------------------------------------------------- 首屏 Top5 */
  function renderHeroTop() {
    var rows = window.DR.ranked(D.BRANDS, D.DEFAULT_WEIGHTS, 'overall').slice(0, 5);
    $('[id="heroTop"]').innerHTML = rows.map(function (r) {
      var b = r.brand;
      var cls = r.rank === 1 ? 'top1' : r.rank === 2 ? 'top2' : r.rank === 3 ? 'top3' : '';
      return '<a class="mini-row" href="brand.html?id=' + b.id + '">' +
        '<span class="mini-rank ' + cls + '">' + r.rank + '</span>' +
        '<span><span class="mini-name">' + window.DR.esc(b.name) + '</span>' +
        '<span class="mini-sub" style="display:block">' + window.DR.esc(b.fillType) + ' ' + b.fillPower +
        'FP · ' + window.DR.priceShort(b) + '</span></span>' +
        '<span class="mini-score">' + window.DR.fmt(r.score) + '</span>' +
        '</a>';
    }).join('');
  }

  /* -------------------------------------------------- 榜单视角切换 */
  function renderBoards() {
    var bar = $('[id="homeBoards"]');
    bar.innerHTML = D.BOARDS.map(function (b) {
      return '<button class="board-chip" type="button" data-board="' + b.id + '" aria-pressed="' +
        (boardId === b.id) + '">' + window.DR.esc(b.name) + '</button>';
    }).join('');
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-board]');
      if (!btn) return;
      boardId = btn.getAttribute('data-board');
      var b = findBoard(boardId);
      weights = assign({}, (b && b.weights) || D.DEFAULT_WEIGHTS);
      window.DR.qsa('[data-board]', bar).forEach(function (el) {
        el.setAttribute('aria-pressed', String(el.getAttribute('data-board') === boardId));
      });
      renderTop();
    });
  }

  function renderTop() {
    var board = findBoard(boardId);
    var rows = window.DR.ranked(D.BRANDS, weights, 'overall').slice(0, 4);
    $('[id="homeTop"]').innerHTML = rows.map(function (r) {
      return window.DR.brandCard(r, { weights: weights });
    }).join('');
    window.DR.bindCompareButtons($('[id="homeTop"]'));
    $('[id="homeNote"]').textContent = '「' + (board ? board.name : '综合榜') + '」权重：' +
      D.DIMENSIONS.map(function (d) {
        var w = (board && board.weights ? board.weights : D.DEFAULT_WEIGHTS)[d.id];
        return d.name + ' ' + Math.round(w * 100) + '%';
      }).join(' · ') + '　—— 榜单说明：' + (board ? board.desc : '');
  }

  /* -------------------------------------------------- 场景入口 */
  function renderCats() {
    $('[id="catGrid"]').innerHTML = D.CATEGORIES.map(function (c) {
      var list = D.BRANDS.filter(function (b) { return b.categories.indexOf(c.id) > -1; });
      var top = window.DR.ranked(list, D.DEFAULT_WEIGHTS, 'overall')[0];
      return '<a class="card brand-card" href="ranking.html?cat=' + c.id + '">' +
        '<div class="head">' +
        '<span class="brand-mark" style="' + window.DR.markStyle({ color: '#1f7ae0' }) + '">' +
        window.DR.esc(c.name.slice(0, 1)) + '</span>' +
        '<span><span class="nm">' + window.DR.esc(c.name) + '</span>' +
        '<span class="en" style="display:block">' + window.DR.esc(c.en) + '</span></span>' +
        '<span class="rank-tag">' + list.length + ' 个品牌</span>' +
        '</div>' +
        '<p>' + window.DR.esc(c.desc) + '</p>' +
        '<div class="foot">' +
        '<span class="sub" style="font-size:12.5px;color:var(--text-mute)">场景首选：' +
        (top ? '<b style="color:var(--text)">' + window.DR.esc(top.brand.name) + '</b>' : '—') + '</span>' +
        '<span style="margin-left:auto;color:var(--ice);font-weight:700;font-size:13px">进入榜单 →</span>' +
        '</div>' +
        '</a>';
    }).join('');
  }

  /* -------------------------------------------------- 首屏数字 */
  function renderStats() {
    var prices = D.BRANDS.map(function (b) { return b.priceMax; });
    var span = Math.max.apply(null, prices) - Math.min.apply(null, D.BRANDS.map(function (b) { return b.priceMin; }));
    var map = {
      brands: D.BRANDS.length,
      boards: D.BOARDS.length,
      dims: D.DIMENSIONS.length,
      price: Math.round(span / 100) * 100
    };
    window.DR.qsa('[data-stat]').forEach(function (el) {
      window.DR.countUp(el, map[el.getAttribute('data-stat')] || 0, 0);
    });
  }

  /* -------------------------------------------------- 启动 */
  window.DR.initChrome();
  renderHeroTop();
  renderBoards();
  renderTop();
  renderCats();
  renderStats();
  window.DR.refreshCompareBadge();
})();
