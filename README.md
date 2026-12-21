# 高效習慣知識庫 (`effective-habits-kb`)

> 對象：自己與家庭團隊成員 ｜ 架構：麥肯錫金字塔 10 分鐘完整簡報 × 11 張原創重繪 SVG × 全域關鍵字檢索 × Google 帳號登入白名單 × Supabase RLS × GitHub Pages

## 🌐 線上網址
- 首頁知識庫門戶：https://davidyeh51.github.io/effective-habits-kb/
- BK01《每天更新1%的自己》10 分鐘簡報：https://davidyeh51.github.io/effective-habits-kb/decks/bk01-daily-1pct.html
- BK02《不做小計劃：成就大事的37條人生法則》10 分鐘簡報：https://davidyeh51.github.io/effective-habits-kb/decks/bk02-make-no-small-plans.html

## ✨ 核心功能
1. **可擴充多書單元架構**（Supabase `hhkb_books` + `data/books.json`）：
   - **BK01（已上線）**：《每天更新1%的自己》【日】名取芳彥（14 頁・10 分鐘・5 張 SVG・100 個微練習）
   - **BK02（已上線）**：《不做小計劃：成就大事的37條人生法則》比斯諾等 4 人（14 頁・10 分鐘・5 張 SVG・完整 37 條法則速查表）
   - **BK03–BK05（預留擴充）**：《高效能人士的8個活力法則》《10倍成長思維》《成功者的互利方程》（原典已在 Obsidian `A0.4.4.2 高效習慣` 目錄）
2. **全域關鍵字即時搜尋**：跨投影片結論句、內文、講者備忘稿、術語詞典、37 條法則與家庭雲端筆記，點擊直跳對應頁碼。
3. **家庭 168 hrs 習慣打卡與共讀筆記**：雲端同步至 Supabase PostgreSQL，並提供個人重點頁書籤。
4. **Google 帳號登入與管理者中心**：
   - 支援 Google Identity Services（ID Token + SHA-256 Nonce）與 Supabase OAuth Fallback。
   - 主管理者：**`davidyeh51@gmail.com`**（可新增／停用家庭成員白名單，及動態註冊 BK06+ 書籍單元）。
   - 前端僅含公開 `SUPABASE_URL`、`SUPABASE_ANON_KEY` 與 `GOOGLE_CLIENT_ID`，絕不包含 `service_role key` 或私鑰。

## 📂 目錄結構
```
├── index.html                        # 首頁門戶（登入閘門、全域搜尋、架構羅盤、書籍、SVG畫廊、習慣打卡與筆記、管理者中心）
├── decks/bk01-daily-1pct.html        # BK01 14 頁 10 分鐘麥肯錫簡報
├── decks/bk02-make-no-small-plans.html # BK02 14 頁 10 分鐘麥肯錫簡報
├── assets/css/                       # portal.css / deck.css
├── assets/js/                        # config.js / auth.js / portal.js / deck.js
├── assets/img/                       # 原書封面
├── assets/svg/                       # 11 張原創重繪向量 SVG 圖解
├── data/                             # books.json / search-index.json
├── docs/EXPANSION.md                 # 新增書籍單元擴充 SOP
└── supabase/schema.sql               # Supabase RLS 與 RPC 備份
```
