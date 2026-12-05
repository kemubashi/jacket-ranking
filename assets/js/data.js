/*!
 * 羽榜 DownRank — 品牌数据集
 * ------------------------------------------------------------------
 * ⚠️ 重要说明：本站为「榜单产品原型」，以下参数与评分为编辑整理 +
 *    模型估算的**演示数据**，不代表任何机构或官方的权威排名。
 *    真实购买请以品牌官网、吊牌标识（绒子含量 / 充绒量 / 蓬松度）
 *    与第三方检测报告为准。
 * ------------------------------------------------------------------
 * 评分为 0–10 分，五个维度：
 *   warmth   保暖性能（蓬松度 / 充绒量 / 绒子含量 / 结构工艺）
 *   material 用料与做工（面料、羽绒溯源、拉链五金、车缝）
 *   value    性价比（同配置下的价格竞争力）
 *   design   设计与版型（剪裁、配色、时尚度）
 *   service  渠道与售后（门店、退换、保修、维修）
 */
window.DOWNRANK = (function () {
  'use strict';

  var CATEGORIES = [
    { id: 'extreme', name: '极寒远征', en: 'Extreme', desc: '零下 20℃ 以下、极地/高海拔场景' },
    { id: 'outdoor', name: '硬核户外', en: 'Outdoor', desc: '登山、滑雪、徒步等技术场景' },
    { id: 'urban', name: '城市通勤', en: 'Urban', desc: '通勤、出差、南北过冬日常' },
    { id: 'fashion', name: '时尚轻奢', en: 'Fashion', desc: '造型优先，兼顾保暖' },
    { id: 'value', name: '高性价比', en: 'Value', desc: '预算敏感，参数不将就' },
    { id: 'classic', name: '国货经典', en: 'Classic', desc: '陪伴几代人的国民羽绒品牌' }
  ];

  /* 默认权重：五个维度合计 1.00 */
  var DEFAULT_WEIGHTS = { warmth: 0.3, material: 0.22, value: 0.2, design: 0.16, service: 0.12 };

  var DIMENSIONS = [
    { id: 'warmth', name: '保暖性能', short: '保暖' },
    { id: 'material', name: '用料做工', short: '用料' },
    { id: 'value', name: '性价比', short: '性价比' },
    { id: 'design', name: '设计版型', short: '设计' },
    { id: 'service', name: '渠道售后', short: '售后' }
  ];

  var BRANDS = [
    {
      id: 'bosideng', name: '波司登', nameEn: 'BOSIDENG', mark: '波', color: '#c8102e',
      country: '中国', founded: 1976, priceMin: 899, priceMax: 6999,
      fillPower: 800, fillType: '鹅绒', downRatio: 95, specNote: '600–800FP 分系列配置',
      categories: ['extreme', 'urban', 'classic'],
      tags: ['国货龙头', '极地科考', '门店最多'],
      scores: { warmth: 9.2, material: 8.8, value: 8.4, design: 8.2, service: 8.6 },
      flagship: '登峰 2.0 极地系列',
      models: [
        { name: '登峰 2.0', price: 6999, note: '800FP 鹅绒 · 极地科考同款结构' },
        { name: '极寒系列 长款', price: 2999, note: '高充绒 + 防风裙，北方过冬' },
        { name: '轻薄羽绒服', price: 899, note: '内胆/通勤两用，入门价位' }
      ],
      summary: '国内羽绒服行业规模与渠道覆盖的绝对头部：从 899 元的通勤款到 6999 元的极地款产品线完整，品控与售后网点在下沉市场优势明显。',
      pros: ['产品线跨度极大，几乎覆盖所有预算', '门店与售后网点密度国内第一', '极地/登峰系列具备真实极端环境验证'],
      cons: ['高端系列溢价明显，同参数可对比国产技术品牌', '热门款撞衫率高，时尚辨识度一般'],
      bestFor: '想要「一个牌子解决全家过冬」、看重线下试穿与售后的用户。'
    },
    {
      id: 'gaofan', name: '高梵', nameEn: 'GUVAN', mark: '高', color: '#1a1a1a',
      country: '中国', founded: 2004, priceMin: 1299, priceMax: 8999,
      fillPower: 850, fillType: '鹅绒', downRatio: 95, specNote: '黑金系列主打 850FP 高蓬松',
      categories: ['extreme', 'fashion'],
      tags: ['高蓬松', '黑金系列', '技术流国货'],
      scores: { warmth: 9.4, material: 9.0, value: 7.6, design: 8.0, service: 7.8 },
      flagship: '黑金系列 极寒鹅绒服',
      models: [
        { name: '黑金 850 极寒款', price: 8999, note: '850FP 鹅绒 · 高充绒比' },
        { name: '黑金轻量中长款', price: 2999, note: '高蓬松 + 低重量，日常主力' }
      ],
      summary: '近年在高蓬松鹅绒赛道跑得最快的国货之一，参数堆料激进，把 800FP+ 鹅绒拉到比国际大牌低一档的价格区间。',
      pros: ['同价位蓬松度与绒子含量参数领先', '版型偏修身，兼顾保暖与造型', '极寒款实测抗寒表现扎实'],
      cons: ['线下门店覆盖不如传统国货', '系列命名略乱，选购需要看清参数'],
      bestFor: '追求高参数、能接受线上购买、需要真·极寒保暖的用户。'
    },
    {
      id: 'blackice', name: '黑冰', nameEn: 'BLACKICE', mark: '冰', color: '#0f172a',
      country: '中国', founded: 2009, priceMin: 799, priceMax: 2999,
      fillPower: 800, fillType: '鹅绒', downRatio: 95, specNote: '睡袋技术反哺服装，参数标注透明',
      categories: ['extreme', 'outdoor', 'value'],
      tags: ['参数透明', '户外科班生', '性价比之王'],
      scores: { warmth: 9.0, material: 8.6, value: 8.8, design: 7.0, service: 7.4 },
      flagship: '天枢 / 极光 系列',
      models: [
        { name: '天枢 800FP', price: 1699, note: '鹅绒 95% 绒子含量，可压缩' },
        { name: '极光 羽绒裤', price: 899, note: '极端场景配件' }
      ],
      summary: '从羽绒睡袋起家的技术型品牌，把「绒子含量、蓬松度、充绒量」写进标题，是户外圈公认的参数党性价比选择。',
      pros: ['参数标注最透明的国产品牌之一', '同配置价格通常低于国际大牌一半', '压缩收纳体积优秀'],
      cons: ['设计与配色偏功能性，日常穿搭不出彩', '版型偏宽松，尺码需要试'],
      bestFor: '只认参数、用来做内胆或极寒外层的实用主义用户。'
    },
    {
      id: 'kailas', name: '凯乐石', nameEn: 'KAILAS', mark: '凯', color: '#0a6ebd',
      country: '中国', founded: 2003, priceMin: 1299, priceMax: 4599,
      fillPower: 800, fillType: '鹅绒', downRatio: 90, specNote: '攀登系列 800FP 鹅绒',
      categories: ['outdoor', 'extreme'],
      tags: ['攀登装备', '国产户外头部', '专业线'],
      scores: { warmth: 8.8, material: 8.6, value: 8.0, design: 7.8, service: 8.2 },
      flagship: 'MONT 系列 羽绒中层',
      models: [
        { name: 'MONT 800FP 中层', price: 2599, note: '技术攀登羽绒中层' },
        { name: '极地远征长款', price: 4599, note: '高充绒外层' }
      ],
      summary: '国内最接近国际专业户外梯队的品牌，产品经受过大量高海拔攀登检验，专业线与生活线区分清晰。',
      pros: ['专业线经得起真实攀登场景', '版型为运动预留活动量，不束手', '国内赛事与救援队使用率高'],
      cons: ['生活线款式少、设计保守', '折扣少，价格坚挺'],
      bestFor: '有真实户外需求（登山/滑雪/高海拔）的用户。'
    },
    {
      id: 'snowfly', name: '雪中飞', nameEn: 'SNOW FLYING', mark: '雪', color: '#0ea5e9',
      country: '中国', founded: 1999, priceMin: 399, priceMax: 1999,
      fillPower: 700, fillType: '鸭绒', downRatio: 90, specNote: '700FP 鸭绒为主，部分鹅绒款',
      categories: ['value', 'classic', 'urban'],
      tags: ['波司登旗下', '走量款', '学生党友好'],
      scores: { warmth: 8.0, material: 7.4, value: 9.0, design: 7.2, service: 8.0 },
      flagship: '轻暖系列',
      models: [
        { name: '轻暖中长款', price: 899, note: '700FP 鸭绒，日常主力' },
        { name: '面包服短款', price: 499, note: '通勤快消价位' }
      ],
      summary: '波司登体系内的年轻化走量品牌，价格带集中在 400–1200 元，保暖够用、参数不虚标，是最典型的「闭眼买不亏」档。',
      pros: ['同价位充绒量给得实在', '背靠大集团供应链，品控稳定', '款式更新快，颜色选择多'],
      cons: ['面料与五金成本受限于价格', '高蓬松鹅绒款选择少'],
      bestFor: '预算 1000 元内、需要一件可靠的日常过冬款。'
    },
    {
      id: 'yaya', name: '鸭鸭', nameEn: 'YAYA', mark: '鸭', color: '#f59e0b',
      country: '中国', founded: 1972, priceMin: 299, priceMax: 1599,
      fillPower: 640, fillType: '鸭绒', downRatio: 90, specNote: '640–700FP 鸭绒',
      categories: ['value', 'classic'],
      tags: ['国民老牌', '极致性价比', '线上爆款'],
      scores: { warmth: 7.4, material: 7.0, value: 9.2, design: 6.8, service: 7.6 },
      flagship: '轻薄系列 / 面包服',
      models: [
        { name: '短款面包服', price: 399, note: '入门价位，轻便' },
        { name: '中长款加厚', price: 799, note: '充绒量友好' }
      ],
      summary: '把价格打到 300–800 元区间的老牌国货，靠电商重新起量。不追求参数极致，胜在便宜、轻、够穿。',
      pros: ['价格门槛极低，试错成本小', '轻便好收纳，适合南方湿冷', '尺码覆盖大码人群'],
      cons: ['鸭绒气味与蓬松度上限有限', '面料偏薄，抗风性一般'],
      bestFor: '南方冬天、学生党、需要第二件备用羽绒服的人。'
    },
    {
      id: 'yaloo', name: '雅鹿', nameEn: 'YALOO', mark: '雅', color: '#7c3aed',
      country: '中国', founded: 1972, priceMin: 399, priceMax: 1899,
      fillPower: 700, fillType: '鸭绒', downRatio: 90, specNote: '700FP 鸭绒，商务线为主',
      categories: ['value', 'classic', 'urban'],
      tags: ['商务版型', '中老年友好', '老牌国货'],
      scores: { warmth: 7.6, material: 7.2, value: 8.8, design: 7.0, service: 7.4 },
      flagship: '商务夹克羽绒',
      models: [
        { name: '商务翻领羽绒夹克', price: 999, note: '正装内搭不臃肿' },
        { name: '中长款加厚', price: 1299, note: '北方通勤' }
      ],
      summary: '版型最「正式」的国货羽绒品牌之一，翻领夹克可套在西服外，长期占据中年男装羽绒心智。',
      pros: ['商务场景版型成熟', '价格稳定，促销力度大', '大码与加肥款齐全'],
      cons: ['年轻化设计弱', '鹅绒高蓬松款少'],
      bestFor: '需要穿去办公室、见客户，不想看起来像去滑雪的人。'
    },
    {
      id: 'eral', name: '艾莱依', nameEn: 'ERAL', mark: '艾', color: '#e11d48',
      country: '中国', founded: 1997, priceMin: 599, priceMax: 2599,
      fillPower: 750, fillType: '鸭绒', downRatio: 90, specNote: '750FP 鸭绒，时尚线为主',
      categories: ['fashion', 'urban', 'value'],
      tags: ['时尚女装', '版型好', '线下体验佳'],
      scores: { warmth: 8.0, material: 7.8, value: 8.4, design: 8.4, service: 7.8 },
      flagship: '轻时尚系列',
      models: [
        { name: '收腰中长款', price: 1599, note: '显瘦版型，通勤友好' },
        { name: '短款羽绒外套', price: 899, note: '叠穿友好' }
      ],
      summary: '国内少有的把「时尚度」和「价格」平衡得不错的品牌，女装版型收腰设计成熟，线下门店可试穿。',
      pros: ['版型对亚洲女性身材友好', '颜色与面料质感超出价位', '门店可试穿，退换省心'],
      cons: ['参数不如技术型国货激进', '男装线存在感弱'],
      bestFor: '在意显瘦与配色、预算 1000–2000 元的女性用户。'
    },
    {
      id: 'naturehike', name: '挪客', nameEn: 'NATUREHIKE', mark: '挪', color: '#16a34a',
      country: '中国', founded: 2010, priceMin: 499, priceMax: 2299,
      fillPower: 800, fillType: '鹅绒', downRatio: 90, specNote: '800FP 鹅绒，露营线延伸',
      categories: ['value', 'outdoor'],
      tags: ['露营生态', '低价高参', '线上为主'],
      scores: { warmth: 8.4, material: 7.8, value: 9.0, design: 7.0, service: 7.2 },
      flagship: '鹅绒羽绒服 / 羽绒被',
      models: [
        { name: '800FP 鹅绒服', price: 1299, note: '参数党的平价选择' },
        { name: '轻量羽绒内胆', price: 599, note: '中层叠穿' }
      ],
      summary: '从露营装备延伸出的品牌，用 800FP 鹅绒把价格压在 1500 元以内，是户外圈的「参数惊喜款」。',
      pros: ['同参数价格极低', '与露营装备生态配套', '轻量款压缩性好'],
      cons: ['服装版型经验不如老牌服装企业', '售后依赖线上'],
      bestFor: '露营/轻户外玩家，或想低成本体验 800FP 鹅绒的人。'
    },
    {
      id: 'ozark', name: '奥索卡', nameEn: 'OZARK', mark: '奥', color: '#0e7490',
      country: '中国', founded: 1996, priceMin: 899, priceMax: 3299,
      fillPower: 700, fillType: '鹅绒', downRatio: 90, specNote: '700FP 鹅绒，三合一系列为主',
      categories: ['outdoor', 'urban', 'value'],
      tags: ['国产户外先行者', '一衣三穿', '耐穿'],
      scores: { warmth: 8.0, material: 7.6, value: 8.2, design: 7.2, service: 7.8 },
      flagship: '三合一羽绒冲锋衣',
      models: [
        { name: '三合一羽绒冲锋衣', price: 2299, note: '外壳 + 羽绒内胆，一衣三穿' },
        { name: '中长羽绒外套', price: 1299, note: '通勤保暖主力' }
      ],
      summary: '比大多数国货更早做专业户外的品牌，产品思路很实在：一件三合一顶两件穿，耐久度口碑不错，设计则常年偏保守。',
      pros: ['三合一结构实用，四季可拆穿', '面料耐磨，多年不易坏', '折扣稳定，常年在合理价位'],
      cons: ['设计保守，辨识度低', '高蓬松鹅绒款少，参数不激进'],
      bestFor: '想一件外套兼顾通勤与周末爬山、不追新款的人。'
    },
    {
      id: 'camel', name: '骆驼', nameEn: 'CAMEL', mark: '骆', color: '#ca8a04',
      country: '中国', founded: 2000, priceMin: 399, priceMax: 1899,
      fillPower: 650, fillType: '鸭绒', downRatio: 90, specNote: '650FP 鸭绒，户外休闲风',
      categories: ['value', 'urban'],
      tags: ['户外休闲', '款式多', '促销凶猛'],
      scores: { warmth: 7.2, material: 6.8, value: 8.6, design: 7.4, service: 7.6 },
      flagship: '户外三合一',
      models: [
        { name: '三合一冲锋羽绒', price: 1299, note: '一衣三穿' },
        { name: '连帽短款羽绒', price: 599, note: '入门休闲' }
      ],
      summary: '主打「户外休闲」风格的国民品牌，靠密集促销和庞杂 SKU 覆盖大众市场，适合不想花时间研究参数的人。',
      pros: ['价格常年在低位，促销频繁', '三合一等实用结构选择多', '线下门店和线上都容易买'],
      cons: ['参数标注不够透明', '同款不同批次差异偶有反馈'],
      bestFor: '把它当日常外套、对参数不敏感的用户。'
    },
    {
      id: 'decathlon', name: '迪卡侬', nameEn: 'DECATHLON', mark: '迪', color: '#0069b4',
      country: '法国', founded: 1976, priceMin: 199, priceMax: 1299,
      fillPower: 660, fillType: '鸭绒', downRatio: 90, specNote: 'Forclaz / Quechua 线，标注清晰',
      categories: ['value', 'outdoor'],
      tags: ['极致性价比', '自有检测', '退换无忧'],
      scores: { warmth: 7.6, material: 7.2, value: 9.6, design: 6.4, service: 8.8 },
      flagship: 'Forclaz MT100 / Trek 系列',
      models: [
        { name: 'Forclaz MT100', price: 499, note: '-5℃ 舒适温标，入门神款' },
        { name: 'Trek 900 羽绒', price: 1299, note: '-15℃ 级，徒步外层' }
      ],
      summary: '用体育用品超市的逻辑做羽绒服：明码标注舒适温度、自有实验室检测、30 天无理由退换，把「不踩坑」做到极致。',
      pros: ['同价位几乎无敌的品控与库存一致性', '吊牌直接标舒适温度区间', '退换货政策最宽松'],
      cons: ['设计感最弱，纯功能取向', '高端保暖极限有限'],
      bestFor: '第一次买羽绒服、不想研究参数、怕踩坑的人。'
    },
    {
      id: 'uniqlo', name: '优衣库', nameEn: 'UNIQLO', mark: '优', color: '#ff0000',
      country: '日本', founded: 1949, priceMin: 399, priceMax: 999,
      fillPower: 640, fillType: '鸭绒', downRatio: 90, specNote: 'Ultra Light Down 系列',
      categories: ['urban', 'value'],
      tags: ['轻薄', '内胆之王', '通勤百搭'],
      scores: { warmth: 7.0, material: 7.0, value: 8.8, design: 8.0, service: 8.6 },
      flagship: '高级轻型羽绒系列',
      models: [
        { name: '高级轻型羽绒背心', price: 399, note: '叠穿内胆首选' },
        { name: '高级轻型羽绒大衣', price: 999, note: '可收纳，通勤轻便' }
      ],
      summary: '把羽绒服做成基础款：轻、可收纳、颜色齐全、随时补货。它不解决极寒，但解决问题的能力（内搭、温差、出差）非常强。',
      pros: ['轻便可折叠，出差旅行友好', '版型中性，叠穿适配度高', '门店可随时试穿补货'],
      cons: ['蓬松度与充绒量都偏低，扛不住严寒', '保暖上限明确，别指望它过冬'],
      bestFor: '需要一个「内胆 / 换季 / 南方冬天」的轻量选项。'
    },
    {
      id: 'canadagoose', name: '加拿大鹅', nameEn: 'CANADA GOOSE', mark: '鹅', color: '#b91c1c',
      country: '加拿大', founded: 1957, priceMin: 6000, priceMax: 15000,
      fillPower: 625, fillType: '鸭绒', downRatio: 80, specNote: '625FP 白鸭绒 + 郊狼毛领（部分款）',
      categories: ['extreme', 'fashion'],
      tags: ['极地血统', 'Thermal Experience Index', '高溢价'],
      scores: { warmth: 9.0, material: 9.2, value: 4.6, design: 8.6, service: 8.8 },
      flagship: 'Expedition Parka',
      models: [
        { name: 'Expedition Parka', price: 13000, note: 'TEI 5 级，-30℃ 以下' },
        { name: 'Langford Parka', price: 9000, note: '城市长款，TEI 4 级' }
      ],
      summary: '蓬松度只有 625FP，却靠充绒量、结构与防风外层做出真正的极地保暖能力，并用 TEI 温标体系把「买哪件」讲清楚。溢价主要买的是品牌与身份符号。',
      pros: ['TEI 温标体系清晰，选购决策简单', '外层防风抗磨，极端环境可靠', '终身保修政策（正品渠道）'],
      cons: ['同配置价格是国产技术品牌 3–4 倍', '重量与体积大，日常通勤偏笨重'],
      bestFor: '预算充足、需要在极冷地区长期活动或看重品牌符号的用户。'
    },
    {
      id: 'moncler', name: '盟可睐', nameEn: 'MONCLER', mark: 'M', color: '#111827',
      country: '法国', founded: 1952, priceMin: 9000, priceMax: 30000,
      fillPower: 800, fillType: '鹅绒', downRatio: 90, specNote: '800FP 鹅绒，时装化剪裁',
      categories: ['fashion'],
      tags: ['奢侈品', '秀场款', '联名王'],
      scores: { warmth: 8.2, material: 9.0, value: 3.4, design: 9.6, service: 9.0 },
      flagship: 'Maya / 联名系列',
      models: [
        { name: 'Maya 短款', price: 16000, note: '标志性亮面尼龙' },
        { name: 'Grenoble 高海拔线', price: 20000, note: '专业与时尚交叉' }
      ],
      summary: '羽绒服里的时装：把 800FP 鹅绒塞进高定剪裁与亮面尼龙，保暖只是及格线，真正卖点是辨识度与社交属性。',
      pros: ['辨识度与设计感天花板', '版型剪裁与配色领先行业', '售后与保养服务完善'],
      cons: ['价格与保暖完全脱钩', '亮面面料耐脏与耐磨需注意'],
      bestFor: '把羽绒服当穿搭单品、预算不设上限的用户。'
    },
    {
      id: 'tnf', name: '北面', nameEn: 'THE NORTH FACE', mark: '北', color: '#111111',
      country: '美国', founded: 1966, priceMin: 1299, priceMax: 6999,
      fillPower: 800, fillType: '鹅绒', downRatio: 90, specNote: 'Summit 系列 800FP，主线 550–700FP',
      categories: ['outdoor', 'urban', 'extreme'],
      tags: ['潮流与专业双线', 'Summit 系列', '撞衫率高'],
      scores: { warmth: 8.8, material: 8.6, value: 7.4, design: 8.4, service: 8.4 },
      flagship: 'Summit Series / 1996 Nuptse',
      models: [
        { name: '1996 Nuptse', price: 3299, note: '复古面包服，潮流常青款' },
        { name: 'Summit 800FP', price: 5999, note: '技术线，真极寒' }
      ],
      summary: '少有的同时活在潮流圈和专业登山圈的品牌，但要认清：1996 Nuptse 是潮流款（550FP），真正的高参数在 Summit 系列。',
      pros: ['专业线与潮流线都能打', '渠道多，折扣季性价比会上来', '面料与做工稳定'],
      cons: ['街头撞衫率极高', '主线与专业线参数差距大，容易被误导'],
      bestFor: '既要能穿出门好看、又偶尔需要真保暖的用户。'
    },
    {
      id: 'arcteryx', name: '始祖鸟', nameEn: "ARC'TERYX", mark: '鸟', color: '#1f2937',
      country: '加拿大', founded: 1989, priceMin: 5000, priceMax: 14000,
      fillPower: 850, fillType: '鹅绒', downRatio: 90, specNote: 'Cerium / Thorium 系列 850FP',
      categories: ['extreme', 'outdoor', 'fashion'],
      tags: ['工艺标杆', '850FP', '溢价与仿品'],
      scores: { warmth: 9.4, material: 9.6, value: 4.4, design: 9.0, service: 8.6 },
      flagship: 'Cerium SV / Thorium AR',
      models: [
        { name: 'Cerium SV', price: 9500, note: '850FP 鹅绒，极轻高暖' },
        { name: 'Thorium AR', price: 6500, note: '耐磨外层，全能中层' }
      ],
      summary: '把羽绒服做成精密仪器：分区充绒、立体剪裁、缝合工艺是行业参照系。价格与仿品问题同样突出，务必走官方渠道。',
      pros: ['分区充绒与剪裁工艺最成熟', '重量/保暖比行业领先', '面料与辅料等级高'],
      cons: ['价格高且几乎不打折', '市场仿品极多，购买渠道要谨慎'],
      bestFor: '要极致轻暖、把装备当长期投资的技术型用户。'
    },
    {
      id: 'patagonia', name: '巴塔哥尼亚', nameEn: 'PATAGONIA', mark: 'P', color: '#0f766e',
      country: '美国', founded: 1973, priceMin: 1999, priceMax: 4999,
      fillPower: 800, fillType: '鹅绒', downRatio: 90, specNote: '可追溯羽绒（Traceable Down）',
      categories: ['outdoor', 'urban'],
      tags: ['环保标杆', '可追溯羽绒', '终身维修'],
      scores: { warmth: 8.6, material: 9.0, value: 7.0, design: 8.0, service: 8.8 },
      flagship: 'Down Sweater / Fitz Roy',
      models: [
        { name: 'Down Sweater', price: 2599, note: '800FP 可追溯鹅绒，全能中层' },
        { name: 'Fitz Roy Down', price: 3999, note: '高充绒技术款' }
      ],
      summary: '把供应链伦理做成产品力：羽绒全程可追溯、旧衣可寄回维修，Worn Wear 二手体系让一件羽绒服的生命周期被拉长。',
      pros: ['羽绒可追溯，动物福利标准最高一档', '终身维修与二手回收体系', '面料耐用，多年不塌'],
      cons: ['价格中高且折扣有限', '版型偏方正，修身度一般'],
      bestFor: '在意供应链伦理、想买一件穿十年的用户。'
    },
    {
      id: 'mammut', name: '猛犸象', nameEn: 'MAMMUT', mark: '象', color: '#dc2626',
      country: '瑞士', founded: 1862, priceMin: 2999, priceMax: 7999,
      fillPower: 850, fillType: '鹅绒', downRatio: 90, specNote: 'Eigerjoch 系列 850FP',
      categories: ['extreme', 'outdoor'],
      tags: ['阿尔卑斯血统', '技术流', '低调'],
      scores: { warmth: 9.2, material: 9.2, value: 5.6, design: 7.8, service: 8.2 },
      flagship: 'Eigerjoch IN / Whitehorn',
      models: [
        { name: 'Eigerjoch IN', price: 5999, note: '850FP，技术攀登中层' },
        { name: 'Whitehorn 羽绒', price: 3999, note: '日常技术兼顾' }
      ],
      summary: '瑞士登山装备老牌，技术参数与始祖鸟同档，但品牌溢价和街头曝光度更低，属于「懂的人买」的路线。',
      pros: ['同档技术参数、价格常低于始祖鸟', '细节（袖口、拉链、口袋位）为攀爬优化', '撞衫率极低'],
      cons: ['国内渠道少，试穿困难', '设计偏保守，日常穿略显专业'],
      bestFor: '有真实攀登需求、不想和别人穿一样的玩家。'
    },
    {
      id: 'descente', name: '迪桑特', nameEn: 'DESCENTE', mark: 'D', color: '#0369a1',
      country: '日本', founded: 1935, priceMin: 2599, priceMax: 8999,
      fillPower: 800, fillType: '鹅绒', downRatio: 90, specNote: 'ALLTERRAIN 系列 800FP',
      categories: ['fashion', 'outdoor', 'urban'],
      tags: ['日式机能', '滑雪基因', '剪裁好'],
      scores: { warmth: 8.6, material: 8.8, value: 6.2, design: 9.0, service: 8.4 },
      flagship: 'ALLTERRAIN 系列',
      models: [
        { name: 'ALLTERRAIN 长款', price: 6999, note: '机能剪裁，通勤+雪场' },
        { name: '滑雪羽绒服', price: 4599, note: '雪场专业向' }
      ],
      summary: '日本机能美学的代表：剪裁利落、配色克制，把滑雪专业结构做进日常外套，是「看起来不像羽绒服」的羽绒服。',
      pros: ['剪裁与廓形优秀，显瘦', '滑雪结构与日常穿着结合得好', '面料哑光质感高级'],
      cons: ['价格偏高，促销少', '极寒极限款不如专业户外品牌'],
      bestFor: '追求日式机能风、兼顾通勤与雪场的都市用户。'
    },
    {
      id: 'columbia', name: '哥伦比亚', nameEn: 'COLUMBIA', mark: 'C', color: '#1d4ed8',
      country: '美国', founded: 1938, priceMin: 899, priceMax: 3999,
      fillPower: 700, fillType: '鹅绒', downRatio: 90, specNote: 'Omni-Heat 反射内里为技术主线',
      categories: ['urban', 'outdoor', 'value'],
      tags: ['Omni-Heat', '促销多', '全家可用'],
      scores: { warmth: 8.2, material: 7.8, value: 8.6, design: 7.6, service: 8.4 },
      flagship: 'Omni-Heat Infinity 系列',
      models: [
        { name: 'Omni-Heat 三合一', price: 2499, note: '一衣三穿，通勤主力' },
        { name: '中长羽绒外套', price: 1299, note: '性价比款' }
      ],
      summary: '用 Omni-Heat 反射内里、Omni-Tech 防水等技术名词构建认知的大众户外品牌，折扣季价格很有竞争力。',
      pros: ['折扣季性价比突出', '技术内里对体感保暖有实际帮助', '产品线从儿童到老年全覆盖'],
      cons: ['羽绒充绒参数标注不如专业品牌细', '设计偏实用，时尚度一般'],
      bestFor: '趁促销给全家置办过冬装备的用户。'
    },
    {
      id: 'nepa', name: 'NEPA', nameEn: 'NEPA', mark: 'N', color: '#334155',
      country: '韩国', founded: 2007, priceMin: 1299, priceMax: 4999,
      fillPower: 700, fillType: '鹅绒', downRatio: 90, specNote: '700FP 鹅绒，长款通勤为主',
      categories: ['fashion', 'urban'],
      tags: ['韩系长款', '显高显瘦', '明星同款'],
      scores: { warmth: 8.0, material: 7.8, value: 7.2, design: 8.6, service: 7.6 },
      flagship: '长款鹅绒派克',
      models: [
        { name: '长款鹅绒派克', price: 3299, note: '韩剧同款路线，到膝长度' },
        { name: '短款羽绒外套', price: 1699, note: '轻量通勤' }
      ],
      summary: '韩系羽绒审美的代表，长款派克与收腰廓形对身高与体型的修饰效果明显，靠影视剧与综艺带货起量。',
      pros: ['长款版型对身材修饰效果好', '配色柔和，上镜', '常有大额折扣'],
      cons: ['参数中规中矩', '国内渠道与售后相对有限'],
      bestFor: '喜欢韩系长款、看重上身效果的用户。'
    },
    {
      id: 'moose', name: '慕斯奈克', nameEn: 'MOOSE KNUCKLES', mark: 'MK', color: '#111827',
      country: '加拿大', founded: 2009, priceMin: 5000, priceMax: 12000,
      fillPower: 675, fillType: '鸭绒', downRatio: 80, specNote: '675FP 鸭绒 + 高充绒结构',
      categories: ['fashion', 'extreme'],
      tags: ['加拿大三巨头', '金属Logo', '高辨识度'],
      scores: { warmth: 8.6, material: 8.6, value: 4.8, design: 8.2, service: 8.0 },
      flagship: 'Stirling Parka',
      models: [
        { name: 'Stirling Parka', price: 9000, note: '高充绒，-25℃ 级' },
        { name: 'Ballistic 短款', price: 6500, note: '城市造型款' }
      ],
      summary: '与加拿大鹅同城竞争的定位，蓬松度不高但充绒量与结构到位，靠金属 Logo 与街头化造型建立辨识度。',
      pros: ['保暖结构扎实，真的能扛严寒', '设计比传统派克更街头', '国内渠道逐步完善'],
      cons: ['价格同样属于高溢价区间', '品牌认知度低于加拿大鹅'],
      bestFor: '想要加拿大系保暖但不想和所有人穿同一个 Logo 的人。'
    },
    {
      id: 'aigle', name: '艾高', nameEn: 'AIGLE', mark: 'A', color: '#166534',
      country: '法国', founded: 1853, priceMin: 2999, priceMax: 8999,
      fillPower: 700, fillType: '鹅绒', downRatio: 90, specNote: '法式户外风格，700FP 鹅绒',
      categories: ['fashion', 'urban'],
      tags: ['法式风格', '百年品牌', '配色高级'],
      scores: { warmth: 8.0, material: 8.4, value: 5.8, design: 8.8, service: 8.2 },
      flagship: '法式羽绒大衣',
      models: [
        { name: '羊毛混纺羽绒大衣', price: 7999, note: '正装与保暖兼顾' },
        { name: '轻量羽绒外套', price: 3599, note: '日常通勤' }
      ],
      summary: '把法式色彩与手工感带进功能性服装的百年品牌，羽绒服常与羊毛、棉混纺，是「穿去晚宴也不违和」的那种外套。',
      pros: ['配色与面料质感高级', '可在正式场合穿着', '品牌历史与品牌调性加分'],
      cons: ['价格高，性价比弱', '极寒极限能力有限'],
      bestFor: '需要一件能进办公室与餐厅的高级感外套。'
    },
    {
      id: 'jackwolfskin', name: '狼爪', nameEn: 'JACK WOLFSKIN', mark: '狼', color: '#0d9488',
      country: '德国', founded: 1981, priceMin: 1299, priceMax: 3999,
      fillPower: 700, fillType: '鹅绒', downRatio: 90, specNote: '700FP 鹅绒，德系实用风',
      categories: ['outdoor', 'urban', 'value'],
      tags: ['德系实用', '折扣友好', '耐用'],
      scores: { warmth: 8.0, material: 7.8, value: 7.8, design: 7.6, service: 8.2 },
      flagship: '德系三合一',
      models: [
        { name: '三合一羽绒冲锋衣', price: 2999, note: '一衣三穿' },
        { name: '中长羽绒外套', price: 1799, note: '通勤耐用款' }
      ],
      summary: '德国国民户外品牌，产品结构与面料耐用度在线，价格带比北面更亲民，属于稳定不出错的选项。',
      pros: ['结构实用，耐穿', '折扣季价格很友好', '防泼水外层表现稳定'],
      cons: ['设计缺乏记忆点', '高端技术线存在感弱'],
      bestFor: '要一件耐用、能穿好几年、不求新鲜感的户外外套。'
    }
  ];

  /* 榜单预设：一键切换视角 */
  var BOARDS = [
    { id: 'overall', name: '综合榜', desc: '默认权重下的综合排序', weights: null },
    {
      id: 'extreme', name: '极寒榜', desc: '把保暖与用料拉满，其余让位',
      weights: { warmth: 0.55, material: 0.25, value: 0.06, design: 0.06, service: 0.08 }
    },
    {
      id: 'value', name: '性价比榜', desc: '性价比权重拉到 60%：贵不是错，贵得没道理才是——冠军会从「全能选手」换成「价格屠夫」',
      weights: { warmth: 0.2, material: 0.1, value: 0.6, design: 0.05, service: 0.05 }
    },
    {
      id: 'urban', name: '都市通勤榜', desc: '设计版型权重 42%：保暖够用就行，上身效果与好打理才是天天要面对的',
      weights: { warmth: 0.2, material: 0.18, value: 0.06, design: 0.42, service: 0.14 }
    },
    {
      id: 'pro', name: '专业户外榜', desc: '只看技术线与真实环境验证',
      weights: { warmth: 0.34, material: 0.34, value: 0.08, design: 0.08, service: 0.16 }
    },
    {
      id: 'gift', name: '轻奢礼物榜', desc: '设计与售后合计 69%：要拿得出手，也要送得出手',
      weights: { warmth: 0.15, material: 0.14, value: 0.02, design: 0.45, service: 0.24 }
    }
  ];

  return {
    CATEGORIES: CATEGORIES,
    DIMENSIONS: DIMENSIONS,
    DEFAULT_WEIGHTS: DEFAULT_WEIGHTS,
    BOARDS: BOARDS,
    BRANDS: BRANDS
  };
})();
