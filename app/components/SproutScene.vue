<script setup lang="ts">
// 森林小屋場景 — Sprout Lands sprite tilemap（canvas 渲染）
// Assets -From : Sprout Lands -By : Cup Nooble（見 public/sprites/sprout/LICENSE.txt）
//
// 精緻度三原則：16px tile 固定格、整數倍縮放、單一調色盤（全部素材同一包）

const TILE = 16
const ROWS = 9            // r0 草地上緣 | r1-r6 草地 | r7 草地下緣 | r8 水
const WATER_ROW = 7       // 從這列開始鋪水（下緣 tile 透明處會露出水）

const SHEETS = {
  grass: '/sprites/sprout/grass.png',
  water: '/sprites/sprout/water.png',
  walls: '/sprites/sprout/house-walls.png',
  roof: '/sprites/sprout/house-roof.png',
  doors: '/sprites/sprout/doors.png',
  fences: '/sprites/sprout/fences.png',
  paths: '/sprites/sprout/paths.png',
  biom: '/sprites/sprout/biom.png',
  character: '/sprites/sprout/character.png',
  chicken: '/sprites/sprout/chicken.png',
} as const

type SheetName = keyof typeof SHEETS

// [sheet, srcCol, srcRow, wTiles, hTiles]
type Sprite = [SheetName, number, number, number, number]

const SP = {
  grassTop: ['grass', 1, 0, 1, 1],
  grassMid: ['grass', 1, 1, 1, 1],
  grassBottom: ['grass', 1, 2, 1, 1],
  decorDots: ['grass', 6, 5, 1, 1],
  decorSprouts: ['grass', 7, 5, 1, 1],
  // (3,*)/(4,*) 是一組自帶左右外框的雙格牆板，交替鋪出木框板牆
  wallTopL: ['walls', 3, 0, 1, 1],
  wallTopR: ['walls', 4, 0, 1, 1],
  wallBotL: ['walls', 3, 1, 1, 1],
  wallBotR: ['walls', 4, 1, 1, 1],
  door: ['doors', 0, 1, 1, 1],
  // 屋頂用左側窄屋頂的 9-slice（四邊有收邊，橫向重複中欄）
  roofTL: ['roof', 0, 0, 1, 1],
  roofT: ['roof', 1, 0, 1, 1],
  roofTR: ['roof', 2, 0, 1, 1],
  roofL: ['roof', 0, 1, 1, 1],
  roofC: ['roof', 1, 1, 1, 1],
  roofR: ['roof', 2, 1, 1, 1],
  roofL2: ['roof', 0, 3, 1, 1],
  roofC2: ['roof', 1, 3, 1, 1],
  roofR2: ['roof', 2, 3, 1, 1],
  roofBL: ['roof', 0, 4, 1, 1],
  roofB: ['roof', 1, 4, 1, 1],
  roofBR: ['roof', 2, 4, 1, 1],
  chimney: ['roof', 6, 0, 1, 1],
  fenceL: ['fences', 1, 0, 1, 1],
  fenceMid: ['fences', 2, 0, 1, 1],
  fenceR: ['fences', 3, 0, 1, 1],
  doorstep: ['paths', 0, 1, 1, 1],
  pebbles: ['paths', 1, 3, 1, 1],
  treeSmall: ['biom', 0, 0, 1, 2],
  treeRound: ['biom', 1, 0, 2, 2],
  treeApple: ['biom', 3, 0, 2, 2],
  bushBerry: ['biom', 0, 3, 2, 1],
  bushLong: ['biom', 0, 4, 3, 1],
  sunflower: ['biom', 8, 2, 1, 2],
  mushroomRed: ['biom', 5, 0, 1, 1],
  rock: ['biom', 5, 4, 1, 1],
} satisfies Record<string, Sprite>

const canvasEl = ref<HTMLCanvasElement | null>(null)
const wrapEl = ref<HTMLDivElement | null>(null)

let cleanup: (() => void) | null = null
onBeforeUnmount(() => cleanup?.())

onMounted(async () => {
  const canvas = canvasEl.value
  const wrap = wrapEl.value
  if (!canvas || !wrap) return

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const images = Object.fromEntries(
    await Promise.all(
      Object.entries(SHEETS).map(([name, src]) => new Promise<[string, HTMLImageElement]>((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve([name, img])
        img.onerror = reject
        img.src = src
      })),
    ),
  ) as Record<SheetName, HTMLImageElement>

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  let scale = 2
  let cols = 0
  let nativeW = 0
  const nativeH = ROWS * TILE

  function draw(sp: Sprite, x: number, y: number) {
    const [sheet, sc, sr, w, h] = sp
    ctx!.drawImage(images[sheet], sc * TILE, sr * TILE, w * TILE, h * TILE, x, y, w * TILE, h * TILE)
  }
  const drawT = (sp: Sprite, col: number, row: number) => draw(sp, col * TILE, row * TILE)

  // 穩定偽隨機：同一格永遠長同樣的草，resize 不會閃爍
  const rand = (c: number, r: number) => {
    const n = Math.sin(c * 127.1 + r * 311.7) * 43758.5453
    return n - Math.floor(n)
  }

  // ---- 場景狀態 ----
  let waterFrame = 0
  const walker = { x: 0, dir: 1, frame: 0, minX: 0, maxX: 0 }
  const chickens: { col: number, row: number, frame: number }[] = []
  // 房子錨點：窄螢幕置中，寬螢幕偏左（render 與 layout 共用）
  const housePos = () => {
    const cx = Math.floor(cols / 2)
    const houseCol = cols < 20 ? cx - 2 : cx - 5
    return { cx, houseCol, houseR: houseCol + 4 }
  }

  function layout() {
    const cssW = wrap!.clientWidth
    scale = 2
    cols = Math.ceil(cssW / (TILE * scale))
    nativeW = cols * TILE
    const dpr = window.devicePixelRatio || 1
    canvas!.width = Math.round(nativeW * scale * dpr)
    canvas!.height = Math.round(nativeH * scale * dpr)
    // 寬度用實際 px 而非 100%：多出的部分由 wrapper 裁掉，確保整數倍縮放不被壓縮
    canvas!.style.width = `${nativeW * scale}px`
    canvas!.style.height = `${nativeH * scale}px`
    ctx!.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0)
    ctx!.imageSmoothingEnabled = false

    const { cx, houseR } = housePos()
    walker.minX = Math.max(1, cx - 7) * TILE
    walker.maxX = Math.min(cols - 2, cx + 6) * TILE
    if (walker.x === 0) walker.x = cx * TILE
    chickens.length = 0
    chickens.push({ col: houseR + 2, row: 4, frame: 0 })
    if (houseR + 4 < cols - 1) chickens.push({ col: houseR + 4, row: 5, frame: 1 })
  }

  function render() {
    ctx!.clearRect(0, 0, nativeW, nativeH)

    // 水（最底層，草地下緣 tile 的透明處會露出來）
    for (let r = WATER_ROW; r < ROWS; r++) {
      for (let c = 0; c < cols; c++) drawT(['water', waterFrame, 0, 1, 1], c, r)
    }

    // 草地：上緣 / 中段 / 下緣
    for (let c = 0; c < cols; c++) {
      drawT(SP.grassTop, c, 0)
      for (let r = 1; r <= 6; r++) drawT(SP.grassMid, c, r)
      drawT(SP.grassBottom, c, 7)
    }

    // 草地點綴（低密度，避免花）
    for (let c = 0; c < cols; c++) {
      for (let r = 1; r <= 6; r++) {
        const v = rand(c, r)
        if (v > 0.93) drawT(SP.decorDots, c, r)
        else if (v < 0.04) drawT(SP.decorSprouts, c, r)
      }
    }

    // 小屋：牆（2 排）→ 窗、門 → 屋頂最後畫、屋簷壓住牆頂做層次
    const houseW = 4
    const { houseCol, houseR } = housePos()
    const houseL = houseCol - 1
    for (let i = 0; i < houseW; i++) {
      drawT(i % 2 === 0 ? SP.wallTopL : SP.wallTopR, houseCol + i, 4)
      drawT(i % 2 === 0 ? SP.wallBotL : SP.wallBotR, houseCol + i, 5)
    }
    drawT(SP.door, houseCol + 2, 5)
    draw(SP.doorstep, (houseCol + 2) * TILE, 6 * TILE - 2)

    const roofRows: [Sprite, Sprite, Sprite][] = [
      [SP.roofTL, SP.roofT, SP.roofTR],
      [SP.roofL, SP.roofC, SP.roofR],
      [SP.roofL2, SP.roofC2, SP.roofR2],
      [SP.roofBL, SP.roofB, SP.roofBR],
    ]
    roofRows.forEach(([l, m, r], ri) => {
      drawT(l, houseCol - 1, 1 + ri)
      for (let i = 0; i < houseW; i++) drawT(m, houseCol + i, 1 + ri)
      drawT(r, houseCol + houseW, 1 + ri)
    })
    draw(SP.chimney, (houseCol + houseW - 1) * TILE, 1 * TILE + 1)

    // 圍籬（右側短籬笆，空間夠才畫）
    const fc = houseR + 6
    if (fc + 4 <= cols - 4) {
      drawT(SP.fenceL, fc, 3)
      drawT(SP.fenceMid, fc + 1, 3)
      drawT(SP.fenceMid, fc + 2, 3)
      drawT(SP.fenceR, fc + 3, 3)
    }

    // 植被：左右分區，每項確認不會疊到房子才畫
    if (houseL >= 4) draw(SP.treeApple, 1 * TILE, 1 * TILE)
    if (houseL >= 7) draw(SP.treeRound, 4 * TILE, 2 * TILE + 8)
    if (houseL >= 5) draw(SP.bushBerry, 2 * TILE, 5 * TILE)
    if (houseL >= 8) draw(SP.mushroomRed, 6 * TILE, 4 * TILE)
    if (houseCol >= 2) draw(SP.sunflower, (houseCol - 2) * TILE + 4, 4 * TILE + 2)
    if (cols - 3 > houseR + 2) draw(SP.treeSmall, (cols - 3) * TILE, 1 * TILE)
    if (cols - 6 > houseR + 2) draw(SP.treeRound, (cols - 6) * TILE, 2 * TILE)
    if (cols - 5 > houseR + 2) draw(SP.bushLong, (cols - 5) * TILE, 5 * TILE + 4)
    if (cols - 8 > houseR + 1) draw(SP.rock, (cols - 8) * TILE, 6 * TILE)

    // 雞（idle 兩幀）
    for (const ch of chickens) {
      draw(['chicken', ch.frame, 0, 1, 1], ch.col * TILE, ch.row * TILE)
    }

    // 角色（48x48 幀，身體在中央，腳貼路徑列底部）
    const rowIdx = walker.dir > 0 ? 3 : 2
    const frame = reduceMotion ? 0 : walker.frame
    ctx!.drawImage(
      images.character,
      frame * 48, rowIdx * 48, 48, 48,
      Math.round(walker.x) - 24, 6 * TILE - 26, 48, 48,
    )
  }

  layout()
  render()

  let raf = 0
  if (!reduceMotion) {
    let last = 0
    let tick = 0
    const step = (t: number) => {
      raf = requestAnimationFrame(step)
      if (t - last < 100) return   // 10fps，像素風的步進節奏
      last = t
      tick++
      waterFrame = Math.floor(tick / 4) % 4
      walker.frame = tick % 4
      walker.x += walker.dir * 2
      if (walker.x > walker.maxX) walker.dir = -1
      if (walker.x < walker.minX) walker.dir = 1
      for (const ch of chickens) {
        if (rand(tick, ch.col) > 0.6) ch.frame = ch.frame === 0 ? 1 : 0
      }
      render()
    }
    raf = requestAnimationFrame(step)
  }

  const ro = new ResizeObserver(() => { layout(); render() })
  ro.observe(wrap)

  cleanup = () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
  }
})
</script>

<template>
  <div ref="wrapEl" class="sprout-wrap">
    <canvas ref="canvasEl" class="sprout-canvas" aria-label="像素風森林小屋場景" role="img" />
  </div>
</template>

<style scoped>
.sprout-wrap { width: 100%; overflow: hidden; line-height: 0; }
.sprout-canvas { display: block; image-rendering: pixelated; }
</style>
