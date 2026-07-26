import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// GitHub Pages 部署时，仓库名作为 base 路径
// 如果仓库名不是 MergeXcelAI，请修改下方 base 值
const repoName = 'MergeXcelAI'

export default defineConfig({
  plugins: [vue()],
  base: process.env.NODE_ENV === 'production' ? `/${repoName}/` : '/',
  server: {
    port: 3000,
    open: true,
    // 代理：解决浏览器调用 DeepSeek API 的跨域问题
    proxy: {
      '/proxy/deepseek': {
        target: 'https://api.deepseek.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/deepseek/, '')
      }
    }
  }
})
