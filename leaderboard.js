const SUPABASE_URL = "https://kswmwghraycawplstxzd.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_0n1aVUNyaSnLWl-aXC0MdQ_BbSt4zQB";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
window.leaderboardSupabase = sb;

window.leaderboardClient = {
  user: null,
  currentMode: 1,
  initialized: false,
  submitting: false,
  realtimeChannel: null,

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    await this.ensureSession();
    await this.loadLeaderboard(this.currentMode);

    sb.auth.onAuthStateChange((_event, session) => {
      this.user = session?.user ?? null;
      if (!this.user) this.clearAuthFields();
      this.renderAuthState();
      this.loadLeaderboard(this.currentMode);
    });

    document.getElementById("btn-login")?.addEventListener("click", () => this.login());
    document.getElementById("btn-signup")?.addEventListener("click", () => this.signup());
    document.getElementById("btn-logout")?.addEventListener("click", () => this.logout());
    document.getElementById("btn-toggle-lb")?.addEventListener("click", () => {
      const panel = document.getElementById("leaderboard-panel");
      if (!panel) return;
      const next = panel.style.display === "none" ? "block" : "none";
      panel.style.display = next;
      if (next === "block") this.loadLeaderboard(this.currentMode);
    });

    this.setupRealtime();
  },

  clearAuthFields() {
    const usernameInput = document.getElementById("auth-username");
    const emailInput = document.getElementById("auth-email");
    const passwordInput = document.getElementById("auth-password");
    if (usernameInput) usernameInput.value = "";
    if (emailInput) emailInput.value = "";
    if (passwordInput) passwordInput.value = "";
  },

  setupRealtime() {
    if (this.realtimeChannel) return;

    this.realtimeChannel = sb
      .channel("leaderboard-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "leaderboard" },
        () => {
          const panel = document.getElementById("leaderboard-panel");
          if (panel && panel.style.display !== "none") {
            this.loadLeaderboard(this.currentMode);
          }
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.warn("Leaderboard Realtime subscription error.");
        }
      });
  },

  async ensureSession() {
    try {
      const { data, error } = await sb.auth.getSession();
      if (!error && data?.session?.user) {
        this.user = data.session.user;
        this.renderAuthState();
        return this.user;
      }
      if (error) {
        console.error("Auth session refresh error:", error);
      }

      const { data: userData, error: userError } = await sb.auth.getUser();
      if (userError) {
        this.user = null;
        this.renderAuthState();
        return null;
      }

      this.user = userData?.user ?? null;
      this.renderAuthState();
      return this.user;
    } catch (err) {
      console.error("Auth ensureSession exception:", err);
      return this.user;
    }
  },

  getUsername() {
    const raw =
      this.user?.user_metadata?.username ||
      document.getElementById("auth-username")?.value.trim() ||
      this.user?.email?.split("@")[0] ||
      "Player";
    const cleaned = raw.slice(0, 24);
    return cleaned.length >= 2 ? cleaned : "Player";
  },

  renderAuthState() {
    const status = document.getElementById("auth-status");
    const authForm = document.getElementById("auth-form");
    const logoutBtn = document.getElementById("btn-logout");
    const usernameInput = document.getElementById("auth-username");
    if (!status) return;

    if (this.user) {
      const nick =
        this.user.user_metadata?.username ||
        this.user.email?.split("@")[0] ||
        "Player";
      status.textContent = nick;
      if (usernameInput && this.user.user_metadata?.username) {
        usernameInput.value = this.user.user_metadata.username;
      }
      if (authForm) authForm.style.display = "none";
      if (logoutBtn) logoutBtn.style.display = "inline-block";
    } else {
      status.textContent = "Signed out";
      if (authForm) authForm.style.display = "flex";
      if (logoutBtn) logoutBtn.style.display = "none";
    }
  },

  async login() {
    const email = document.getElementById("auth-email")?.value.trim();
    const password = document.getElementById("auth-password")?.value;
    if (!email || !password) {
      alert("Please enter your email and password.");
      return;
    }
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      alert(error.message);
      return;
    }
    this.user = data?.user ?? null;
    this.renderAuthState();
    await this.loadLeaderboard(this.currentMode);
  },

  async signup() {
    const email = document.getElementById("auth-email")?.value.trim();
    const password = document.getElementById("auth-password")?.value;
    const rawUsername = document.getElementById("auth-username")?.value.trim() || "";
    const username = rawUsername.slice(0, 24);

    if (!username || username.length < 2 || !email || !password) {
      alert("Please enter your username (at least 2 characters), email, and password.");
      return;
    }

    const { error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) alert(error.message);
    else alert("Registration successful. Please verify your email.");
  },

  async logout() {
    const { error } = await sb.auth.signOut();
    if (error) console.error("Logout error:", error);
    this.user = null;
    this.clearAuthFields();
    this.renderAuthState();
  },

  async getModeMastery(mode) {
    const user = await this.ensureSession();
    if (!user) return {};

    try {
      const { data, error } = await sb
        .from("user_mastery")
        .select("country_code, stars, last_correct_at")
        .eq("user_id", user.id)
        .eq("mode", Number(mode) || 1);

      if (error) {
        console.warn("Mastery fetch warning:", error.message);
        return {};
      }

      const map = {};
      const nowMs = Date.now();
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;

      for (const row of data || []) {
        const rawStars = Math.max(0, Math.min(3, Number(row.stars) || 0));
        const lastMs = row.last_correct_at ? Date.parse(row.last_correct_at) : NaN;
        let effectiveStars = rawStars;
        let decayLoss = 0;

        if (!Number.isNaN(lastMs) && nowMs > lastMs + sevenDaysMs) {
          decayLoss = Math.floor((nowMs - (lastMs + sevenDaysMs)) / fourteenDaysMs);
          effectiveStars = Math.max(0, rawStars - decayLoss);
        }

        const code = String(row.country_code || "").toLowerCase();
        if (!code) continue;

        map[code] = {
          stars: effectiveStars,
          rawStars,
          decayLoss,
          lastCorrectAt: row.last_correct_at,
        };
      }
      return map;
    } catch (err) {
      console.error("Mastery fetch exception:", err);
      return {};
    }
  },

  async getAllModesMastery() {
    const user = await this.ensureSession();
    if (!user) return { byMode: { 1: {}, 2: {}, 3: {} }, byCountry: {}, totalStars: 0 };

    const [m1, m2, m3] = await Promise.all([
      this.getModeMastery(1),
      this.getModeMastery(2),
      this.getModeMastery(3),
    ]);

    const byMode = { 1: m1, 2: m2, 3: m3 };
    const byCountry = {};
    let totalStars = 0;

    for (const mode of [1, 2, 3]) {
      const entries = byMode[mode] || {};
      for (const [rawCode, info] of Object.entries(entries)) {
        const code = String(rawCode).toLowerCase();
        const stars = Number(info?.stars) || 0;
        totalStars += stars;
        byCountry[code] = (byCountry[code] || 0) + stars;
      }
    }

    return { byMode, byCountry, totalStars };
  },

  async getLeaderboardTotalStars() {
    const user = await this.ensureSession();
    const fallback = await this.getAllModesMastery();
    if (!user) return fallback.totalStars;

    try {
      const { data, error } = await sb
        .from("leaderboard")
        .select("mastery_score, total_score")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error || !data) return fallback.totalStars;
      return Number(data.mastery_score ?? data.total_score ?? fallback.totalStars) || 0;
    } catch {
      return fallback.totalStars;
    }
  },

  async submitMasteryRound(mode, results, fallbackScore = 0, fallbackTotal = 10) {
    this.currentMode = Number(mode) || 1;
    if (this.submitting) return null;

    const user = await this.ensureSession();
    if (!user) {
      console.warn("Leaderboard submit skipped: user is not signed in.");
      return null;
    }

    this.submitting = true;
    try {
      const cleanResults = (Array.isArray(results) ? results : [])
        .filter((r) => r && r.code)
        .map((r) => ({ code: String(r.code).toLowerCase(), correct: Boolean(r.correct) }));

      const username = this.getUsername();

      const { data, error } = await sb.rpc("record_quiz_mastery", {
        p_mode: this.currentMode,
        p_results: cleanResults,
        p_username: username,
      });

      if (error) {
        console.error("Mastery save error:", error);
        const { error: fallbackError } = await sb.rpc("add_leaderboard_score", {
          p_mode: this.currentMode,
          p_score: Math.max(0, Number(fallbackScore) || 0),
          p_total: Math.max(1, Number(fallbackTotal) || 10),
          p_username: username,
        });
        if (fallbackError) {
          alert(`Error saving score: ${error.message}`);
        }
        return null;
      }

      const row = Array.isArray(data) ? data[0] : data;
      const panel = document.getElementById("leaderboard-panel");
      if (panel) panel.style.display = "block";
      await this.loadLeaderboard(this.currentMode);

      return {
        masteryScore: Number(row?.mastery_score ?? 0),
        masteredItems: Number(row?.mastered_items ?? 0),
        totalItems: Number(row?.total_items ?? 150),
        gainedStars: Number(row?.gained_stars ?? 0),
        savedStars: Number(row?.saved_stars ?? 0),
      };
    } catch (err) {
      console.error("Mastery submit exception:", err);
      return null;
    } finally {
      this.submitting = false;
    }
  },

  async submitScore(mode, score, total) {
    return this.submitMasteryRound(mode, [], score, total);
  },

  formatLeaderboardRow(row, rank, isCurrentUser) {
    const mastery = row.mastery_score ?? row.total_score ?? 0;
    const items = row.mastered_items ?? 0;
    const totalItems = row.total_items ?? 150;
    const maxMastery = Math.max(1, totalItems * 3);
    const masteryPct = Math.max(
      0,
      Math.min(100, Math.round((mastery / maxMastery) * 100))
    );
    const bg = isCurrentUser ? "background:rgba(250,204,21,0.22);font-weight:700;border-radius:6px;padding:3px 6px;" : "padding:3px 0;";
    const badge = isCurrentUser ? " (You)" : "";

    return `<div style="display:flex;justify-content:space-between;${bg}">
      <span>#${rank} ${row.username}${badge}</span>
      <span>${mastery}/${maxMastery} ★ · ${items}/${totalItems} (${masteryPct}%)</span>
    </div>`;
  },

  isCurrentUserRow(row, user) {
    if (!user || !row) return false;
    if (row.user_id && row.user_id === user.id) return true;
    const nick = user.user_metadata?.username || user.email?.split("@")[0];
    return Boolean(nick && row.username === nick);
  },

  async getCurrentUserRow(user) {
    if (!user) return null;

    try {
      const byId = await sb
        .from("leaderboard")
        .select("user_id, username, mastery_score, mastered_items, total_items, total_score, accuracy")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!byId.error && byId.data) return byId.data;
    } catch {
      // Fallback na username, pokud tabulka nemá user_id nebo RLS blokuje
    }

    const nick = user.user_metadata?.username || user.email?.split("@")[0];
    if (!nick) return null;

    const byName = await sb
      .from("leaderboard")
      .select("user_id, username, mastery_score, mastered_items, total_items, total_score, accuracy")
      .eq("username", nick)
      .order("mastery_score", { ascending: false })
      .limit(1)
      .maybeSingle();

    return byName.error ? null : byName.data;
  },

  async getCurrentUserRank(userRow) {
    if (!userRow) return null;

    const mastery = Number(userRow.mastery_score ?? userRow.total_score ?? 0);
    const items = Number(userRow.mastered_items ?? 0);
    const accuracy = Number(userRow.accuracy ?? 0);

    try {
      const { count, error } = await sb
        .from("leaderboard")
        .select("*", { count: "exact", head: true })
        .or(
          `mastery_score.gt.${mastery},and(mastery_score.eq.${mastery},mastered_items.gt.${items}),and(mastery_score.eq.${mastery},mastered_items.eq.${items},accuracy.gt.${accuracy})`
        );

      if (!error && typeof count === "number") {
        return count + 1;
      }
    } catch {
      // Fallback na stažení skóre, pokud .or() nepodporuje sloupec
    }

    const { data, error } = await sb
      .from("leaderboard")
      .select("user_id, username, mastery_score, mastered_items, total_score, accuracy")
      .order("mastery_score", { ascending: false })
      .order("mastered_items", { ascending: false })
      .order("accuracy", { ascending: false });

    if (error || !data?.length) return null;
    const idx = data.findIndex((r) => this.isCurrentUserRow(r, this.user));
    return idx >= 0 ? idx + 1 : null;
  },

  async loadLeaderboard(mode = 1) {
    this.currentMode = Number(mode) || 1;
    const panel = document.getElementById("leaderboard-panel");
    if (!panel) return;

    try {
      const { data, error } = await sb
        .from("leaderboard")
        .select("user_id, username, mastery_score, mastered_items, total_items, total_score, accuracy")
        .order("mastery_score", { ascending: false })
        .order("mastered_items", { ascending: false })
        .order("accuracy", { ascending: false })
        .limit(5);

      if (error) {
        console.error("Leaderboard load error:", error);
        panel.textContent = `Error loading leaderboard: ${error.message}`;
        return;
      }

      if (!data?.length) {
        panel.textContent = "No scores yet.";
        return;
      }

      const currentUser = this.user || (await this.ensureSession());
      let currentUserInTop = false;

      const topHtml = data
        .map((row, idx) => {
          const isMe = this.isCurrentUserRow(row, currentUser);
          if (isMe) currentUserInTop = true;
          return this.formatLeaderboardRow(row, idx + 1, isMe);
        })
        .join("");

      let footerHtml = "";
      if (currentUser && !currentUserInTop) {
        const myRow = await this.getCurrentUserRow(currentUser);
        if (myRow) {
          const myRank = await this.getCurrentUserRank(myRow);
          footerHtml = `
            <div style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(148,163,184,0.6);">
              <div style="font-size:11px;opacity:0.75;margin-bottom:2px;">Your ranking</div>
              ${this.formatLeaderboardRow(myRow, myRank ?? "?", true)}
            </div>
          `;
        } else {
          footerHtml = `
            <div style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(148,163,184,0.6);font-size:12px;opacity:0.8;">
              Your ranking: no data yet
            </div>
          `;
        }
      }

      panel.innerHTML = topHtml + footerHtml;
    } catch (err) {
      console.error("Leaderboard load exception:", err);
    }
  },
};

window.leaderboardClient.init();
