# 热点资讯聚合站 - 完整部署教程

本教程将一步步带你将项目部署到 GitHub Pages，并配置自动每日更新。

---

## 目录

1. [第一步：创建 GitHub 仓库并 Push 代码](#第一步创建-github-仓库并-push-代码)
2. [第二步：启用 GitHub Pages](#第二步启用-github-pages)
3. [第三步（可选）：配置 GitHub Secrets](#第三步可选配置-github-secrets)
4. [第四步：手动触发工作流验证](#第四步手动触发工作流验证)
5. [第五步：访问你的站点](#第五步访问你的站点)
6. [Vite 路径配置说明](#vite-路径配置说明)
7. [本地开发与调试](#本地开发与调试)
8. [常见问题排查](#常见问题排查)

---

## 第一步：创建 GitHub 仓库并 Push 代码

### 1.1 准备 Git 环境

确保本机已安装 Git，打开终端/命令行执行：

```bash
git --version
```

若没有安装，请前往 <https://git-scm.com/downloads> 下载安装。

### 1.2 在 GitHub 新建仓库

1. 登录 GitHub 账号，点击右上角 `+` → `New repository`
2. 填写仓库信息：
   - **Repository name**：任意名称，例如 `hot-news-site`
   - **Description**：可填 "热点资讯聚合站"
   - **Public / Private**：建议选择 **Public**（GitHub Pages 免费版仅 Public 可用；Pro 账号可 Private）
   - **不要**勾选 `Add a README file`、`.gitignore`、`License`（项目文件已自带）
3. 点击 `Create repository`

### 1.3 Push 代码到仓库

在项目根目录（即包含此 DEPLOY.md 的文件夹）打开终端，依次执行：

```bash
# 1. 初始化（如果还不是 git 仓库）
git init

# 2. 添加所有文件
git add -A

# 3. 首次提交
git commit -m "feat: 初始化热点资讯聚合站项目"

# 4. 关联远程仓库（将下面的 YOUR_USERNAME 和 YOUR_REPO 换成你的 GitHub 用户名和仓库名）
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git

# 5. 如果默认分支是 main（新版 Git 默认）
git branch -M main
git push -u origin main

# 或者如果默认分支是 master
# git branch -M master
# git push -u origin master
```

> 💡 提示：仓库创建页面也会给出这几步的准确命令，直接复制粘贴即可。

---

## 第二步：启用 GitHub Pages

### 2.1 打开仓库 Settings

进入刚创建好的 GitHub 仓库页面，点击顶部导航栏的 **Settings**。

### 2.2 进入 Pages 设置

在 Settings 页面左侧菜单中找到 **Code and automation** 分类下的 **Pages**。

### 2.3 选择 Source 为 GitHub Actions

在 **Build and deployment** 区域：

- **Source** 下拉框选择 **GitHub Actions**（不是 "Deploy from a branch"）
- 无需选择 Branch，一切由 Actions 工作流接管

保存后，设置即生效。

---

## 第三步（可选）：配置 GitHub Secrets

项目中 `deploy.yml` 的 commit-data job 已使用默认的 `GITHUB_TOKEN`，**一般不需要额外配置 Secrets**。

如果你想自定义提交身份或使用第三方 API 获取资讯（未来扩展），可按如下方式配置：

### 3.1 进入 Secrets 设置

仓库 Settings → 左侧 **Security** → **Secrets and variables** → **Actions** → **New repository secret**。

### 3.2 常用可配置项

| Secret 名称         | 说明                                                        | 是否必须 |
| ------------------- | ----------------------------------------------------------- | -------- |
| `GITHUB_TOKEN`      | 默认已自动注入，无需手动添加                                | 否       |
| `PERSONAL_TOKEN`    | 如需跨仓库或更高级权限，可创建 Personal Access Token 填这里 | 否       |
| `NEWS_API_KEY`      | 如后续接入第三方资讯 API，可在此保存 Key                    | 否       |

创建 Personal Access Token（如需要）：
<https://github.com/settings/tokens?type=beta>，勾选 `repo` 权限即可。

---

## 第四步：手动触发工作流验证

### 4.1 进入 Actions 页面

仓库顶部导航栏点击 **Actions**。

> 如果是首次启用 Actions，可能会看到 "Workflows aren't being run" 提示，点击 `I understand my workflows, go ahead and enable them` 开启。

### 4.2 手动触发 deploy.yml

1. 左侧列表选中 **每日更新数据并部署**
2. 右上角点击 **Run workflow** 按钮
3. Branch 选 `main`（或 `master`）
4. 点击绿色的 **Run workflow** 按钮

刷新页面，大约 1-2 分钟后工作流会开始执行，每个 job 的状态都可以点进去实时查看日志。

执行完成后，三个 job（`构建网站并更新数据`、`部署到 GitHub Pages`、`提交新数据到仓库`）应全部为绿色 ✅。

---

## 第五步：访问你的站点

### 5.1 获取部署地址

两种方式查看部署后的 URL：

**方式 A**：仓库 Settings → Pages 页面顶部会显示绿色横幅，如 "Your site is live at https://YOUR_USERNAME.github.io/YOUR_REPO/"。

**方式 B**：Actions 页面点击刚刚成功的 run → `deploy` job → 展开 `Deploy to GitHub Pages` 步骤，日志里会有 `Live URL: https://...`。

### 5.2 自动更新时间

工作流配置了每日定时任务：

- **Cron**: `0 19 * * *` (UTC)
- **对应北京时间**：次日 **凌晨 3:00**
- 每天这个时间，GitHub Actions 会自动：
  1. 执行 `node scripts/fetch-data.js` 生成/更新 `data/data.json`
  2. 构建并部署最新内容到 Pages
  3. 如有数据变动，自动 commit 并 push 回仓库

---

## Vite 路径配置说明

### 为什么 vite.config.js 要设置 `base: './'`

GitHub Pages 的默认部署路径是：

```
https://YOUR_USERNAME.github.io/YOUR_REPO/
```

即存在一个**子路径** `/YOUR_REPO/`。如果不设置 base，Vite 构建产物中引用 CSS/JS 的路径会是 `/css/style.css`（绝对路径，指向根域名），浏览器会去请求：

```
https://YOUR_USERNAME.github.io/css/style.css   ❌ 404
```

设置 `base: './'` 后，所有资源引用变成相对路径：

```
./css/style.css  ✅ 正确拼子路径
```

这样无论部署在根路径还是子路径下，资源都能正确加载。本项目也兼容 `http-server`、`vite dev` 等本地场景。

---

## 本地开发与调试

### 方式一：使用 http-server（最快，零配置）

```bash
# 进入项目目录
cd web1

# 启动（无需构建，直接读取本地文件）
npm start
```

打开浏览器访问 <http://localhost:8080>。

> 如果提示 npx 确认，输入 `y` 回车。也可以提前全局安装：`npm i -g http-server`。

### 方式二：使用 Vite dev server（带热更新）

```bash
# 先安装依赖
npm install

# 启动开发服务器
npm run dev
```

终端会提示 Local 地址（通常是 <http://localhost:5173>），修改 CSS/JS 会即时热更新。

### 方式三：构建后预览

```bash
npm run build       # 输出到 dist/
npm start           # 或 cd dist && python -m http.server 8080
```

### 手动刷新数据

```bash
npm run fetch
```

会运行 `scripts/fetch-data.js`：先尝试调用 Hacker News API 拉取真实热帖，失败则自动生成 40 条高质量示例资讯，写入 `data/data.json`。

---

## 常见问题排查

### ❌ 问题 1：打开网站白屏 / 控制台 404 错误

**原因**：CSS / JS / data.json 路径不对，资源未加载。

**排查**：
1. 浏览器按 F12 打开 DevTools → Network，看哪些文件 404。
2. 如果 404 的 URL 是 `github.io/css/...`（缺少仓库名），检查：
   - 仓库根目录 `vite.config.js` 内容是否为 `export default { base: './' }`
   - 重新触发 workflow 构建部署。
3. 如果 404 是 `data/data.json`，检查：
   - `data/data.json` 文件是否存在并被 push 到仓库。
   - `.nojekyll` 文件是否在 dist 目录中（deploy.yml 已自动 touch）。

---

### ❌ 问题 2：GitHub Pages 显示 404 / 空白占位页

**原因**：
- Pages Source 还设置为 "Deploy from a branch"
- 首次部署需要等 1-5 分钟
- workflow 构建失败，没有生成 pages artifact

**修复步骤**：
1. 仓库 Settings → Pages → Source 确认选择 **GitHub Actions**。
2. 到 Actions 页面检查最近一次 run 是否全部通过。如果某个 job 标红，点进去看日志报错。
3. 手动重新 Run workflow 一次。
4. 如仍无效，尝试仓库 Settings → Pages → 下方有个 **Unpublish site** 按钮，然后重新触发 workflow。

---

### ❌ 问题 3：Workflow 执行失败 - `commit-data` job 报错

**常见日志**：
```
fatal: Authentication failed for 'https://github.com/...'
error: failed to push some refs to ...
```

**原因**：仓库的 Actions 默认 Token 没有写权限。

**修复**：
1. 仓库 Settings → 左侧 **Actions** → **General**。
2. 滚动到 **Workflow permissions** 区块。
3. 选择 **Read and write permissions**（允许 workflow 修改仓库内容）。
4. 勾选下面的 **Allow GitHub Actions to create and approve pull requests**（可勾可不勾，commit 直接 push 不需要 PR）。
5. 保存后重新 Run workflow。

---

### ❌ 问题 4：定时任务没有在凌晨 3 点（北京时间）运行

**说明**：GitHub Actions 的 schedule 触发是**尽力而为**（best effort）。高负载时段可能延迟几分钟到几十分钟，不会精确到秒。

**确认方式**：
1. Actions 页面左侧选 workflow → 右上方可以看到历史运行记录。
2. 如果连续多天没触发，检查 workflow 文件 `.github/workflows/deploy.yml` 的 YAML 语法是否正确，`on.schedule` 是否存在。
3. 检查仓库是否为 **Private** 且处于 Free 计划（有分钟数限制，耗尽会停）。
4. 手动触发一次，验证 workflow 本身能跑通。

---

### ❌ 问题 5：本地 http-server 访问 data.json 报 CORS 错误

**说明**：如果你直接双击打开 `index.html`（`file://` 协议），浏览器的 `fetch('./data/data.json')` 会因 CORS/同源策略失败。**必须通过本地服务器访问**。

**修复**：
```bash
npm start     # 方式 A
npm run dev   # 方式 B（推荐，需 npm install）
```

然后用终端输出的 `http://localhost:xxxx` 地址打开，不要用 `file://`。

---

### ❌ 问题 6：暗色/亮色主题切换不生效

**排查**：
1. 浏览器 DevTools → Application → Local Storage，检查是否有 `theme` key，值应为 `light` 或 `dark`。
2. 检查 `<html>` 标签是否有 `data-theme="light"` 或 `data-theme="dark"` 属性。
3. 清空浏览器缓存，刷新重试。

---

### ❌ 问题 7：卡片图片没有显示（SVG 占位图也不显示）

**说明**：默认数据中 `coverUrl` 为空，前端代码会自动为每个分类生成内联 SVG 渐变占位图。如果连占位图也不显示：

1. 检查 DevTools → 图片元素的 `src` 是否以 `data:image/svg+xml;charset=utf-8,...` 开头。
2. 某些浏览器可能对超长 data URI 有限制，但本项目 SVG 很小不会触发。
3. 检查是否有浏览器扩展（如广告拦截）把 data:image 规则拦截了，临时禁用重试。

---

## 进阶扩展（可选）

- 接入真实资讯 API：编辑 `scripts/fetch-data.js` 中的 `tryFetchApiNews()`，可接入如 NewsAPI、天行数据、聚合数据等服务，把返回结果规范化成项目字段结构即可。
- 自定义主题色：编辑 `css/style.css` 顶部 `:root` 和 `[data-theme="dark"]` 中的 CSS 变量。
- 调整卡片数量 / 分类：编辑 `scripts/fetch-data.js` 中的 `CATEGORIES` 数组和 `generateMockData(40)` 的参数。

---

**部署成功后欢迎 Star 项目，祝使用愉快！🚀**
