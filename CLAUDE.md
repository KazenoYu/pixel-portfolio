# pixel-portfolio（Quiet Notes）

像素風個人筆記網站兼作品集。長期願景：筆記量化 → 村莊長出新建築（每間屋子 = 一個功能模組）。

**Stack**: Nuxt 4 + @nuxt/content 3（`content/notes/*.md`）+ Upstash Redis（訪客/閱讀計數，env 未設時自動停用）。部署目標 Vercel。

## 像素場景鐵律（改場景前必讀）

1. 16px tile 固定格；角色幀 48px、雞 16px。
2. 整數倍縮放（2x/3x），canvas 寬高用 `style.width/height` 設實際 px，**禁止 CSS 100% 壓縮**（會破壞整數縮放）。
3. `image-rendering: pixelated` + `ctx.imageSmoothingEnabled = false`。
4. 全站素材只用 Sprout Lands 系列（單一調色盤是精緻感的第一因子）；要混入其他素材前先比對 `Sprout Lands color pallet/` 的官方 palette。
5. 尊重 `prefers-reduced-motion`（靜態幀、不跑 rAF）。

## 素材授權（硬約束）

Sprout Lands Basic pack：**非商用限定**、不可再散布素材包本身、需標註 Cup Nooble。
open source 專案可用，但必須保留 `public/sprites/sprout/LICENSE.txt` 與 README credit。
若網站未來有商業用途（廣告、接案展示收費），需購買 premium pack。
注意：itch.io 頁面摘要與包內 read_me.txt 曾出現不一致，**以包內文件為準**。

## 加新 sprite / 新建築的工作流

1. **素材先行**：找現成素材（優先 Cup Nooble 同系列），不要手刻 SVG rect、不要憑印象猜座標。
2. `node scripts/probe-sprites.mjs`（`VERBOSE=1` 加印平均色）拿到格子佔用圖。
3. 開 dev server 看 `/preview/tiles`，點格子確認 (col,row)。
4. 在 `app/components/SproutScene.vue` 的 `SP` config 加條目（格式 `[sheet, col, row, wTiles, hTiles]`），在 `render()` 裡安排繪製順序（水 → 草 → 點綴 → 建物 → 植被 → 動物 → 角色）。
5. 截圖迭代驗證。**注意：截圖會跑得比 Vite rebuild 快，改完等 2-4 秒再 navigate + 截圖**；tile 顏色判讀不要靠肉眼，用 `/preview/tiles` 的量測值。
6. 響應式：裝飾物用 `houseL`/`houseR`/`cols` 相對定位並加寬度守衛，禁止絕對座標（曾在 375px 寬時疊到房子上）。

## 常用指令

```bash
npm run dev        # http://localhost:3000
node scripts/probe-sprites.mjs grass   # 探測單張 spritesheet
```

## 舊版場景

手刻 SVG 版保留在 `app/components/PreviewPixelCozy.vue`（/preview 頁），作為 before 對照，勿刪。
