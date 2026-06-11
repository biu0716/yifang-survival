import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: "./" 让产物用相对路径，GitHub Pages / Vercel 子路径都能正常加载。
export default defineConfig({
  plugins: [react()],
  base: "./",
});
