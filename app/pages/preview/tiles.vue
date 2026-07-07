<script setup lang="ts">
// spritesheet 座標檢視器：格線＋編號＋點擊看 tile 資訊
// 拿到新素材時用這頁定座標，不要肉眼猜（教訓：肉眼判讀 tile 顏色曾連錯三輪）
const SHEETS = [
  'grass', 'water', 'house-walls', 'house-roof', 'doors',
  'fences', 'paths', 'biom', 'character', 'chicken',
]
const SCALE = 5

const gridSize = ref(16)
const picked = ref('')

function drawSheet(canvas: HTMLCanvasElement, img: HTMLImageElement) {
  const g = gridSize.value
  canvas.width = img.width * SCALE + 40
  canvas.height = img.height * SCALE + 24
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  ctx.fillStyle = '#4a5568'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 40, 24, img.width * SCALE, img.height * SCALE)
  ctx.strokeStyle = 'rgba(255,255,255,.45)'
  ctx.fillStyle = '#fff'
  ctx.font = '11px monospace'
  for (let c = 0; c <= img.width / g; c++) {
    const x = 40 + c * g * SCALE
    ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, canvas.height); ctx.stroke()
    if (c < img.width / g) ctx.fillText(String(c), x + g * SCALE / 2 - 3, 16)
  }
  for (let r = 0; r <= img.height / g; r++) {
    const y = 24 + r * g * SCALE
    ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(canvas.width, y); ctx.stroke()
    if (r < img.height / g) ctx.fillText(String(r), 12, y + g * SCALE / 2 + 4)
  }
}

function pick(e: MouseEvent, name: string) {
  const canvas = e.currentTarget as HTMLCanvasElement
  const rect = canvas.getBoundingClientRect()
  const g = gridSize.value
  const col = Math.floor((e.clientX - rect.left - 40) / (g * SCALE))
  const row = Math.floor((e.clientY - rect.top - 24) / (g * SCALE))
  if (col < 0 || row < 0) return
  const ctx = canvas.getContext('2d')!
  const data = ctx.getImageData(40 + col * g * SCALE, 24 + row * g * SCALE, g * SCALE, g * SCALE).data
  let filled = 0, total = 0, rr = 0, gg = 0, bb = 0
  for (let i = 0; i < data.length; i += 4) {
    total++
    if (data[i] !== 0x4a || data[i + 1] !== 0x55 || data[i + 2] !== 0x68) {
      filled++; rr += data[i]!; gg += data[i + 1]!; bb += data[i + 2]!
    }
  }
  const hex = (v: number) => Math.round(v / Math.max(1, filled)).toString(16).padStart(2, '0')
  picked.value = `${name} (${col},${row})  fill=${(filled / total).toFixed(2)}  avg=#${hex(rr)}${hex(gg)}${hex(bb)}`
}

const canvasRefs = new Map<string, HTMLCanvasElement>()
const images = new Map<string, HTMLImageElement>()

function redrawAll() {
  for (const [name, canvas] of canvasRefs) {
    const img = images.get(name)
    if (img) drawSheet(canvas, img)
  }
}

function register(el: unknown, name: string) {
  if (!(el instanceof HTMLCanvasElement)) return
  canvasRefs.set(name, el)
  if (images.has(name)) return
  const img = new Image()
  img.onload = () => { images.set(name, img); drawSheet(el, img) }
  img.src = `/sprites/sprout/${name}.png`
}

watch(gridSize, redrawAll)

useHead({ title: 'Tile 座標檢視器' })
</script>

<template>
  <div class="tiles-page">
    <header>
      <h1>Spritesheet 座標檢視器</h1>
      <label>
        格子大小：
        <select v-model.number="gridSize">
          <option :value="16">16px（tile）</option>
          <option :value="32">32px</option>
          <option :value="48">48px（角色幀）</option>
        </select>
      </label>
      <code v-if="picked" class="picked">{{ picked }}</code>
      <p>點任一格顯示 (col,row)、填充率與平均色。SproutScene.vue 的 SP config 直接用這裡的座標。</p>
    </header>
    <section v-for="name in SHEETS" :key="name">
      <h2>{{ name }}.png</h2>
      <div class="scroll">
        <canvas :ref="el => register(el, name)" @click="e => pick(e, name)" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.tiles-page { background: #2d3748; color: #e2e8f0; min-height: 100vh; padding: 1.5rem; font-family: ui-monospace, monospace; }
header { margin-bottom: 1.5rem; }
h1 { font-size: 1.25rem; margin: 0 0 .75rem; }
h2 { font-size: .95rem; margin: 1.25rem 0 .5rem; color: #a0c4a7; }
label { font-size: .85rem; }
select { font: inherit; margin-left: .25rem; }
.picked { display: inline-block; margin-left: 1rem; padding: 2px 10px; background: #1a202c; border-radius: 4px; color: #ffd479; }
p { font-size: .8rem; color: #a0aec0; margin: .5rem 0 0; }
.scroll { overflow-x: auto; }
canvas { image-rendering: pixelated; cursor: crosshair; display: block; }
</style>
