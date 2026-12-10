# 出版 Good Friend Dog 网站到网站 GitHub 页(页)https://<you>.github.io/good-friend-dog/)
#
# - - - - - 初学者指南 - - - - - - - - - - - - - -
# 哪个程序运行它: Windows PowerShell( 蓝色命令窗口)。
# 如何运行: 右单击文件 " " 使用 PowerShell 运行", 或以
#   PowerShell 窗口类型 :.\ popblish-site.ps1
# 其作用: 从
#   "好友狗"文件夹 上传到 GitHub,然后开关
#   GitHub 页面 GitHub免费网络托管,所以任何人都可以打开应用程序
#   通常的网址。
#
# 关键词:
# - git = 保存文件夹文件历史的程序。保存
#   即时快照是"承诺",我
# - 仓库(“repo”) = 由 Git 追踪的文件夹。 一份副本在
#   GitHub服务器 (“发端人”), 您可以在个人电脑上有一个副本。
# - gh= = 来 GitHub的自命令行工具( 签名、 设置、 API (电话) 塞 索 索 索 索 索 索 索 索 索 索 索 索 索
# - 美元=变量(一个标注的框,持有一个值)。
# - 美元外观=最后一项外部方案的结果:0表示
#   工作,任何其它 意味着它失败。
# - 扔... = 停止脚本在这里,并显示错误信息。
#
# 停止第一个错误而不是继续以打破状态。
$ErrorActionPreference = "Stop"
# 美元=用于出版的既定网站(投入;此处从未改变)。
# $work = git 副本的新临时文件夹( 尚未存在 )。
# $repo=存储处的名称 GitHub.
$site = "C:\Users\anhua\Desktop\CPD\Group Project\good-friend-dog"   # 已经建立的网站( 不编辑)
$work = "C:\Users\anhua\Desktop\CPD\Group Project\gfd-pages-repo-942e9ac9"    # 临时静静按工作副本
$repo = "good-friend-dog"

# 1. 工具+签入
# 检查 git 和 gh 是否安装( Get- Command 查找程序); 如果
# 停止并说怎么安装它们。
# 签署“ h 指定身份” 检查 GitHub (* 美元元值隐藏于其
# 文本输出))
# 上上上上上。 最后询问 GitHub 用于用户名( login),即
# 网站地址和存储处地址的一部分。
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw "git missing: winget install --id Git.Git -e  (then reopen the terminal)" }
if (-not (Get-Command gh  -ErrorAction SilentlyContinue)) { throw "gh missing: winget install --id GitHub.cli -e  (then reopen the terminal)" }
gh auth status *> $null
if ($LASTEXITCODE -ne 0) { throw "Not signed in. Run:  gh auth login --hostname github.com --git-protocol https --web   then run this script again." }
gh auth setup-git
$login = (gh api user --jq .login).Trim()
Write-Host "GitHub user: $login"

# 2. 将现有的公共存储库复制成一份新的工作副本。
# “ 光克隆克隆” = 从 GitHub 变成“零用钱” 黑 黑白
# 选项使它变小和快速 : 、
#   - - -只深入1个最新快照, 而不是整个历史
#   --filter=blob:无不下载旧文件内容
#   -- --不检查退出,不将文件解包到文件夹
#   --branch 主机使用“ main” 分支( 直播版本)
# 结果: 仅持有 Git 簿记(. git) 的文件夹, 即可接收
# 新建文件,然后移动到该文件夹(Set-LOPation = cd)并检查
# 我们真的在那里 所以没有东西被复制到错误的地方,我...,我...,我...
if (Test-Path -LiteralPath $work) { throw "Checkout already exists: $work" }
git clone --depth 1 --filter=blob:none --no-checkout --branch main "https://github.com/$login/$repo.git" $work
if ($LASTEXITCODE -ne 0) { throw "Git clone failed." }
Set-Location -LiteralPath $work
if ((Get-Location).Path -ne $work) { throw "Unexpected checkout location." }
# 3. 用新建筑取代旧场地(保留.git)
# 安全检查: 除. git 之外, 文件夹必须是空的。 然后复制每件
# 复制已建站点文件
# 单独确定:它指 GitHub 页面不运行其“ Jekyll”
# 处理, 它将隐藏以“ _” (类似_ expo) 开头的文件夹。
if (Get-ChildItem -Force | Where-Object { $_.Name -ne ".git" }) { throw "Expected an empty publishing checkout." }
Copy-Item -Path "$site\*" -Destination $work -Recurse -Force
Copy-Item -Path "$site\.nojekyll" -Destination $work -Force

# 4. 阶段性一切(资产/节点-模块=图标字体,必须包括)
# “ Git 配置 ” : 设置在承诺上记录的名称和电子邮件( 这里
#   私人 GitHub 地址“没有回覆”,所以没有发布真正的电子邮件。
# “Git 加 - A” : 每个新文件、 更改和删除的“ 阶段” = 标记
#   进入下一个快照。
# “Git add -f”: 强制添加文件,否则... gitignore 规则会
#   跳过( 通常忽略节点_ 模块, 但需要图标字体)。
# 然后比较:网站的文件数量与 Git 的编号将会跟踪。
# 如果有差异,有些文件被遗漏,所以停下来显示Git状态。
git config user.name $login
git config user.email "$login@users.noreply.github.com"
git add -A
git add -f assets/node_modules .nojekyll
$expected = (Get-ChildItem $site -Recurse -File -Force).Count
$staged = (git ls-files | Measure-Object).Count
Write-Host "Files: expected $expected, staged $staged"
if ($staged -ne $expected) { git status --ignored; throw "File count mismatch - some files were ignored." }

# 5. 提交 + 推键
# “ 指定执行” : 保存已显示的文件, 将此保存为含有消息的新快照。
#   如果自上次没有任何变化,没有什么可承诺——
#   还可以,所以它只打印一张纸条。
# “ 直接推 ” : 上传快照到 GitHub (原产),分会长。
#   - 下次记得那个链接,如果上传失败,就停,别说了,别说了
git commit -m "Update Good Friend Dog website"
if ($LASTEXITCODE -ne 0) { Write-Host "Nothing new to commit." }
git push -u origin main
if ($LASTEXITCODE -ne 0) { throw "Git push failed." }

# 6. 开启 GitHub 页数( 仅如果尚未在)
# 第一次询问 GitHub 是否为此回邮设置了页面。 如果没有
# 发送请求(POST), 请求将其打开, 服务
# 主分支的站点, 顶端文件夹 ("/")。
gh api "repos/$login/$repo/pages" *> $null
if ($LASTEXITCODE -ne 0) { gh api -X POST "repos/$login/$repo/pages" -f "source[branch]=main" -f "source[path]=/" | Out-Null }

# 7. 等待现场现场并检查关键文件
# GitHub 发布需要一分钟或更多分钟的时间。 所以选择 4 个文件来证明
# 工作站点:主页,应用程序的主 JavaScript 档案,狗的照片,你拍的,你拍的狗照片,你拍的狗照片,
# 图标字体。它们的确切名称包含随机外观代码,
# 每一个建筑都随结构变化, 所以在美元文件夹中查找它们。
$base = "https://$login.github.io/$repo"
$js = (Get-ChildItem "$site\_expo\static\js\web\*.js").Name
$photo = (Get-ChildItem "$site\assets\assets\dogs\lucky.*.jpg").Name
$font = (Get-ChildItem "$site\assets\node_modules" -Recurse -Filter "Ionicons*.ttf").FullName.Substring($site.Length).Replace('\','/')
$paths = @("/", "/_expo/static/js/web/$js", "/assets/assets/dogs/$photo", $font)
# 从这里错误 (e.g“页面尚未找到”)不能停止脚本。
# 最多检查12次, 间隔30秒( 6分钟) : 询问网络服务器, 地址:
# 每个文件(HEAD=不下载请求);状态 200 = "OK"。
# $fuls = 文件尚未准备。 等一切正常后先停止等待。
# 然后打印直播地址(绿色)或仍然失灵的东西(黄)。
$ErrorActionPreference = "Continue"
for ($i = 0; $i -lt 12; $i++) {
  Start-Sleep -Seconds 30
  $fails = @($paths | Where-Object { try { (Invoke-WebRequest "$base$_" -UseBasicParsing -Method Head).StatusCode -ne 200 } catch { $true } })
  if ($fails.Count -eq 0) { break }
  Write-Host "Waiting for GitHub Pages... ($($fails.Count) not ready)"
}
if ($fails.Count -eq 0) { Write-Host "`nLIVE: $base/" -ForegroundColor Green } else { Write-Host "`nStill failing after 6 min: $($fails -join ', ')" -ForegroundColor Yellow }
Write-Host "Repo: https://github.com/$login/$repo"















