# 四層住宅 3D 模型

這個專案用 Three.js 將四張住宅平面圖重建為可操作的 1F–4F 模型。模型包含樓板、牆體、樓梯、門窗與主要家具，可對照原始圖面查看各層配置。

## 開啟模型

1. 下載此儲存庫，解壓縮後用瀏覽器開啟 [`Three.js 模型/index.html`](Three.js%20%E6%A8%A1%E5%9E%8B/index.html)。檢視器內含渲染程式和四張平面圖，可離線使用。
2. 拖曳旋轉，滾動縮放，按住右鍵拖曳可平移。從「樓層」選擇全棟或單層。
3. 用「分層」拆開各樓層，用「剖視牆」降低牆面高度，也可切換「俯視」或「立面」。立面顯示左側較高、右側較低。

模型也可透過 [`四層住宅.glb`](Three.js%20%E6%A8%A1%E5%9E%8B/%E5%9B%9B%E5%B1%A4%E4%BD%8F%E5%AE%85.glb) 匯入 Blender 或其他支援 glTF 的軟體。

## 模型標高與估算

- 一樓入口地坪為 ±0.00 m，廚房完成地坪為 +1.50 m。樓梯連接兩側樓板。
- 上層沿用 1.50 m 的兩側高差，主要樓層間距暫以 3.00 m 建模。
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
