/*!
 * 羽榜 DownRank — 品牌详情页逻辑
 */
(function () {
  'use strict';

  var D = window.DR.data;
  var $ = window.DR.qs;
  var id = new URLSearchParams(location.search).get('id');
  var brand = id ? window.DR.byId(id) : null;

  window.DR.initChrome();

  if (!brand) {
    $('[id="detailHead"]').innerHTML =
      '<h1 style="font-size:28px">没有找到这个品牌</h1>' +
      '<p class="hero-lead" style="color:var(--text-soft)">链接可能不完整，或者这个品牌还没有被收录。</p>' +
      '<a class="btn btn-primary" href="ranking.html">回到完整榜单 →</a>';
    ['detailMain', 'detailSide', 'detailBoards', 'detailAlts'].forEach(function (k) {
      $( '[id="' + k + '"]').style.display = 'none';
    });
    $('[id="crumb"]').textContent = '未找到';
    return;
  }

  document.title = brand.name + '（' + brand.nameEn + '）羽绒服品牌评分 — 羽榜 DownRank';
  document.querySelector('meta[name="description"]').setAttribute('content',
    brand.name + '：' + brand.fillType + ' ' + brand.fillPower + 'FP，绒子含量 ' + brand.downRatio +
    '%，价格 ' + window.DR.priceText(brand) + '。五维评分、优缺点与推荐型号。');

  var score = window.DR.overall(brand, D.DEFAULT_WEIGHTS);
  var ranks = window.DR.ranked(D.BRANDS, D.DEFAULT_WEIGHTS, 'overall');
  var myRank = 0;
  ranks.forEach(function (r) { if (r.brand.id === brand.id) myRank = r.rank; });

  $('[id="crumb"]').textContent = brand.name;

  /* ---------------------------------------------------- 头部 */
  $('[id="detailHead"]').innerHTML =
    '<div class="detail-top">' +
    '<span class="brand-mark" style="' + window.DR.markStyle(brand) + '">' + window.DR.esc(brand.mark) + '</span>' +
    '<div>' +
    '<h1>' + window.DR.esc(brand.name) + '</h1>' +
    '<div class="en">' + window.DR.esc(brand.nameEn) + ' · ' + window.DR.esc(brand.country) + '</div>' +
    '<div class="detail-meta">' +
    '<span>创立 <b>' + brand.founded + '</b></span>' +
    '<span>价位 <b>' + window.DR.priceText(brand) + '</b></span>' +
    '<span>羽绒 <b>' + window.DR.esc(brand.fillType) + ' ' + brand.fillPower + 'FP</b></span>' +
    '<span>绒子含量 <b>' + brand.downRatio + '%</b></span>' +
    '<span>综合榜 <b>#' + myRank + '</b></span>' +
    '</div>' +
    '<div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap">' +
    window.DR.catPills(brand) + window.DR.pillList(brand) + '</div>' +
    '</div>' +
    '<div class="score-hero">' +
    '<div class="big">' + window.DR.fmt(score) + '</div>' +
    '<div class="lbl">默认权重综合分</div>' +
    '<button class="btn btn-primary btn-sm" type="button" data-compare="' + brand.id + '" style="margin-top:10px;display:block;width:100%">' +
    (window.DR.inCompare(brand.id) ? '已在对比台' : '加入对比台') + '</button>' +
    '</div>' +
    '</div>';

  /* ---------------------------------------------------- 左侧主内容 */
  $('[id="detailMain"]').innerHTML =
    '<div class="card panel">' +
    '<h3>一句话判断</h3>' +
    '<p class="hint" style="font-size:14px;color:var(--text-soft)">' + window.DR.esc(brand.summary) + '</p>' +
    '<div class="callout" style="margin-top:14px"><strong>适合谁：</strong>' + window.DR.esc(brand.bestFor) + '</div>' +
    '</div>' +

    '<div class="card panel">' +
    '<h3>优点与代价</h3>' +
    '<p class="hint">没有只有优点的品牌，这里把代价也写出来</p>' +
    '<div class="pro-con">' +
    brand.pros.map(function (p) { return '<div class="item pro">' + window.DR.esc(p) + '</div>'; }).join('') +
    brand.cons.map(function (c) { return '<div class="item con">' + window.DR.esc(c) + '</div>'; }).join('') +
    '</div>' +
    '</div>' +

    '<div class="card panel">' +
    '<h3>代表型号</h3>' +
    '<p class="hint">价格为演示参考价，实际以官方渠道为准</p>' +
    '<div>' + (brand.models || []).map(function (m) {
      return '<div class="model-row">' +
        '<div><div class="nm">' + window.DR.esc(m.name) + '</div>' +
        '<div class="note">' + window.DR.esc(m.note) + '</div></div>' +
        '<div class="price">¥' + m.price.toLocaleString('zh-CN') + '</div>' +
        '</div>';
    }).join('') + '</div>' +
    '</div>' +

    '<div class="card panel">' +
    '<h3>五维评分</h3>' +
    '<p class="hint">0–10 分制，编辑评分（演示数据）</p>' +
    window.DR.dimList(brand) +
    '</div>';

  /* ---------------------------------------------------- 右侧栏 */
  var samePrice = D.BRANDS.filter(function (b) {
    return b.id !== brand.id && b.priceMin <= brand.priceMax && b.priceMax >= brand.priceMin;
  });
  var alts = window.DR.ranked(samePrice, D.DEFAULT_WEIGHTS, 'overall').slice(0, 3);

  $('[id="detailSide"]').innerHTML =
    '<div class="card panel">' +
    '<h3>雷达图</h3>' +
    '<p class="hint">默认权重下的五维形状</p>' +
    '<canvas class="radar" id="radar1" width="300" height="300" role="img" aria-label="' +
    window.DR.esc(brand.name) + '五维评分雷达图"></canvas>' +
    '</div>' +

    '<div class="card panel">' +
    '<h3>参数摘要</h3>' +
    '<div class="dim-list">' +
    paramRow('羽绒类型', brand.fillType) +
    paramRow('蓬松度', brand.fillPower + ' FP') +
    paramRow('绒子含量', brand.downRatio + '%') +
    paramRow('配置说明', brand.specNote) +
    paramRow('价格区间', window.DR.priceText(brand)) +
    paramRow('创立年份', String(brand.founded) + ' · ' + brand.country) +
    paramRow('旗舰款', brand.flagship) +
    '</div>' +
    '</div>' +

    '<div class="card panel">' +
    '<h3>同价位替代</h3>' +
    '<p class="hint">价位区间有重叠、综合分靠前的品牌</p>' +
    (alts.length ? alts.map(function (r) {
      return '<a class="model-row" href="brand.html?id=' + r.brand.id + '" style="text-decoration:none">' +
        '<span class="brand-mark" style="' + window.DR.markStyle(r.brand, 32) + '">' + window.DR.esc(r.brand.mark) + '</span>' +
        '<div><div class="nm">' + window.DR.esc(r.brand.name) + '</div>' +
        '<div class="note">' + window.DR.esc(r.brand.fillType) + ' ' + r.brand.fillPower + 'FP · ' +
        window.DR.priceShort(r.brand) + '</div></div>' +
        '<div class="price" style="margin-left:auto">' + window.DR.fmt(r.score) + '</div>' +
        '</a>';
    }).join('') : '<p class="hint">暂无同价位可替代品牌。</p>') +
    '</div>';

  function paramRow(k, v) {
    return '<div class="dim" style="grid-template-columns:74px 1fr">' +
      '<span style="color:var(--text-mute)">' + window.DR.esc(k) + '</span>' +
      '<b style="text-align:left;font-family:var(--font);font-weight:600">' + window.DR.esc(v) + '</b></div>';
  }

  /* ---------------------------------------------------- 各榜单名次 */
  var boardCards = D.BOARDS.map(function (b) {
    var w = b.weights || D.DEFAULT_WEIGHTS;
    var r = window.DR.ranked(D.BRANDS, w, 'overall');
    var rank = 0, sc = 0;
    r.forEach(function (x) { if (x.brand.id === brand.id) { rank = x.rank; sc = x.score; } });
    return '<a class="card panel" href="ranking.html?board=' + b.id + '" style="text-decoration:none;display:block">' +
      '<div style="display:flex;align-items:baseline;gap:8px">' +
      '<span style="font-weight:800">' + window.DR.esc(b.name) + '</span>' +
      '<span class="mono" style="margin-left:auto;font-size:20px;font-weight:900;color:' +
      (rank <= 3 ? 'var(--warm)' : 'var(--ice)') + '">#' + rank + '</span>' +
      '</div>' +
      '<div class="hint" style="margin:4px 0 0">该视角得分 ' + window.DR.fmt(sc) + ' / 10</div>' +
      '<div class="score-bar" style="width:100%;margin-top:8px"><i style="width:' + (sc * 10) + '%"></i></div>' +
      '</a>';
  }).join('');

  $('[id="detailBoards"]').innerHTML =
    '<div class="section-head" style="margin-bottom:14px">' +
    '<div><div class="eyebrow">Across boards</div><h2 style="font-size:20px">在六个榜单里的位置</h2>' +
    '<p>同一个品牌，换一套权重就可能从第一掉到第八——这正是本站想说明的事。</p></div></div>' +
    '<div class="grid grid-3">' + boardCards + '</div>';

  $('[id="detailAlts"]').innerHTML =
    '<div class="section-head" style="margin-bottom:14px">' +
    '<div><div class="eyebrow warm">More brands</div><h2 style="font-size:20px">继续看看</h2></div>' +
    '<div class="spacer"></div><a class="btn btn-ghost btn-sm" href="ranking.html">完整榜单 →</a></div>' +
    '<div class="grid grid-auto">' +
    window.DR.ranked(D.BRANDS, D.DEFAULT_WEIGHTS, 'overall')
      .filter(function (r) { return r.brand.id !== brand.id; })
      .slice(0, 4)
      .map(function (r) { return window.DR.brandCard(r, { weights: D.DEFAULT_WEIGHTS }); }).join('') +
    '</div>';

  /* ---------------------------------------------------- 绘制雷达图 + 绑定 */
  function drawRadar() {
    window.DR.radar($('[id="radar1"]'), [{ name: brand.name, color: brand.color, scores: brand.scores }], { size: 300 });
  }
  drawRadar();
  window.DR.on('downrank:theme', drawRadar);

  window.DR.bindCompareButtons(document);
  window.DR.refreshCompareBadge();
})();
