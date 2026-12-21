// =====================================================================
// 高效習慣知識庫 — 16:9 McKinsey 簡報播放器引擎 (deck.js)
// 快捷鍵：←/→ 換頁 ｜ N 講稿 ｜ G 總覽 ｜ / 搜尋 ｜ F 全螢幕 ｜ Esc 關閉
// =====================================================================
(function () {
  const slides = Array.from(document.querySelectorAll(".slide"));
  if (!slides.length) return;

  const bookCode = document.body.dataset.bookCode || "BK01";
  const total = slides.length;
  let current = 0;

  // Read initial hash #slide=N
  const m = (window.location.hash || "").match(/slide=(\d+)/);
  if (m) {
    const idx = parseInt(m[1], 10) - 1;
    if (idx >= 0 && idx < total) current = idx;
  }

  // UI refs
  const progressFill = document.getElementById("progressFill");
  const slideCounter = document.getElementById("slideCounter");
  const pacingHint = document.getElementById("pacingHint");
  const prevBtn = document.getElementById("prevBtn");
  const nextBtn = document.getElementById("nextBtn");
  const notesDrawer = document.getElementById("notesDrawer");
  const notesBody = document.getElementById("notesBody");
  const notesBtn = document.getElementById("notesBtn");
  const notesClose = document.getElementById("notesClose");
  const overviewModal = document.getElementById("overviewModal");
  const thumbGrid = document.getElementById("thumbGrid");
  const searchModal = document.getElementById("searchModal");
  const deckSearchInput = document.getElementById("deckSearchInput");
  const deckSearchResults = document.getElementById("deckSearchResults");
  const bookmarkBtn = document.getElementById("bookmarkBtn");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const timerDisplay = document.getElementById("timerDisplay");
  const timerBox = document.getElementById("timerBox");
  const timerToggle = document.getElementById("timerToggle");
  const timerReset = document.getElementById("timerReset");

  // Bookmarks state (loaded if logged in)
  let bookmarkedSet = new Set();
  let sbReady = false;

  async function initBookmarks() {
    if (!window.HHKB_AUTH) return;
    try {
      const { data: { session } } = await window.HHKB_AUTH.sb.auth.getSession();
      if (!session) return;
      const data = await window.HHKB_AUTH.rpc("hhkb_bootstrap");
      sbReady = true;
      (data.bookmarks || []).forEach((bm) => {
        if (bm.book_code === bookCode) bookmarkedSet.add(bm.slide_num);
      });
      updateBookmarkBtn();
    } catch (_) {
      // 未登入或尚未加入白名單時仍可本機閱讀簡報（僅停用雲端書籤寫入）
    }
  }

  function updateBookmarkBtn() {
    if (!bookmarkBtn) return;
    const isBm = bookmarkedSet.has(current + 1);
    bookmarkBtn.textContent = isBm ? "★ 已書籤" : "☆ 書籤";
    bookmarkBtn.classList.toggle("active", isBm);
  }

  function getSlideTitle(slide) {
    const h = slide.querySelector(".action-title, h1");
    return h ? h.textContent.trim() : `第 ${slides.indexOf(slide) + 1} 頁`;
  }

  function render() {
    slides.forEach((s, i) => s.classList.toggle("active", i === current));
    const num = current + 1;
    if (progressFill) progressFill.style.width = ((num / total) * 100).toFixed(2) + "%";
    if (slideCounter) slideCounter.textContent = `${num} / ${total}`;
    if (pacingHint) {
      const perSlide = Math.round(600 / total);
      const targetSec = num * perSlide;
      const mm = String(Math.floor(targetSec / 60)).padStart(2, "0");
      const ss = String(targetSec % 60).padStart(2, "0");
      pacingHint.textContent = `建議進度 ${mm}:${ss} / 10:00（每頁約 ${perSlide} 秒）`;
    }
    if (prevBtn) prevBtn.disabled = current === 0;
    if (nextBtn) nextBtn.disabled = current === total - 1;

    // Speaker notes
    if (notesBody) {
      const nEl = slides[current].querySelector(".speaker-notes");
      notesBody.innerHTML = nEl ? nEl.innerHTML : "<p>（本頁無講者備忘稿）</p>";
    }

    // Update URL hash quietly
    history.replaceState(null, "", `#slide=${num}`);
    updateBookmarkBtn();
  }

  function goTo(idx) {
    if (idx < 0 || idx >= total) return;
    current = idx;
    render();
  }

  if (prevBtn) prevBtn.addEventListener("click", () => goTo(current - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => goTo(current + 1));

  // Speaker Notes Toggle
  function toggleNotes() {
    if (!notesDrawer) return;
    const willOpen = notesDrawer.hidden;
    notesDrawer.hidden = !willOpen;
    if (notesBtn) notesBtn.classList.toggle("active", willOpen);
  }
  if (notesBtn) notesBtn.addEventListener("click", toggleNotes);
  if (notesClose) notesClose.addEventListener("click", () => {
    notesDrawer.hidden = true;
    if (notesBtn) notesBtn.classList.remove("active");
  });

  // Overview Grid
  function openOverview() {
    if (!overviewModal || !thumbGrid) return;
    thumbGrid.innerHTML = slides.map((s, i) => `
      <button type="button" class="thumb-card ${i === current ? "current" : ""}" data-idx="${i}">
        <div class="thumb-num">P${String(i + 1).padStart(2, "0")}</div>
        <div class="thumb-title">${escapeHtml(getSlideTitle(s))}</div>
      </button>
    `).join("");
    thumbGrid.querySelectorAll(".thumb-card").forEach((b) => {
      b.addEventListener("click", () => {
        goTo(parseInt(b.dataset.idx, 10));
        overviewModal.hidden = true;
      });
    });
    overviewModal.hidden = false;
  }
  const overviewBtn = document.getElementById("overviewBtn");
  if (overviewBtn) overviewBtn.addEventListener("click", openOverview);

  // Deck Search
  function openSearch() {
    if (!searchModal) return;
    searchModal.hidden = false;
    if (deckSearchInput) {
      deckSearchInput.value = "";
      renderSearch("");
      setTimeout(() => deckSearchInput.focus(), 50);
    }
  }
  function renderSearch(q) {
    if (!deckSearchResults) return;
    const term = q.trim().toLowerCase();
    const hits = [];
    slides.forEach((s, i) => {
      const text = s.textContent.replace(/\s+/g, " ").trim();
      if (!term || text.toLowerCase().includes(term)) {
        const idx = term ? text.toLowerCase().indexOf(term) : 0;
        const start = Math.max(0, idx - 32);
        const snippet = text.slice(start, start + 110);
        hits.push({ i, title: getSlideTitle(s), snippet });
      }
    });
    if (!hits.length) {
      deckSearchResults.innerHTML = `<p style="color:#64748B">找不到符合「${escapeHtml(q)}」的投影片。</p>`;
      return;
    }
    deckSearchResults.innerHTML = hits.map((h) => `
      <div class="d-sr-item" data-idx="${h.i}">
        <div style="font-size:11px;font-weight:800;color:#1E3A8A">P${String(h.i + 1).padStart(2, "0")}｜${escapeHtml(h.title)}</div>
        <div style="font-size:12px;color:#475569;margin-top:3px">${highlight(h.snippet, q)}</div>
      </div>
    `).join("");
    deckSearchResults.querySelectorAll(".d-sr-item").forEach((el) => {
      el.addEventListener("click", () => {
        goTo(parseInt(el.dataset.idx, 10));
        searchModal.hidden = true;
      });
    });
  }
  const searchBtn = document.getElementById("searchBtn");
  if (searchBtn) searchBtn.addEventListener("click", openSearch);
  if (deckSearchInput) deckSearchInput.addEventListener("input", (e) => renderSearch(e.target.value));

  // Modal close buttons
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.closeModal);
      if (target) target.hidden = true;
    });
  });

  // Fullscreen & Print
  const fsBtn = document.getElementById("fsBtn");
  if (fsBtn) fsBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });
  const printBtn = document.getElementById("printBtn");
  if (printBtn) printBtn.addEventListener("click", () => window.print());

  // Bookmark button
  if (bookmarkBtn) {
    bookmarkBtn.addEventListener("click", async () => {
      if (!sbReady) {
        alert("請先從首頁使用 Google 帳號登入，即可將投影片同步至個人雲端書籤。");
        return;
      }
      const num = current + 1;
      try {
        const res = await window.HHKB_AUTH.rpc("hhkb_toggle_bookmark", {
          p_book_code: bookCode,
          p_slide_num: num,
          p_label: getSlideTitle(slides[current]).slice(0, 60)
        });
        if (res.bookmarked) bookmarkedSet.add(num);
        else bookmarkedSet.delete(num);
        updateBookmarkBtn();
      } catch (e) {
        alert("書籤更新失敗：" + e.message);
      }
    });
  }

  // SVG Lightbox Zoom
  document.querySelectorAll(".svg-frame img").forEach((img) => {
    img.addEventListener("click", () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = img.src;
      lightbox.hidden = false;
    });
  });
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.classList.contains("lightbox-close")) {
        lightbox.hidden = true;
      }
    });
  }

  // 10:00 Countdown Timer
  let remaining = 600;
  let timerId = null;
  function updateTimerUI() {
    if (!timerDisplay) return;
    const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
    const ss = String(remaining % 60).padStart(2, "0");
    timerDisplay.textContent = `${mm}:${ss}`;
    if (timerBox) timerBox.classList.toggle("warn", remaining <= 60);
  }
  if (timerToggle) {
    timerToggle.addEventListener("click", () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        timerToggle.textContent = "開始";
      } else {
        timerToggle.textContent = "暫停";
        timerId = setInterval(() => {
          if (remaining > 0) remaining--;
          else { clearInterval(timerId); timerId = null; timerToggle.textContent = "時間到"; }
          updateTimerUI();
        }, 1000);
      }
    });
  }
  if (timerReset) {
    timerReset.addEventListener("click", () => {
      if (timerId) { clearInterval(timerId); timerId = null; }
      remaining = 600;
      if (timerToggle) timerToggle.textContent = "開始";
      updateTimerUI();
    });
  }

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    const tag = (e.target.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select";
    if (e.key === "Escape") {
      if (lightbox && !lightbox.hidden) lightbox.hidden = true;
      else if (overviewModal && !overviewModal.hidden) overviewModal.hidden = true;
      else if (searchModal && !searchModal.hidden) searchModal.hidden = true;
      else if (notesDrawer && !notesDrawer.hidden) { notesDrawer.hidden = true; notesBtn?.classList.remove("active"); }
      return;
    }
    if (typing) return;
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") { e.preventDefault(); goTo(current + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); goTo(current - 1); }
    else if (e.key === "Home") goTo(0);
    else if (e.key === "End") goTo(total - 1);
    else if (e.key === "n" || e.key === "N") toggleNotes();
    else if (e.key === "g" || e.key === "G") openOverview();
    else if (e.key === "/") { e.preventDefault(); openSearch(); }
    else if (e.key === "f" || e.key === "F") fsBtn?.click();
  });

  // Touch swipe
  let tx = 0;
  const stage = document.querySelector(".deck-stage");
  if (stage) {
    stage.addEventListener("touchstart", (e) => { tx = e.changedTouches[0].screenX; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      const dx = e.changedTouches[0].screenX - tx;
      if (Math.abs(dx) > 55) {
        if (dx < 0) goTo(current + 1);
        else goTo(current - 1);
      }
    }, { passive: true });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function highlight(text, q) {
    const safe = escapeHtml(text);
    const term = q.trim();
    if (!term) return safe;
    const re = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
    return safe.replace(re, "<mark>$1</mark>");
  }

  render();
  updateTimerUI();
  initBookmarks();
})();
