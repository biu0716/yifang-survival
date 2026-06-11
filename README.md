# 乙游 · Party-B Survival —— 部署说明

这是把 `yifang-survival.jsx` 部署成公开网页的 Vite + React 工程。

源码已按交接说明改造好：
- `window.storage` → 浏览器原生 `localStorage`（同步、去掉 await、自己 JSON 序列化）。
- 新增 `SHOW_EDITOR = false`，公开版隐藏右上角「✏️ 改文字」编辑器入口。
  （自己本地改稿时，把它改成 `true` 即可。）

## 一、本地跑通（只要两步）

在 `yifang-deploy/` 目录下：

```bash
# 0) 把改造好的游戏源码放进 src/（只需做一次）
cp ../yifang-survival.jsx src/game.jsx

# 1) 装依赖
npm install

# 2) 本地预览
npm run dev          # 打开终端给出的 http://localhost:5173 在手机/电脑上试玩
# 或者直接出生产包：
npm run build        # 产物在 dist/
npm run preview      # 本地预览生产包
```

> 说明：`src/App.jsx` 会 re-export `src/game.jsx`，所以那一步 `cp` 必须先做，否则构建会报「找不到 game.jsx」。

## 二、推到 GitHub

```bash
cd yifang-deploy
git init
git add .
git commit -m "乙游 首次部署版本"
git branch -M main
git remote add origin https://github.com/<你的用户名>/yifang-survival.git
git push -u origin main
```

（先在 GitHub 网页上建一个空仓库 `yifang-survival`，拿到它的地址填到上面。）

## 三、部署到 Vercel（最省事）

1. 打开 https://vercel.com → 用 GitHub 登录。
2. **Add New → Project** → 选刚推上去的 `yifang-survival` 仓库 → Import。
3. Vercel 会自动识别是 Vite 工程，默认配置即可：
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. 点 **Deploy**，等一两分钟，就拿到一个 `https://xxx.vercel.app` 的公开链接，手机能直接打开。

以后每次 `git push`，Vercel 会自动重新部署。

## 上线前手机端 QA（重点）

- [ ] 窄屏完整玩一局，布局不溢出、按钮可点。
- [ ] 每种玩法都能正常结算。
- [ ] 限时关（灭火 / 藏笔记 / 记忆）计时器在移动端正常、不卡死、不误判。
- [ ] 拖拽关（首屏排版 / 公众号排版）触屏能拖，必要时用 ▲▼ 备选。
- [ ] 结局 / 成就 / 「再来一局」正常。
- [ ] 随机事件里的「微信消息」动态弹出正常。
