import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { 'import.meta.env.VITE_STATIC_DEMO': JSON.stringify(process.env.VERCEL === '1' ? 'true' : 'false') },
  server: { host: '127.0.0.1', port: 5180, proxy: { '/api': 'http://localhost:4001', '/uploads': 'http://localhost:4001' } },
  preview: { host: '127.0.0.1', port: 5180, proxy: { '/api': 'http://localhost:4001', '/uploads': 'http://localhost:4001' } },
})
