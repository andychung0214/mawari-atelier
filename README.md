# Mawari Atelier｜迴身衣研所

Mawari Atelier 是一款可直接部署到靜態網站的 3D 虛擬穿搭沙盒。使用者可切換女性或男性全身人台，搭配帽子、上衣、褲子與裙子，旋轉或縮放攝影棚視角，並微調單品的位置、尺寸、角度與透明度。

## 特色

- 程序化 Three.js 全身人台，支援滑鼠拖曳、滾輪與行動觸控。
- 男女模特各自保存穿搭，褲子與裙子自動互斥。
- 8 件已校準的透明 SVG 內建單品。
- 可在執行時使用 Unsplash Access Key 搜尋圖片，並顯示攝影者署名。
- 支援 PNG、JPG、JPEG、WebP 本機圖片，單檔上限 8 MiB。
- 以 localStorage 保存可序列化的穿搭與相機偏好；本機圖片不跨重新整理保存。
- 桌機優先，另提供平板與手機版面、鍵盤焦點、狀態播報與 reduced motion 支援。

## 操作方式

1. 在頁首切換「女性」或「男性」模特。
2. 從衣櫥選擇帽子、上衣、褲子或裙子，再點選單品。
3. 在中央攝影棚拖曳旋轉；使用滾輪或雙指縮放。
4. 使用右側控制列微調左右、上下、尺寸、角度與透明度。
5. 可還原單一服飾、移除目前服飾、清空穿搭或重設視角。
6. 如需 Unsplash，展開搜尋區並輸入自己的 Access Key；請勿輸入 Secret Key。

## 安裝與執行

需求：Node.js 20 以上的穩定版本，以及支援 WebGL 2 的現代瀏覽器。

```bash
npm install
npm test
npm run serve
```

開啟 `http://127.0.0.1:4173/`。若連接埠已被使用，可設定 `PORT` 後再執行；PowerShell 範例：

```powershell
$env:PORT='4174'
npm run serve
```

不可直接以 `file://` 開啟 `index.html`，因為瀏覽器的 ES Modules 與圖片來源規則需要 HTTP 靜態伺服器。

## Unsplash 設定與安全

- Access Key 只保留於目前頁面的 JavaScript 記憶體，重新整理即清除。
- Access Key 不會寫入 URL、localStorage、文件或提交；Secret Key 完全不使用。
- 套用 Unsplash 圖片時會呼叫 API 回傳的下載追蹤位置，並保留攝影者與 Unsplash 連結。
- 純前端金鑰仍可在瀏覽器網路請求中被檢視，因此目前整合定位為開發者示範；正式流量應使用受控代理服務、流量限制與網域政策。

## 專案結構

```text
.
├─ assets/garments/       內建透明服飾素材
├─ docs/                  規劃、視覺與測試文件
├─ scripts/serve.mjs      零相依靜態伺服器
├─ src/
│  ├─ data/               衣櫥資料與分類預設值
│  ├─ scene/              Three.js 場景、人台與服飾曲面
│  ├─ services/           Unsplash、上傳與持久化
│  ├─ state/              狀態 schema 與 reducer
│  └─ ui/                 DOM 控制與可存取性狀態
├─ styles/main.css        視覺系統與 RWD
├─ tests/                 Node.js 內建測試
└─ index.html             靜態網站入口
```

## 測試方式

```bash
npm test
```

測試涵蓋狀態隔離與限制、持久化安全、上傳驗證、Object URL 生命週期、Unsplash URL／署名／錯誤／競速處理、服飾錨點與資源釋放、SVG 紋理契約、介面檢視模型，以及真實 HTTP 靜態伺服器的 MIME、404 與路徑穿越防護。完整手動清單請見 [`docs/TEST-PLAN.md`](docs/TEST-PLAN.md)。

## 靜態網站部署

專案不需建構，可將以下內容原樣部署至 GitHub Pages、Cloudflare Pages、Netlify 或任意靜態主機：`index.html`、`styles/`、`src/`、`assets/`、`robots.txt`、`sitemap.xml`、`site.webmanifest`。

正式展示站：<https://andychung0214.github.io/mawari-atelier/>

`.github/workflows/deploy-pages.yml` 會在每次推送至 `main` 時先安裝鎖定依賴並執行測試，再將必要的 HTML、CSS、JavaScript、SVG 與網站中繼資料部署至 GitHub Pages。部署產物不包含 `node_modules`、測試報告、`.env` 或其他機密檔案。部署到其他網域時，請同步更新 `index.html` 的 canonical／Open Graph URL，以及 `sitemap.xml` 的網址。

## 已知限制

- 內建八件服飾採環繞式立體版型，帽子可替換。耳飾與鞋履固定在人台上，腰帶隨下身單品更換。版型沒有布料碰撞模擬，大幅微調可能穿模。
- 外部圖片的背景會保留；透明 PNG 最容易對齊。
- 本機與 Unsplash 照片仍使用曲面貼圖，背面沿用原圖，無自動去背。
- Unsplash 結果是一般攝影圖片，不保證透明背景、正面姿勢或適合服飾合成。
- 本機上傳使用 Object URL，基於隱私與容量考量不會跨重新整理保存。
- Three.js 從固定版本 CDN 載入；首次執行需要網路。

## 授權

程式碼與專案自製 SVG 素材採 [MIT License](LICENSE)。Unsplash 圖片仍受其各自授權與 API 使用規範約束，並不因本專案授權而改變。參與方式請見 [CONTRIBUTING.md](CONTRIBUTING.md)。
