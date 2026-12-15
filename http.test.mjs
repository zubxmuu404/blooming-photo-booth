import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createStudioServer } from './server.mjs'

test('serves only the public studio and exposes read-only endpoints', async t => {
  const server = createStudioServer().listen(0, '127.0.0.1')
  t.after(() => server.close())
  await once(server, 'listening')
  const url = `http://127.0.0.1:${server.address().port}`
  const index = await fetch(url)
  assert.equal(index.status, 200)
  assert.match(index.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.match(await index.text(), /Blooming Photo Booth/)
  const module = await fetch(url + '/frame-geometry.mjs')
  assert.equal(module.status, 200)
  assert.match(module.headers.get('content-type'), /^text\/javascript/)
  assert.match(await module.text(), /export function drawFrame/)
  assert.equal((await fetch(url + '/frame-geometry.test.mjs')).status, 404)
  const health = await fetch(url + '/api/health')
  assert.equal((await health.json()).status, 'ok')
  const catalog = await fetch(url + '/api/catalog')
  const data = await catalog.json()
  assert.equal(data.fonts.length, 5)
  assert(data.assets.length > 0)
  for (const path of [...data.assets, ...data.fonts].map(item => item.path)) {
    const response = await fetch(url + '/' + path, { method: 'HEAD' })
    assert.equal(response.status, 200, path)
  }
  assert.equal((await fetch(url + '/api/catalog', { method: 'POST', body: '{}' })).status, 405)
  assert.equal((await fetch(url + '/server.mjs')).status, 404)
  assert.equal((await fetch(url + '/missing.png')).status, 404)
})
