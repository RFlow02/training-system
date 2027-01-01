(function () {
  "use strict";

  const CONFIG = window.APP_CONFIG || {};
  const OFFER = CONFIG.offer || {};
  const API_URL = (CONFIG.reviewsApiUrl || "").replace(/\/+$/, "");
  const USER = (CONFIG.telegramUsername || "").replace(/^@/, "").trim();
  const DRAFT_KEY = "coaching_profile_draft_v2";
  const REVIEWS_KEY = "coaching_cf_reviews_cache_v1";
  const $ = (id) => document.getElementById(id);

  // Ogni domanda è un disco. [valore nel messaggio, testo del pulsante, testo sul disco]
  const FIELDS = [
    { key: "goal", label: "Obiettivo", ask: "Cosa vuoi ottenere?", color: "var(--red)", text: "#fff", h: 122, options: [
      ["Ipertrofia / Massa muscolare", "Più muscoli", "Muscoli"],
      ["Forza", "Più forza", "Forza"],
      ["Ricomposizione / Dimagrimento", "Perdere grasso", "Dimagrire"],
      ["Performance / Condizionamento", "Più resistenza", "Resistenza"],
      ["Calisthenics / Corpo libero", "Calisthenics", "Calisthenics"] ] },
    { key: "level", label: "Livello", ask: "Da quanto ti alleni?", color: "var(--blue)", text: "#fff", h: 122, options: [
      ["Principiante (0–1 anno)", "Meno di un anno", "Inizio"],
      ["Intermedio (1–3 anni)", "Da 1 a 3 anni", "1–3 anni"],
      ["Avanzato (3+ anni)", "Più di 3 anni", "3+ anni"],
      ["Riprendo dopo uno stop", "Riprendo dopo uno stop", "Riprendo"] ] },
    { key: "days", label: "Frequenza", ask: "Quanti giorni a settimana?", color: "var(--yellow)", text: "#141a0d", h: 108, options: [
      ["2 giorni/settimana", "2", "2 giorni"],
      ["3 giorni/settimana", "3", "3 giorni"],
      ["4 giorni/settimana", "4", "4 giorni"],
      ["5+ giorni/settimana", "5 o più", "5+ giorni"] ] },
    { key: "horizon", label: "Durata", ask: "Per quanto tempo?", color: "var(--green)", text: "#fff", h: 96, options: [
      ["6 mesi", "6 mesi", "6 mesi"],
      ["9–12 mesi", "Da 9 a 12 mesi", "9–12 mesi"],
      ["Da valutare insieme", "Lo decidiamo insieme", "Insieme"] ] },
    { key: "equipment", label: "Dove", ask: "Dove ti alleni?", color: "#141a0d", text: "#fff", h: 84, options: [
      ["Palestra completa", "In palestra", "Palestra"],
      ["Home Gym (bilanciere/manubri/rack)", "A casa, con bilanciere e rack", "Casa"],
      ["Attrezzatura minima (manubri/elastici)", "A casa, con manubri o elastici", "Manubri"],
      ["Corpo libero / Sbarra", "Corpo libero e sbarra", "Libero"] ] }
  ];

  const state = { goal: "", level: "", days: "", horizon: "", equipment: "", version: "", notes: "" };
  const VERSIONS = CONFIG.versions || [];
  let reviewCode = null;
  let stars = 5;

  /* Telegram */
  // Lo script di Telegram arriva dopo questo file: si collega appena è pronto, senza bloccare la pagina
  let tg = null;
  function initTelegram() {
    tg = (window.Telegram && window.Telegram.WebApp) || null;
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      // Evita che scorrere verso il basso chiuda la Mini App (Bot API 7.7+)
      if (tg.isVersionAtLeast && tg.isVersionAtLeast("7.7") && tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.setHeaderColor) tg.setHeaderColor("#c6d872");
      if (tg.setBackgroundColor) tg.setBackgroundColor("#c6d872");
    } catch (_) {}
  }
  const inTelegram = () => Boolean(tg && tg.initData && tg.openTelegramLink);
  const dmUrl = (text) => `https://t.me/${USER}?text=${encodeURIComponent(text)}`;
  function openDm(event, url) {
    if (!inTelegram()) return; // fuori da Telegram basta il link normale
    event.preventDefault();
    tg.openTelegramLink(url);
  }

  /* Bozza salvata sul telefono */
  function loadDraft() {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}");
      FIELDS.forEach((f) => { if (f.options.some((o) => o[0] === saved[f.key])) state[f.key] = saved[f.key]; });
      if (VERSIONS.some((v) => v.name === saved.version)) state.version = saved.version;
      if (typeof saved.notes === "string") state.notes = saved.notes;
    } catch (_) {}
  }
  function saveDraft() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(state)); } catch (_) {}
  }

  /* Contenuti da config.js */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function renderConfig() {
    $("brandName").textContent = CONFIG.brandName || "Training System";
    if (OFFER.headline) $("offerHeadline").textContent = OFFER.headline;
    $("offerSubheadline").textContent = OFFER.subheadline || "";
    $("priceLine").textContent = OFFER.priceLine || "";
    $("reassurance").textContent = OFFER.reassurance || "";
    (CONFIG.fit || []).forEach((line) => $("fitList").append(el("li", "", line)));
    $("dockPrice").textContent = OFFER.price || "";
    const about = CONFIG.about || {};
    $("aboutPhoto").src = about.photo || "./foto.jpg";
    $("aboutPhoto").alt = about.photoAlt || "";
    $("aboutTitle").textContent = about.title || "";
    $("aboutText").textContent = about.text || "";
    $("aboutNote").textContent = about.note || "";
    (CONFIG.deliverables || []).forEach((d) => {
      const item = el("div", "get-item");
      item.append(el("h3", "", d.title), el("p", "", d.description));
      $("deliverablesList").append(item);
    });
    if (CONFIG.guarantee) {
      const box = el("div", "guarantee");
      box.append(el("h3", "", CONFIG.guarantee.title), el("p", "", CONFIG.guarantee.text));
      $("deliverablesList").append(box);
    }
    (CONFIG.faqs || []).forEach((f) => {
      const d = el("details");
      d.append(el("summary", "", f.q), el("p", "", f.a));
      $("faqList").append(d);
    });
  }

  /* Le due versioni: si scelgono dalle schede o dal profilo */
  function buildVersions() {
    VERSIONS.forEach((v) => {
      const card = el("article", "version");
      const list = el("ul");
      v.items.forEach((i) => list.append(el("li", "", i)));
      const pick = el("button", "btn", `Scelgo ${v.name}`);
      pick.type = "button";
      pick.addEventListener("click", () => { setVersion(v.name); $("profilo").scrollIntoView({ block: "start" }); });
      card.append(el("h3", "", v.name), el("p", "version-price", v.price), el("p", "", v.text), list, pick);
      $("versionList").append(card);

      const b = el("button", "option", `${v.name}, ${v.price}`);
      b.type = "button";
      b.dataset.value = v.name;
      b.addEventListener("click", () => setVersion(state.version === v.name ? "" : v.name));
      $("versionOptions").append(b);
    });
  }
  /* Check scheda: salta il profilo e apre la chat con le domande già scritte */
  function buildCheck() {
    const c = CONFIG.check;
    if (!c) { $("check").hidden = true; return; }
    $("checkTitle").textContent = c.title;
    $("checkText").textContent = c.text;
    $("checkName").textContent = c.name;
    $("checkPrice").textContent = c.price;
    (c.items || []).forEach((i) => $("checkList").append(el("li", "", i)));
    $("checkCredit").textContent = c.credit || "";
    $("checkBtn").textContent = c.button;
    const url = dmUrl(c.message);
    $("checkBtn").href = url;
    $("checkBtn").addEventListener("click", (e) => openDm(e, url));
  }
  function setVersion(name) {
    state.version = name;
    saveDraft();
    sync();
  }

  /* Bilanciere e domande */
  function buildFields() {
    FIELDS.forEach((f) => {
      const plate = el("button", "plate");
      plate.type = "button";
      plate.id = `plate-${f.key}`;
      plate.style.cssText = `--h:${f.h}px;--c:${f.color};--t:${f.text}`;
      plate.append(el("span"));
      plate.addEventListener("click", () => showField(f.key));
      $("bar").append(plate);

      const set = el("fieldset", "field");
      set.id = `field-${f.key}`;
      set.style.cssText = `--c:${f.color};--t:${f.text}`;
      set.append(el("legend", "", f.ask));
      const box = el("div", "options");
      f.options.forEach(([value, label]) => {
        const b = el("button", "option", label);
        b.type = "button";
        b.dataset.value = value;
        b.addEventListener("click", () => choose(f, value));
        box.append(b);
      });
      set.append(box);
      $("fields").append(set);
    });
    $("bar").append(el("i", "clip"));
  }
  /* Movimento: il disco scorre sul bilanciere e batte contro gli altri */
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const HIT = 270;
  function loadPlate(plate) {
    if (still.matches || !plate.animate) return;
    plate.getAnimations().forEach((a) => a.cancel());
    plate.animate(
      [
        { transform: "translateX(260px)", easing: "cubic-bezier(0.35, 0, 0.7, 1)" },
        { transform: "translateX(0)", offset: 0.62, easing: "ease-out" },
        { transform: "translateX(5px)", offset: 0.78, easing: "ease-in" },
        { transform: "translateX(0)" }
      ],
      { duration: HIT / 0.62 }
    );
    $("bar").animate(
      [{ transform: "none" }, { transform: "translate(-3px, 3px)" }, { transform: "translate(1px, -1px)" }, { transform: "none" }],
      { duration: 240, delay: HIT, easing: "ease-out" }
    );
  }
  function unloadPlates() {
    const on = [...document.querySelectorAll(".plate.on")].reverse();
    if (still.matches || !on.length || !on[0].animate) return Promise.resolve();
    $("bar").classList.remove("full");
    return Promise.all(on.map((p, i) => p.animate([{ transform: "none" }, { transform: "translateX(420px)" }], { duration: 300, delay: 120 + i * 55, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)", fill: "forwards" }).finished.catch(() => {})));
  }
  function showField(key) {
    $(`field-${key}`).scrollIntoView({ block: "start" });
  }
  function choose(f, value) {
    if (state[f.key] === value) return;
    state[f.key] = value;
    saveDraft();
    $(`field-${f.key}`).classList.remove("is-missing");
    $("rack").classList.remove("alert");
    sync();
    loadPlate($(`plate-${f.key}`));
    if (tg && tg.HapticFeedback) setTimeout(() => { try { tg.HapticFeedback.impactOccurred("medium"); } catch (_) {} }, still.matches ? 0 : HIT);
  }
  const missing = () => FIELDS.filter((f) => !state[f.key]);

  function buildMessage() {
    const lines = ["Ciao, vorrei informazioni per il programma personalizzato.", ""];
    FIELDS.forEach((f) => lines.push(`${f.label}: ${state[f.key] || "da scegliere"}`));
    const v = VERSIONS.find((x) => x.name === state.version);
    lines.push(`Versione: ${v ? `${v.name} (${v.price})` : "da decidere"}`);
    if (state.notes.trim()) lines.push(`Note: ${state.notes.trim()}`);
    return lines.join("\n");
  }
  function sync() {
    FIELDS.forEach((f) => {
      const option = f.options.find((o) => o[0] === state[f.key]);
      const plate = $(`plate-${f.key}`);
      plate.classList.toggle("on", Boolean(option));
      plate.firstChild.textContent = option ? option[2] : f.label;
      plate.setAttribute("aria-label", option ? `${f.label}: ${option[1]}. Cambia` : `${f.label}: da scegliere`);
      $(`field-${f.key}`).querySelectorAll(".option").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === state[f.key])));
    });
    $("versionOptions").querySelectorAll(".option").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === state.version)));
    const left = missing().length;
    $("bar").classList.toggle("full", left === 0);
    $("formFeedback").textContent = left === 0 ? "Bilanciere pieno. Ora puoi scrivermi." : left === 5 ? "Bilanciere vuoto: parti dall'obiettivo." : left === 1 ? "Manca un disco." : `Mancano ${left} dischi.`;
    $("summaryTitle").textContent = left === 0 ? "Il tuo messaggio è pronto" : "Il tuo messaggio, finora";
    const message = buildMessage();
    $("messagePreview").textContent = message;
    $("sendDmBtn").href = dmUrl(message);
  }
  function requireComplete() {
    const list = missing();
    FIELDS.forEach((f) => $(`field-${f.key}`).classList.toggle("is-missing", list.includes(f)));
    if (!list.length) return true;
    $("rack").classList.add("alert");
    $("formFeedback").textContent = `Prima scegli: ${list.map((f) => f.label.toLowerCase()).join(", ")}.`;
    showField(list[0].key);
    return false;
  }
  async function copyMessage() {
    const text = buildMessage();
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const t = el("textarea");
      t.value = text;
      t.style.cssText = "position:fixed;opacity:0";
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    $("statusFeedback").textContent = "Copiato. Incollalo in chat su Telegram.";
  }

  /* Recensioni (Cloudflare Worker + D1) */
  function renderReviews(list) {
    const box = $("reviewsList");
    box.textContent = "";
    if (!list) { box.append(el("p", "review", "Le recensioni si caricano quando torni online.")); return; }
    if (!list.length) { box.append(el("p", "review", "Ancora nessuna. La prima potrebbe essere la tua.")); return; }
    list.forEach((r) => {
      const n = Math.max(1, Math.min(5, Number(r.rating) || 5));
      const fig = el("figure", "review");
      const s = el("div", "review-stars", "★".repeat(n));
      s.setAttribute("role", "img");
      s.setAttribute("aria-label", `${n} stelle su 5`);
      fig.append(s, el("blockquote", "", r.text), el("figcaption", "", [r.author, r.goal === "Programma 6–12 mesi" ? "" : r.goal, (r.duration || "").replace(/^Dopo/, "dopo")].filter(Boolean).join(", ")));
      box.append(fig);
    });
  }
  async function loadReviews() {
    let list = null;
    try { list = JSON.parse(localStorage.getItem(REVIEWS_KEY)); } catch (_) {}
    if (Array.isArray(CONFIG.previewReviews)) list = CONFIG.previewReviews;
    renderReviews(list);
    if (!API_URL || !navigator.onLine) return;
    try {
      const res = await fetch(`${API_URL}/api/reviews`);
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.reviews)) return;
      list = data.reviews.map((r) => ({ author: r.author, duration: r.duration_label, goal: r.goal, rating: r.rating, text: r.body }));
      try { localStorage.setItem(REVIEWS_KEY, JSON.stringify(list)); } catch (_) {}
      renderReviews(list);
    } catch (_) {}
  }
  async function api(path, body) {
    const res = await fetch(`${API_URL}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: await res.json() };
  }
  async function verifyCode(event) {
    event.preventDefault();
    const code = $("reviewCodeInput").value.trim();
    const out = $("verifyResult");
    const btn = $("verifyCodeBtn");
    if (!code) { out.textContent = "Scrivi il codice che ti ho mandato."; return; }
    btn.disabled = true;
    out.textContent = "Controllo il codice…";
    try {
      const { data } = await api("/api/verify", { code });
      const ok = data.status === "unlocked";
      reviewCode = ok ? data.code || code.toUpperCase() : null;
      $("reviewSubmitForm").hidden = !ok;
      out.textContent = data.message || "Codice non riconosciuto.";
    } catch (_) {
      out.textContent = "Non riesco a controllare il codice. Verifica la connessione e riprova.";
    }
    btn.disabled = false;
  }
  function setStars(n) {
    stars = n;
    $("starPicker").querySelectorAll(".star").forEach((b, i) => { b.classList.toggle("on", i < n); b.setAttribute("aria-pressed", String(i + 1 === n)); });
  }
  async function publishReview(event) {
    event.preventDefault();
    const val = (id) => $(id).value.trim();
    const out = $("reviewFormFeedback");
    const btn = $("publishReviewBtn");
    if (!reviewCode) { out.textContent = "Verifica prima il codice."; return; }
    if (val("revAuthor").length < 2) { out.textContent = "Scrivi il tuo nome o le iniziali."; return; }
    if (val("revWeeks").length < 2) { out.textContent = "Scrivi da quanto segui il programma."; return; }
    if (val("revText").length < 15) { out.textContent = "Racconta com'è andata in almeno 15 caratteri."; return; }
    const weeks = val("revWeeks");
    btn.disabled = true;
    out.textContent = "Pubblico la recensione…";
    try {
      const { ok, data } = await api("/api/reviews", {
        code: reviewCode, author: val("revAuthor"), duration: /^dopo\s/i.test(weeks) ? weeks : `Dopo ${weeks}`,
        goal: val("revGoal") || "Programma 6–12 mesi", rating: stars, text: val("revText")
      });
      if (!ok || !data.ok) {
        out.textContent = data.message || "La recensione non è stata pubblicata. Riprova.";
      } else {
        reviewCode = null;
        $("reviewSubmitForm").reset();
        $("reviewSubmitForm").hidden = true;
        out.textContent = "";
        $("reviewCodeInput").value = "";
        $("verifyResult").textContent = data.message || "Recensione pubblicata. Grazie!";
        loadReviews();
      }
    } catch (_) {
      out.textContent = "Connessione assente: la recensione non è partita. Riprova.";
    }
    btn.disabled = false;
  }
  function buildStars() {
    for (let i = 1; i <= 5; i++) {
      const b = el("button", "star", "★");
      b.type = "button";
      b.setAttribute("aria-label", i === 1 ? "1 stella" : `${i} stelle`);
      b.addEventListener("click", () => setStars(i));
      $("starPicker").append(b);
    }
    setStars(5);
  }

  /* Barra in basso: visibile tra l'apertura e il profilo, e di nuovo dopo */
  function initDock() {
    if (!("IntersectionObserver" in window)) return;
    const hidden = new Set(["hero"]);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { e.isIntersecting ? hidden.add(e.target.classList[0]) : hidden.delete(e.target.classList[0]); });
      $("dock").classList.toggle("show", hidden.size === 0);
    });
    io.observe(document.querySelector(".hero-actions"));
    io.observe(document.querySelector(".build"));
    hidden.clear();
  }

  function initPwa() {
    let prompt = null;
    addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); prompt = e; $("installBtn").hidden = false; });
    $("installBtn").addEventListener("click", async () => {
      if (!prompt) return;
      prompt.prompt();
      await prompt.userChoice;
      prompt = null;
      $("installBtn").hidden = true;
    });
    if ("serviceWorker" in navigator && !CONFIG.previewReviews) addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
  }
  const setOnline = () => { $("offlineBadge").hidden = navigator.onLine; };

  if (document.readyState === "loading") addEventListener("DOMContentLoaded", initTelegram);
  else initTelegram();
  loadDraft();
  renderConfig();
  buildFields();
  buildVersions();
  buildCheck();
  buildStars();
  $("notesInput").value = state.notes;
  sync();
  setOnline();
  loadReviews();
  initDock();
  initPwa();

  const quick = dmUrl("Ciao, vorrei informazioni sul programma personalizzato.");
  $("quickDmBtn").href = quick;
  $("quickDmBtn").target = "_blank";
  $("quickDmBtn").rel = "noopener";
  $("quickDmBtn").addEventListener("click", (e) => openDm(e, quick));
  $("sendDmBtn").addEventListener("click", (e) => {
    if (!requireComplete()) { e.preventDefault(); return; }
    openDm(e, $("sendDmBtn").href);
  });
  $("copyBtn").addEventListener("click", () => { if (requireComplete()) copyMessage(); });
  $("resetBtn").addEventListener("click", async () => {
    showField("goal");
    $("resetBtn").disabled = true;
    $("rack").classList.remove("alert");
    $("formFeedback").textContent = "Svuoto il bilanciere…";
    await unloadPlates();
    Object.keys(state).forEach((k) => { state[k] = ""; });
    $("notesInput").value = "";
    $("statusFeedback").textContent = "";
    $("rack").classList.remove("alert");
    FIELDS.forEach((f) => $(`field-${f.key}`).classList.remove("is-missing"));
    saveDraft();
    document.querySelectorAll(".plate").forEach((p) => p.getAnimations && p.getAnimations().forEach((a) => a.cancel()));
    sync();
    $("resetBtn").disabled = false;
  });
  $("notesInput").addEventListener("input", (e) => { state.notes = e.target.value; saveDraft(); sync(); });
  $("profileForm").addEventListener("submit", (e) => e.preventDefault());
  $("openReviewBtn").addEventListener("click", () => $("reviewDrawer").showModal());
  $("closeReviewBtn").addEventListener("click", () => $("reviewDrawer").close());
  $("reviewDrawer").addEventListener("click", (e) => { if (e.target === $("reviewDrawer")) $("reviewDrawer").close(); });
  $("codeForm").addEventListener("submit", verifyCode);
  $("reviewSubmitForm").addEventListener("submit", publishReview);
  addEventListener("online", () => { setOnline(); loadReviews(); });
  addEventListener("offline", setOnline);
})();
