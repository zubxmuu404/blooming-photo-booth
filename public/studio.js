const get = id => document.getElementById(id)
const canvas = get('strip')
const pen = canvas.getContext('2d')
const shots = []
const slots = []
const thumbnails = new WeakMap()
let selectedPhoto = null
let outputFile
let outputUrl
let outputRequest = 0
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

const slotCount = () => Number(get('layout').value)
const filledSlots = () => slots.filter((photo, i) => i < slotCount() && photo).length
const galleryButtons = document.querySelectorAll('[data-gallery]')
const filename = 'blooming-photo-strip.png'
const compact = matchMedia('(max-width: 680px)')

function placePreview() {
  const preview = get('preview')
  if (compact.matches && currentStep === 'decorate') get('placement-status').after(preview)
  else if (compact.matches && currentStep === 'save') get('download').parentElement.before(preview)
  else document.querySelector('.workspace').append(preview)
}
compact.addEventListener('change', placePreview)

function addPhoto(photo) {
  shots.push(photo)
  const empty = Array.from({length: slotCount()}, (_, i) => i).find(i => !slots[i])
  if (empty !== undefined) slots[empty] = photo
}

function updatePhotoTray() {
  get('photo-tray').replaceChildren(...shots.map((photo, i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.draggable = true
    button.setAttribute('aria-pressed', 'false')
    const image = new Image()
    image.alt = ''
    image.draggable = false
    if (!thumbnails.has(photo)) {
      const thumb = document.createElement('canvas')
      thumb.width = 124
      thumb.height = 100
      centerCrop(thumb.getContext('2d'), photo, 0, 0, thumb.width, thumb.height)
      thumbnails.set(photo, thumb.toDataURL())
    }
    image.src = thumbnails.get(photo)
    button.append(image, `รูปที่ ${i + 1}`)
    button.addEventListener('click', () => selectPhoto(photo))
    button.addEventListener('dragstart', event => {
      selectPhoto(photo)
      event.dataTransfer.setData('application/x-blooming-photo', String(i))
      event.dataTransfer.effectAllowed = 'move'
    })
    return button
  }))
  selectPhoto(selectedPhoto, false)
}

function selectPhoto(photo, announce = true) {
  selectedPhoto = photo
  const i = shots.indexOf(photo)
  Array.from(get('photo-tray').children).forEach((button, index) =>
    button.setAttribute('aria-pressed', String(i === index)))
  if (announce && i >= 0) get('placement-status').textContent = `เลือกรูปที่ ${i + 1} แล้ว แตะช่องที่จะวาง`
}

function placePhoto(photo, target) {
  if (!shots.includes(photo) || target >= slotCount()) return
  const previous = slots.indexOf(photo)
  if (previous >= 0 && previous !== target) slots[previous] = slots[target]
  slots[target] = photo
  selectPhoto(null, false)
  get('placement-status').textContent = `วางรูปที่ ${shots.indexOf(photo) + 1} ในช่อง ${target + 1} แล้ว`
  render()
}

function photoSlot(index) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'photo-slot'
  button.addEventListener('click', () => {
    if (selectedPhoto) placePhoto(selectedPhoto, index)
    else if (slots[index]) selectPhoto(slots[index])
    else get('placement-status').textContent = 'เลือกรูปด้านบนก่อน แล้วแตะช่องที่จะวาง'
  })
  button.addEventListener('dragover', event => {
    if (!event.dataTransfer.types.includes('application/x-blooming-photo')) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    button.classList.add('is-drop-target')
  })
  button.addEventListener('dragleave', () => button.classList.remove('is-drop-target'))
  button.addEventListener('drop', event => {
    event.preventDefault()
    button.classList.remove('is-drop-target')
    const indexText = event.dataTransfer.getData('application/x-blooming-photo')
    if (/^\d+$/.test(indexText)) placePhoto(shots[Number(indexText)], index)
  })
  return button
}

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
  const count = slotCount()
  const photoHeight = count === 1 ? 570 : 275
  canvas.height = 200 + count * (photoHeight + 16)
  get('strip-wrap').style.setProperty('--strip-ratio', canvas.width / canvas.height)
  const slotUI = get('photo-slots')
  while (slotUI.children.length < count) slotUI.append(photoSlot(slotUI.children.length))
  while (slotUI.children.length > count) slotUI.lastElementChild.remove()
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
    const button = slotUI.children[i]
    button.setAttribute('aria-label', slots[i] ? `ช่อง ${i + 1} รูปที่ ${shots.indexOf(slots[i]) + 1}` : `ช่อง ${i + 1} ว่าง`)
    button.style.setProperty('--slot-x', `${100 * photoX / canvas.width}%`)
    button.style.setProperty('--slot-y', `${100 * photoY / canvas.height}%`)
    button.style.setProperty('--slot-width', `${100 * photoWidth / canvas.width}%`)
    button.style.setProperty('--slot-height', `${100 * innerHeight / canvas.height}%`)
    pen.save()
    pen.beginPath()
    pen.roundRect(photoX, photoY, photoWidth, innerHeight, 13)
    pen.clip()
    pen.fillStyle = '#fffaf2'
    pen.fillRect(photoX, photoY, photoWidth, innerHeight)
    if (slots[i]) centerCrop(pen, slots[i], photoX, photoY, photoWidth, innerHeight)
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
  const filled = filledSlots()
  const countLabel = `${filled}/${count} รูป`
  get('capture-count').textContent = countLabel
  get('photo-count').textContent = countLabel
  get('photo-count').hidden = currentStep === 'capture'
  get('undo-photo').disabled = shots.length === 0
  get('undo-sticker').disabled = stickers.length === 0
  document.querySelector('[data-step=decorate]').disabled = shots.length === 0
  document.querySelector('[data-step=pickup]').disabled = filled !== count
  get('to-pickup').disabled = filled !== count
  get('shoot').disabled = filled === count || Boolean(schedule)
  for (const button of galleryButtons) button.disabled = uploading || filled === count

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
  if (step === 'capture' || step === 'decorate') clearOutput()
  for (const button of document.querySelectorAll('[data-step]')) {
    const matching = button.dataset.step === step || (step === 'save' && button.dataset.step === 'pickup')
    if (matching) button.setAttribute('aria-current', 'step')
    else button.removeAttribute('aria-current')
  }
  for (const panel of document.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== step
  get('preview').hidden = step === 'pickup'
  placePreview()
  get('photo-slots').hidden = step !== 'decorate'
  if (step === 'decorate') updatePhotoTray()
  render()
  document.querySelector(`[data-panel="${step}"] h2`).focus()
  if (step === 'pickup') prepareOutput()
}

function clearOutput() {
  outputRequest++
  outputFile = undefined
  if (outputUrl) URL.revokeObjectURL(outputUrl)
  outputUrl = undefined
  get('printed-strip').removeAttribute('src')
}

async function prepareOutput() {
  clearOutput()
  const request = outputRequest
  get('collect').disabled = true
  get('pickup-status').textContent = 'กำลังเตรียมแถบรูป…'
  await refreshFont()
  if (request !== outputRequest) return
  canvas.toBlob(blob => {
    if (request !== outputRequest) return
    if (!blob) {
      get('pickup-status').textContent = 'เตรียมรูปไม่สำเร็จ ลองกลับไปแต่งรูปแล้วกดแต่งเสร็จอีกครั้ง'
      return
    }
    outputFile = new File([blob], filename, {type: 'image/png'})
    outputUrl = URL.createObjectURL(outputFile)
    get('printed-strip').src = outputUrl
    get('collect').disabled = false
    get('pickup-status').textContent = ''
  }, 'image/png')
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
  if (video.readyState < 2 || filledSlots() === slotCount()) return
  const photo = document.createElement('canvas')
  const scale = Math.min(1, 1400 / video.videoWidth)
  photo.width = Math.round(video.videoWidth * scale)
  photo.height = Math.round(video.videoHeight * scale)
  const context = photo.getContext('2d')
  context.translate(photo.width, 0)
  context.scale(-1, 1)
  context.drawImage(video, 0, 0, photo.width, photo.height)
  addPhoto(photo)
  get('status').textContent = 'ถ่ายรูปแล้ว'
  if (filledSlots() === slotCount()) switchStep('decorate')
  render()
}
for (const button of document.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => switchStep(button.dataset.step))
}
get('to-pickup').addEventListener('click', () => switchStep('pickup'))
get('collect').addEventListener('click', () => {
  if (!outputFile) return
  get('save-status').textContent = ''
  switchStep('save')
})
get('edit-again').addEventListener('click', () => switchStep('decorate'))
for (const button of galleryButtons) {
  button.addEventListener('click', () => {
    if (currentStep === 'capture') {
      stopCamera()
      render()
    }
    get('upload').click()
  })
}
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
    get('status').textContent = 'พร้อมถ่ายแล้ว'
  } catch {
    if (currentStep === 'capture') {
      get('status').textContent = 'เปิดกล้องไม่ได้ เลือกรูปจากแกลเลอรีตรงนี้ได้เลย'
      get('gallery').focus()
    }
  }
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
  const initiatingStep = currentStep
  let added = 0
  render()
  event.target.value = ''
  let rejected = 0
  try {
    for (const file of files) {
      if (currentStep !== initiatingStep || filledSlots() === slotCount()) break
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
        if (currentStep === initiatingStep && filledSlots() < slotCount()) {
          addPhoto(stored)
          added++
        }
      } catch { rejected++ }
      finally { URL.revokeObjectURL(url) }
    }
    const message = rejected ? 'บางรูปเปิดไม่ได้ ลองใช้ JPG, PNG หรือ WebP ขนาดไม่เกิน 20 MB' : ''
    if (currentStep === initiatingStep && added) {
      switchStep('decorate')
      get('placement-status').textContent = message || `เพิ่ม ${added} รูปแล้ว`
    } else if (currentStep === initiatingStep && rejected) {
      get(currentStep === 'capture' ? 'status' : 'placement-status').textContent = message
    }
  } finally { uploading = false; render() }
})
get('undo-photo').addEventListener('click', () => {
  const removed = shots.pop()
  const occupied = slots.indexOf(removed)
  if (occupied >= 0) slots[occupied] = undefined
  if (removed === selectedPhoto) selectPhoto(null, false)
  render()
})
get('undo-sticker').addEventListener('click', () => { stickers.pop(); render() })
get('layout').addEventListener('change', () => {
  slots.splice(slotCount())
  for (const photo of shots) {
    if (slots.includes(photo)) continue
    const empty = Array.from({length: slotCount()}, (_, i) => i).find(i => !slots[i])
    if (empty === undefined) break
    slots[empty] = photo
  }
  render()
})
get('frame').addEventListener('change', render)
get('category').addEventListener('change', showStickers)
get('caption').addEventListener('input', refreshFont)
get('font').addEventListener('change', refreshFont)
get('download').addEventListener('click', () => {
  if (!outputUrl) return
  const link = document.createElement('a')
  link.href = outputUrl
  link.download = filename
  link.click()
  get('save-status').textContent = 'แถบรูปพร้อมดาวน์โหลดแล้ว'
})
get('share').addEventListener('click', async () => {
  if (!outputFile) return
  const data = {files: [outputFile], title: 'Blooming Photo Booth'}
  if (!navigator.share || !navigator.canShare?.(data)) {
    get('save-status').textContent = 'เบราว์เซอร์นี้แชร์ไฟล์รูปโดยตรงไม่ได้ กดดาวน์โหลด PNG แล้วแชร์ไฟล์ได้เลย'
    return
  }
  try { await navigator.share(data) }
  catch (error) {
    if (error.name !== 'AbortError') get('save-status').textContent = 'แชร์รูปไม่สำเร็จ ลองดาวน์โหลด PNG ก่อนแชร์'
  }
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
