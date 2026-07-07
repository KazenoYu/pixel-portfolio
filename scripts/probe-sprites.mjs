// spritesheet 座標探測器：印出每張圖的 16px 格子佔用率、平均色、左右邊緣連接性
// 用途：拿到新素材包時先跑這個，不要肉眼猜座標
// 用法：node scripts/probe-sprites.mjs [sheet-name...]（不帶參數 = 全部）
import fs from 'node:fs'
import path from 'node:path'
import { PNG } from 'pngjs'

const DIR = 'public/sprites/sprout'
const TILE = 16

const targets = process.argv.slice(2)
const files = fs.readdirSync(DIR)
  .filter(f => f.endsWith('.png'))
  .filter(f => targets.length === 0 || targets.some(t => f.includes(t)))

for (const file of files) {
  const png = PNG.sync.read(fs.readFileSync(path.join(DIR, file)))
  const cols = Math.ceil(png.width / TILE)
  const rows = Math.ceil(png.height / TILE)
  console.log(`\n== ${file} (${png.width}x${png.height}, ${cols}x${rows} tiles) ==`)
  console.log('     ' + Array.from({ length: cols }, (_, c) => String(c).padStart(2)).join(' '))

  for (let r = 0; r < rows; r++) {
    let line = ''
    const details = []
    for (let c = 0; c < cols; c++) {
      let filled = 0, total = 0, rr = 0, gg = 0, bb = 0
      let leftEdge = false, rightEdge = false
      for (let y = r * TILE; y < Math.min((r + 1) * TILE, png.height); y++) {
        for (let x = c * TILE; x < Math.min((c + 1) * TILE, png.width); x++) {
          total++
          const i = (png.width * y + x) * 4
          if (png.data[i + 3] > 10) {
            filled++
            rr += png.data[i]; gg += png.data[i + 1]; bb += png.data[i + 2]
            if (x === c * TILE) leftEdge = true
            if (x === c * TILE + TILE - 1) rightEdge = true
          }
        }
      }
      const ratio = filled / total
      line += (ratio === 0 ? ' .' : ratio > 0.95 ? ' #' : ' ' + String(Math.min(9, Math.floor(ratio * 10)))) + ' '
      if (filled > 0 && process.env.VERBOSE) {
        const hex = v => Math.round(v / filled).toString(16).padStart(2, '0')
        details.push(`(${c},${r}) #${hex(rr)}${hex(gg)}${hex(bb)} fill=${ratio.toFixed(2)} L=${leftEdge ? 1 : 0} R=${rightEdge ? 1 : 0}`)
      }
    }
    console.log(String(r).padStart(4) + ' ' + line)
    for (const d of details) console.log('       ' + d)
  }
}
console.log('\n(VERBOSE=1 可加印每格平均色與邊緣連接性；瀏覽器版見 /preview/tiles)')
