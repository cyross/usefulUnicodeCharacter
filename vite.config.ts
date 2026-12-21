import path from 'path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.join(import.meta.dirname, 'src'),
    }
  },
  css: {
    // 親ディレクトリの PostCSS 設定を探索させない（git worktree 内でのビルド対策）
    postcss: {}
  },
  build: {
    outDir: './docs'
  },
  base: '/usefulUnicodeCharacter/',
})
