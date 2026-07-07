# Quiet Notes — pixel-portfolio

一座給技術筆記的小森林。像素風的個人筆記網站兼作品集：筆記會慢慢累積，村莊也會慢慢長出來。

- **Stack**: Nuxt 4 + @nuxt/content 3（Markdown 筆記）+ Upstash Redis（訪客/閱讀計數）
- **場景渲染**: `app/components/SproutScene.vue` — canvas tilemap，16px tile、整數倍縮放、`image-rendering: pixelated`

## 場景（before → after）

手刻 SVG rect 場景，換成 Sprout Lands sprite tilemap：

| Before（SVG rects） | After（sprite tilemap） |
| --- | --- |
| ![before](docs/scene-before.png) | ![after](docs/scene-after.png) |

<img src="docs/scene-mobile.png" width="280" alt="mobile layout">

## Development

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## Credits

Assets -From : [Sprout Lands](https://cupnooble.itch.io/sprout-lands-asset-pack) -By : Cup Nooble
（非商用授權，詳見 [public/sprites/sprout/LICENSE.txt](public/sprites/sprout/LICENSE.txt)）

Pixel icons: [pixelarticons](https://pixelarticons.com/)
