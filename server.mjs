import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, sep, extname } from 'node:path'

const root = fileURLToPath(new URL('./public/', import.meta.url))
const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'], ['.mjs', 'text/javascript; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'], ['.woff', 'font/woff'], ['.woff2', 'font/woff2']
])
const headers = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"
}

export function createStudioServer() {
  return createServer({ maxHeaderSize: 8192, requestTimeout: 15000 }, async (request, response) => {
    for (const [key, value] of Object.entries(headers)) response.setHeader(key, value)
    const send = (status, type, body) => {
      response.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache' })
      response.end(request.method === 'HEAD' ? undefined : body)
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.setHeader('Allow', 'GET, HEAD')
      return send(405, 'text/plain', 'Method not allowed')
    }
    if (!request.url?.startsWith("/") || request.url.startsWith("//"))
      return send(400, "text/plain", "Invalid request target")
    const path = new URL(request.url, 'http://localhost').pathname
    if (path === '/api/health') return send(200, 'application/json', '{"status":"ok","version":"0.1.0"}')
    const route = path === '/' ? '/index.html' : path === '/api/catalog' ? '/catalog.json' : path
    const filename = resolve(root, '.' + route)
    const type = contentTypes.get(extname(filename))
    if (!filename.startsWith(root.endsWith(sep) ? root : root + sep) || !type)
      return send(404, 'text/plain', 'Not found')
    try {
      return send(200, type, await readFile(filename))
    } catch {
      return send(404, 'text/plain', 'Not found')
    }
  })
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000)
  createStudioServer().listen(port, () => console.log(`Blooming Photo Booth on port ${port}`))
}
