/**
 * Same-origin proxy for OpenAI-compatible chat completions.
 * Keeps browser CORS out of the way; the API key is supplied by the client.
 */

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    req.on('data', (c) => chunks.push(Buffer.from(c)))
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

export async function handleComplete(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }
  if (req.method !== 'POST') {
    res.statusCode = 405
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'POST only' }))
    return
  }
  try {
    const body = await readJson(req)
    const baseUrl = String(body.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '')
    if (!body.apiKey) {
      res.statusCode = 400
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: 'apiKey required' }))
      return
    }
    const upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${body.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: body.model || 'gpt-4o-mini',
        messages: body.messages ?? [],
        temperature: body.temperature ?? 0.9,
      }),
    })
    const json = await upstream.json()
    if (!upstream.ok) {
      res.statusCode = upstream.status
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: json.error?.message || `upstream ${upstream.status}` }))
      return
    }
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ text: json.choices?.[0]?.message?.content ?? '' }))
  } catch (err) {
    res.statusCode = 500
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'proxy failed' }))
  }
}

export function llmProxyPlugin() {
  const mount = (server) => {
    server.middlewares.use('/api/complete', (req, res, next) => {
      void handleComplete(req, res).catch(next)
    })
  }
  return {
    name: 'lumina-llm-proxy',
    configureServer: mount,
    configurePreviewServer: mount,
  }
}
