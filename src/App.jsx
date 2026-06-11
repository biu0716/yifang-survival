// 游戏主组件 = 已改造好的 yifang-survival.jsx
// （已把 window.storage 换成 localStorage，并新增 SHOW_EDITOR=false 开关）。
//
// 构建前需要把那份源码放到本目录下、命名为 game.jsx。
// 两种方式任选其一：
//   1) 终端执行（在 yifang-deploy 目录）：  cp ../yifang-survival.jsx src/game.jsx
//   2) 或直接把 yifang-survival.jsx 复制粘贴进 src/ 并改名 game.jsx
//
// 这样做是为了让整个项目自包含、可独立推到 GitHub / Vercel，
// 同时全局只维护一份游戏源码。
export { default } from "./game.jsx";
