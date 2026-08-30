# Mawari Atelier Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立可部署於純靜態網站、具 3D 模特、分類穿搭、Unsplash 搜尋、本機圖片上傳與服飾微調功能的「Mawari Atelier｜迴身衣研所」。

**Architecture:** 使用原生 ES Modules 將狀態、資料來源、DOM 介面與 Three.js 場景分離。Three.js 只存在於 `src/scene`，其餘核心規則保持純 JavaScript，以 Node.js 內建測試執行器完成 TDD；瀏覽器端使用固定版本 CDN import map，不使用建構工具。

**Tech Stack:** HTML5、CSS、Vanilla JavaScript、Three.js `0.185.1`、Node.js `node:test`、Web APIs（Canvas、File、localStorage、Fetch、Object URL）

**Spec:** `docs/superpowers/specs/2026-08-30-mawari-atelier-design.md`

## Global Constraints

- 僅使用 HTML、CSS、Vanilla JavaScript、Three.js 與原生 ES Modules；不得加入 React、Angular、Vue、TypeScript、後端服務或大型遊戲引擎。
- 網站必須可由任意靜態網站伺服器提供；本機驗證使用 `python -m http.server 4173`。
- Three.js 固定為 `0.185.1`，由 jsDelivr import map 載入，所有 Three.js 相依程式碼限制在 `src/scene/`。
- 不建立或讀取 `.env`，不得把 Access Key、Secret Key、token 或私人金鑰寫入程式碼、文件、測試、localStorage、提交或終端輸出。
- Unsplash Access Key 只接受執行時輸入並保存在記憶體；Secret Key 完全不使用。
- 本機上傳圖片只使用 Object URL，替換或卸載時必須撤銷，不跨頁面保存。
- 中文介面、註解與文件遵守專案 AGENTS.md 的繁體中文名詞翻譯規範。
- 桌機、平板與手機至少三組 RWD；觸控目標不得小於 44 × 44 CSS px。
- 所有新純邏輯函式遵循 RED → GREEN → REFACTOR，使用 `node --test` 驗證。
- 每個工作任務完成時只提交該任務列出的檔案，Commit 訊息使用 Conventional Commits 且描述採繁體中文。

## File Map

- `index.html`：語意頁面骨架、import map、無障礙標籤與啟動入口。
- `styles/main.css`：靜謐裁縫型錄視覺、桌機／平板／手機版面與 reduced-motion。
- `src/app.js`：組合狀態、服務、UI 與場景，管理應用程式生命週期。
- `src/data/catalog.js`：分類、內建衣櫥與男女模特分類預設值。
- `src/state/schema.js`：狀態版本、預設狀態、清理與復原。
- `src/state/store.js`：reducer、狀態訂閱與服飾互斥規則。
- `src/services/persistence.js`：安全序列化、localStorage 讀寫與上傳來源移除。
- `src/services/upload.js`：上傳檔案驗證、圖片解碼與 Object URL 管理。
- `src/services/unsplash.js`：Unsplash 搜尋、回應正規化、錯誤映射與競速保護。
- `src/ui/controls.js`：DOM 事件、衣櫥卡片、滑桿與狀態訊息。
- `src/scene/mannequin.js`：程序化男性／女性模特與分類錨點。
- `src/scene/garment-layer.js`：曲面服飾圖層、圖片材質與資源釋放。
- `src/scene/studio.js`：renderer、場景、燈光、攝影機、OrbitControls 與同步介面。
- `assets/garments/*.svg`：八件可自由修改的內建透明服飾素材。
- `tests/*.test.js`：純邏輯與靜態契約測試。
- `scripts/serve.mjs`：零相依本機靜態伺服器，做為 Python 指令之外的替代方案。
- `README.md`、`docs/PLAN.md`、`docs/ART-DIRECTION.md`、`docs/TEST-PLAN.md`：必要文件。
- `robots.txt`、`sitemap.xml`、`site.webmanifest`：靜態網站搜尋引擎與安裝中繼資料。
- `.gitignore`、`LICENSE`、`CONTRIBUTING.md`、`package.json`：專案治理與執行命令。

---

### Task 1: 專案測試入口、衣櫥資料與狀態規則

**Files:**
- Create: `package.json`
- Create: `.gitignore`
- Create: `src/data/catalog.js`
- Create: `src/state/schema.js`
- Create: `src/state/store.js`
- Create: `tests/store.test.js`

**Interfaces:**
- Produces: `CATEGORIES`, `BUILT_IN_GARMENTS`, `getDefaultTransform(category, mannequin)`。
- Produces: `SCHEMA_VERSION`, `createInitialState()`, `sanitizePersistedState(value)`。
- Produces: `ActionTypes`, `reducer(state, action)`, `createStore(initialState)`, `clampTransform(transform)`。

- [ ] **Step 1: 建立測試入口與失敗測試**

建立 `package.json`：

```json
{
  "name": "mawari-atelier",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "serve": "node scripts/serve.mjs"
  }
}
```

建立 `.gitignore`，至少包含：

```gitignore
.env
.env.*
node_modules/
coverage/
test-results/
playwright-report/
.DS_Store
Thumbs.db
*.log
```

建立 `tests/store.test.js`，先驗證尚未存在的公開介面：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/state/schema.js';
import { ActionTypes, clampTransform, reducer } from '../src/state/store.js';

test('預設狀態分開保存男女模特穿搭', () => {
  const state = createInitialState();
  assert.notStrictEqual(state.outfits.woman, state.outfits.man);
  assert.equal(state.mannequin, 'woman');
});

test('選擇裙子時移除目前褲子', () => {
  const initial = createInitialState();
  const withBottom = reducer(initial, {
    type: ActionTypes.SELECT_GARMENT,
    garment: { id: 'pants', category: 'bottom', source: 'built-in' }
  });
  const withSkirt = reducer(withBottom, {
    type: ActionTypes.SELECT_GARMENT,
    garment: { id: 'skirt', category: 'skirt', source: 'built-in' }
  });
  assert.equal(withSkirt.outfits.woman.bottom, null);
  assert.equal(withSkirt.outfits.woman.skirt.id, 'skirt');
});

test('服飾微調值會被限制在安全範圍', () => {
  assert.deepEqual(
    clampTransform({ x: 5, y: -5, scale: 9, rotation: 500, opacity: -1 }),
    { x: 0.75, y: -0.75, scale: 1.8, rotation: 30, opacity: 0.25 }
  );
});
```

- [ ] **Step 2: 執行測試並確認 RED**

Run: `npm test -- tests/store.test.js`

Expected: FAIL，錯誤指出 `src/state/schema.js` 或 `src/state/store.js` 不存在。

- [ ] **Step 3: 建立最小衣櫥、狀態與 reducer**

在 `src/data/catalog.js` 定義四分類與每個模特的預設轉換值，內建單品 shape 固定為：

```js
export const CATEGORIES = Object.freeze([
  { id: 'headwear', label: '帽子', query: 'fashion hat isolated' },
  { id: 'top', label: '上衣', query: 'fashion top clothing isolated' },
  { id: 'bottom', label: '褲子', query: 'fashion pants isolated' },
  { id: 'skirt', label: '裙子', query: 'fashion skirt isolated' }
]);

export function getDefaultTransform(category, mannequin = 'woman') {
  const defaults = {
    woman: {
      headwear: { x: 0, y: 0.02, scale: 1, rotation: 0, opacity: 1 },
      top: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
      bottom: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 },
      skirt: { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1 }
    },
    man: {
      headwear: { x: 0, y: 0.03, scale: 1.04, rotation: 0, opacity: 1 },
      top: { x: 0, y: 0, scale: 1.08, rotation: 0, opacity: 1 },
      bottom: { x: 0, y: 0, scale: 1.04, rotation: 0, opacity: 1 },
      skirt: { x: 0, y: 0, scale: 1.06, rotation: 0, opacity: 1 }
    }
  };
  return structuredClone(defaults[mannequin][category]);
}
```

`BUILT_IN_GARMENTS` 必須至少提供兩件帽子、兩件上衣、兩件褲子與兩件裙子，欄位為 `id`、`name`、`category`、`source: 'built-in'`、`imageUrl`、`palette`。

在 `src/state/schema.js` 建立 `createEmptySlots()` 與深複製預設狀態；`sanitizePersistedState` 只接受 `version === 1`、合法模特與合法分類，其他值回到 `createInitialState()`。

在 `src/state/store.js` 建立常數：

```js
export const ActionTypes = Object.freeze({
  SET_MANNEQUIN: 'SET_MANNEQUIN',
  SET_CATEGORY: 'SET_CATEGORY',
  SELECT_GARMENT: 'SELECT_GARMENT',
  REMOVE_GARMENT: 'REMOVE_GARMENT',
  UPDATE_TRANSFORM: 'UPDATE_TRANSFORM',
  RESET_TRANSFORM: 'RESET_TRANSFORM',
  RESET_OUTFIT: 'RESET_OUTFIT',
  SET_STATUS: 'SET_STATUS'
});
```

`reducer` 不修改傳入狀態；選擇 `bottom` 時清空 `skirt`，選擇 `skirt` 時清空 `bottom`。`createStore` 回傳 `{ getState, dispatch, subscribe }`，`subscribe` 回傳取消訂閱函式。

- [ ] **Step 4: 執行測試並確認 GREEN**

Run: `npm test -- tests/store.test.js`

Expected: 3 tests PASS，0 FAIL。

- [ ] **Step 5: 補齊狀態邊界測試並重構**

加入測試：切換男女不共用服飾物件、移除分類、重設轉換值、未知動作回傳原狀態、訂閱者只在狀態改變時收到通知。將重複的 slot 複製抽成私有 `replaceSlot(state, mannequin, category, garment)`。

Run: `npm test -- tests/store.test.js`

Expected: 所有測試 PASS。

- [ ] **Step 6: 提交 Task 1**

```bash
git add package.json .gitignore src/data/catalog.js src/state/schema.js src/state/store.js tests/store.test.js
git commit -m "feat: 建立衣櫥狀態核心"
```

---

### Task 2: 持久化、上傳與 Unsplash 純邏輯服務

**Files:**
- Create: `src/services/persistence.js`
- Create: `src/services/upload.js`
- Create: `src/services/unsplash.js`
- Create: `tests/services.test.js`

**Interfaces:**
- Consumes: `createInitialState()`, `sanitizePersistedState(value)`。
- Produces: `toPersistableState(state)`, `loadState(storage)`, `saveState(storage, state)`。
- Produces: `MAX_UPLOAD_BYTES`, `validateUploadFile(file)`, `decodeImageFile(file)`, `createObjectUrlManager(urlApi)`。
- Produces: `buildSearchUrl({ query, page, perPage })`, `normalizeUnsplashResponse(payload, category)`, `mapUnsplashError(status)`, `searchUnsplash(options)`, `trackUnsplashDownload(options)`, `createLatestRequestGuard()`。

- [ ] **Step 1: 撰寫服務失敗測試**

建立 `tests/services.test.js`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../src/state/schema.js';
import { toPersistableState } from '../src/services/persistence.js';
import { validateUploadFile } from '../src/services/upload.js';
import { mapUnsplashError, normalizeUnsplashResponse } from '../src/services/unsplash.js';

test('持久化時移除上傳單品與任何金鑰欄位', () => {
  const state = createInitialState();
  state.unsplashAccessKey = 'never-store-this';
  state.outfits.woman.top = {
    id: 'upload-1', category: 'top', source: 'upload', imageUrl: 'blob:local'
  };
  const saved = toPersistableState(state);
  assert.equal(saved.outfits.woman.top, null);
  assert.equal('unsplashAccessKey' in saved, false);
  assert.equal(JSON.stringify(saved).includes('never-store-this'), false);
});

test('上傳只接受允許圖片且限制 8 MiB', () => {
  assert.equal(validateUploadFile({ type: 'image/png', size: 128 }).ok, true);
  assert.match(validateUploadFile({ type: 'text/html', size: 128 }).error, /PNG|JPG|WebP/);
  assert.match(validateUploadFile({ type: 'image/png', size: 9 * 1024 * 1024 }).error, /8 MiB/);
});

test('Unsplash 回應正規化為衣櫥單品', () => {
  const [item] = normalizeUnsplashResponse({ results: [{
    id: 'photo-1', alt_description: 'linen shirt',
    urls: { small: 'https://images.example/s.jpg', regular: 'https://images.example/r.jpg' },
    links: {
      html: 'https://unsplash.com/photos/photo-1',
      download_location: 'https://api.unsplash.com/photos/photo-1/download'
    },
    user: { name: 'Tailor', links: { html: 'https://unsplash.com/@tailor' } }
  }] }, 'top');
  assert.equal(item.id, 'unsplash-photo-1');
  assert.equal(item.category, 'top');
  assert.equal(item.attribution.photographer, 'Tailor');
});

test('429 轉成可行動的繁體中文錯誤', () => {
  assert.match(mapUnsplashError(429), /稍後/);
});
```

- [ ] **Step 2: 執行測試並確認 RED**

Run: `npm test -- tests/services.test.js`

Expected: FAIL，錯誤指出三個服務模組不存在。

- [ ] **Step 3: 實作持久化與上傳服務**

`toPersistableState` 只建立白名單欄位 `version`、`mannequin`、`activeCategory`、`outfits`、`selectedGarmentId`、`preferences`；對每個 slot，`source === 'upload'` 時改為 `null`。`loadState(storage)` 捕捉 JSON 與 storage 例外並回傳 `{ state, warning }`；`saveState` 回傳 `{ ok: true }` 或 `{ ok: false, error }`，不丟出例外。

`validateUploadFile` 接受 `image/png`、`image/jpeg`、`image/webp` 且大小不超過 `8 * 1024 * 1024`。`decodeImageFile` 使用 `createImageBitmap`，不可用時以 `Image` 與 Object URL 驗證。`createObjectUrlManager` 回傳 `{ replace(file), clear(), current }`，每次替換先撤銷舊 URL。

- [ ] **Step 4: 實作 Unsplash 服務**

`buildSearchUrl` 使用 `URL` 與 `searchParams`，固定 `orientation=portrait`、`content_filter=high`，每頁 12 筆。`searchUnsplash` 以 `Authorization: Client-ID <accessKey>` header 發送，不把 key 放入 URL；空 key 直接丟出 `UnsplashError('請先輸入 Unsplash Access Key。')`。

`normalizeUnsplashResponse` 忽略缺少 `id`、`urls.small` 或攝影者資料的項目，輸出：

```js
{
  id: `unsplash-${photo.id}`,
  name: photo.alt_description || 'Unsplash 單品',
  category,
  source: 'unsplash',
  thumbnailUrl: photo.urls.small,
  imageUrl: photo.urls.regular || photo.urls.small,
  attribution: {
    photographer: photo.user.name,
    photographerUrl: `${photo.user.links.html}?utm_source=mawari_atelier&utm_medium=referral`,
    photoUrl: `${photo.links.html}?utm_source=mawari_atelier&utm_medium=referral`
  },
  downloadLocation: photo.links.download_location
}
```

`createLatestRequestGuard` 回傳 `{ begin(), isLatest(id) }`，用遞增整數避免舊搜尋結果覆蓋新結果。

`trackUnsplashDownload({ fetchImpl, accessKey, downloadLocation })` 在使用者將搜尋結果套用至模特時，以相同 `Client-ID` header 呼叫 API 回傳的 `download_location`，不自行組合下載 URL。追蹤失敗顯示非阻斷訊息，不撤銷已套用的單品。

由於官方規範要求 Access Key 保密且不建議要求一般使用者申請開發者帳號，純靜態首版的 Unsplash 功能必須在介面與 README 標示為「開發者示範整合」。正式公開服務需要同源代理保存應用程式金鑰，但後端代理不在本專案允許範圍內。

- [ ] **Step 5: 執行服務測試並補足錯誤案例**

Run: `npm test -- tests/services.test.js`

Expected: 初始 4 tests PASS。

再加入測試：401、403、網路錯誤、空結果、無效 JSON、Object URL 替換撤銷、storage 拒絕寫入、舊搜尋識別碼。使用注入的 `fetchImpl` 與假 storage，不存取真實 API 或憑證。

Run: `npm test -- tests/services.test.js`

Expected: 所有測試 PASS。

- [ ] **Step 6: 提交 Task 2**

```bash
git add src/services/persistence.js src/services/upload.js src/services/unsplash.js tests/services.test.js
git commit -m "feat: 建立安全圖片資料服務"
```

---

### Task 3: 內建服飾素材與 Three.js 攝影棚

**Files:**
- Create: `assets/garments/hat-sage.svg`
- Create: `assets/garments/hat-ink.svg`
- Create: `assets/garments/top-linen.svg`
- Create: `assets/garments/top-wine.svg`
- Create: `assets/garments/pants-ink.svg`
- Create: `assets/garments/pants-sage.svg`
- Create: `assets/garments/skirt-copper.svg`
- Create: `assets/garments/skirt-indigo.svg`
- Create: `src/scene/mannequin.js`
- Create: `src/scene/garment-layer.js`
- Create: `src/scene/studio.js`
- Create: `tests/scene-contract.test.js`

**Interfaces:**
- Consumes: garment 的 `category`、`imageUrl`、`transform`；模特值 `woman | man`。
- Produces: `createMannequin(THREE, type)`，回傳 `{ group, anchors, dispose }`。
- Produces: `createGarmentLayer(THREE, garment, anchorConfig)`，回傳 `{ mesh, updateTransform, dispose }`。
- Produces: `createStudio({ canvas, THREE, OrbitControls, onCameraChange })`，回傳 `{ setMannequin, syncGarments, resetCamera, requestRender, resize, dispose }`。

- [ ] **Step 1: 建立場景靜態契約失敗測試**

`tests/scene-contract.test.js` 只檢查不需 WebGL 的契約：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BUILT_IN_GARMENTS } from '../src/data/catalog.js';

test('所有內建單品素材存在且是透明 SVG', async () => {
  for (const garment of BUILT_IN_GARMENTS) {
    const svg = await readFile(new URL(`../${garment.imageUrl}`, import.meta.url), 'utf8');
    assert.match(svg, /<svg/);
    assert.match(svg, /viewBox=/);
    assert.doesNotMatch(svg, /<rect[^>]+width="100%"[^>]+height="100%"/);
  }
});

test('場景模組公開資源釋放介面', async () => {
  const mannequinSource = await readFile(new URL('../src/scene/mannequin.js', import.meta.url), 'utf8');
  const layerSource = await readFile(new URL('../src/scene/garment-layer.js', import.meta.url), 'utf8');
  const studioSource = await readFile(new URL('../src/scene/studio.js', import.meta.url), 'utf8');
  assert.match(mannequinSource, /export function createMannequin/);
  assert.match(layerSource, /export function createGarmentLayer/);
  assert.match(studioSource, /export function createStudio/);
  assert.match(studioSource, /dispose/);
});
```

- [ ] **Step 2: 執行測試並確認 RED**

Run: `npm test -- tests/scene-contract.test.js`

Expected: FAIL，第一個缺少服飾 SVG 或場景模組。

- [ ] **Step 3: 建立八件透明 SVG 服飾**

所有 SVG 使用 `viewBox="0 0 400 600"`、透明背景、服飾輪廓 path、縫線 path 與小型材質紋理；不得包含文字、外部圖片或 script。帽子素材的實際輪廓集中於上半部，上衣佔中段，褲子與裙子延伸至下半部。更新 `BUILT_IN_GARMENTS.imageUrl` 指向 `./assets/garments/<file>.svg`。

- [ ] **Step 4: 建立程序化模特與錨點**

`createMannequin` 使用 `Group` 組合頭、頸、軀幹、骨盆、手臂與腿；材質使用 `MeshPhysicalMaterial` 的霧面象牙色。兩種模特共用身高中心，差異只在肩、腰、骨盆與肢體比例。`anchors` 是不加入可見 geometry 的設定物件：

```js
{
  headwear: { position: [0, 2.7, 0.19], size: [1.0, 0.72], curve: 0.08 },
  top: { position: [0, 1.65, 0.34], size: [1.55, 1.45], curve: 0.22 },
  bottom: { position: [0, 0.35, 0.30], size: [1.35, 1.85], curve: 0.18 },
  skirt: { position: [0, 0.62, 0.32], size: [1.55, 1.55], curve: 0.20 }
}
```

`dispose` 走訪所有 child mesh，釋放 geometry 與 material。

- [ ] **Step 5: 建立曲面服飾圖層與攝影棚**

`createGarmentLayer` 使用 `PlaneGeometry(width, height, 12, 12)`，依頂點 X 值加入淺弧度 Z 位移。使用 `TextureLoader`、`SRGBColorSpace`、`transparent: true`、`DoubleSide` 與 `depthWrite: false`。圖片載入成功前材質透明；失敗時回傳 rejection，呼叫者保留原服飾。

`createStudio` 建立透明 antialias renderer、PerspectiveCamera、OrbitControls、地面、主光、補光、輪廓光與裁縫軌道。相機限制 `minDistance = 3.2`、`maxDistance = 8.5`，target 設為 `[0, 1.25, 0]`。`syncGarments` 只替換識別碼改變的 slot，微調值改變時呼叫 `updateTransform`。靜止時不維持永久動畫迴圈，OrbitControls change 與載入完成時呼叫 `requestRender`。

- [ ] **Step 6: 執行場景契約與完整測試**

Run: `npm test`

Expected: 所有測試 PASS。

- [ ] **Step 7: 提交 Task 3**

```bash
git add assets/garments src/data/catalog.js src/scene tests/scene-contract.test.js
git commit -m "feat: 建立立體模特與服飾圖層"
```

---

### Task 4: 語意介面、視覺系統與 UI 控制器

**Files:**
- Create: `index.html`
- Create: `styles/main.css`
- Create: `src/ui/controls.js`
- Create: `tests/ui-contract.test.js`

**Interfaces:**
- Consumes: `CATEGORIES`、衣櫥單品、`AppState`。
- Produces: `createControls({ root, callbacks })`，回傳 `{ render, setSearchResults, setBusy, announce, dispose }`。
- callbacks 固定為 `onMannequinChange`、`onCategoryChange`、`onGarmentSelect`、`onTransformChange`、`onRemove`、`onResetGarment`、`onResetOutfit`、`onResetCamera`、`onUnsplashSearch`、`onUpload`。

- [ ] **Step 1: 建立 UI 契約失敗測試**

建立 `tests/ui-contract.test.js`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../styles/main.css', import.meta.url), 'utf8');

test('首頁具有主要操作區與可存取狀態', () => {
  assert.match(html, /<main/);
  assert.match(html, /id="studio-canvas"/);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /type="file"/);
  assert.match(html, /type="password"[^>]+autocomplete="off"/);
});

test('CSS 提供三組版面與 reduced-motion', () => {
  assert.match(css, /@media.*max-width:\s*719px/s);
  assert.match(css, /@media.*min-width:\s*720px/s);
  assert.match(css, /@media.*min-width:\s*1100px/s);
  assert.match(css, /prefers-reduced-motion/);
});

test('Three.js import map 固定版本', () => {
  assert.match(html, /three@0\.185\.1/);
});
```

- [ ] **Step 2: 執行測試並確認 RED**

Run: `npm test -- tests/ui-contract.test.js`

Expected: FAIL，錯誤指出 `index.html` 或 `styles/main.css` 不存在。

- [ ] **Step 3: 建立完整語意 HTML**

`index.html` 包含：skip link、header 品牌與模特 segmented control、左側衣櫥、中央 canvas 與操作說明、右側微調工具、底部狀態／署名區。Access Key 輸入使用 `type="password" autocomplete="off" spellcheck="false"`，不提供預填值。以 import map 固定：

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.185.1/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.185.1/examples/jsm/"
  }
}
</script>
<script type="module" src="./src/app.js"></script>
```

所有滑桿都具有 `<label>`、`min`、`max`、`step` 與 `<output>`；所有圖示按鈕同時有可見文字或 `aria-label`。

- [ ] **Step 4: 建立「靜謐裁縫型錄」CSS**

在 `:root` 定義規格六色、字體、間距、陰影與 focus token。桌機採 `280px minmax(420px, 1fr) 292px` 三欄；平板採兩欄，微調區置底；手機採單欄並讓工具面板成為 canvas 下方可捲動區。裁縫軌道使用 canvas overlay 的 CSS 偽元素呈現，避免無意義裝飾。加入 `:focus-visible`、高對比狀態、44 px 觸控目標與 reduced-motion 規則。

- [ ] **Step 5: 建立 UI 控制器**

`createControls` 在初始化時查找固定 `data-role` 元素，若缺少必要元素就丟出具體錯誤。事件只透過 callbacks 傳出；`render(state, catalog)` 更新模特、分類、目前單品、滑桿值與 disabled 狀態。單品卡使用 DOM API 建立，不使用未清理的 `innerHTML` 插入外部文字。Unsplash 署名連結加上 `target="_blank" rel="noopener noreferrer"`。

- [ ] **Step 6: 執行 UI 與完整測試**

Run: `npm test`

Expected: 所有測試 PASS。

- [ ] **Step 7: 提交 Task 4**

```bash
git add index.html styles/main.css src/ui/controls.js tests/ui-contract.test.js
git commit -m "feat: 建立裁縫型錄操作介面"
```

---

### Task 5: 應用程式組合與靜態伺服器

**Files:**
- Create: `src/app.js`
- Create: `scripts/serve.mjs`
- Create: `tests/app-contract.test.js`
- Modify: `package.json`

**Interfaces:**
- Consumes: Tasks 1–4 的所有公開介面。
- Produces: 完整啟動流程、可降級錯誤畫面、Unsplash 搜尋、本機上傳、狀態持久化與頁面卸載清理。

- [ ] **Step 1: 建立應用程式契約失敗測試**

建立 `tests/app-contract.test.js`：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('應用程式使用動態 Three.js 啟動並具有降級錯誤處理', async () => {
  const source = await readFile(new URL('../src/app.js', import.meta.url), 'utf8');
  assert.match(source, /Promise\.all/);
  assert.match(source, /import\('three'\)/);
  assert.match(source, /catch/);
  assert.match(source, /beforeunload/);
});

test('靜態伺服器禁止路徑穿越並提供 MIME 類型', async () => {
  const source = await readFile(new URL('../scripts/serve.mjs', import.meta.url), 'utf8');
  assert.match(source, /path\.resolve/);
  assert.match(source, /startsWith/);
  assert.match(source, /Content-Type/);
});
```

- [ ] **Step 2: 執行測試並確認 RED**

Run: `npm test -- tests/app-contract.test.js`

Expected: FAIL，錯誤指出 `src/app.js` 或 `scripts/serve.mjs` 不存在。

- [ ] **Step 3: 實作應用程式啟動與同步**

`src/app.js` 先建立 UI 與載入持久化狀態，再以 `Promise.all([import('three'), import('three/addons/controls/OrbitControls.js')])` 載入 3D 相依。載入失敗時在 `[data-role="fatal-error"]` 顯示「無法載入 3D 函式庫，請檢查網路後重新整理」，內建衣櫥仍可閱讀。

建立 store subscription：

```js
const unsubscribe = store.subscribe((state) => {
  controls.render(state, BUILT_IN_GARMENTS);
  studio?.setMannequin(state.mannequin);
  studio?.syncGarments(state.outfits[state.mannequin]);
  schedulePersist(state);
});
```

Unsplash callback 從 password input 當下讀取 key，呼叫 `searchUnsplash`；key 只保留在頁面服務閉包，不進入狀態、URL、DOM 屬性或儲存空間。搜尋結果只進入 UI 記憶體；使用者套用搜尋結果時呼叫 `trackUnsplashDownload`。上傳 callback 先驗證及解碼，成功才替換 Object URL 並 dispatch。`beforeunload` 呼叫 `unsubscribe`、`controls.dispose()`、`studio.dispose()`、Object URL manager `clear()`。

- [ ] **Step 4: 建立零相依靜態伺服器**

`scripts/serve.mjs` 使用 `node:http`，預設只監聽 `127.0.0.1:4173`，支援 `PORT` 環境變數；URL decode 後以 `path.resolve(root, '.' + pathname)` 計算路徑，只有 `candidate === root` 或 `candidate.startsWith(root + path.sep)` 才允許存取，否則回傳 403。目錄請求回傳 `index.html`，設定 HTML、CSS、JS、SVG、JSON 的正確 MIME 與 `X-Content-Type-Options: nosniff`。

- [ ] **Step 5: 執行應用程式與完整測試**

Run: `npm test`

Expected: 所有測試 PASS。

Run: `npm run serve`

Expected: 輸出 `Mawari Atelier: http://127.0.0.1:4173` 且處理序保持執行，供瀏覽器里程碑驗證使用。

- [ ] **Step 6: 瀏覽器驗證 M1 與 M2**

在桌機 1440 × 1000 與手機 390 × 844 檢查：頁面載入無 console error、女性／男性模特切換、拖曳旋轉、滾輪或雙指縮放、四分類切換、內建單品替換、褲裙互斥、五個微調值、重設視角、穿搭重設、重新整理復原。

使用無效測試字串（不得使用使用者貼出的值）驗證 Unsplash 401 訊息；上傳專案內透明 SVG 的 Blob 副本與 `.txt` 檔，確認有效圖片成功、錯誤類型被拒絕。保存桌機與手機截圖到 `test-results/`，該目錄不得提交。

- [ ] **Step 7: 提交 Task 5**

```bash
git add src/app.js scripts/serve.mjs tests/app-contract.test.js package.json
git commit -m "feat: 串接完整試衣互動流程"
```

---

### Task 6: 必要文件、靜態部署與品質驗收

**Files:**
- Create: `README.md`
- Create: `docs/PLAN.md`
- Create: `docs/ART-DIRECTION.md`
- Create: `docs/TEST-PLAN.md`
- Create: `CONTRIBUTING.md`
- Create: `LICENSE`
- Create: `robots.txt`
- Create: `sitemap.xml`
- Create: `site.webmanifest`
- Create: `tests/docs-contract.test.js`
- Modify: `index.html`

**Interfaces:**
- Produces: 使用、測試、部署、視覺與貢獻流程的完整文件。
- Produces: 最終 SEO meta、Open Graph、結構化資料、robots 友善標記。

- [ ] **Step 1: 建立文件契約失敗測試**

建立 `tests/docs-contract.test.js`，逐一讀取必要文件並驗證標題與關鍵章節：

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const required = [
  ['README.md', ['遊戲介紹', '操作方式', '安裝與執行', '測試方式', '已知限制', '授權']],
  ['docs/PLAN.md', ['需求', '範圍', '里程碑', '風險', '驗收條件']],
  ['docs/ART-DIRECTION.md', ['色票', '字體策略', '元件規格', '動畫原則', '禁止事項']],
  ['docs/TEST-PLAN.md', ['功能測試', '手動測試', '行動裝置', '無障礙']],
  ['CONTRIBUTING.md', ['Commit', '敏感資訊']]
];

const publicFiles = ['robots.txt', 'sitemap.xml', 'site.webmanifest'];

for (const [path, headings] of required) {
  test(`${path} 包含必要章節`, async () => {
    const content = await readFile(new URL(`../${path}`, import.meta.url), 'utf8');
    headings.forEach((heading) => assert.match(content, new RegExp(heading)));
  });
}

for (const path of publicFiles) {
  test(`${path} 可供靜態網站部署`, async () => {
    const content = await readFile(new URL(`../${path}`, import.meta.url), 'utf8');
    assert.ok(content.trim().length > 0);
  });
}
```

- [ ] **Step 2: 執行測試並確認 RED**

Run: `npm test -- tests/docs-contract.test.js`

Expected: FAIL，第一個必要文件不存在。

- [ ] **Step 3: 撰寫必要文件**

`README.md` 明確說明：這是 3D 錨點圖層而非服裝 3D 重建、透明 PNG 效果最佳、Unsplash key 只在記憶體、Secret Key 不應放在前端、純靜態模式僅適合開發者示範且正式公開服務需要後端代理、套用照片會呼叫 `download_location`、`npm test`、`npm run serve`、Python 替代伺服器、GitHub Pages／任意靜態網站部署方式與第三方授權。

`docs/PLAN.md` 將設計規格濃縮為 M0–M4、工作分解、風險矩陣與可勾選驗收條件。`docs/ART-DIRECTION.md` 寫入六色 token、字體層級、三種視覺方向、採用理由、元件狀態、RWD 與禁止 AI 感做法。`docs/TEST-PLAN.md` 列出功能、桌機、手機、鍵盤、對比、reduced-motion、Unsplash 錯誤、上傳與資源清理檢查清單。

`CONTRIBUTING.md` 規定分支、繁體中文 Conventional Commit、RED／GREEN 證據、不得提交 `.env` 或憑證。`LICENSE` 使用完整 MIT License，年份 2026、著作權人 `Mawari Atelier contributors`。

`robots.txt` 允許一般搜尋引擎並指向 `https://andychung0214.github.io/mawari-atelier/sitemap.xml`；`sitemap.xml` 只列首頁；`site.webmanifest` 提供名稱、短名稱、`start_url: "./"`、`display: "standalone"` 與規格色票，不虛構尚未製作的 icon。

- [ ] **Step 4: 完成 SEO 與靜態網站 meta**

在 `index.html` 加入繁體中文 title、description、theme-color、Open Graph、`https://andychung0214.github.io/mawari-atelier/` canonical 與 `application/ld+json` 的 `WebApplication` 結構化資料；不虛構社群預覽圖片。加入 `robots` 為 `index,follow` 並連結 `site.webmanifest`。

- [ ] **Step 5: 執行文件與完整測試**

Run: `npm test`

Expected: 所有測試 PASS，0 FAIL。

Run: `git diff --check`

Expected: exit 0，沒有空白字元錯誤。

- [ ] **Step 6: 執行最終瀏覽器與靜態伺服器驗收**

啟動 `npm run serve`，以瀏覽器重新執行桌機與手機核心流程；記錄 console error 數、失敗網路請求、鍵盤導覽、焦點可見性與 reduced-motion。以 HTTP 請求確認 `/`、CSS、JS、SVG 均回傳 200 與正確 Content-Type，`/../package.json` 不得繞過根目錄限制。

- [ ] **Step 7: 敏感資訊與 Git 範圍掃描**

只掃描目前專案中可提交檔案的常見敏感模式，輸出相符檔名而非相符內容。確認 `git status --short` 不包含 `.env`、`test-results`、父目錄檔案或私人金鑰。

- [ ] **Step 8: 提交 Task 6**

```bash
git add README.md docs/PLAN.md docs/ART-DIRECTION.md docs/TEST-PLAN.md CONTRIBUTING.md LICENSE robots.txt sitemap.xml site.webmanifest tests/docs-contract.test.js index.html
git commit -m "docs: 完成專案文件與驗收規範"
```

---

### Task 7: 程式碼審查修正與 Git 交付

**Files:**
- Modify: 僅修改審查指出且以測試重現的檔案。

**Interfaces:**
- Consumes: 完整專案與所有驗收條件。
- Produces: 通過審查、測試與瀏覽器驗證的交付分支。

- [ ] **Step 1: 以 requesting-code-review 執行規格與程式碼審查**

審查設計規格、實作計畫、`git diff`、測試結果、瀏覽器 console 與畫面證據。依嚴重度列出阻斷、重要與建議項目；沒有可行動問題時明確記錄「無發現」。

- [ ] **Step 2: 對每個確認問題執行 TDD 修正**

每個行為問題先在相符的 `tests/*.test.js` 加入可失敗案例並執行確認 RED，再做最小修正、執行單檔測試與 `npm test`。純文件問題以文件契約測試或 `git diff --check` 驗證。

- [ ] **Step 3: 執行 verification-before-completion**

依序執行：

```bash
npm test
git diff --check
git status --short --branch
git log --oneline --decorate -8
```

再以瀏覽器完成一次桌機與手機核心流程。只有新鮮輸出顯示 0 FAIL、靜態資源無錯誤、console 無未處理錯誤時才可宣稱完成。

- [ ] **Step 4: 執行 finishing-a-development-branch**

依 skill 檢查基底分支與整合方式。因使用者要求直接推送，先將功能分支合併回 `main`（如 worktree 流程需要），重跑完整驗證，再準備推送。

- [ ] **Step 5: 顯示推送資訊並推送**

執行但不隱藏輸出：

```bash
git remote -v
git branch --show-current
git log -1 --oneline
```

向使用者顯示 remote、branch 與 commit 後，才能執行：

```bash
git push -u origin main
```

若遠端拒絕、需要登入或含有未知歷史，停止並回報實際錯誤；不得 force push、不得覆寫遠端歷史。
