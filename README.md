# 四層住宅 3D 模型

這個專案用 Three.js 將四張住宅平面圖重建為可操作的 1F–4F 模型。模型包含樓板、牆體、樓梯、門窗與主要家具，可對照原始圖面查看各層配置。

## 孤島派對

首頁 [`game/index.html`](game/index.html) 是《第五盞燈》的第一人稱 3D 空間原型。可由海邊營地穿過防風林，從住宅大門下到右翼半地下廚房。用 WASD 或方向鍵移動，拖曳轉頭，E 互動、F 開關手電筒。按 1 拿出或收起隨身地圖，能邊走邊看位置與朝向。按 M 可查看基地等高線圖。右上角可切換聲音以及電影或粗粒畫質。

也可以用 Xbox 搖桿玩《第五盞燈》。接上後按任一鍵喚醒，畫面提示會換成搖桿按鍵。

| 搖桿 | 動作 |
| --- | --- |
| 左搖桿或十字鍵 | 移動，在選單中切換選項 |
| 右搖桿 | 轉頭 |
| 按住 RT、LT 或左搖桿 | 跑 |
| A | 開始、互動、確認 |
| B | 站起來、關閉地圖或選單 |
| X | 開關手電筒 |
| Y | 隨身地圖 |
| View ⧉ | 基地圖 |
| Menu ☰ | 沉浸畫面 |

原版 [《第五盞燈》故事秀](game/show.html) 可自動播放、手動換幕，在指定段落選擇行動。聲音與柔和效果可各自切換。

故事秀中的「基地路線」採用基地地形圖的外框與等高線，營位、林徑與屋址是遊戲配置。電影分鏡與原創陶面特寫由內建 ImageGen 產生。

<details>
<summary>ImageGen 分鏡與驚嚇特寫提示詞</summary>

```text
Use case: illustration-story. Generate one original six-shot cinematic background atlas for a Taiwanese coastal folk-horror browser story. Exactly 2 columns by 3 rows, 6 equal rectangular panels edge to edge with no borders, no gutters, no contact-sheet numbers, no typography, no logos. Every panel is an independently composed wide approximately 16:9 film still. High-resolution, physically realistic, cinematic analog grain, readable midtones and light sources even in dark shots, subdued blackened olive, slate and amber. Top-left: rainy nocturnal Taiwanese freeway approaching a tunnel from inside a small car, windshield rain and distant rear lights, vague silhouettes of passengers from behind. Top-right: the flat sandy Zhuangwei coast at blue hour, three small canvas tents and a tarp by a windbreak forest, muted Pacific horizon, teal clouds, small lantern. Middle-left: original group of four young adult friends as distant anonymous silhouettes seated around a small orange campfire and low tarp, ominous trees backlit, flat coastal dunes. Middle-right: extremely dense leaning coastal casuarina windbreak forest on Taiwan's east coast after midnight, a narrow sandy track vanishing into fog, flashlight beam catches a very faint indistinct upright shadow deep in the distance. Bottom-left: the original split-level four-storey concrete vacation house with unequal wings and flat stepped roofs among dense coast trees at night, left wing taller and right wing 1.5 metres lower, one warm window close to the ground on the right, human entry at a left ground-floor door. Bottom-right: inside its half-basement old vacation kitchen, empty and uncanny, desaturated nicotine-yellow fluorescent lighting, cream wall tiles, grounded austere proportions, a low horizontal window at exterior grade, old table and a deep doorway. Entire atlas should contain no gore, no recognizable franchise characters, and no recognizable copyrighted props.
```

```text
Use case: illustration-story. Create an original close-up apparition insert for a Taiwanese coastal folk-horror film story called The Fifth Lantern. A solitary unsettling humanoid figure made of salt-weathered gray ceramic and old damp linen, emerging at very close range against a completely dark half-basement. Its head has a distinctly asymmetric sculpted silhouette, one long hairline fracture, two uneven deep narrow eye slots and a short closed seam for a mouth, with no smile, no teeth, no colored eyes, no gore and no franchise resemblance. Face tilted about 15 degrees, sharply lit from below and to the side by a muted amber table lamp, smoke-like grain in near-black surroundings. Low-saturation olive, ash grey and amber. Cinematic realistic still, 16:9 landscape, face just right of center and filling most of the vertical frame, retain dark space around it. No lettering, watermark, borders, visible blood, famous monsters, dolls, toys or other known game characters.
```

</details>


也可以在儲存庫根目錄執行 `node game/serve.mjs`，再用外部瀏覽器開啟 [http://127.0.0.1:4174/](http://127.0.0.1:4174/)。

2D 敘事原型 [《潮水帶來的房客》](game/shore.html) 可從首頁的「鰻苗篇」進入。用 A／D、左右方向鍵或點場景移動。按 E 捕捉、交談、收集或走樓梯，按 F 餵鰻苗，進屋後按 M 看建築剖面。觸控裝置可使用畫面上的按鈕。

遊戲剖面與 3D 模型共用標高資料。修改遊戲原始碼後，在 `game/` 執行 `pnpm install` 和 `pnpm build`，即可重新產生離線入口。

從第一版原型到壯圍海岸版的設計與驗證，見[《孤島派對》開發紀錄](孤島派對開發紀錄.md)。

## 開啟模型

1. 下載此儲存庫，解壓縮後用瀏覽器開啟 [`Three.js 模型/index.html`](Three.js%20%E6%A8%A1%E5%9E%8B/index.html)。檢視器內含渲染程式和四張平面圖，可離線使用。
2. 拖曳旋轉，滾動縮放，按住右鍵拖曳可平移。從「樓層」選擇全棟或單層。
3. 用「分層」拆開各樓層，用「剖視牆」降低牆面高度，也可切換「俯視」或「立面」。立面以面向大門的方向顯示。

模型也可透過 [`四層住宅.glb`](Three.js%20%E6%A8%A1%E5%9E%8B/%E5%9B%9B%E5%B1%A4%E4%BD%8F%E5%AE%85.glb) 匯入 Blender 或其他支援 glTF 的軟體。

## 模型標高與估算

- 左翼一樓入口地坪為 ±0.00 m。右翼各樓板相對左翼低 1.50 m，最下層是完成地坪 −1.50 m、淨高 2.70 m 的半地下廚房。
- 其餘樓層以樓板到樓板 3.00 m 建模。廚房天花到上方樓板頂面留 0.30 m。
- 圖片缺少足以校準實際尺寸的標註。水平尺寸、門窗高度、家具和材質依圖面估算，供空間配置檢視。

## 檔案與重新建置

| 路徑 | 內容 |
| --- | --- |
| 根目錄的四張 `S__*.jpg` | 依序對應 1F 至 4F 的原始平面圖 |
| `Three.js 模型/index.html` | 完整的離線檢視器 |
| `Three.js 模型/四層住宅.glb` | 匯出的 3D 模型 |
| `Three.js 模型/src/plans.mjs` | 圖面座標、樓板輪廓與配置資料 |
| `Three.js 模型/src/model.mjs` | 由圖面資料建立 Three.js 模型 |
| `Three.js 模型/src/viewer.mjs`、`viewer.template` | 檢視器程式與頁面樣板 |
| `Three.js 模型/src/viewer.html` | 可直接開啟的相容入口 |

在儲存庫根目錄執行以下指令。建置需要 Node.js 與 npm，套件安裝在暫存目錄。

```sh
viewer_build_deps="$(mktemp -d)"
npm install --prefix "$viewer_build_deps" --no-save --no-package-lock three@0.183.2 esbuild@0.25.12
node "Three.js 模型/src/build.mjs" \
  "$viewer_build_deps/node_modules/three" \
  "$viewer_build_deps/node_modules/.bin/esbuild"
```

建置會更新兩個 HTML 入口和 GLB 模型。Three.js 的 MIT 授權文字附在輸出的 HTML 內。
