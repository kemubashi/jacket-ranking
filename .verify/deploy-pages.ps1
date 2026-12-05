# 羽榜 DownRank — 通过 GitHub API 发布到 GitHub Pages
#
# 为什么不是 git push：
#   本机环境里 git.exe 的出网连接被重置（gh 的 API 通道正常），所以改用
#   Git Data API（blobs → tree → commit → ref）一次性提交，效果与 push 等价，
#   且保留完整历史。在正常网络环境下，直接 git push 就行，不需要这个脚本。
#
# ⚠️ 含中文字面量，必须保存为 UTF-8 with BOM（Windows PowerShell 5.1 需要）。
#
# 用法：
#   # 1) 更新已有仓库（把当前站点内容提交到 main）
#   powershell -NoProfile -ExecutionPolicy Bypass -File .verify/deploy-pages.ps1 -Repo downrank
#
#   # 2) 新建仓库并开启 Pages
#   powershell -NoProfile -ExecutionPolicy Bypass -File .verify/deploy-pages.ps1 -Repo downrank -CreateRepo -EnablePages
#
#   # 3) 覆盖另一个仓库里的旧站点，并删掉不再使用的文件
#   powershell -NoProfile -ExecutionPolicy Bypass -File .verify/deploy-pages.ps1 `
#       -Repo fashion-brand-rankings -RemovePaths app.js,styles.css
#
# 退出码：0 成功，1 失败。

[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Repo,
  [string]$Owner = '',
  [string]$Branch = 'main',
  [string]$Message = '',
  [string[]]$RemovePaths = @(),
  [switch]$CreateRepo,
  [switch]$EnablePages,
  [string]$Description = '羽绒服品牌榜单：可调权重的实时排名（静态站点）'
)

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}

$siteRoot = Split-Path -Parent $PSScriptRoot
$tmpDir = Join-Path $env:TEMP ('downrank-deploy-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Force -Path $tmpDir | Out-Null

function Invoke-Gh {
  param([string[]]$GhArgs, [switch]$AllowFail)
  # 注意：gh 的报错走 stderr，在 $ErrorActionPreference='Stop' 下 2>&1 会直接变成
  # 终止性错误，绕过下面的 $LASTEXITCODE 判断。这里临时降级为 Continue 再自行判断。
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $out = & gh @GhArgs 2>&1
  $code = $LASTEXITCODE
  $ErrorActionPreference = $prev
  if ($code -ne 0) {
    if ($AllowFail) { return $null }
    throw ("gh " + ($GhArgs -join ' ') + " 失败：`n" + ($out -join "`n"))
  }
  return ($out -join "`n")
}
function Write-Json {
  param([string]$Path, $Object)
  $json = $Object | ConvertTo-Json -Depth 12 -Compress
  [IO.File]::WriteAllText($Path, $json, (New-Object Text.UTF8Encoding($false)))
}

# ---------------------------------------------------------------- 0. 目标仓库
if (-not $Owner) { $Owner = (Invoke-Gh @('api', 'user', '--jq', '.login')).Trim() }
$slug = "$Owner/$Repo"
Write-Host "目标仓库：$slug   分支：$Branch"

$exists = $null -ne (Invoke-Gh @('api', "repos/$slug", '--jq', '.id') -AllowFail)
if (-not $exists) {
  if (-not $CreateRepo) { throw "仓库 $slug 不存在；如需创建请加 -CreateRepo" }
  Write-Host "仓库不存在，正在创建…"
  Invoke-Gh @('repo', 'create', $slug, '--public', '--description', $Description, '--disable-wiki') | Out-Null
  $EnablePages = $true
}

# ---------------------------------------------------------------- 1. 收集文件
# 空仓库（没有任何提交）无法使用 Git Data API：POST /git/blobs 会返回
# 409 "Git Repository is empty"。所以先用 Contents API 落一个初始提交把分支建出来。
$hasBranch = $null -ne (Invoke-Gh @('api', "repos/$slug/git/ref/heads/$Branch", '--jq', '.object.sha') -AllowFail)
if (-not $hasBranch) {
  Write-Host "仓库还没有提交，先用 Contents API 建初始提交…"
  $seed = Join-Path $tmpDir 'seed.json'
  Write-Json -Path $seed -Object @{
    message = 'chore: 初始化仓库'
    content = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("# $Repo`n"))
  }
  Invoke-Gh @('api', '--method', 'PUT', "repos/$slug/contents/README.md", '--input', $seed) | Out-Null
}

$skipDirs = @('.git', '.deploy-tmp')
$skipPatterns = @('.verify\profile', '.verify/dom')
$files = Get-ChildItem -Path $siteRoot -Recurse -File -Force | Where-Object {
  $rel = $_.FullName.Substring($siteRoot.Length + 1)
  if ($rel -like '*\.git\*' -or $rel -like '.git\*') { return $false }
  foreach ($d in $skipDirs) { if ($rel -like "$d\*") { return $false } }
  foreach ($p in $skipPatterns) { if ($rel -like "$p*") { return $false } }
  return $true
}
Write-Host ("待发布文件：{0} 个" -f $files.Count)

# ---------------------------------------------------------------- 2. 上传 blobs
$tree = @()
foreach ($f in $files) {
  $rel = $f.FullName.Substring($siteRoot.Length + 1).Replace('\', '/')
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($f.FullName))
  $payload = Join-Path $tmpDir 'blob.json'
  Write-Json -Path $payload -Object @{ content = $b64; encoding = 'base64' }
  $sha = (Invoke-Gh @('api', '--method', 'POST', "repos/$slug/git/blobs", '--input', $payload, '--jq', '.sha')).Trim()
  $tree += @{ path = $rel; mode = '100644'; type = 'blob'; sha = $sha }
  Write-Host ("  + {0}" -f $rel)
}

# ---------------------------------------------------------------- 3. 基线（父提交）
$baseSha = (Invoke-Gh @('api', "repos/$slug/git/ref/heads/$Branch", '--jq', '.object.sha') -AllowFail)
$baseTree = $null
if ($baseSha) {
  $baseSha = $baseSha.Trim()
  $baseTree = (Invoke-Gh @('api', "repos/$slug/git/commits/$baseSha", '--jq', '.tree.sha')).Trim()
  Write-Host "基线提交：$baseSha"
} else {
  Write-Host "分支 $Branch 尚不存在，将创建初始提交"
}

# 需要删除的旧文件：tree 里把 sha 置为 null
foreach ($p in $RemovePaths) {
  $tree += @{ path = $p; mode = '100644'; type = 'blob'; sha = $null }
  Write-Host ("  - {0}" -f $p)
}

# ---------------------------------------------------------------- 4. tree / commit / ref
$treeBody = @{ tree = $tree }
if ($baseTree) { $treeBody['base_tree'] = $baseTree }
$treePayload = Join-Path $tmpDir 'tree.json'
Write-Json -Path $treePayload -Object $treeBody
$newTree = (Invoke-Gh @('api', '--method', 'POST', "repos/$slug/git/trees", '--input', $treePayload, '--jq', '.sha')).Trim()

if (-not $Message) {
  $Message = "羽榜 DownRank：发布站点（" + (Get-Date -Format 'yyyy-MM-dd HH:mm') + "）"
}
$commitBody = @{ message = $Message; tree = $newTree }
if ($baseSha) { $commitBody['parents'] = @($baseSha) }
$commitPayload = Join-Path $tmpDir 'commit.json'
Write-Json -Path $commitPayload -Object $commitBody
$newCommit = (Invoke-Gh @('api', '--method', 'POST', "repos/$slug/git/commits", '--input', $commitPayload, '--jq', '.sha')).Trim()
Write-Host "新提交：$newCommit"

if ($baseSha) {
  $refBody = Join-Path $tmpDir 'ref.json'
  Write-Json -Path $refBody -Object @{ sha = $newCommit; force = $false }
  Invoke-Gh @('api', '--method', 'PATCH', "repos/$slug/git/refs/heads/$Branch", '--input', $refBody) | Out-Null
} else {
  $refBody = Join-Path $tmpDir 'ref.json'
  Write-Json -Path $refBody -Object @{ ref = "refs/heads/$Branch"; sha = $newCommit }
  Invoke-Gh @('api', '--method', 'POST', "repos/$slug/git/refs", '--input', $refBody) | Out-Null
}

# ---------------------------------------------------------------- 5. 开启 Pages
if ($EnablePages) {
  $pagesBody = Join-Path $tmpDir 'pages.json'
  Write-Json -Path $pagesBody -Object @{ source = @{ branch = $Branch; path = '/' } }
  $r = Invoke-Gh @('api', '--method', 'POST', "repos/$slug/pages", '--input', $pagesBody) -AllowFail
  if ($null -eq $r) {
    Invoke-Gh @('api', '--method', 'PUT', "repos/$slug/pages", '--input', $pagesBody) -AllowFail | Out-Null
  }
  Write-Host "已请求开启 GitHub Pages（分支 $Branch · 根目录 /）"
}

Remove-Item -Recurse -Force $tmpDir -ErrorAction SilentlyContinue

$pagesUrl = "https://$($Owner.ToLower()).github.io/$Repo/"
Write-Host ""
Write-Host "提交完成 ✅"
Write-Host "仓库地址：https://github.com/$slug"
Write-Host "线上地址：$pagesUrl （首次发布需等 1–2 分钟构建）"
exit 0
