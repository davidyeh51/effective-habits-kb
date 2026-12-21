# 書籍單元擴充 SOP（EXPANSION.md）

本知識庫採「以書為單位」的模組化架構，已於資料庫預留 **BK03–BK05**（對應 Obsidian `A0.4.4.2 高效習慣` 目錄內之現有電子書）：
- `BK03`：《高效能人士的8個活力法則》【美】瑪麗·安德森
- `BK04`：《10倍成長思維》丹．蘇利文
- `BK05`：《成功者的互利方程》丹．蘇利文

## 新增一本書（3 步驟）

1. **複製簡報樣板與製作 SVG**
   - 複製 `decks/bk01-daily-1pct.html` 為 `decks/bk03-energy-8-rules.html`，修改 `<body data-book-code="BK03">`。
   - 將原創向量圖解放入 `assets/svg/bk03-*.svg`，封面放入 `assets/img/bk03-cover.jpg`。
   - 依照麥肯錫金字塔原理撰寫 12–16 頁（每頁含完整結論句標題、版型標籤、來源註腳與三段式講者備忘稿）。

2. **重建全域搜尋索引**
   - 執行 `node scripts/build-index.mjs`（或把新投影片摘要加入 `data/search-index.json`）。

3. **於「管理者中心」註冊／啟用**
   - 使用管理者帳號（`davidyeh51@gmail.com`）登入首頁。
   - 前往 **管理者中心 → 書籍單元註冊與擴充管理**，點選 `BK03`「載入編輯」，將狀態改為「已上線」並填入 `decks/bk03-energy-8-rules.html` 後儲存即可立即上線！
