// =====================================================================
// 高效習慣知識庫 — Google 登入與 Supabase 白名單驗證模組
// 支援 Google Identity Services (ID Token + SHA-256 Nonce) 與 OAuth Fallback
// =====================================================================
(function () {
  const cfg = window.HHKB_CONFIG;
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storageKey: cfg.STORAGE_KEY
    }
  });

  window.HHKB_SB = sb;
  let currentNonce = "";

  async function generateNoncePair() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const raw = btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
    const hashed = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0")).join("");
    return { raw, hashed };
  }

  function formatAuthError(msg) {
    if (!msg) return "";
    if (msg.includes("not_whitelisted")) {
      return msg.replace(/^.*not_whitelisted:\s*/, "");
    }
    if (msg.includes("not_authenticated")) {
      return msg.replace(/^.*not_authenticated:\s*/, "");
    }
    return msg;
  }

  window.HHKB_AUTH = {
    sb,
    formatAuthError,

    async bootstrap({ onSuccess, onUnauthed, onError }) {
      try {
        const { data: { session } } = await sb.auth.getSession();
        if (!session) {
          onUnauthed();
          return;
        }
        const { data, error } = await sb.rpc("hhkb_bootstrap");
        if (error) {
          await sb.auth.signOut().catch(() => {});
          if (onError) onError(formatAuthError(error.message));
          onUnauthed();
          return;
        }
        onSuccess(data);
      } catch (e) {
        if (onError) onError("系統連線錯誤：" + (e.message || e));
        onUnauthed();
      }
    },

    async initGoogleButton(containerEl, fallbackBtnEl, { onSuccess, onLoading, onError }, attempt = 0) {
      if (fallbackBtnEl && !fallbackBtnEl.dataset.bound) {
        fallbackBtnEl.dataset.bound = "1";
        fallbackBtnEl.addEventListener("click", async () => {
          onError && onError("");
          onLoading && onLoading(true);
          const redirectTo = window.location.origin + window.location.pathname;
          const { error } = await sb.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo,
              queryParams: { prompt: "select_account" }
            }
          });
          if (error) {
            onLoading && onLoading(false);
            onError && onError("Google 登入啟動失敗：" + error.message);
          }
        });
      }

      if (!window.google?.accounts?.id) {
        if (attempt < 25) {
          return setTimeout(() => this.initGoogleButton(containerEl, fallbackBtnEl, { onSuccess, onLoading, onError }, attempt + 1), 200);
        }
        if (fallbackBtnEl) fallbackBtnEl.hidden = false;
        return;
      }

      try {
        const pair = await generateNoncePair();
        currentNonce = pair.raw;
        window.google.accounts.id.initialize({
          client_id: cfg.GOOGLE_CLIENT_ID,
          nonce: pair.hashed,
          use_fedcm_for_prompt: false,
          callback: async (resp) => {
            if (!resp?.credential) {
              onError && onError("未取得 Google 登入憑證，請再試一次。");
              return;
            }
            onError && onError("");
            onLoading && onLoading(true);
            const { error } = await sb.auth.signInWithIdToken({
              provider: "google",
              token: resp.credential,
              nonce: currentNonce
            });
            if (error) {
              onLoading && onLoading(false);
              onError && onError("Google 登入驗證失敗：" + error.message);
              return;
            }
            const res = await sb.rpc("hhkb_bootstrap");
            onLoading && onLoading(false);
            if (res.error) {
              await sb.auth.signOut().catch(() => {});
              onError && onError(formatAuthError(res.error.message));
              return;
            }
            onSuccess && onSuccess(res.data);
          }
        });

        if (containerEl) {
          containerEl.innerHTML = "";
          window.google.accounts.id.renderButton(containerEl, {
            type: "standard",
            theme: "filled_blue",
            size: "large",
            text: "signin_with",
            shape: "pill",
            logo_alignment: "left",
            locale: "zh_TW",
            width: 280
          });
        }
        // 同時保留 OAuth 按鈕作為備援（若網域尚未加入 GIS Origin 時仍可使用）
        if (fallbackBtnEl) fallbackBtnEl.hidden = false;
      } catch (e) {
        if (fallbackBtnEl) fallbackBtnEl.hidden = false;
      }
    },

    async signOut() {
      await sb.auth.signOut().catch(() => {});
    },

    async rpc(name, params = {}) {
      const { data, error } = await sb.rpc(name, params);
      if (error) throw new Error(formatAuthError(error.message));
      return data;
    }
  };
})();
