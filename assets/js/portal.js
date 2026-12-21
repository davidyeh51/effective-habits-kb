// =====================================================================
// 高效習慣知識庫 — 首頁門戶主控模組 (portal.js)
// 功能：Google 白名單登入閘門、全域關鍵字搜尋、可擴充書籍單元、
//       SVG 畫廊燈箱、168hr 習慣打卡、家庭共讀筆記、管理者中心
// =====================================================================
(function () {
  const state = {
    me: null,
    books: [],
    notes: [],
    bookmarks: [],
    habits: [],
    members: [],
    searchIndex: [],
    bookFilter: "all"
  };

  const SVG_GALLERY = [
    { code: "HUB", title: "雙引擎羅盤：內在穩態 × 外在突破 ＋ 擴充象限", src: "assets/svg/hub-compass.svg" },
    { code: "BK01-01", title: "全書架構圖：5 章 100 個微練習金字塔", src: "assets/svg/bk01-architecture.svg" },
    { code: "BK01-02", title: "感知力與 5 秒情緒主權飛輪循環", src: "assets/svg/bk01-perception-loop.svg" },
    { code: "BK01-03", title: "成熟人際關係「距離 × 態度」2×2 矩陣", src: "assets/svg/bk01-relationship-matrix.svg" },
    { code: "BK01-04", title: "80% 負荷原則（三台冷氣不跳閘模型）", src: "assets/svg/bk01-energy-80.svg" },
    { code: "BK01-05", title: "佛教「四諦」真相查明與行動四階梯", src: "assets/svg/bk01-four-truths-action.svg" },
    { code: "BK02-01", title: "四大部分 37 條人生法則飛輪架構", src: "assets/svg/bk02-architecture.svg" },
    { code: "BK02-02", title: "2008–2013 成長軸：20 人 → 1,400 人 → $40M", src: "assets/svg/bk02-growth-timeline.svg" },
    { code: "BK02-03", title: "數據覺醒：女性占比 <20% 與多元傾聽轉型", src: "assets/svg/bk02-listening-inclusion.svg" },
    { code: "BK02-04", title: "大規模峰會 vs. 馬里布百人家宴關係引擎", src: "assets/svg/bk02-dinner-engine.svg" },
    { code: "BK02-05", title: "重繪 p.11 階梯 × 四張決定性多米諾骨牌", src: "assets/svg/bk02-staircase-domino.svg" }
  ];

  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function highlight(text, q) {
    const safe = esc(text);
    const term = q.trim();
    if (!term) return safe;
    const re = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
    return safe.replace(re, "<mark>$1</mark>");
  }
  function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 3200);
  }

  // ---------- Load Local JSON Search Index ----------
  async function loadSearchIndex() {
    try {
      const res = await fetch("data/search-index.json", { cache: "no-store" });
      if (res.ok) state.searchIndex = await res.json();
    } catch (_) {
      state.searchIndex = [];
    }
  }

  // ---------- Auth Gate ----------
  function showLoginError(msg) {
    const el = $("loginError");
    if (!el) return;
    el.textContent = msg || "";
    el.hidden = !msg;
  }
  function setLoginLoading(on) {
    const el = $("loginLoading");
    if (el) el.hidden = !on;
  }
  function applyBootstrap(data) {
    state.me = data.me;
    state.books = data.books || [];
    state.notes = data.notes || [];
    state.bookmarks = data.bookmarks || [];
    state.habits = data.habits || [];
    state.members = data.members || [];

    $("loginGate").hidden = true;
    $("appShell").hidden = false;

    $("userLabel").textContent = state.me.label || state.me.email;
    const roleTag = $("userRoleTag");
    roleTag.textContent = state.me.role === "admin" ? "管理者" : "家庭成員";
    roleTag.classList.toggle("member", state.me.role !== "admin");

    const isAdmin = state.me.role === "admin";
    $("adminSection").hidden = !isAdmin;
    const navAdmin = $("navAdminLink");
    if (navAdmin) navAdmin.hidden = !isAdmin;

    renderAll();
  }

  function renderAll() {
    renderKPIs();
    renderBooks();
    renderSvgGallery();
    renderBookmarks();
    renderHabits();
    renderNotes();
    populateBookSelects();
    renderSearch();
    if (state.me?.role === "admin") {
      renderAdminMembers();
      renderAdminBooks();
    }
  }

  // ---------- KPIs ----------
  function renderKPIs() {
    const pub = state.books.filter((b) => b.status === "published").length;
    const resv = state.books.filter((b) => b.status === "reserved").length;
    const totalSlides = state.books.reduce((s, b) => s + (b.slide_count || 0), 0);
    $("kpiBooks").textContent = `${pub} + ${resv}`;
    $("kpiSlides").textContent = totalSlides;
    $("kpiSvgs").textContent = SVG_GALLERY.length;
    $("kpiNotes").textContent = state.notes.length + state.habits.length;
  }

  // ---------- Books Grid ----------
  function renderBooks() {
    const grid = $("booksGrid");
    if (!grid) return;
    const list = state.books.filter((b) => {
      if (state.bookFilter === "all") return true;
      return b.status === state.bookFilter;
    });
    if (!list.length) {
      grid.innerHTML = `<p style="color:#64748B">目前分類沒有書籍單元。</p>`;
      return;
    }
    grid.innerHTML = list.map((b) => {
      const isPub = b.status === "published" && b.deck_url;
      const statusLabel = b.status === "published" ? "已上線" : (b.status === "draft" ? "草稿" : "預留擴充");
      const tagsHtml = (b.tags || []).slice(0, 6).map((t) => `<span class="mini-tag">${esc(t)}</span>`).join("");
      return `
        <article class="book-card ${b.status === "reserved" ? "reserved" : ""}">
          <div class="book-card-head">
            ${b.cover_url ? `<img class="book-cover" src="${esc(b.cover_url)}" alt="${esc(b.title)} 封面" loading="lazy">` : ""}
            <div>
              <div class="book-meta-top">
                <span class="book-code">${esc(b.code)}</span>
                <span class="status-badge ${esc(b.status)}">${statusLabel}</span>
              </div>
              <h3 class="book-title">${esc(b.title)}</h3>
              <div class="book-author">${esc(b.author)}</div>
              <span class="book-cat">${esc(b.category)}</span>
            </div>
          </div>
          <div class="book-card-body">
            <p class="book-claim">${esc(b.core_claim)}</p>
            ${isPub ? `
              <div class="book-stats">
                <span>📑 ${b.slide_count} 頁簡報</span>
                <span>⏱ ${b.duration_min} 分鐘</span>
                <span>🎨 ${b.svg_count} 張 SVG</span>
              </div>
            ` : `<div class="book-stats" style="color:#64748B"><span>🧩 預留擴充框架・可從管理者中心一鍵啟用</span></div>`}
            <div class="book-tags">${tagsHtml}</div>
            <div class="book-card-foot">
              ${isPub
                ? `<a class="btn btn-navy btn-sm" href="${esc(b.deck_url)}">開啟 10 分鐘簡報 →</a>
                   <a class="btn btn-outline btn-sm" href="${esc(b.deck_url)}#slide=2">全書架構圖</a>`
                : `<button class="btn btn-outline btn-sm" type="button" disabled>待製作簡報</button>`}
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  // ---------- Global Keyword Search ----------
  function renderSearch() {
    const q = ($("globalSearchInput")?.value || "").trim();
    const scope = $("searchScope")?.value || "ALL";
    const meta = $("searchMeta");
    const box = $("searchResults");
    if (!box || !meta) return;

    // Combine static slide index + cloud notes
    const cloudEntries = state.notes.map((n) => ({
      book_code: n.book_code,
      book_title: (state.books.find((b) => b.code === n.book_code) || {}).title || n.book_code,
      slide_num: n.slide_num || 0,
      kind: "家庭筆記",
      title: n.title,
      text: `${n.category} ${n.author_label} ${n.content}`,
      url: n.slide_num && (state.books.find((b) => b.code === n.book_code) || {}).deck_url
        ? `${state.books.find((b) => b.code === n.book_code).deck_url}#slide=${n.slide_num}`
        : "#collab"
    }));

    const pool = [...state.searchIndex, ...cloudEntries];
    const filtered = pool.filter((item) => {
      if (scope === "NOTES") return item.kind === "家庭筆記";
      if (scope !== "ALL" && item.book_code !== scope) return false;
      if (!q) return false;
      const hay = `${item.book_code} ${item.book_title} ${item.kind} ${item.title} ${item.text}`.toLowerCase();
      return q.toLowerCase().split(/\s+/).every((kw) => hay.includes(kw));
    });

    if (!q) {
      meta.textContent = `目前索引共收錄 ${state.searchIndex.length} 筆簡報知識條目 ＋ ${state.notes.length} 筆家庭雲端筆記。輸入關鍵字立即跨書查找。`;
      box.innerHTML = "";
      return;
    }

    meta.textContent = `搜尋「${q}」共找到 ${filtered.length} 筆結果（點擊卡片直跳對應簡報頁碼）`;
    if (!filtered.length) {
      box.innerHTML = `<p style="color:#64748B;font-size:13px">找不到符合的內容，試試「80%」、「放手」、「布蘭森」、「家宴」、「多米諾」等關鍵字。</p>`;
      return;
    }

    box.innerHTML = filtered.slice(0, 60).map((item) => {
      const idx = item.text.toLowerCase().indexOf(q.toLowerCase().split(/\s+/)[0]);
      const start = Math.max(0, idx - 26);
      const snippet = item.text.slice(start, start + 110);
      const kClass = item.kind === "家庭筆記" ? "note" : (item.book_code === "BK01" ? "bk01" : "");
      return `
        <a class="sr-card" href="${esc(item.url)}">
          <div class="sr-top">
            <span>${esc(item.book_code)} ${item.slide_num ? `・P${String(item.slide_num).padStart(2, "0")}` : ""}</span>
            <span class="sr-kind ${kClass}">${esc(item.kind)}</span>
          </div>
          <div class="sr-title">${highlight(item.title, q.split(/\s+/)[0])}</div>
          <div class="sr-snippet">${highlight(snippet, q.split(/\s+/)[0])}</div>
        </a>
      `;
    }).join("");
  }

  // ---------- SVG Gallery ----------
  function renderSvgGallery() {
    const grid = $("svgGrid");
    if (!grid) return;
    grid.innerHTML = SVG_GALLERY.map((s) => `
      <div class="svg-card" data-src="${esc(s.src)}" data-cap="${esc(s.code + "｜" + s.title)}">
        <div class="svg-thumb"><img src="${esc(s.src)}" alt="${esc(s.title)}" loading="lazy"></div>
        <div class="svg-cap">
          <div class="svg-cap-code">${esc(s.code)}</div>
          <div class="svg-cap-title">${esc(s.title)}</div>
        </div>
      </div>
    `).join("");

    grid.querySelectorAll(".svg-card").forEach((card) => {
      card.addEventListener("click", () => openLightbox(card.dataset.src, card.dataset.cap));
    });
  }

  function openLightbox(src, cap) {
    $("lightboxImg").src = src;
    $("lightboxCap").textContent = cap || "";
    $("lightbox").hidden = false;
  }

  // ---------- Bookmarks ----------
  function renderBookmarks() {
    const box = $("bookmarksList");
    if (!box) return;
    if (!state.bookmarks.length) {
      box.innerHTML = `<span style="font-size:12.5px;color:#64748B">尚無書籤。開啟任一本簡報時點選「☆ 書籤」即可收藏重點頁碼。</span>`;
      return;
    }
    box.innerHTML = state.bookmarks.map((bm) => {
      const book = state.books.find((b) => b.code === bm.book_code);
      const url = book?.deck_url ? `${book.deck_url}#slide=${bm.slide_num}` : "#books";
      return `<a class="bm-chip" href="${esc(url)}">★ ${esc(bm.book_code)} P${String(bm.slide_num).padStart(2, "0")}｜${esc(bm.label || "重點頁")}</a>`;
    }).join("");
  }

  // ---------- 168-hr Habits Tracker ----------
  function renderHabits() {
    const box = $("habitsList");
    if (!box) return;
    const today = todayStr();
    if (!state.habits.length) {
      box.innerHTML = `<p style="font-size:12.5px;color:#64748B">尚未建立習慣項目，新增第一個微習慣吧！</p>`;
      return;
    }
    box.innerHTML = state.habits.map((h) => {
      const dates = Array.isArray(h.checked_dates) ? h.checked_dates : [];
      const doneToday = dates.includes(today);
      const canDel = state.me?.role === "admin" || h.email === state.me?.email;
      return `
        <div class="habit-item ${doneToday ? "done" : ""}">
          <button class="habit-check" type="button" data-toggle-habit="${esc(h.id)}" title="${doneToday ? "取消今日打卡" : "標記今日完成"}">
            ${doneToday ? "✓" : ""}
          </button>
          <div class="habit-info">
            <div class="habit-title">${esc(h.habit_title)}</div>
            <div class="habit-meta">${esc(h.book_code)} ・ ${esc(h.frequency)} ・ 累計 ${dates.length} 次 ・ ${esc(h.author_label || h.email)}</div>
          </div>
          ${canDel ? `<button class="btn-danger-sm" type="button" data-del-habit="${esc(h.id)}">刪除</button>` : ""}
        </div>
      `;
    }).join("");

    box.querySelectorAll("[data-toggle-habit]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          const updated = await window.HHKB_AUTH.rpc("hhkb_toggle_habit_date", {
            p_id: btn.dataset.toggleHabit,
            p_date: todayStr()
          });
          state.habits = state.habits.map((x) => (x.id === updated.id ? updated : x));
          renderHabits();
          toast("已更新今日習慣打卡狀態");
        } catch (e) {
          toast("打卡失敗：" + e.message);
        }
      });
    });

    box.querySelectorAll("[data-del-habit]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定要刪除此習慣項目？")) return;
        try {
          await window.HHKB_AUTH.rpc("hhkb_delete_habit", { p_id: btn.dataset.delHabit });
          state.habits = state.habits.filter((x) => x.id !== btn.dataset.delHabit);
          renderHabits();
          renderKPIs();
          toast("已刪除習慣項目");
        } catch (e) {
          toast("刪除失敗：" + e.message);
        }
      });
    });
  }

  // ---------- Family Notes ----------
  function renderNotes() {
    const box = $("notesList");
    if (!box) return;
    if (!state.notes.length) {
      box.innerHTML = `<p style="font-size:12.5px;color:#64748B">還沒有家庭共讀筆記，讀完簡報後歡迎寫下第一則行動承諾！</p>`;
      return;
    }
    box.innerHTML = state.notes.map((n) => {
      const canDel = state.me?.role === "admin" || n.email === state.me?.email;
      const dt = (n.created_at || "").slice(0, 10);
      return `
        <div class="note-item">
          <div class="note-head">
            <span><span class="note-cat">${esc(n.category)}</span> ${esc(n.book_code)}${n.slide_num ? ` P${String(n.slide_num).padStart(2, "0")}` : ""} ・ ${esc(n.author_label || n.email)} ・ ${esc(dt)}</span>
            ${canDel ? `<button class="btn-danger-sm" type="button" data-del-note="${esc(n.id)}">刪除</button>` : ""}
          </div>
          <div class="note-title">${esc(n.title)}</div>
          <div class="note-content">${esc(n.content)}</div>
        </div>
      `;
    }).join("");

    box.querySelectorAll("[data-del-note]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("確定刪除這則筆記？")) return;
        try {
          await window.HHKB_AUTH.rpc("hhkb_delete_note", { p_id: btn.dataset.delNote });
          state.notes = state.notes.filter((x) => x.id !== btn.dataset.delNote);
          renderNotes();
          renderKPIs();
          renderSearch();
          toast("已刪除筆記");
        } catch (e) {
          toast("刪除失敗：" + e.message);
        }
      });
    });
  }

  function populateBookSelects() {
    const opts = state.books.map((b) => `<option value="${esc(b.code)}">${esc(b.code)}｜${esc(b.title)}</option>`).join("");
    ["habitBook", "noteBook"].forEach((id) => {
      const el = $(id);
      if (el) el.innerHTML = opts;
    });
    const scope = $("searchScope");
    if (scope) {
      const cur = scope.value || "ALL";
      scope.innerHTML = `<option value="ALL">全部內容（含筆記）</option>` +
        state.books.filter((b) => b.status === "published").map((b) => `<option value="${esc(b.code)}">${esc(b.code)}｜${esc(b.title)}</option>`).join("") +
        `<option value="NOTES">僅家庭雲端筆記</option>`;
      scope.value = cur;
    }
  }

  // ---------- Admin Console ----------
  function renderAdminMembers() {
    const tbody = $("membersTbody");
    if (!tbody) return;
    tbody.innerHTML = state.members.map((m) => `
      <tr>
        <td><strong>${esc(m.email)}</strong></td>
        <td>${esc(m.label)}</td>
        <td>${m.role === "admin" ? "管理者" : "家庭成員"}</td>
        <td>${m.active ? "啟用中" : "已停用"}</td>
        <td>${m.last_login_at ? esc(m.last_login_at.slice(0, 16).replace("T", " ")) : "尚未登入"}</td>
        <td>
          ${m.email === window.HHKB_CONFIG.ADMIN_EMAIL
            ? `<span style="font-size:11px;color:#64748B">主管理者鎖定</span>`
            : `<button class="btn btn-outline btn-sm" type="button" data-toggle-member="${esc(m.email)}" data-active="${m.active}">${m.active ? "停用" : "啟用"}</button>`}
        </td>
      </tr>
    `).join("");

    tbody.querySelectorAll("[data-toggle-member]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const email = btn.dataset.toggleMember;
        const m = state.members.find((x) => x.email === email);
        if (!m) return;
        try {
          const row = await window.HHKB_AUTH.rpc("hhkb_admin_upsert_member", {
            p_email: m.email, p_label: m.label, p_role: m.role, p_active: !m.active
          });
          state.members = state.members.map((x) => (x.email === row.email ? row : x));
          renderAdminMembers();
          toast(`已${row.active ? "啟用" : "停用"} ${row.email}`);
        } catch (e) {
          toast("更新失敗：" + e.message);
        }
      });
    });
  }

  function renderAdminBooks() {
    const tbody = $("adminBooksTbody");
    if (!tbody) return;
    tbody.innerHTML = state.books.map((b) => `
      <tr>
        <td><strong>${esc(b.code)}</strong></td>
        <td>${esc(b.title)}</td>
        <td>${esc(b.status)}</td>
        <td>${b.slide_count} 頁</td>
        <td>
          <button class="btn btn-outline btn-sm" type="button" data-edit-book="${esc(b.code)}">載入編輯</button>
        </td>
      </tr>
    `).join("");

    tbody.querySelectorAll("[data-edit-book]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const b = state.books.find((x) => x.code === btn.dataset.editBook);
        if (!b) return;
        $("abCode").value = b.code;
        $("abSeq").value = b.seq;
        $("abTitle").value = b.title;
        $("abSubtitle").value = b.subtitle || "";
        $("abAuthor").value = b.author || "";
        $("abCategory").value = b.category || "";
        $("abClaim").value = b.core_claim || "";
        $("abStatus").value = b.status;
        $("abUrl").value = b.deck_url || "";
        $("abSlides").value = b.slide_count || 0;
        $("abSvgs").value = b.svg_count || 0;
        $("abTags").value = (b.tags || []).join(",");
        toast(`已載入 ${b.code}，修改後按儲存即可更新`);
      });
    });
  }

  // ---------- Event Bindings ----------
  function bindEvents() {
    $("signOutBtn")?.addEventListener("click", async () => {
      await window.HHKB_AUTH.signOut();
      window.location.reload();
    });

    $("globalSearchInput")?.addEventListener("input", renderSearch);
    $("searchScope")?.addEventListener("change", renderSearch);
    document.querySelectorAll("[data-hot-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("globalSearchInput").value = btn.dataset.hotTag;
        renderSearch();
      });
    });

    document.querySelectorAll("[data-book-filter]").forEach((pill) => {
      pill.addEventListener("click", () => {
        document.querySelectorAll("[data-book-filter]").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        state.bookFilter = pill.dataset.bookFilter;
        renderBooks();
      });
    });

    // Framework SVG click zoom
    $("hubCompassBox")?.addEventListener("click", () => {
      openLightbox("assets/svg/hub-compass.svg", "高效習慣知識庫｜雙引擎羅盤與預留擴充象限");
    });

    // Lightbox close
    $("lightbox")?.addEventListener("click", (e) => {
      if (e.target === $("lightbox") || e.target.classList.contains("lightbox-close")) {
        $("lightbox").hidden = true;
      }
    });

    // Add Habit
    $("addHabitForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = $("habitTitle").value.trim();
      if (!title) return;
      try {
        const row = await window.HHKB_AUTH.rpc("hhkb_add_habit", {
          p_book_code: $("habitBook").value,
          p_habit_title: title,
          p_frequency: $("habitFreq").value
        });
        state.habits.push(row);
        $("habitTitle").value = "";
        renderHabits();
        renderKPIs();
        toast("已新增家庭微習慣");
      } catch (err) {
        toast("新增失敗：" + err.message);
      }
    });

    // Add Note
    $("addNoteForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = $("noteTitle").value.trim();
      const content = $("noteContent").value.trim();
      if (!title || !content) return;
      try {
        const row = await window.HHKB_AUTH.rpc("hhkb_add_note", {
          p_book_code: $("noteBook").value,
          p_slide_num: parseInt($("noteSlide").value || "0", 10),
          p_category: $("noteCategory").value,
          p_title: title,
          p_content: content
        });
        state.notes.unshift(row);
        $("noteTitle").value = "";
        $("noteContent").value = "";
        $("noteSlide").value = "";
        renderNotes();
        renderKPIs();
        renderSearch();
        toast("已發布家庭共讀筆記");
      } catch (err) {
        toast("發布失敗：" + err.message);
      }
    });

    // Admin Add Member
    $("adminMemberForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const row = await window.HHKB_AUTH.rpc("hhkb_admin_upsert_member", {
          p_email: $("amEmail").value,
          p_label: $("amLabel").value,
          p_role: $("amRole").value,
          p_active: true
        });
        const idx = state.members.findIndex((x) => x.email === row.email);
        if (idx >= 0) state.members[idx] = row;
        else state.members.push(row);
        $("amEmail").value = "";
        $("amLabel").value = "";
        renderAdminMembers();
        toast(`已更新白名單成員：${row.email}`);
      } catch (err) {
        toast("儲存失敗：" + err.message);
      }
    });

    // Admin Upsert Book
    $("adminBookForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const tags = ($("abTags").value || "").split(",").map((s) => s.trim()).filter(Boolean);
        const row = await window.HHKB_AUTH.rpc("hhkb_admin_upsert_book", {
          p_code: $("abCode").value,
          p_seq: parseInt($("abSeq").value || "10", 10),
          p_title: $("abTitle").value,
          p_subtitle: $("abSubtitle").value,
          p_author: $("abAuthor").value,
          p_category: $("abCategory").value,
          p_core_claim: $("abClaim").value,
          p_status: $("abStatus").value,
          p_deck_url: $("abUrl").value,
          p_slide_count: parseInt($("abSlides").value || "0", 10),
          p_duration_min: 10,
          p_svg_count: parseInt($("abSvgs").value || "0", 10),
          p_tags: tags
        });
        const idx = state.books.findIndex((x) => x.code === row.code);
        if (idx >= 0) state.books[idx] = row;
        else state.books.push(row);
        state.books.sort((a, b) => (a.sort_order || 99) - (b.sort_order || 99));
        renderAll();
        toast(`已儲存書籍單元：${row.code}`);
      } catch (err) {
        toast("儲存失敗：" + err.message);
      }
    });
  }

  // ---------- Boot ----------
  document.addEventListener("DOMContentLoaded", async () => {
    bindEvents();
    await loadSearchIndex();
    window.HHKB_AUTH.bootstrap({
      onSuccess: (data) => applyBootstrap(data),
      onUnauthed: () => {
        $("loginGate").hidden = false;
        $("appShell").hidden = true;
        window.HHKB_AUTH.initGoogleButton(
          $("gis-btn-wrap"),
          $("oauthFallbackBtn"),
          {
            onSuccess: (data) => applyBootstrap(data),
            onLoading: setLoginLoading,
            onError: showLoginError
          }
        );
      },
      onError: showLoginError
    });
  });
})();
