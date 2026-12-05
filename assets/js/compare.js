/*!
 * 羽榜 DownRank — 对比台逻辑
 */
(function () {
  'use strict';

  var D = window.DR.data;
  var $ = window.DR.qs;
  var MAX = 3;
  var WEIGHTS = D.DEFAULT_WEIGHTS;
  var selected = [];

  function one(id) { return window.DR.byId(id); }
  function scoreOf(b) { return window.DR.overall(b, WEIGHTS); }

  /* -------------------------------------------------- 指标行定义 */
  var ROWS = [
    { label: '综合分', get: function (b) { return window.DR.fmt(scoreOf(b)); }, val: scoreOf, best: 'max', strong: true },
    { label: '保暖性能', get: function (b) { return window.DR.fmt(b.scores.warmth); }, val: function (b) { return b.scores.warmth; }, best: 'max' },
    { label: '用料做工', get: function (b) { return window.DR.fmt(b.scores.material); }, val: function (b) { return b.scores.material; }, best: 'max' },
    { label: '性价比', get: function (b) { return window.DR.fmt(b.scores.value); }, val: function (b) { return b.scores.value; }, best: 'max' },
    { label: '设计版型', get: function (b) { return window.DR.fmt(b.scores.design); }, val: function (b) { return b.scores.design; }, best: 'max' },
    { label: '渠道售后', get: function (b) { return window.DR.fmt(b.scores.service); }, val: function (b) { return b.scores.service; }, best: 'max' },
    { label: '蓬松度', get: function (b) { return b.fillPower + ' FP'; }, val: function (b) { return b.fillPower; }, best: 'max' },
    { label: '绒子含量', get: function (b) { return b.downRatio + '%'; }, val: function (b) { return b.downRatio; }, best: 'max' },
    { label: '羽绒类型', get: function (b) { return b.fillType; } },
    { label: '价格区间', get: function (b) { return window.DR.priceText(b); }, val: function (b) { return b.priceMin; }, best: 'min' },
    { label: '产地 / 创立', get: function (b) { return b.country + ' · ' + b.founded; } },
    { label: '适用场景', get: function (b) { return window.DR.catNames(b.categories).join('、'); } },
    { label: '配置说明', get: function (b) { return b.specNote; } },
    { label: '适合谁', get: function (b) { return b.bestFor; } },
    { label: '优点', get: function (b) { return b.pros.join('；'); } },
    { label: '代价', get: function (b) { return b.cons.join('；'); } }
  ];

  /* -------------------------------------------------- 槽位 */
  function renderSlots() {
    var box = $('[id="slots"]');
    var html = '';
    for (var i = 0; i < MAX; i++) {
      var b = selected[i];
      if (b) {
        html += '<div class="dropzone">' +
          '<div style="display:flex;align-items:center;gap:11px">' +
          '<span class="brand-mark" style="' + window.DR.markStyle(b) + '">' + window.DR.esc(b.mark) + '</span>' +
          '<span><span style="font-weight:800">' + window.DR.esc(b.name) + '</span>' +
          '<span style="display:block;font-size:11px;color:var(--text-mute);letter-spacing:.06em">' +
          window.DR.esc(b.nameEn) + '</span></span>' +
          '<button class="icon-btn" type="button" data-remove="' + b.id + '" aria-label="移除 ' +
          window.DR.esc(b.name) + '" style="margin-left:auto;width:30px;height:30px">✕</button>' +
          '</div>' +
          '<div class="spec-row" style="margin-top:10px">' +
          '<span>' + window.DR.esc(b.fillType) + ' <b>' + b.fillPower + 'FP</b></span>' +
          '<span>绒子 <b>' + b.downRatio + '%</b></span>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;margin-top:auto;padding-top:8px">' +
          '<span class="price">' + window.DR.priceShort(b) + '</span>' +
          '<span class="pill pill-ice" style="margin-left:auto">' + window.DR.fmt(scoreOf(b)) + ' 分</span>' +
          '<a class="btn btn-ghost btn-sm" href="brand.html?id=' + b.id + '">详情</a>' +
          '</div>' +
          '</div>';
      } else {
        html += '<div class="dropzone"><div class="add">' +
          '<div style="font-size:26px;opacity:.4">＋</div>空槽位 ' + (i + 1) + '<br>' +
          '<span style="font-size:12px">从下方下拉框添加品牌</span></div></div>';
      }
    }
    box.innerHTML = html;
    box.querySelectorAll('[data-remove]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        remove(btn.getAttribute('data-remove'));
      });
    });
  }

  /* -------------------------------------------------- 增删 */
  function add(id) {
    if (!one(id)) return;
    if (selected.some(function (b) { return b.id === id; })) { window.DR.toast('这个品牌已经在对比里了'); return; }
    if (selected.length >= MAX) { window.DR.toast('最多同时对比 3 个品牌'); return; }
    selected.push(one(id));
    commit();
  }
  function remove(id) {
    selected = selected.filter(function (b) { return b.id !== id; });
    commit();
  }
  function commit() {
    window.DR.setCompare(selected.map(function (b) { return b.id; }));
    syncUrl();
    renderSlots();
    renderSelect();
    renderResult();
  }

  /** 对比组合写进 URL，便于分享（file:// 下静默跳过） */
  function syncUrl() {
    try {
      var ids = selected.map(function (b) { return b.id; });
      history.replaceState(null, '', location.pathname + (ids.length ? '?ids=' + ids.join(',') : ''));
    } catch (e) { /* ignore */ }
  }

  /* -------------------------------------------------- 下拉框 */
  function renderSelect() {
    var sel = $('[id="addBrand"]');
    var chosen = selected.map(function (b) { return b.id; });
    var opts = ['<option value="">选择一个品牌…</option>'];
    D.CATEGORIES.forEach(function (c) {
      var list = D.BRANDS.filter(function (b) { return b.categories.indexOf(c.id) > -1; });
      if (!list.length) return;
      opts.push('<optgroup label="' + window.DR.esc(c.name) + '">');
      list.forEach(function (b) {
        var dis = chosen.indexOf(b.id) > -1;
        opts.push('<option value="' + b.id + '"' + (dis ? ' disabled' : '') + '>' +
          window.DR.esc(b.name) + '（' + window.DR.esc(b.nameEn) + '）· ' + window.DR.priceShort(b) +
          (dis ? ' · 已在对比' : '') + '</option>');
      });
      opts.push('</optgroup>');
    });
    sel.innerHTML = opts.join('');
  }

  /* -------------------------------------------------- 结果区 */
  function renderResult() {
    var has = selected.length > 0;
    $('[id="resultSection"]').style.display = has ? '' : 'none';
    $('[id="emptySection"]').style.display = has ? 'none' : '';
    if (!has) return;

    /* --- 结论 --- */
    var bestWarm = pick('warmth', 'max') || selected[0];
    var bestValue = pick('value', 'max') || selected[0];
    var cheapest = pick('priceMin', 'min') || selected[0];
    var bestScore = pick('overall', 'max') || selected[0];
    var bestDesign = pick('design', 'max') || selected[0];

    var verdict = [
      ['综合分最高', bestScore, window.DR.fmt(scoreOf(bestScore)) + ' 分'],
      ['最保暖', bestWarm, '保暖 ' + window.DR.fmt(bestWarm.scores.warmth) + ' 分'],
      ['最划算', bestValue, '性价比 ' + window.DR.fmt(bestValue.scores.value) + ' 分，' + window.DR.priceShort(bestValue)],
      ['价格门槛最低', cheapest, '起售价 ¥' + cheapest.priceMin.toLocaleString('zh-CN')],
      ['设计最出彩', bestDesign, '设计 ' + window.DR.fmt(bestDesign.scores.design) + ' 分']
    ];

    var spread = D.DIMENSIONS.map(function (d) {
      var vals = selected.map(function (b) { return b.scores[d.id]; });
      return { name: d.name, range: Math.max.apply(null, vals) - Math.min.apply(null, vals) };
    }).sort(function (a, b) { return b.range - a.range; })[0];

    $('[id="verdict"]').innerHTML =
      '<div class="pro-con">' +
      verdict.map(function (v) {
        return '<div class="item pro"><span>' + v[0] + '：<b>' + window.DR.esc(v[1].name) + '</b>' +
          '<span style="color:var(--text-mute)">（' + v[2] + '）</span></span></div>';
      }).join('') +
      '</div>' +
      '<div class="callout" style="margin-top:14px">' +
      (selected.length > 1
        ? '这几个品牌差异最大的是<b>' + spread.name + '</b>（相差 ' + window.DR.fmt(spread.range) +
          ' 分）。如果你的优先级正好落在这个维度上，选择其实很容易。'
        : '再加入 1–2 个品牌，这里会自动给出差异最大的维度。') +
      '</div>';

    /* --- 雷达 --- */
    var legend = selected.map(function (b) {
      return '<span><i style="background:' + b.color + '"></i>' + window.DR.esc(b.name) + '</span>';
    }).join('');
    $('[id="legend"]').innerHTML = legend;
    drawRadar();

    /* --- 表格 --- */
    var head = '<thead><tr><th scope="col">对比项</th>' + selected.map(function (b) {
      return '<th scope="col"><span style="display:inline-flex;align-items:center;gap:8px">' +
        '<span class="brand-mark" style="' + window.DR.markStyle(b, 26) + '">' + window.DR.esc(b.mark) + '</span>' +
        window.DR.esc(b.name) + '</span></th>';
    }).join('') + '</tr></thead>';

    var body = '<tbody>' + ROWS.map(function (row) {
      var bestIdx = -1;
      if (row.val && selected.length > 1) {
        var vals = selected.map(row.val);
        var target = row.best === 'min' ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
        bestIdx = vals.indexOf(target);
        /* 并列时都标 */
        var tied = vals.filter(function (v) { return v === target; }).length;
        if (tied > 1) bestIdx = -1;
      }
      return '<tr><th scope="row">' + window.DR.esc(row.label) + '</th>' +
        selected.map(function (b, i) {
          var cls = i === bestIdx ? ' class="best"' : '';
          var style = row.strong ? ' style="font-weight:800;font-size:16px"' : '';
          return '<td' + cls + style + '>' + window.DR.esc(row.get(b)) + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</tbody>';

    $('[id="cmpTable"]').innerHTML = head + body;
  }

  /** 在已选品牌中取出某个指标的最优者（key 支持 overall / priceMin / 维度 id） */
  function pick(key, dir) {
    function val(b) {
      if (key === 'overall') return scoreOf(b);
      if (key === 'priceMin') return b.priceMin;
      return b.scores[key];
    }
    var vals = selected.map(val);
    var target = dir === 'min' ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
    return selected[vals.indexOf(target)];
  }

  function drawRadar() {
    var series = selected.map(function (b) {
      return { name: b.name, color: b.color, scores: b.scores };
    });
    window.DR.radar($('[id="radarCmp"]'), series, { size: 300 });
  }

  /* -------------------------------------------------- 快速组合 */
  var PICKS = [
    { label: '极寒三选一', ids: ['bosideng', 'canadagoose', 'arcteryx'] },
    { label: '千元内怎么选', ids: ['yaya', 'decathlon', 'uniqlo'] },
    { label: '参数党对决', ids: ['gaofan', 'blackice', 'tnf'] },
    { label: '通勤颜值组', ids: ['descente', 'nepa', 'eral'] }
  ];

  function renderQuick() {
    $('[id="quickPicks"]').innerHTML = PICKS.map(function (p) {
      return '<button class="chip" type="button" data-pick="' + p.ids.join(',') + '">' + p.label + '</button>';
    }).join('');
    $('[id="quickPicks"]').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pick]');
      if (!btn) return;
      selected = btn.getAttribute('data-pick').split(',').map(one).filter(Boolean);
      commit();
      $('[id="resultSection"]').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* -------------------------------------------------- 事件 */
  $('[id="addBtn"]').addEventListener('click', function () {
    var v = $('[id="addBrand"]').value;
    if (!v) { window.DR.toast('先在下拉框里选一个品牌'); return; }
    add(v);
  });
  $('[id="addBrand"]').addEventListener('change', function (e) {
    if (e.target.value) add(e.target.value);
  });
  $('[id="clearAll"]').addEventListener('click', function () {
    selected = [];
    commit();
    window.DR.toast('已清空对比');
  });
  $('[id="randomBtn"]').addEventListener('click', function () {
    var pool = D.BRANDS.slice();
    selected = [];
    while (selected.length < 3 && pool.length) {
      selected.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    commit();
    $('[id="resultSection"]').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* -------------------------------------------------- 启动 */
  window.DR.initChrome();
  var urlIds = new URLSearchParams(location.search).get('ids');
  if (urlIds) {
    selected = urlIds.split(',').map(one).filter(Boolean).slice(0, MAX);
    window.DR.setCompare(selected.map(function (b) { return b.id; }));
  } else {
    selected = window.DR.getCompare().map(one).filter(Boolean);
  }
  renderQuick();
  renderSlots();
  renderSelect();
  renderResult();
  window.DR.on('downrank:theme', drawRadar);
})();
