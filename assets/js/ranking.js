/*!
 * 羽榜 DownRank — 榜单页逻辑
 * 权重滑杆 / 榜单预设 / 筛选 / 排序 / 表格与卡片双视图
 */
(function () {
  'use strict';

  var D = window.DR.data;

  var state = {
    board: 'overall',
    weights: assign({}, D.DEFAULT_WEIGHTS),
    cats: [],
    price: 'all',
    q: '',
    sort: 'overall',
    view: 'table'
  };

  function assign(a, b) {
    for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) a[k] = b[k];
    return a;
  }
  var $ = window.DR.qs;
  var SORTS = ['overall', 'warmth', 'material', 'value', 'design', 'service',
    'fillPower', 'priceAsc', 'priceDesc'];

  /* ------------------------------------------------------ 初始化 URL 参数 */
  function readUrl() {
    var p = new URLSearchParams(location.search);
    var b = p.get('board');
    if (b && findBoard(b)) state.board = b;
    var c = p.get('cat');
    if (c) state.cats = c.split(',').filter(function (id) { return !!window.DR.cat(id); });
    var s = p.get('sort');
    if (s && SORTS.indexOf(s) > -1) state.sort = s;
    var q = p.get('q');
    if (q) state.q = q;
  }
  function findBoard(id) {
    for (var i = 0; i < D.BOARDS.length; i++) if (D.BOARDS[i].id === id) return D.BOARDS[i];
    return null;
  }
  function syncUrl() {
    try {
      var p = new URLSearchParams();
      if (state.board !== 'overall') p.set('board', state.board);
      if (state.cats.length) p.set('cat', state.cats.join(','));
      if (state.sort !== 'overall') p.set('sort', state.sort);
      if (state.q) p.set('q', state.q);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    } catch (e) { /* file:// 下忽略 */ }
  }

  /* ------------------------------------------------------ 榜单预设 */
  function renderBoards() {
    var bar = $('[id="boardBar"]');
    bar.innerHTML = D.BOARDS.map(function (b) {
      return '<button class="board-chip" type="button" role="tab" data-board="' + b.id +
        '" aria-pressed="' + (state.board === b.id) + '">' + window.DR.esc(b.name) + '</button>';
    }).join('');
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-board]');
      if (!btn) return;
      applyBoard(btn.getAttribute('data-board'));
    });
  }

  function applyBoard(id) {
    var b = findBoard(id);
    if (!b) return;
    state.board = id;
    state.weights = assign({}, b.weights || D.DEFAULT_WEIGHTS);
    window.DR.qsa('[data-board]').forEach(function (el) {
      el.setAttribute('aria-pressed', String(el.getAttribute('data-board') === id));
    });
    syncSliders();
    render();
    window.DR.toast('已切换到「' + b.name + '」');
  }

  /* ------------------------------------------------------ 权重滑杆 */
  function renderSliders() {
    var box = $('[id="weightSliders"]');
    box.innerHTML = D.DIMENSIONS.map(function (d) {
      var v = Math.round((state.weights[d.id] || 0) * 100);
      return '<div class="slider-row">' +
        '<div class="top"><b>' + window.DR.esc(d.name) + '</b>' +
        '<span class="val" data-pct="' + d.id + '">' + v + '%</span></div>' +
        '<input type="range" min="0" max="100" step="1" value="' + v + '" data-w="' + d.id +
        '" aria-label="' + window.DR.esc(d.name) + '权重，0 到 100">' +
        '</div>';
    }).join('');

    box.addEventListener('input', function (e) {
      var input = e.target.closest('input[data-w]');
      if (!input) return;
      var key = input.getAttribute('data-w');
      state.weights[key] = Number(input.value) / 100;
      /* 如果拖出来的权重正好等于某个预设，就自动认领该预设 */
      state.board = matchPreset() || 'custom';
      window.DR.qsa('[data-board]').forEach(function (el) {
        el.setAttribute('aria-pressed', String(el.getAttribute('data-board') === state.board));
      });
      updatePercents();
      render();
    });

    $('[id="resetWeights"]').addEventListener('click', function () {
      state.weights = assign({}, D.DEFAULT_WEIGHTS);
      state.board = 'overall';
      window.DR.qsa('[data-board]').forEach(function (el) {
        el.setAttribute('aria-pressed', String(el.getAttribute('data-board') === 'overall'));
      });
      syncSliders(); render();
      window.DR.toast('已恢复默认权重');
    });
  }

  /** 当前权重是否与某个预设完全一致，是则返回该预设 id */
  function matchPreset() {
    for (var i = 0; i < D.BOARDS.length; i++) {
      var b = D.BOARDS[i];
      var w = b.weights || D.DEFAULT_WEIGHTS;
      var same = true;
      for (var j = 0; j < window.DR.WEIGHT_KEYS.length; j++) {
        var k = window.DR.WEIGHT_KEYS[j];
        if (Math.abs((state.weights[k] || 0) - (w[k] || 0)) > 0.001) { same = false; break; }
      }
      if (same) return b.id;
    }
    return null;
  }

  function syncSliders() {
    window.DR.qsa('input[data-w]').forEach(function (input) {
      var k = input.getAttribute('data-w');
      input.value = String(Math.round((state.weights[k] || 0) * 100));
    });
    updatePercents();
  }

  function updatePercents() {
    var total = 0;
    window.DR.WEIGHT_KEYS.forEach(function (k) { total += (state.weights[k] || 0); });
    window.DR.WEIGHT_KEYS.forEach(function (k) {
      var el = $('[data-pct="' + k + '"]');
      if (!el) return;
      var pct = total > 0 ? Math.round(((state.weights[k] || 0) / total) * 100) : 20;
      el.textContent = pct + '%';
    });
    var sum = Math.round(total * 100);
    var wrapEl = $('[id="weightTotal"]');
    $('[id="weightSum"]').textContent = sum + '%';
    wrapEl.classList.toggle('warn', total <= 0);
    wrapEl.querySelector('.bar i').style.width = Math.min(100, sum / 5) + '%';
  }

  /* ------------------------------------------------------ 筛选控件 */
  function renderCatChips() {
    var box = $('[id="catChips"]');
    box.innerHTML = D.CATEGORIES.map(function (c) {
      return '<button class="chip" type="button" data-cat="' + c.id + '" aria-pressed="false" title="' +
        window.DR.esc(c.desc) + '">' + window.DR.esc(c.name) + '</button>';
    }).join('') + '<button class="chip" type="button" id="catAll" aria-pressed="true">全部</button>';

    box.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-cat]');
      if (btn) {
        var id = btn.getAttribute('data-cat');
        var i = state.cats.indexOf(id);
        if (i > -1) state.cats.splice(i, 1); else state.cats.push(id);
        syncChips(); render(); return;
      }
      if (e.target.closest('#catAll')) { state.cats = []; syncChips(); render(); }
    });
  }
  function syncChips() {
    window.DR.qsa('[data-cat]').forEach(function (el) {
      el.setAttribute('aria-pressed', String(state.cats.indexOf(el.getAttribute('data-cat')) > -1));
    });
    var all = $('[id="catAll"]');
    all.setAttribute('aria-pressed', String(state.cats.length === 0));
  }

  function bindFilters() {
    var q = $('[id="q"]');
    q.value = state.q;
    var timer = null;
    q.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { state.q = q.value.trim(); render(); }, 120);
    });
    $('[id="price"]').addEventListener('change', function (e) {
      state.price = e.target.value; render();
    });
    $('[id="sort"]').addEventListener('change', function (e) {
      state.sort = e.target.value; render();
    });
    $('[id="viewTable"]').addEventListener('click', function () { setView('table'); });
    $('[id="viewCard"]').addEventListener('click', function () { setView('card'); });
  }
  function setView(v) {
    state.view = v;
    $('[id="viewTable"]').setAttribute('aria-pressed', String(v === 'table'));
    $('[id="viewCard"]').setAttribute('aria-pressed', String(v === 'card'));
    $('[id="boardBox"]').querySelector('.table-wrap').style.display = v === 'table' ? '' : 'none';
    var cards = $('[id="boardCards"]');
    cards.style.display = v === 'card' ? '' : 'none';
    render();
  }

  /* ------------------------------------------------------ 过滤 */
  function priceBand(b) {
    if (state.price === 'all') return true;
    var parts = state.price.split('-');
    var lo = Number(parts[0]), hi = Number(parts[1]);
    return b.priceMin <= hi && b.priceMax >= lo;
  }
  function matchCat(b) {
    if (!state.cats.length) return true;
    for (var i = 0; i < state.cats.length; i++) {
      if (b.categories.indexOf(state.cats[i]) > -1) return true;
    }
    return false;
  }
  function matchQuery(b) {
    if (!state.q) return true;
    var needle = state.q.toLowerCase();
    var hay = [b.name, b.nameEn, b.country, b.fillType, b.flagship, b.specNote]
      .concat(b.tags || []).concat(window.DR.catNames(b.categories)).join(' ').toLowerCase();
    return hay.indexOf(needle) > -1;
  }
  function filtered() {
    return D.BRANDS.filter(function (b) { return matchCat(b) && priceBand(b) && matchQuery(b); });
  }

  /* ------------------------------------------------------ 渲染 */
  function render() {
    var list = filtered();
    var weights = state.weights;

    /* 名次始终按当前权重计算；排序键只影响展示顺序 */
    var byScore = window.DR.ranked(list, weights, 'overall');
    var rankOf = {};
    byScore.forEach(function (r) { rankOf[r.brand.id] = r.rank; });

    var rows = byScore.slice();
    var sort = state.sort;
    if (sort !== 'overall') {
      if (sort === 'priceAsc') rows.sort(function (a, b) { return a.brand.priceMin - b.brand.priceMin; });
      else if (sort === 'priceDesc') rows.sort(function (a, b) { return b.brand.priceMax - a.brand.priceMax; });
      else if (sort === 'fillPower') rows.sort(function (a, b) { return b.brand.fillPower - a.brand.fillPower; });
      else rows.sort(function (a, b) {
        var d = (b.brand.scores[sort] || 0) - (a.brand.scores[sort] || 0);
        return d !== 0 ? d : b.score - a.score;
      });
    }

    var board = findBoard(state.board) || { name: '自定义权重' };
    var catLabel = state.cats.length
      ? state.cats.map(function (id) { return window.DR.cat(id).name; }).join(' / ')
      : '全部品牌';
    var boardName = state.board === 'custom' ? '自定义权重' : board.name;
    $('[id="boardDesc"]').textContent = state.board === 'custom'
      ? '自定义权重：拖动左侧滑杆调整你的优先级，榜单会实时重排。'
      : (board.desc || '');
    $('[id="resultTitle"]').textContent = boardName + ' · ' + catLabel;
    var sortNote = sort === 'overall' ? '' :
      '｜当前按「' + sortLabel(sort) + '」排列，徽章名次仍按综合分标注';
    $('[id="resultSub"]').textContent = '共 ' + list.length + ' 个品牌' + sortNote;

    var body = $('[id="boardBody"]');
    var cards = $('[id="boardCards"]');
    var empty = $('[id="boardEmpty"]');
    var has = rows.length > 0;
    empty.style.display = has ? 'none' : '';
    $('[id="boardBox"]').querySelector('.table-wrap').style.display = has && state.view === 'table' ? '' : 'none';
    cards.style.display = has && state.view === 'card' ? '' : 'none';

    body.innerHTML = rows.map(function (r) {
      var b = r.brand;
      var rank = rankOf[b.id];
      return '<tr data-id="' + b.id + '" style="cursor:pointer">' +
        '<td class="rank-cell"><span class="rank-badge ' + window.DR.rankClass(rank) + '">' + rank + '</span></td>' +
        '<td><div class="brand-cell">' +
        '<span class="brand-mark" style="' + window.DR.markStyle(b) + '">' + window.DR.esc(b.mark) + '</span>' +
        '<span><span class="nm">' + window.DR.esc(b.name) + '</span>' +
        '<span class="en">' + window.DR.esc(b.nameEn) + ' · ' + window.DR.esc(b.country) + '</span></span>' +
        '</div></td>' +
        '<td><div class="tags-cell">' + window.DR.catPills(b) + '</div></td>' +
        '<td><span class="nowrap">' + window.DR.esc(b.fillType) + ' <b class="mono">' + b.fillPower + 'FP</b></span>' +
        '<div class="sub" style="font-size:12px;color:var(--text-mute)">绒子含量 ' + b.downRatio + '%</div></td>' +
        '<td class="mono nowrap">' + window.DR.priceText(b) + '</td>' +
        '<td><span class="score-num">' + window.DR.fmt(r.score) + '</span>' +
        '<div class="score-bar' + (r.score >= 9 ? ' hot' : '') + '">' +
        '<i style="width:' + (r.score * 10) + '%"></i></div></td>' +
        '<td><div class="row-actions">' +
        '<a class="btn btn-ghost btn-sm" href="brand.html?id=' + b.id + '">详情</a>' +
        '<button class="btn btn-primary btn-sm" type="button" data-compare="' + b.id + '">' +
        (window.DR.inCompare(b.id) ? '已对比' : '对比') + '</button>' +
        '</div></td>' +
        '</tr>';
    }).join('');

    cards.innerHTML = rows.map(function (r) {
      return window.DR.brandCard({ brand: r.brand, score: r.score, rank: rankOf[r.brand.id] }, { weights: weights });
    }).join('');

    /* 行点击进入详情（不影响按钮/链接） */
    body.querySelectorAll('tr[data-id]').forEach(function (tr) {
      tr.addEventListener('click', function (e) {
        if (e.target.closest('a,button')) return;
        location.href = 'brand.html?id=' + tr.getAttribute('data-id');
      });
    });

    window.DR.bindCompareButtons($('[id="boardBox"]'));
    syncUrl();
  }

  function sortLabel(s) {
    var map = { warmth: '保暖性能', material: '用料做工', value: '性价比', design: '设计版型', service: '渠道售后', fillPower: '蓬松度', priceAsc: '价格从低到高', priceDesc: '价格从高到低' };
    return map[s] || s;
  }

  /* ------------------------------------------------------ 启动 */
  readUrl();
  window.DR.initChrome();
  renderBoards();
  renderSliders();
  renderCatChips();
  bindFilters();
  syncChips();

  var board = findBoard(state.board);
  if (board) {
    state.weights = assign({}, board.weights || D.DEFAULT_WEIGHTS);
    window.DR.qsa('[data-board]').forEach(function (el) {
      el.setAttribute('aria-pressed', String(el.getAttribute('data-board') === state.board));
    });
  }
  $('[id="sort"]').value = state.sort;
  syncSliders();
  setView(state.view);
  render();
})();
