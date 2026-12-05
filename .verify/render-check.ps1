# 羽榜 DownRank — 渲染级冒烟测试
# 用无头浏览器真正执行页面 JS，再断言动态渲染出来的内容。
# 用途：捕获「静态检查发现不了」的运行时错误（例如字段读错导致整块渲染中断）。
#
# ⚠️ 本文件含中文字面量且会被 Windows PowerShell 5.1 读取，必须保存为 UTF-8 with BOM；
#    用编辑器改完若丢了 BOM，会按 ANSI 解码而报一堆语法错误。
#    修复：powershell -Command "$p='.verify\render-check.ps1';$t=[IO.File]::ReadAllText($p,[Text.UTF8Encoding]::new($false));[IO.File]::WriteAllText($p,$t,[Text.UTF8Encoding]::new($true))"
#
# 运行（需要在允许启动浏览器进程的沙箱权限下；默认执行策略会拦截脚本，用 Bypass 运行）：
#   powershell -NoProfile -ExecutionPolicy Bypass -File .verify/render-check.ps1
# 退出码：0 全部通过，1 有断言失败。

$ErrorActionPreference = 'Stop'
$chrome = @(
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $chrome) { Write-Host '未找到 Chrome/Edge，跳过渲染检查'; exit 0 }

$root = Split-Path -Parent $PSScriptRoot
$base = (Resolve-Path $root).Path -replace '\\', '/'
$profile = Join-Path $PSScriptRoot 'profile-render'
$tmp = Join-Path $PSScriptRoot 'dom'
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

# must = 只能由 JS 渲染出来、静态 HTML 中不存在的内容（含少量文案锚点）
$pages = @(
  @{ label = 'index.html';                  url = 'index.html';                                     must = @('波司登', '场景首选', '权重：保暖性能') },
  @{ label = 'ranking.html';                url = 'ranking.html';                                   must = @('迪卡侬', '绒子含量', '共 25 个品牌'); rows = 25 },
  @{ label = 'ranking.html?board=value';    url = 'ranking.html?board=value';                       must = @('性价比榜 · 全部品牌', '价格屠夫') },
  @{ label = 'brand.html?id=bosideng';      url = 'brand.html?id=bosideng';                         must = @('登峰 2.0', '在六个榜单里的位置', '同价位替代', '雷达图') },
  @{ label = 'compare.html?ids=...';        url = 'compare.html?ids=bosideng,canadagoose,arcteryx'; must = @('综合分最高', '最划算', '蓬松度', '绒子含量', '差异最大的') },
  @{ label = 'about.html';                  url = 'about.html';                                     must = @('绒子含量', 'RDS', 'TEI') }
)

$fails = 0
$i = 0
foreach ($p in $pages) {
  $i++
  $domFile = Join-Path $tmp ("dom$i.html")
  & $chrome --headless=new --disable-gpu --no-first-run --hide-scrollbars `
    --user-data-dir="$profile" --virtual-time-budget=7000 --dump-dom `
    "file:///$base/$($p.url)" 2>$null | Set-Content -Encoding UTF8 $domFile

  $dom = if (Test-Path $domFile) { Get-Content $domFile -Raw } else { '' }
  if (-not $dom) {
    Write-Host ("  FAIL {0} → 渲染输出为空（浏览器可能未启动或页面脚本中断）" -f $p.label)
    $fails++
    continue
  }

  $missing = @($p.must | Where-Object { $dom -notlike ('*' + $_ + '*') })
  if ($missing.Count) {
    Write-Host ("  FAIL {0} → 缺少动态内容：{1}" -f $p.label, ($missing -join '、'))
    $fails++
  } else {
    Write-Host ("  ok   {0} → 动态渲染正常" -f $p.label)
  }

  if ($p.rows) {
    $n = ([regex]::Matches($dom, 'tr data-id=')).Count
    if ($n -eq $p.rows) { Write-Host ("  ok   {0} 渲染 {1} 行品牌" -f $p.label, $n) }
    else { Write-Host ("  FAIL {0} 渲染行数 = {1}（期望 {2}）" -f $p.label, $n, $p.rows); $fails++ }
  }
}

Remove-Item -Recurse -Force $profile, $tmp -ErrorAction SilentlyContinue
Write-Host ''
if ($fails -eq 0) { Write-Host '渲染检查全部通过 ✅'; exit 0 }
Write-Host "渲染检查存在 $fails 个问题 ❌"; exit 1
