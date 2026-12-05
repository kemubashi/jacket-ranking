# 羽榜 DownRank · 羽绒服品牌榜单站

**在线访问：<https://kemubashi.github.io/jacket-ranking/>** ｜ 仓库：<https://github.com/kemubashi/jacket-ranking>

一个**零依赖静态站点**：把「哪个羽绒服品牌好」拆成五个可调权重的维度，让排名随你的优先级实时重排。

> ⚠️ **数据声明**：本站是榜单产品原型 / 设计演示。站内 25 个品牌的评分、价格、参数均为**编辑整理的演示数据**，
> 未经第三方检测，不代表官方排名，也不含任何推广链接。真实购买请以品牌官网与吊牌标识为准。

---

## 快速开始

直接双击 `index.html` 即可（所有脚本都是经典 `<script>` 标签，不依赖 `fetch`，`file://` 下可正常运行）。

想用本地服务器（更接近线上环境）：

```bash
cd downrank
python -m http.server 8080     # 然后打开 http://127.0.0.1:8080
```

## 页面结构

| 文件 | 作用 | 关键交互 |
| --- | --- | --- |
| `index.html` | 首页：首屏 Top5、榜单视角切换、场景入口、参数速查 | 榜单视角一键切换 Top4；数字滚动 |
| `ranking.html` | **核心页**：全量榜单 | 5 维权重滑杆实时重算名次、6 个榜单预设、场景多选、价格带、关键词搜索、6 种排序、表格/卡片双视图、URL 可分享 |
| `brand.html?id=` | 品牌详情 | 五维雷达图、优缺点、代表型号、同价位替代、在 6 个榜单中的名次 |
| `compare.html` | 对比台（最多 3 个） | 槽位式选择、雷达叠加、指标高亮最优、自动生成对比结论、选择持久化；支持可分享的 `?ids=bosideng,canadagoose,arcteryx` |
| `about.html` | 评分方法论 + 参数词典 | 公式与权重的完整说明、10 条吊牌参数释义、数据边界与免责声明 |
| `404.html` | 自定义错误页 | 按第一段路径推算站点根，重写站内链接，任意层级 404 都能正确跳回 |

## 评分模型

```
综合分 = Σ(维度分 × 权重) ÷ Σ权重          # 权重自动归一化，滑杆不必凑满 100%
```

| 维度 | 默认权重 | 衡量什么 |
| --- | --- | --- |
| 保暖性能 `warmth` | 0.30 | 蓬松度、充绒量、绒子含量、分格结构、防风 |
| 用料做工 `material` | 0.22 | 面料等级、羽绒溯源、拉链五金、车缝防钻绒 |
| 性价比 `value` | 0.20 | 同配置下的价格竞争力（不是越便宜越高分） |
| 设计版型 `design` | 0.16 | 剪裁修饰、配色质感、场景适应性 |
| 渠道售后 `service` | 0.12 | 试穿便利、退换政策、保修维修 |

六套预设权重会产生 **4 个不同的冠军**，这正是本站的论点：换个视角，第一名就换人。

## 部署（GitHub Pages）

站点已发布在 **<https://kemubashi.github.io/jacket-ranking/>**，配置为：

- 仓库：`kemubashi/jacket-ranking`（public），Pages 源 = `main` 分支 `/` 根目录
- 根目录放 `.nojekyll`：跳过 Jekyll 处理，构建更快且不会忽略特殊文件
- 所有链接都是相对路径，因此放在任意子路径下都能正常工作
- 根目录放 `404.html`：Pages 的 `custom_404` 会自动接管不存在的路径

**日常更新（正常网络环境）**——克隆后直接改、直接推：

```bash
git clone https://github.com/kemubashi/jacket-ranking.git
cd jacket-ranking
# 修改 index.html / assets/... 后
git add -A && git commit -m "更新榜单数据" && git push
```

**受限网络下（git 出网被拦截时）**——用 GitHub Git Data API 发布，效果与 push 相同：

```bash
powershell -NoProfile -ExecutionPolicy Bypass -File .verify/deploy-pages.ps1 -Repo jacket-ranking
```

脚本会：上传全部文件 → 基于当前 `main` 建 tree → 生成一次提交 → 更新 ref，
因此保留完整历史、不做 force push。首次建仓可加 `-CreateRepo -EnablePages`；
要清理旧文件（如替换别的仓库里的站点）用 `-RemovePaths app.js,styles.css`。

## 目录

```
downrank/
├── index.html  ranking.html  brand.html  compare.html  about.html
├── 404.html                          # GitHub Pages 自定义 404（自动推算站点根路径）
├── assets/css/style.css              # 设计系统（CSS 变量 · 浅/深双主题 · 响应式 · 打印样式）
├── assets/js/data.js                 # 数据层：25 品牌 + 6 场景 + 5 维度 + 6 榜单预设
├── assets/js/ui.js                   # 共享层：评分模型、主题、雷达图、对比清单、组件
├── assets/js/{index,ranking,brand,compare}.js
├── .nojekyll  .gitignore  LICENSE
└── .verify/
    ├── check.js                      # 逻辑与契约检查（Node，无需浏览器）
    ├── render-check.ps1              # 渲染冒烟测试（无头浏览器）
    └── deploy-pages.ps1              # 受限网络下的 API 发布脚本
```

## 验证

两层验证，都不需要安装任何依赖。

### 1. 逻辑与契约（Node，无需浏览器）

```bash
node .verify/check.js
```

覆盖五类断言：

- **A 数据完整性** — id 唯一、字段齐全、分数值域、场景/维度引用有效、所有榜单权重合计为 1
- **B 评分数学** — 加权公式、权重归一化（×10 不变）、零权重退化为等权平均、排序单调性与名次连续性、单维度排序、榜单冠军多样性
- **C 对比清单** — 上限 3、去重、移除、清空
- **D 页面契约** — 每页脚本引用的元素 id 都存在于对应 HTML、无死链、每页含免责声明
- **E 标签闭合** — 五个页面手写标记的标签配对检查

### 2. 渲染冒烟测试（无头浏览器，需允许启动浏览器进程）

```bash
powershell -NoProfile -ExecutionPolicy Bypass -File .verify/render-check.ps1
```

真正执行页面 JS 后断言「只有脚本才能渲染出来」的内容（榜单 25 行、对比结论、雷达画布、场景卡等）。
这一层专门用来抓运行时错误——开发过程中它确实抓到了一个字段读错导致对比台整块空白的问题。

> 注：`.verify/render-check.ps1` 含中文字面量且要兼容 Windows PowerShell 5.1，**必须保存为 UTF-8 with BOM**，
> 否则会被按 ANSI 解码而报语法错误（文件头注释里附了一行修复命令）。

当前结果：两层**全部通过**（25 品牌 · 4 个不同冠军 · 渲染 25 行 · 0 死链）。

## 扩展方式

**加一个品牌**：在 `assets/js/data.js` 的 `BRANDS` 里追加一个对象即可（`scores` 五项齐全、`categories` 至少一个），
榜单、雷达图、对比台会自动收录，无需改任何页面代码。

**改榜单预设**：编辑 `BOARDS` 数组的 `weights`（建议合计为 1，脚本会校验）；滑杆拖到与某个预设完全一致时会自动认领该预设名。

**换配色**：只改 `style.css` 顶部 `:root` 与 `[data-theme="dark"]` 里的 CSS 变量。

## 设计取舍

- **权重可调** 而不是固定榜单：真实购买里第一名由场景决定，把权重交出去比给一个「权威排名」更诚实。
- **表格里显示「名次」与「排序」分离**：按价格排序时，徽章仍标注综合分名次，避免把两种排序混淆。
- **对比台最多 3 个**：超过 3 列后并排阅读的收益迅速下降。
- **深色模式优先按系统偏好**，用户手动切换后写入 `localStorage`（`file://` 下存储不可用时静默降级）。
