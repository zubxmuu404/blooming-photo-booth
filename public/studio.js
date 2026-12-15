const get = id => document.getElementById(id)
const canvas = get('strip')
const pen = canvas.getContext('2d')
const shots = []
const stickers = []
const loaded = new Map()
const frames = [
  { name: 'Pressed rose', paper: '#f7e2df', line: '#a22e4a', art: 'flowers' },
  { name: 'Botanical note', paper: '#e9efdf', line: '#405b48', art: 'botanical' },
  { name: 'Vintage ribbon', paper: '#f6edd9', line: '#624333', overlay: 'oca-317577.png' },
  { name: 'Plain cream', paper: '#fff9e9', line: '#614842' }
]
const position = [{ x: 52, y: .08 }, { x: 548, y: .91 }, { x: 548, y: .08 }, { x: 52, y: .91 }]
let assets = []
let fonts = []
let stream
let cameraPending = false
let uploading = false
let currentStep = 'capture'
let schedule = 0

function selectOption(select, value, label) {
  select.add(new Option(label, value))
}
function centerCrop(context, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height)
  const sourceWidth = width / scale
  const sourceHeight = height / scale
  context.drawImage(image, (image.width - sourceWidth) / 2, (image.height - sourceHeight) / 2,
    sourceWidth, sourceHeight, x, y, width, height)
}
function paintArt(image, x, y, size, angle) {
  const scale = Math.min(size / image.width, size / image.height)
  pen.save()
  pen.translate(x, y)
  pen.rotate(angle)
  pen.drawImage(image, -image.width * scale / 2, -image.height * scale / 2,
    image.width * scale, image.height * scale)
  pen.restore()
}
function render() {
  canvas.width = 600
  const count = Number(get('layout').value)
  const photoHeight = count === 1 ? 570 : 275
  canvas.height = 200 + count * (photoHeight + 16)
  const frame = frames[Number(get('frame').value)] ?? frames[0]
  pen.fillStyle = frame.paper
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.lineWidth = 3
  pen.strokeStyle = frame.line
  pen.beginPath()
  pen.roundRect(25, 25, 550, canvas.height - 50, 24)
  pen.stroke()
  for (let i = 0; i < count; i++) {
    const y = 68 + i * (photoHeight + 16)
    const overlay = frame.overlay && loaded.get(frame.overlay)
    const frameHeight = photoHeight + 12
    const frameWidth = overlay ? frameHeight * overlay.width / overlay.height : 0
    const photoWidth = overlay ? frameWidth * .68 : 472
    const inset = overlay ? frameHeight * .10 : 0
    const photoX = (canvas.width - photoWidth) / 2
    const photoY = y + inset - (overlay ? 6 : 0)
    const innerHeight = overlay ? frameHeight - inset * 2 : photoHeight
    pen.save()
    pen.beginPath()
    pen.roundRect(photoX, photoY, photoWidth, innerHeight, 13)
    pen.clip()
    pen.fillStyle = '#fffaf2'
    pen.fillRect(photoX, photoY, photoWidth, innerHeight)
    if (shots[i]) centerCrop(pen, shots[i], photoX, photoY, photoWidth, innerHeight)
    else {
      pen.fillStyle = '#625c51'
      pen.font = '24px system-ui'
      pen.textAlign = 'center'
      pen.fillText(String(i + 1), 300, y + photoHeight / 2 + 7)
    }
    pen.restore()
    if (overlay) pen.drawImage(overlay, (canvas.width - frameWidth) / 2, y - 6, frameWidth, frameHeight)
  }
  const art = frame.art && assets.find(item => item.category === frame.art)
  if (art && loaded.has(art.path)) {
    const image = loaded.get(art.path)
    paintArt(image, 37, 53, 62, -.22)
    paintArt(image, 553, canvas.height - 47, 70, .28)
  }
  for (const [i, sticker] of stickers.entries()) {
    const point = position[i % position.length]
    paintArt(sticker, point.x, Math.round(canvas.height * point.y), 87, i % 2 ? .17 : -.16)
  }
  pen.textAlign = 'center'
  const family = get('font').value || 'Georgia'
  const caption = get('caption').value.trim() || 'Blooming Photo Booth'
  pen.font = `42px "${family}", Georgia, serif`
  pen.fillStyle = frame.line
  pen.fillText(caption, 300, canvas.height - 66, 445)
  get('photo-count').textContent = `${shots.length} of ${count} photos`
  get('undo-photo').disabled = shots.length === 0
  get('undo-sticker').disabled = stickers.length === 0
  document.querySelector('[data-step=decorate]').disabled = shots.length === 0
  document.querySelector('[data-step=save]').disabled = shots.length !== count
  get('to-save').disabled = shots.length !== count
  get('shoot').disabled = shots.length >= count || Boolean(schedule)
}
async function loadImage(path) {
  if (!loaded.has(path)) {
    const image = new Image()
    image.src = path
    await image.decode()
    loaded.set(path, image)
  }
  return loaded.get(path)
}
function stopCamera() {
  stream?.getTracks().forEach(track => track.stop())
  stream = undefined
  get('camera').srcObject = null
  get('camera').hidden = true
  get('open').hidden = false
  get('shoot').hidden = true
  if (schedule) { clearInterval(schedule); schedule = 0 }
}
function switchStep(step) {
  currentStep = step
  if (step !== 'capture') stopCamera()
  for (const button of document.querySelectorAll('[data-step]')) {
    if (button.dataset.step === step) button.setAttribute('aria-current', 'step')
    else button.removeAttribute('aria-current')
  }
  for (const panel of document.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== step
  render()
}
async function refreshFont() {
  const family = get('font').value
  if (fonts.some(font => font.family === family)) {
    try { await document.fonts.load(`42px "${family}"`, get('caption').value.trim() || 'Blooming สวัสดี') }
    catch { get('asset-status').textContent = 'This handwriting could not load. The preview uses a fallback font.' }
  }
  render()
}
function showStickers() {
  const category = get('category').value
  const items = category ? assets.filter(item => item.category === category) : assets
  const buttons = items.map(item => {
    const button = document.createElement('button')
    const image = new Image()
    image.alt = item.name
    image.src = item.path
    image.loading = 'lazy'
    button.append(image)
    button.addEventListener('click', async () => {
      if (stickers.length >= position.length) {
        get('asset-status').textContent = 'Remove a sticker to add another.'
        return
      }
      try {
        const decoded = await loadImage(item.path)
        if (stickers.length < position.length) stickers.push(decoded)
        get('asset-status').textContent = `Added ${item.name}.`
        render()
      } catch { get('asset-status').textContent = 'This sticker could not load.' }
    })
    return button
  })
  get('stickers').replaceChildren(...buttons)
}
function capture() {
  const video = get('camera')
  if (video.readyState < 2 || shots.length >= Number(get('layout').value)) return
  const photo = document.createElement('canvas')
  const scale = Math.min(1, 1400 / video.videoWidth)
  photo.width = Math.round(video.videoWidth * scale)
  photo.height = Math.round(video.videoHeight * scale)
  const context = photo.getContext('2d')
  context.translate(photo.width, 0)
  context.scale(-1, 1)
  context.drawImage(video, 0, 0, photo.width, photo.height)
  shots.push(photo)
  get('status').textContent = 'Photo taken.'
  if (shots.length === Number(get('layout').value)) switchStep('decorate')
  render()
}
for (const button of document.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => switchStep(button.dataset.step))
}
get('to-save').addEventListener('click', () => switchStep('save'))
get('open').addEventListener('click', async () => {
  if (cameraPending) return
  cameraPending = true
  get('open').disabled = true
  try {
    const candidate = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
    if (currentStep !== 'capture') { candidate.getTracks().forEach(track => track.stop()); return }
    stream = candidate
    get('camera').srcObject = stream
    get('camera').hidden = false
    get('open').hidden = true
    get('shoot').hidden = false
    get('status').textContent = 'Ready when you are.'
  } catch { get('status').textContent = 'Camera unavailable. You can still choose photos from your device.' }
  finally { cameraPending = false; get('open').disabled = false }
})
get('shoot').addEventListener('click', () => {
  if (schedule) return
  let seconds = 3
  get('status').textContent = String(seconds)
  schedule = setInterval(() => {
    if (--seconds > 0) { get('status').textContent = String(seconds); return }
    clearInterval(schedule)
    schedule = 0
    capture()
    render()
  }, 1000)
  render()
})
get('upload').addEventListener('change', async event => {
  if (uploading) return
  uploading = true
  const files = [...event.target.files]
  event.target.value = ''
  let rejected = 0
  try {
    for (const file of files) {
      if (shots.length >= Number(get('layout').value)) break
      if (!/^image\/(png|jpeg|webp|gif|avif|heic|heif)$/.test(file.type) || file.size > 20 * 1024 * 1024) {
        rejected++
        continue
      }
      const url = URL.createObjectURL(file)
      try {
        const image = new Image()
        image.src = url
        await image.decode()
        const scale = Math.min(1, 1400 / Math.max(image.width, image.height))
        const stored = document.createElement('canvas')
        stored.width = Math.round(image.width * scale)
        stored.height = Math.round(image.height * scale)
        stored.getContext('2d').drawImage(image, 0, 0, stored.width, stored.height)
        if (shots.length < Number(get('layout').value)) shots.push(stored)
      } catch { rejected++ }
      finally { URL.revokeObjectURL(url) }
    }
    get('status').textContent = rejected ? 'Some photos could not open. Try JPG, PNG, or WebP under 20 MB.' : 'Photos added.'
    if (shots.length === Number(get('layout').value)) switchStep('decorate')
    render()
  } finally { uploading = false }
})
get('undo-photo').addEventListener('click', () => { shots.pop(); render() })
get('undo-sticker').addEventListener('click', () => { stickers.pop(); render() })
get('layout').addEventListener('change', () => {
  shots.splice(Number(get('layout').value))
  render()
})
get('frame').addEventListener('change', render)
get('category').addEventListener('change', showStickers)
get('caption').addEventListener('input', refreshFont)
get('font').addEventListener('change', refreshFont)
get('download').addEventListener('click', async () => {
  await refreshFont()
  canvas.toBlob(blob => {
    if (!blob) { get('save-status').textContent = 'Could not create the PNG. Try again.'; return }
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'blooming-photo-strip.png'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    get('save-status').textContent = 'Your PNG is ready.'
  }, 'image/png')
})
addEventListener('pagehide', stopCamera)
for (const [i, frame] of frames.entries()) selectOption(get('frame'), i, frame.name)
selectOption(get('font'), 'Georgia', 'Classic')
selectOption(get('category'), '', 'All stickers')
render()
try {
  const response = await fetch('catalog.json')
  if (!response.ok) throw new Error('Could not load catalog')
  const catalog = await response.json()
  assets = catalog.assets
  fonts = catalog.fonts
  for (const font of fonts) selectOption(get('font'), font.family, font.label)
  for (const category of [...new Set(assets.map(item => item.category))].sort()) {
    selectOption(get('category'), category, category[0].toUpperCase() + category.slice(1))
  }
  showStickers()
  await Promise.allSettled(frames.map(frame => {
    const art = assets.find(item => item.category === frame.art)
    const file = frame.overlay ?? art?.path
    return file && loadImage(file)
  }))
  render()
} catch { get('asset-status').textContent = 'Stickers and custom handwriting are currently unavailable.' }
