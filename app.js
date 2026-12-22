(function () {
  "use strict";

  const CONFIG = window.APP_CONFIG || {};
  const STORAGE_KEY = "coaching_profile_draft_v2";
  const LOCAL_REVIEWS_KEY = "coaching_verified_reviews_v1";
  const REMOTE_REVIEWS_CACHE_KEY = "coaching_cf_reviews_cache_v1";

  const API_URL = (CONFIG.reviewsApiUrl || "").replace(/\/+$/, "");
  const HAS_API = Boolean(API_URL);

  const state = {
    goal: "",
    level: "",
    days: "",
    horizon: "",
    equipment: "",
    notes: ""
  };

  // Campi da scegliere prima di inviare il profilo (nell'ordine in cui appaiono)
  const REQUIRED_FIELDS = [
    ["goal", "Obiettivo"],
    ["level", "Livello"],
    ["days", "Frequenza"],
    ["horizon", "Orizzonte"],
    ["equipment", "Ambiente"]
  ];

  const pages = Array.from(document.querySelectorAll(".page"));
  const dots = Array.from(document.querySelectorAll(".page-dot"));
  const totalPages = pages.length;

  let currentPage = 0;
  let isAnimating = false;
  let wheelLockedUntil = 0;
  let deferredInstallPrompt = null;
  let activeReviewCode = null;
  let selectedStars = 5;
  let remoteReviews = null;

  // --- Telegram Mini App SDK ---
  function initTelegram() {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (!tg) return null;
    try {
      tg.ready();
      tg.expand();
      // Evita che lo scorrimento verticale tra le pagine chiuda la Mini App (Bot API 7.7+)
      if (
        typeof tg.isVersionAtLeast === "function" &&
        tg.isVersionAtLeast("7.7") &&
        typeof tg.disableVerticalSwipes === "function"
      ) {
        tg.disableVerticalSwipes();
      }
      if (typeof tg.setHeaderColor === "function") tg.setHeaderColor("#060608");
      if (typeof tg.setBackgroundColor === "function") tg.setBackgroundColor("#060608");
    } catch (_) {}
    return tg;
  }

  // --- Client Cloudflare Worker + D1 ---
  async function loadRemoteReviews() {
    if (!HAS_API) return;

    try {
      const cached = localStorage.getItem(REMOTE_REVIEWS_CACHE_KEY);
      if (cached) {
        remoteReviews = JSON.parse(cached);
        renderReviews();
      }
    } catch (_) {}

    if (!navigator.onLine) return;

    try {
      const res = await fetch(`${API_URL}/api/reviews`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && Array.isArray(data.reviews)) {
        remoteReviews = data.reviews.map((row) => ({
          author: row.author,
          duration: row.duration_label,
          goal: row.goal,
          rating: row.rating,
          text: row.body,
          isSample: false
        }));
        try {
          localStorage.setItem(REMOTE_REVIEWS_CACHE_KEY, JSON.stringify(remoteReviews));
        } catch (_) {}
        renderReviews();
      }
    } catch (_) {}
  }

  // --- Verifica codice: Cloudflare server-side (prioritario) o fallback locale ---
  function computeCodeSignature(datePart, salt) {
    const input = `${datePart}:${salt}`;
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return ((hash >>> 0) % 65536).toString(16).toUpperCase().padStart(4, "0");
  }

  function verifyReviewCodeLocal(rawInput) {
    const code = (rawInput || "").trim().toUpperCase();
    const match = /^TS-(\d{4})(\d{2})(\d{2})-([0-9A-F]{4})$/.exec(code);
    if (!match) {
      return {
        status: "invalid",
        message: "Formato codice non valido. Usa il codice ricevuto col programma (es. TS-AAAAMMGG-XXXX)."
      };
    }

    const [, yearStr, monthStr, dayStr, sig] = match;
    const datePart = `${yearStr}${monthStr}${dayStr}`;
    const salt = (CONFIG.reviewsConfig && CONFIG.reviewsConfig.secretSalt) || "TS345-VERIFY";
    if (sig !== computeCodeSignature(datePart, salt)) {
      return {
        status: "invalid",
        message: "Codice non riconosciuto. L'invio delle recensioni è riservato esclusivamente a chi ha ricevuto un programma."
      };
    }

    const year = Number(yearStr);
    const month = Number(monthStr);
    const day = Number(dayStr);
    const unlockDate = new Date(year, month - 1, day, 0, 0, 0, 0);
    if (
      unlockDate.getFullYear() !== year ||
      unlockDate.getMonth() !== month - 1 ||
      unlockDate.getDate() !== day
    ) {
      return { status: "invalid", message: "Data nel codice non valida." };
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffMs = unlockDate.getTime() - today.getTime();
    const formattedDate = `${dayStr}/${monthStr}/${yearStr}`;

    if (diffMs > 0) {
      const daysLeft = Math.ceil(diffMs / 86400000);
      return {
        status: "locked",
        daysLeft,
        formattedDate,
        message: `Codice autentico, ma il periodo minimo non è ancora trascorso. Potrai lasciare la recensione tra ${daysLeft} ${daysLeft === 1 ? "giorno" : "giorni"} (dal ${formattedDate}).`
      };
    }

    return {
      status: "unlocked",
      code,
      formattedDate,
      message: `Codice verificato (sbloccato dal ${formattedDate}). Ora puoi inviare la tua recensione reale.`
    };
  }

  async function verifyReviewCode(rawInput) {
    if (!HAS_API) {
      return verifyReviewCodeLocal(rawInput);
    }

    if (!navigator.onLine) {
      return {
        status: "invalid",
        message: "Sei offline: connettiti per verificare il codice sul server."
      };
    }

    try {
      const res = await fetch(`${API_URL}/api/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: rawInput })
      });
      return await res.json();
    } catch (_) {
      return {
        status: "invalid",
        message: "Impossibile contattare il server di verifica in questo momento. Riprova tra poco."
      };
    }
  }

  // --- Persistenza offline bozza & recensioni locali ---
  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      Object.keys(state).forEach((key) => {
        if (typeof parsed[key] === "string") state[key] = parsed[key];
      });
    } catch (_) {}
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function loadLocalReviews() {
    try {
      const raw = localStorage.getItem(LOCAL_REVIEWS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalReview(review) {
    try {
      const current = loadLocalReviews();
      current.unshift(review);
      localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(current.slice(0, 6)));
    } catch (_) {}
  }

  // --- Render contenuti ---
  function renderReviews() {
    const container = document.getElementById("reviewsList");
    container.innerHTML = "";

    const list = HAS_API
      ? Array.isArray(remoteReviews)
        ? remoteReviews
        : []
      : [...loadLocalReviews(), ...(CONFIG.reviews || [])];

    if (list.length === 0) {
      const empty = document.createElement("article");
      empty.className = "review-card is-sample";
      empty.style.gridColumn = "1 / -1";
      empty.innerHTML = `
        <div class="review-top">
          <span class="review-stars">★★★★★</span>
          <span class="verified-chip">${HAS_API ? "Verifica server attiva" : "Verifica Time-Lock attiva"}</span>
        </div>
        <p class="review-text">Le prime recensioni verificate appariranno qui automaticamente non appena i clienti completeranno il periodo minimo di applicazione del programma.</p>
        <div class="review-meta">
          <span class="review-author">Solo feedback verificati</span>
          <span>Nessuna recensione anonima</span>
        </div>
      `;
      container.appendChild(empty);
      return;
    }

    list.forEach((rev) => {
      const card = document.createElement("article");
      card.className = `review-card${rev.isSample ? " is-sample" : ""}`;
      const stars = "★".repeat(Math.max(1, Math.min(5, rev.rating || 5)));

      card.innerHTML = `
        <div class="review-top">
          <span class="review-stars" aria-label="${rev.rating || 5} su 5 stelle"></span>
          <span class="verified-chip"></span>
        </div>
        <p class="review-text"></p>
        <div class="review-meta">
          <span class="review-author"></span>
          <span class="review-goal"></span>
        </div>
      `;

      card.querySelector(".review-stars").textContent = stars;
      card.querySelector(".verified-chip").textContent = `Verificata · ${rev.duration || "Cliente"}`;
      card.querySelector(".review-text").textContent = `"${rev.text}"`;
      card.querySelector(".review-author").textContent = rev.author;
      card.querySelector(".review-goal").textContent = rev.goal || "Programma 6–12 mesi";

      container.appendChild(card);
    });
  }

  function renderConfig() {
    const byId = (id) => document.getElementById(id);

    if (CONFIG.brandName) {
      byId("brandName").textContent = CONFIG.brandName;
      document.title = `${CONFIG.brandName} · Programmazione Individuale`;
    }
    if (CONFIG.brandSub) byId("brandSub").textContent = CONFIG.brandSub;

    const cleanUser = (CONFIG.telegramUsername || "").replace(/^@/, "").trim();
    if (cleanUser) byId("handleLabel").textContent = cleanUser;

    if (CONFIG.offer) {
      byId("offerPrice").textContent = CONFIG.offer.price;
      byId("offerHorizon").textContent = CONFIG.offer.horizon;
      byId("offerHeadline").textContent = CONFIG.offer.headline;
      byId("offerSubheadline").textContent = CONFIG.offer.subheadline;
    }

    if (CONFIG.reviewsConfig && CONFIG.reviewsConfig.minDaysLabel) {
      byId("minDaysLabel").textContent = CONFIG.reviewsConfig.minDaysLabel;
    }

    const about = CONFIG.about;
    if (about) {
      const photo = byId("aboutPhoto");
      photo.src = about.photo;
      photo.alt = about.photoAlt || "";
      byId("aboutTitle").textContent = about.title;
      byId("aboutText").textContent = about.text;
      byId("aboutNote").textContent = about.note || "";
      const factsEl = byId("aboutFacts");
      factsEl.innerHTML = "";
      (about.facts || []).forEach((fact) => {
        const li = document.createElement("li");
        li.textContent = fact;
        factsEl.appendChild(li);
      });
      byId("aboutCard").hidden = false;
    }

    const publishBtn = byId("publishReviewBtn");
    const localBtn = byId("saveLocalReviewBtn");
    const codeInput = byId("reviewCodeInput");
    if (HAS_API) {
      publishBtn.textContent = "Pubblica Recensione Verificata";
      localBtn.hidden = true;
      byId("reviewSubmitActions").style.gridTemplateColumns = "1fr";
      codeInput.placeholder = "Es. TS-9F4A12C8";
    } else {
      publishBtn.textContent = "Invia Recensione in DM";
      localBtn.hidden = false;
    }

    const deliverablesEl = byId("deliverablesList");
    deliverablesEl.innerHTML = "";
    (CONFIG.deliverables || []).forEach((item) => {
      const card = document.createElement("article");
      card.className = "pillar-card";
      card.innerHTML = `
        <span class="pillar-tag"></span>
        <h3></h3>
        <p></p>
      `;
      card.querySelector(".pillar-tag").textContent = item.tag;
      card.querySelector("h3").textContent = item.title;
      card.querySelector("p").textContent = item.description;
      deliverablesEl.appendChild(card);
    });

    renderReviews();

    const faqs = CONFIG.faqs || [];
    byId("faqCount").textContent = String(faqs.length).padStart(2, "0");

    const faqEl = byId("faqList");
    faqEl.innerHTML = "";
    faqs.forEach((item) => {
      const details = document.createElement("details");
      details.className = "faq-item";
      const summary = document.createElement("summary");
      summary.textContent = item.q;
      const p = document.createElement("p");
      p.textContent = item.a;
      details.append(summary, p);
      faqEl.appendChild(details);
    });
  }

  // --- Navigazione Multi-Pagina 3D + Lamina Dorata ---
  function triggerVeil(direction) {
    const veil = document.getElementById("transitionVeil");
    if (!veil) return;
    veil.classList.remove("sweep-down", "sweep-up");
    void veil.offsetWidth;
    veil.classList.add(direction > 0 ? "sweep-down" : "sweep-up");
  }

  function goToPage(index) {
    const target = Math.max(0, Math.min(totalPages - 1, index));
    if (target === currentPage || isAnimating) return;

    const direction = target > currentPage ? 1 : -1;
    isAnimating = true;
    currentPage = target;

    triggerVeil(direction);

    pages.forEach((page, i) => {
      page.classList.remove("is-active", "is-prev", "is-next");
      if (i === currentPage) {
        page.classList.add("is-active");
        const inner = page.querySelector(".page-inner");
        if (inner) inner.scrollTop = 0;
      } else if (i < currentPage) {
        page.classList.add("is-prev");
      } else {
        page.classList.add("is-next");
      }
    });

    dots.forEach((dot, i) => {
      const active = i === currentPage;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", String(active));
    });

    const progress = ((currentPage + 1) / totalPages) * 100;
    document.getElementById("progressFill").style.width = `${progress}%`;
    document.getElementById("pageCounter").textContent =
      `${String(currentPage + 1).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`;

    document.getElementById("prevBtn").disabled = currentPage === 0;
    document.getElementById("nextBtn").disabled = currentPage === totalPages - 1;

    const archGrid = document.getElementById("archGrid");
    if (archGrid) {
      const shiftY = -currentPage * 3.4;
      const shiftX = -currentPage * 1.4;
      const rot = currentPage * 1.4;
      archGrid.style.transform = `translate3d(${shiftX}%, ${shiftY}%, 0) rotate(${rot}deg) scale(${1 + currentPage * 0.018})`;
    }

    const archOrb = document.getElementById("archOrb");
    if (archOrb) {
      const orbX = (currentPage % 2 === 0 ? -1 : 1) * 14 * currentPage;
      const orbY = currentPage * 16;
      archOrb.style.transform = `translate3d(${orbX}px, ${orbY}px, 0)`;
    }

    setTimeout(() => {
      isAnimating = false;
    }, 640);
  }

  function hasOpenDrawer() {
    return (
      !document.getElementById("faqDrawer").hidden ||
      !document.getElementById("reviewDrawer").hidden
    );
  }

  function initNavigation() {
    pages.forEach((page, i) => {
      page.classList.toggle("is-active", i === 0);
      page.classList.toggle("is-next", i > 0);
      page.classList.remove("is-prev");
    });
    document.getElementById("prevBtn").disabled = true;

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-goto]");
      if (!trigger) return;
      const idx = Number(trigger.dataset.goto);
      if (Number.isNaN(idx)) return;
      if (trigger.hasAttribute("data-check-profile") && !requireCompleteProfile()) return;
      goToPage(idx);
    });

    document.getElementById("brandHomeBtn").addEventListener("click", () => goToPage(0));
    document.getElementById("prevBtn").addEventListener("click", () => goToPage(currentPage - 1));
    document.getElementById("nextBtn").addEventListener("click", () => goToPage(currentPage + 1));

    document.addEventListener("keydown", (event) => {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "TEXTAREA" || tag === "INPUT") return;

      if (hasOpenDrawer()) {
        if (event.key === "Escape") {
          closeFaqDrawer();
          closeReviewDrawer();
        }
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        goToPage(currentPage + 1);
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        goToPage(currentPage - 1);
      }
    });

    const stage = document.getElementById("pageStage");
    stage.addEventListener(
      "wheel",
      (event) => {
        if (hasOpenDrawer()) return;
        const now = Date.now();
        if (now < wheelLockedUntil || isAnimating) return;

        const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
        if (Math.abs(delta) < 24) return;

        const activeInner = pages[currentPage].querySelector(".page-inner");
        if (activeInner) {
          const canScrollDown =
            activeInner.scrollTop + activeInner.clientHeight < activeInner.scrollHeight - 4;
          const canScrollUp = activeInner.scrollTop > 4;
          if (delta > 0 && canScrollDown) return;
          if (delta < 0 && canScrollUp) return;
        }

        wheelLockedUntil = now + 760;
        if (delta > 0) goToPage(currentPage + 1);
        else goToPage(currentPage - 1);
      },
      { passive: true }
    );

    let touchStartX = 0;
    let touchStartY = 0;
    stage.addEventListener(
      "touchstart",
      (event) => {
        if (event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
      },
      { passive: true }
    );

    stage.addEventListener(
      "touchend",
      (event) => {
        if (hasOpenDrawer()) return;
        if (!event.changedTouches || event.changedTouches.length !== 1) return;
        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;

        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          if (dx < 0) goToPage(currentPage + 1);
          else goToPage(currentPage - 1);
          return;
        }

        if (Math.abs(dy) > 64 && Math.abs(dy) > Math.abs(dx) * 1.3) {
          const activeInner = pages[currentPage].querySelector(".page-inner");
          if (activeInner) {
            const atBottom =
              activeInner.scrollTop + activeInner.clientHeight >= activeInner.scrollHeight - 6;
            const atTop = activeInner.scrollTop <= 6;
            if (dy < 0 && atBottom) goToPage(currentPage + 1);
            else if (dy > 0 && atTop) goToPage(currentPage - 1);
          }
        }
      },
      { passive: true }
    );
  }

  // --- Controllo profilo: nessuna scelta preimpostata ---
  function getMissingFields() {
    return REQUIRED_FIELDS.filter(([key]) => !state[key]);
  }

  function clearMissingMark(field) {
    const grid = document.querySelector(`.chip-grid[data-field="${field}"]`);
    if (grid) grid.closest(".field-group").classList.remove("is-missing");
  }

  function requireCompleteProfile() {
    const missing = getMissingFields();
    const formFeedback = document.getElementById("formFeedback");
    REQUIRED_FIELDS.forEach(([key]) => clearMissingMark(key));
    if (missing.length === 0) {
      formFeedback.textContent = "";
      return true;
    }

    missing.forEach(([key]) => {
      document
        .querySelector(`.chip-grid[data-field="${key}"]`)
        .closest(".field-group")
        .classList.add("is-missing");
    });
    formFeedback.textContent = `Da scegliere: ${missing.map(([, label]) => label).join(", ")}.`;

    const profilePage = pages.findIndex((page) => page.querySelector("#profileForm"));
    const wasOnProfile = currentPage === profilePage;
    goToPage(profilePage);
    setTimeout(
      () => {
        const first = document.querySelector(".field-group.is-missing");
        if (first) first.scrollIntoView({ block: "center", behavior: "smooth" });
      },
      wasOnProfile ? 0 : 680
    );
    return false;
  }

  // --- Messaggio DM ---
  function buildMessage() {
    const price = (CONFIG.offer && CONFIG.offer.price) || "40 €";
    const lines = [
      `Ciao, vorrei informazioni per il programma personalizzato (${price} · 6–12 mesi).`,
      "",
      `• Obiettivo: ${state.goal || "da scegliere"}`,
      `• Livello: ${state.level || "da scegliere"}`,
      `• Frequenza: ${state.days || "da scegliere"}`,
      `• Ambiente: ${state.equipment || "da scegliere"}`,
      `• Orizzonte: ${state.horizon || "da scegliere"}`
    ];

    const cleanNotes = state.notes.trim();
    if (cleanNotes) lines.push(`• Note: ${cleanNotes}`);

    return lines.join("\n");
  }

  function syncUiFromState() {
    document.querySelectorAll(".chip-grid").forEach((grid) => {
      const field = grid.dataset.field;
      grid.querySelectorAll(".chip").forEach((chip) => {
        const selected = chip.dataset.value === state[field];
        chip.classList.toggle("selected", selected);
        chip.setAttribute("aria-pressed", String(selected));
      });
    });

    const notesEl = document.getElementById("notesInput");
    if (notesEl.value !== state.notes) notesEl.value = state.notes;

    document.getElementById("messagePreview").textContent = buildMessage();
    document.getElementById("summaryTitle").textContent =
      getMissingFields().length === 0
        ? "Il tuo riepilogo è pronto."
        : "Completa il profilo per inviarlo.";
  }

  function setFeedback(text) {
    document.getElementById("statusFeedback").textContent = text;
  }

  function openTelegramDm(tg, message) {
    const rawUser = (CONFIG.telegramUsername || "").replace(/^@/, "").trim();
    if (!rawUser || rawUser === "TUO_USERNAME") {
      setFeedback("Imposta prima il tuo username Telegram in config.js.");
      return;
    }

    const url = `https://t.me/${rawUser}?text=${encodeURIComponent(message)}`;
    if (tg && typeof tg.openTelegramLink === "function") {
      tg.openTelegramLink(url);
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function copyMessage() {
    const text = buildMessage();
    try {
      await navigator.clipboard.writeText(text);
      setFeedback("Riepilogo copiato. Incollalo direttamente in chat.");
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setFeedback("Riepilogo copiato. Incollalo direttamente in chat.");
    }
  }

  // --- Drawer Recensioni ---
  function openReviewDrawer() {
    document.getElementById("reviewDrawer").hidden = false;
  }

  function closeReviewDrawer() {
    document.getElementById("reviewDrawer").hidden = true;
  }

  function updateStarsUi() {
    document.querySelectorAll("#starPicker .star-btn").forEach((btn) => {
      const val = Number(btn.dataset.stars);
      btn.classList.toggle("is-on", val <= selectedStars);
    });
  }

  async function handleCodeVerification() {
    const input = document.getElementById("reviewCodeInput");
    const btn = document.getElementById("verifyCodeBtn");
    const resultBox = document.getElementById("verifyResult");
    const form = document.getElementById("reviewSubmitForm");
    const banner = document.getElementById("verifiedBanner");

    btn.disabled = true;
    btn.textContent = "Verifica...";

    const check = await verifyReviewCode(input.value);

    btn.disabled = false;
    btn.textContent = "Verifica";

    resultBox.hidden = true;
    resultBox.className = "verify-box";

    if (check.status === "unlocked") {
      activeReviewCode = check.code || input.value.trim().toUpperCase();
      banner.textContent = check.message;
      form.hidden = false;
      return;
    }

    activeReviewCode = null;
    form.hidden = true;
    resultBox.hidden = false;
    resultBox.classList.add(check.status === "locked" ? "is-locked" : "is-error");
    resultBox.textContent = check.message;
  }

  function collectReviewPayload() {
    const author = document.getElementById("revAuthor").value.trim();
    const weeks = document.getElementById("revWeeks").value.trim();
    const goal = document.getElementById("revGoal").value.trim() || "Programma 6–12 mesi";
    const text = document.getElementById("revText").value.trim();
    const fb = document.getElementById("reviewFormFeedback");

    if (!activeReviewCode) {
      fb.textContent = "Verifica prima un codice cliente valido.";
      return null;
    }
    if (author.length < 2 || weeks.length < 2 || text.length < 15) {
      fb.textContent = "Compila nome, durata e almeno 15 caratteri di esperienza.";
      return null;
    }

    fb.textContent = "";
    const duration = /^dopo\s/i.test(weeks) ? weeks : `Dopo ${weeks}`;
    return {
      code: activeReviewCode,
      author,
      duration,
      goal,
      rating: selectedStars,
      text
    };
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    const payload = collectReviewPayload();
    if (!payload) return;

    const fb = document.getElementById("reviewFormFeedback");
    const submitBtn = document.getElementById("publishReviewBtn");

    if (HAS_API) {
      if (!navigator.onLine) {
        fb.textContent = "Sei offline: connettiti per pubblicare la recensione verificata.";
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Pubblicazione...";

      try {
        const res = await fetch(`${API_URL}/api/reviews`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const data = await res.json();

        if (!res.ok || !data.ok) {
          fb.textContent = (data && data.message) || "Errore durante la pubblicazione.";
          submitBtn.disabled = false;
          submitBtn.textContent = "Pubblica Recensione Verificata";
          return;
        }

        activeReviewCode = null;
        document.getElementById("reviewSubmitForm").reset();
        document.getElementById("reviewSubmitForm").hidden = true;
        document.getElementById("reviewCodeInput").value = "";

        const resultBox = document.getElementById("verifyResult");
        resultBox.hidden = false;
        resultBox.className = "verify-box is-locked";
        resultBox.textContent = data.message || "Recensione pubblicata per tutti.";

        await loadRemoteReviews();
      } catch (_) {
        fb.textContent = "Errore di rete durante la pubblicazione. Riprova.";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Pubblica Recensione Verificata";
      }
      return;
    }

    const dmText = [
      "RECENSIONE VERIFICATA",
      `• Codice: ${payload.code}`,
      `• Nome: ${payload.author}`,
      `• Durata: ${payload.duration}`,
      `• Contesto: ${payload.goal}`,
      `• Valutazione: ${payload.rating}/5`,
      `• Testo: "${payload.text}"`
    ].join("\n");

    openTelegramDm(tg, dmText);
    fb.textContent = "Chat Telegram pronta con la tua recensione verificata.";
  }

  // --- Drawer FAQ ---
  function openFaqDrawer() {
    document.getElementById("faqDrawer").hidden = false;
  }

  function closeFaqDrawer() {
    document.getElementById("faqDrawer").hidden = true;
  }

  // --- Rete & PWA ---
  function updateOnlineStatus() {
    const badge = document.getElementById("offlineBadge");
    const isOffline = !navigator.onLine;
    badge.hidden = !isOffline;
    if (isOffline) {
      setFeedback("Modalità offline attiva: le tue selezioni restano salvate.");
    }
  }

  function initPwa() {
    const installBtn = document.getElementById("installBtn");

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installBtn.hidden = false;
    });

    installBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      installBtn.hidden = true;
    });

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
  }

  // --- Bootstrap ---
  const tg = initTelegram();
  loadDraft();
  renderConfig();
  syncUiFromState();
  initNavigation();
  updateOnlineStatus();
  updateStarsUi();
  initPwa();
  loadRemoteReviews();

  window.addEventListener("online", () => {
    updateOnlineStatus();
    loadRemoteReviews();
  });
  window.addEventListener("offline", updateOnlineStatus);

  document.querySelectorAll(".chip-grid").forEach((grid) => {
    grid.addEventListener("click", (event) => {
      const btn = event.target.closest(".chip");
      if (!btn) return;
      state[grid.dataset.field] = btn.dataset.value;
      saveDraft();
      syncUiFromState();
      clearMissingMark(grid.dataset.field);
      if (!document.querySelector(".field-group.is-missing")) {
        document.getElementById("formFeedback").textContent = "";
      }
      setFeedback("");
    });
  });

  document.getElementById("notesInput").addEventListener("input", (event) => {
    state.notes = event.target.value;
    saveDraft();
    document.getElementById("messagePreview").textContent = buildMessage();
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    Object.keys(state).forEach((key) => {
      state[key] = "";
    });
    REQUIRED_FIELDS.forEach(([key]) => clearMissingMark(key));
    document.getElementById("formFeedback").textContent = "";
    saveDraft();
    syncUiFromState();
    setFeedback("Profilo reimpostato.");
  });

  document.getElementById("sendDmBtn").addEventListener("click", () => {
    if (!requireCompleteProfile()) return;
    openTelegramDm(tg, buildMessage());
  });

  document.getElementById("quickDmBtn").addEventListener("click", () => {
    const price = (CONFIG.offer && CONFIG.offer.price) || "40 €";
    openTelegramDm(
      tg,
      `Ciao, vorrei informazioni sul programma personalizzato da ${price} (6–12 mesi).`
    );
  });

  document.getElementById("copyBtn").addEventListener("click", () => {
    if (requireCompleteProfile()) copyMessage();
  });

  // Eventi Recensioni Verificate
  document.getElementById("openReviewBtn").addEventListener("click", openReviewDrawer);
  document.getElementById("closeReviewBtn").addEventListener("click", closeReviewDrawer);
  document.getElementById("reviewDrawer").addEventListener("click", (event) => {
    if (event.target.id === "reviewDrawer") closeReviewDrawer();
  });

  document.getElementById("verifyCodeBtn").addEventListener("click", handleCodeVerification);
  document.getElementById("reviewCodeInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleCodeVerification();
    }
  });

  document.getElementById("starPicker").addEventListener("click", (event) => {
    const btn = event.target.closest(".star-btn");
    if (!btn) return;
    selectedStars = Number(btn.dataset.stars);
    updateStarsUi();
  });

  document.getElementById("reviewSubmitForm").addEventListener("submit", handleReviewSubmit);

  document.getElementById("saveLocalReviewBtn").addEventListener("click", () => {
    const payload = collectReviewPayload();
    if (!payload) return;
    saveLocalReview(payload);
    renderReviews();
    document.getElementById("reviewFormFeedback").textContent =
      "Salvata in anteprima locale su questo dispositivo.";
  });

  // Eventi FAQ
  document.getElementById("openFaqBtn").addEventListener("click", openFaqDrawer);
  document.getElementById("closeFaqBtn").addEventListener("click", closeFaqDrawer);
  document.getElementById("faqDrawer").addEventListener("click", (event) => {
    if (event.target.id === "faqDrawer") closeFaqDrawer();
  });
})();
