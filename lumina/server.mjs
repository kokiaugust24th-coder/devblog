import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { handleComplete } from './llm-proxy.mjs'

const PORT = Number(process.env.PORT || 8787)
const DIST = join(import.meta.dirname, 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`)
  if (url.pathname === '/api/complete') {
    await handleComplete(req, res)
    return
  }
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  const safe = normalize(path).replace(/^(\.\.[/\\])+/, '')
  try {
    const file = join(DIST, safe)
    const body = await readFile(file)
    res.setHeader('Content-Type', MIME[extname(file)] || 'application/octet-stream')
    res.end(body)
  } catch {
    const fallback = await readFile(join(DIST, 'index.html'))
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.end(fallback)
  }
})

server.listen(PORT, () => {
  console.log(`LUMINA http://127.0.0.1:${PORT}`)
})
