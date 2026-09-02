import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
// @ts-expect-error JS proxy helper shared with server.mjs
import { llmProxyPlugin } from './llm-proxy.mjs'

export default defineConfig({
  plugins: [react(), llmProxyPlugin()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  preview: {
    port: 4173,
    host: '127.0.0.1',
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
  },
})
