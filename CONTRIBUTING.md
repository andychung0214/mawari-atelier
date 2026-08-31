# 參與 Mawari Atelier

感謝協助改善迴身衣研所。提交變更前請先閱讀 `docs/PLAN.md`、`docs/ART-DIRECTION.md` 與 `docs/TEST-PLAN.md`。

## 開發流程

1. 從最新預設分支建立 `feature/xxx`、`fix/xxx` 或 `chore/xxx` 分支。
2. 執行 `npm install` 與 `npm test`，確認基線正常。
3. 功能與錯誤修正先加入行為測試，再進行最小實作與重構。
4. 介面變更需在桌機、平板與手機尺寸實際檢查。
5. 執行 `npm test`、`git diff --check` 與敏感資料掃描後再提交。

## 程式碼規範

- 僅使用 HTML、CSS、Vanilla JavaScript、Three.js 與原生 ES Modules。
- 不加入 React、Angular、Vue、TypeScript、後端服務或大型遊戲引擎。
- Three.js 相依程式碼放在 `src/scene/`；狀態與服務邏輯保持可由 Node.js 測試。
- 命名使用具語意英文；繁體中文文件與介面遵循專案名詞規範。
- 無障礙語意、鍵盤操作與 reduced motion 是功能需求，不是選配。

## 安全規則

- 不得讀取、複製、記錄、提交或推送 `.env`、Access Key、Secret Key、token 或私人金鑰。
- 測試只能使用明顯無效的假值，且不得仿照真實憑證格式。
- 本機圖片不得送至外部服務，也不得寫入 localStorage。
- 發現疑似憑證時停止提交、撤銷該值並以安全通道通知維護者。

## Commit 與 Pull Request

Commit 遵循 Conventional Commits，描述使用繁體中文，例如：

```text
feat: 新增帽子錨點微調
fix: 修正 SVG 紋理固有尺寸
docs: 補充行動裝置測試步驟
```

Pull Request 應說明目的、視覺或行為差異、測試證據、已知限制與安全影響；介面變更請附桌機及手機畫面。
