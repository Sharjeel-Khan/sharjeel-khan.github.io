//
// Hidden Easter Eggs & Trophies Discovery Tracker
//

(function () {
  const STORAGE_KEY = "smkhan_easter_eggs_v1";
  const registry = [];
  let activeOverlay = null;
  let activeCleanup = null;
  let toastTimer = null;
  let sharedAudioCtx = null;

  const playTone = (freq, duration = 0.28, type = "sine", gainPeak = 0.12, delay = 0) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
      if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume();
      const start = sharedAudioCtx.currentTime + delay;
      const osc = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(sharedAudioCtx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch (_) {
      // ignore blocked audio contexts
    }
  };

  const playChord = (freqs, duration = 0.65, type = "sine", gainPeak = 0.08, stagger = 0.05) => {
    freqs.forEach((f, idx) => playTone(f, duration, type, gainPeak, idx * stagger));
  };

  const getDiscovered = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch (_) {
      return new Set();
    }
  };

  const saveDiscovered = (set) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {
      // ignore storage quota errors
    }
  };

  const showTrophyToast = (eggTitle, foundCount, totalCount) => {
    let toast = document.getElementById("ee-trophy-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "ee-trophy-toast";
      toast.className = "ee-trophy-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.innerHTML = "";
    const icon = document.createElement("span");
    icon.className = "ee-toast-icon";
    icon.textContent = "★";
    const textWrap = document.createElement("div");
    textWrap.className = "ee-toast-text";
    const top = document.createElement("div");
    top.className = "ee-toast-title";
    top.textContent = `Secret Found · ${foundCount} / ${totalCount}`;
    const sub = document.createElement("div");
    sub.className = "ee-toast-sub";
    sub.textContent = eggTitle;
    textWrap.appendChild(top);
    textWrap.appendChild(sub);
    toast.appendChild(icon);
    toast.appendChild(textWrap);

    toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 3400);
  };

  const closeActive = () => {
    if (activeCleanup) {
      try {
        activeCleanup();
      } catch (_) {
        // ignore cleanup errors
      }
      activeCleanup = null;
    }
    if (activeOverlay && activeOverlay.parentNode) {
      activeOverlay.parentNode.removeChild(activeOverlay);
    }
    activeOverlay = null;
  };

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && activeOverlay) {
      e.preventDefault();
      closeActive();
    }
  });

  const mountOverlay = (className, innerHTML, options = {}) => {
    closeActive();
    const overlay = document.createElement("div");
    overlay.className = `ee-overlay ${className || ""}`.trim();
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    if (options.label) overlay.setAttribute("aria-label", options.label);
    overlay.innerHTML = innerHTML;

    if (!options.noCloseButton) {
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "ee-close-btn";
      closeBtn.setAttribute("aria-label", "Close");
      closeBtn.innerHTML = "&times;";
      closeBtn.addEventListener("click", closeActive);
      overlay.appendChild(closeBtn);
    }

    if (options.closeOnBackdrop !== false) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeActive();
      });
    }

    document.body.appendChild(overlay);
    activeOverlay = overlay;
    if (typeof options.onCleanup === "function") {
      activeCleanup = options.onCleanup;
    }
    return overlay;
  };

  const discover = (id) => {
    const egg = registry.find((e) => e.id === id);
    if (!egg) return;
    const discovered = getDiscovered();
    if (!discovered.has(id)) {
      discovered.add(id);
      saveDiscovered(discovered);
      showTrophyToast(egg.title, discovered.size, registry.length);
    }
  };

  const register = (egg) => {
    if (!egg || !egg.id) return;
    registry.push(egg);
  };

  const launch = (id) => {
    const egg = registry.find((e) => e.id === id);
    if (!egg) return false;
    discover(id);
    egg.run();
    return true;
  };

  const showTrophies = () => {
    const discovered = getDiscovered();
    const total = registry.length;
    const rowsHtml = registry
      .map((egg) => {
        const found = discovered.has(egg.id);
        return `
          <div class="ee-trophy-row ${found ? "is-found" : ""}">
            <div class="ee-trophy-main">
              <span class="ee-trophy-badge">${found ? "★" : "?"}</span>
              <div>
                <div class="ee-trophy-name">${found ? egg.title : "Locked Secret"}</div>
                <div class="ee-trophy-hint">${found ? `Command: ${egg.aliases[0]}` : egg.hint}</div>
              </div>
            </div>
            ${
              found
                ? `<button type="button" class="ee-trophy-replay" data-ee-replay="${egg.id}">Replay</button>`
                : `<span class="ee-trophy-locked">Locked</span>`
            }
          </div>
        `;
      })
      .join("");

    const overlay = mountOverlay(
      "ee-trophies-overlay",
      `
        <div class="ee-trophies-card">
          <div class="ee-trophies-head">
            <div>
              <div class="ee-trophies-eyebrow">Hidden Discovery Tracker</div>
              <h3 class="ee-trophies-title">Easter Eggs · ${discovered.size} / ${total}</h3>
            </div>
          </div>
          <div class="ee-trophies-list">${rowsHtml || '<div class="ee-trophy-hint">No secrets registered yet.</div>'}</div>
          <div class="ee-trophies-foot">
            <span>Hunt subtle clues tucked around the page, or type commands in <strong>&gt;_ Terminal</strong>.</span>
            <button type="button" class="ee-trophies-done">Close</button>
          </div>
        </div>
      `,
      { label: "Hidden Easter Eggs Tracker" }
    );

    overlay.querySelectorAll("[data-ee-replay]").forEach((btn) => {
      btn.addEventListener("click", () => launch(btn.dataset.eeReplay));
    });
    const doneBtn = overlay.querySelector(".ee-trophies-done");
    if (doneBtn) doneBtn.addEventListener("click", closeActive);
  };

  const matchQuery = (query) => {
    const q = (query || "").trim().toLowerCase();
    if (!q) return [];
    const results = [];

    if (
      "trophies".includes(q) ||
      "secrets".includes(q) ||
      "easter eggs".includes(q) ||
      "achievements".includes(q)
    ) {
      const discovered = getDiscovered();
      results.push({
        group: "Hidden Secrets",
        icon: "★",
        title: `Easter Egg Trophies (${discovered.size} / ${registry.length})`,
        hint: "Tracker",
        keywords: "trophies secrets easter eggs achievements",
        run: showTrophies,
      });
    }

    registry.forEach((egg) => {
      const hay = `${egg.title} ${egg.aliases.join(" ")}`.toLowerCase();
      if (hay.includes(q) || egg.aliases.some((a) => a === q)) {
        results.push({
          group: "Hidden Secrets",
          icon: "★",
          title: egg.title,
          hint: egg.aliases[0],
          keywords: hay,
          run: () => launch(egg.id),
        });
      }
    });

    return results;
  };

  window.EASTER_EGGS = {
    register,
    launch,
    discover,
    closeActive,
    mountOverlay,
    showTrophies,
    matchQuery,
    getDiscovered,
  };

  // ── 1. One Piece WANTED Bounty Poster ──────────────────────────────────
  register({
    id: "onepiece",
    title: "One Piece · WANTED Poster",
    aliases: ["bounty", "onepiece", "one piece", "wanted", "laughtale"],
    hint: "A famous manga mentioned in About Me — or ask for a bounty.",
    run: () => {
      mountOverlay(
        "ee-onepiece-overlay",
        `
          <div class="op-poster">
            <div class="op-wanted"><span class="op-stretch">WANTED</span></div>
            <div class="op-photo-frame">
              <img class="op-photo" src="assets/img/profile.png" alt="Sharjeel Khan wanted poster portrait" />
            </div>
            <div class="op-dead-alive"><span class="op-stretch">DEAD OR ALIVE</span></div>
            <div class="op-name"><span class="op-stretch">SHARJEEL KHAN</span></div>
            <div class="op-bounty-row">
              <svg class="op-berry-svg" viewBox="0 0 26 32" aria-label="Berry">
                <line x1="9" y1="1" x2="9" y2="31" stroke="#2b1b0e" stroke-width="2.4" />
                <line x1="15" y1="1" x2="15" y2="31" stroke="#2b1b0e" stroke-width="2.4" />
                <path d="M6 6 H16 C21 6 22 10 21 13 C20 15 18 16 16 16 C20 16 23 18 23 22 C23 26 20 28 15 28 H6 Z" fill="none" stroke="#2b1b0e" stroke-width="2.6" stroke-linejoin="round" />
              </svg>
              <span class="op-bounty op-stretch">3,000,000,000-</span>
            </div>
            <div class="op-footer">
              <div class="op-marine"><span class="op-stretch">MARINE</span></div>
            </div>
          </div>
        `,
        { label: "One Piece Wanted Poster" }
      );
    },
  });

  window.addEventListener("DOMContentLoaded", () => {
    const opTrigger = document.getElementById("ee-trigger-onepiece");
    if (opTrigger) {
      opTrigger.addEventListener("click", () => launch("onepiece"));
      opTrigger.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          launch("onepiece");
        }
      });
    }
  });

  // ── 2. Clair Obscur: Expedition 33 ─────────────────────────────────────
  register({
    id: "expedition33",
    title: "Clair Obscur: Expedition 33",
    aliases: ["33", "expedition", "expedition33", "clair obscur", "gommage"],
    hint: "The number painted on the monolith — for those who come after.",
    run: () => {
      const petals = Array.from({ length: 18 }, (_, i) => {
        const left = (i * 11 + 4) % 94;
        const bottom = (i % 4) * 14;
        const dur = (3.6 + (i % 4) * 0.85).toFixed(1);
        const del = ((i % 6) * 0.45).toFixed(1);
        const kind = i % 3 === 0 ? "e33-petal-crimson" : "e33-petal-gold";
        return `<span class="e33-petal ${kind}" style="left:${left}%;bottom:${bottom}%;--e33-dur:${dur}s;--e33-del:${del}s" aria-hidden="true"></span>`;
      }).join("");

      mountOverlay(
        "ee-e33-overlay",
        `
          ${petals}
          <div class="e33-card">
            <span class="e33-ornament e33-ornament-top" aria-hidden="true">✦</span>
            <span class="e33-ornament e33-ornament-bottom" aria-hidden="true">✦</span>
            <div class="e33-eyebrow">Clair Obscur</div>
            <div class="e33-numeral">33</div>
            <div class="e33-divider" aria-hidden="true">
              <span class="e33-divider-line"></span>
              <span class="e33-divider-diamond">◆</span>
              <span class="e33-divider-line"></span>
            </div>
            <div class="e33-subtitle">Expedition 33</div>
            <p class="e33-quote">&ldquo;For those who come after.&rdquo;</p>
          </div>
        `,
        { label: "Clair Obscur: Expedition 33" }
      );
    },
  });

  // ── 3. Legend of Zelda · 6-Game Interactive Hub ───────────────────────
  const KOROK_KEY = "smkhan_korok_seeds";
  const getKorokCount = () => {
    try {
      const n = parseInt(localStorage.getItem(KOROK_KEY) || "0", 10);
      return Number.isFinite(n) ? Math.max(0, Math.min(900, n)) : 0;
    } catch (_) {
      return 0;
    }
  };
  const nextKorokCount = () => {
    const next = Math.min(900, getKorokCount() + 1);
    try {
      localStorage.setItem(KOROK_KEY, String(next));
    } catch (_) {
      // ignore storage errors
    }
    return next;
  };

  const ZELDA_TABS = [
    { id: "botw", label: "Breath of the Wild" },
    { id: "totk", label: "Tears of the Kingdom" },
    { id: "oot", label: "Ocarina of Time" },
    { id: "ss", label: "Skyward Sword" },
    { id: "la", label: "Link\u2019s Awakening" },
    { id: "eow", label: "Echoes of Wisdom" },
  ];

  const OOT_NOTES = [
    { id: "A", label: "A", freq: 587.33, y: 78 },
    { id: "D", label: "\u25BC", freq: 698.46, y: 62 },
    { id: "R", label: "\u25B6", freq: 880.0, y: 46 },
    { id: "L", label: "\u25C0", freq: 987.77, y: 30 },
    { id: "U", label: "\u25B2", freq: 1174.66, y: 14 },
  ];

  const OOT_SONGS = [
    { seq: "ADUADU", effect: "storm", msg: "\u266A Song of Storms! Rain pours across Hyrule!" },
    { seq: "LURLUR", effect: "lullaby", msg: "\u266A Zelda\u2019s Lullaby! The Royal Crest shimmers gold." },
    { seq: "RADRAD", effect: "time", msg: "\u266A Song of Time! Blue temporal chimes echo." },
  ];

  const LA_INSTRUMENTS = [
    { id: 0, name: "Cello", icon: "\uD83C\uDFBB", freq: 261.63 },
    { id: 1, name: "Horn", icon: "\uD83D\uDC1A", freq: 293.66 },
    { id: 2, name: "Bell", icon: "\uD83D\uDD14", freq: 329.63 },
    { id: 3, name: "Harp", icon: "\uD83E\uDE95", freq: 392.0 },
    { id: 4, name: "Marimba", icon: "\uD83E\uDE98", freq: 440.0 },
    { id: 5, name: "Triangle", icon: "\uD83D\uDD3A", freq: 523.25 },
    { id: 6, name: "Organ", icon: "\uD83C\uDFB9", freq: 587.33 },
    { id: 7, name: "Drum", icon: "\uD83E\uDD41", freq: 659.25 },
  ];

  const EOW_ECHOES = [
    { id: "bed", name: "Old Bed", cost: 1, icon: "\uD83D\uDECF\uFE0F" },
    { id: "tramp", name: "Trampoline", cost: 1, icon: "\uD83D\uDFE0" },
    { id: "water", name: "Water Block", cost: 1, icon: "\uD83D\uDFE6" },
    { id: "igni", name: "Ignizol", cost: 2, icon: "\uD83D\uDD25" },
  ];

  register({
    id: "totk",
    title: "Legend of Zelda · 6-Game Hub",
    aliases: [
      "zelda",
      "korok",
      "totk",
      "botw",
      "ocarina",
      "oot",
      "skyward",
      "awakening",
      "echoes",
      "yahaha",
      "hyrule",
    ],
    hint: "Toggle across BotW, TotK, Ocarina of Time, Skyward Sword, Link\u2019s Awakening & Echoes of Wisdom.",
    run: () => {
      const z = {
        tab: "totk",
        botwRune: "stasis",
        botwHits: 0,
        botwLaunched: false,
        botwBomb: false,
        botwBlast: false,
        totkPopped: false,
        totkSeeds: getKorokCount(),
        totkRecall: false,
        ootBuf: [],
        ootEffect: null,
        ootMsg: "Play notes (clicks or Arrow keys + A) \u2014 try Song of Storms: A \u25BC \u25B2 A \u25BC \u25B2",
        ssCharge: 40,
        laLit: new Set(),
        eowType: "bed",
        eowPlaced: [],
      };

      const onKeyDown = (e) => {
        if (z.tab !== "oot") return;
        const map = { a: "A", A: "A", ArrowDown: "D", ArrowRight: "R", ArrowLeft: "L", ArrowUp: "U" };
        if (map[e.key]) {
          e.preventDefault();
          pushOotNote(map[e.key]);
        }
      };

      const overlay = mountOverlay("ee-totk-overlay", '<div data-z-root></div>', {
        label: "Legend of Zelda 6-Game Interactive Hub",
        onCleanup: () => {
          document.removeEventListener("keydown", onKeyDown);
        },
      });
      document.addEventListener("keydown", onKeyDown);
      const root = overlay.querySelector("[data-z-root]");

      const pushOotNote = (id) => {
        const meta = OOT_NOTES.find((n) => n.id === id);
        if (!meta) return;
        playTone(meta.freq, 0.3, "sine", 0.13);
        z.ootBuf.push(id);
        if (z.ootBuf.length > 6) z.ootBuf.shift();
        const joined = z.ootBuf.join("");
        const match = OOT_SONGS.find((s) => joined.endsWith(s.seq));
        if (match) {
          z.ootEffect = match.effect;
          z.ootMsg = match.msg;
          playChord([587.33, 783.99, 1174.66], 0.55, "sine", 0.08, 0.06);
        }
        renderZelda();
      };

      const tabsHtml = () => `
        <div class="zelda-tabs">
          ${ZELDA_TABS.map(
            (t) =>
              `<button type="button" class="zelda-tab ${z.tab === t.id ? "is-active" : ""}" data-z-tab="${t.id}">${t.label}</button>`
          ).join("")}
        </div>
      `;

      const renderZelda = () => {
        if (!root) return;
        overlay.classList.toggle("is-eow", z.tab === "eow");

        if (z.tab === "eow") {
          const usedTri = z.eowPlaced.reduce((s, e) => s + e.cost, 0);
          const triStr =
            "\u25B2".repeat(Math.max(0, 3 - usedTri)) + "\u25B3".repeat(Math.min(3, usedTri));
          root.innerHTML = `
            <div class="eow-stage" data-eow-stage>
              ${z.eowPlaced
                .map((p) => {
                  const meta = EOW_ECHOES.find((m) => m.id === p.type);
                  return `<div class="eow-echo" style="left:${p.x}px;top:${p.y}px"><span class="eow-echo-icon">${meta.icon}</span><span class="eow-echo-name">${meta.name}</span></div>`;
                })
                .join("")}
            </div>
            <div class="eow-top-bar">
              ${tabsHtml()}
              <div class="eow-tri-pill">\u2728 Tri: ${triStr} &middot; Click anywhere on the page to summon Echoes!</div>
            </div>
            <div class="eow-bottom-bar">
              ${EOW_ECHOES.map(
                (e) =>
                  `<button type="button" class="zelda-btn ${z.eowType === e.id ? "zelda-btn-gold" : ""}" data-eow-type="${e.id}">${e.icon} ${e.name} (${e.cost}\u25B2)</button>`
              ).join("")}
              <button type="button" class="zelda-btn" data-eow-clear>Clear</button>
            </div>
          `;
          bindZeldaEvents();
          return;
        }

        let bodyHtml = "";

        if (z.tab === "botw") {
          const col = z.botwHits >= 5 ? "#ef4444" : z.botwHits >= 3 ? "#f97316" : "#facc15";
          bodyHtml = `
            <div class="zelda-btn-row">
              <button type="button" class="zelda-btn ${z.botwRune === "stasis" ? "zelda-btn-gold" : ""}" data-botw-rune="stasis">Stasis</button>
              <button type="button" class="zelda-btn ${z.botwRune === "bomb" ? "zelda-btn-cyan" : ""}" data-botw-rune="bomb">Remote Bomb</button>
            </div>
            ${
              z.botwRune === "stasis"
                ? `
                  <p class="zelda-sub">Click the frozen boulder repeatedly to build kinetic energy, then launch!</p>
                  <div class="botw-stage" style="--botw-col:${col}">
                    <button type="button" class="botw-boulder ${z.botwLaunched ? "is-launched" : ""}" data-botw-hit>
                      <span>STASIS</span>
                      <span>${z.botwHits} HITS</span>
                    </button>
                    ${
                      z.botwHits > 0 && !z.botwLaunched
                        ? `<span class="botw-arrow" style="transform:scale(${(1 + z.botwHits * 0.12).toFixed(2)})">&rarr;</span>`
                        : ""
                    }
                  </div>
                  <button type="button" class="zelda-btn zelda-btn-gold" data-botw-launch>
                    ${z.botwLaunched ? "Reset Boulder" : "Release Stasis!"}
                  </button>
                `
                : `
                  <p class="zelda-sub">Spawn a glowing Sheikah Remote Bomb and detonate it!</p>
                  <div class="botw-stage">
                    ${z.botwBlast ? '<div class="botw-blast"></div>' : ""}
                    ${z.botwBomb ? '<div class="botw-bomb">BOMB</div>' : '<span class="zelda-sub">No bomb active</span>'}
                  </div>
                  <div class="zelda-btn-row">
                    <button type="button" class="zelda-btn zelda-btn-cyan" data-botw-spawn>Drop Bomb</button>
                    <button type="button" class="zelda-btn zelda-btn-red" data-botw-det ${z.botwBomb ? "" : "disabled"}>Detonate!</button>
                  </div>
                `
            }
          `;
        } else if (z.tab === "totk") {
          bodyHtml = `
            ${z.totkRecall ? '<div class="totk-recall-ring"></div>' : ""}
            <div class="zelda-btn-row">
              <span class="zelda-eyebrow">Korok Seeds: ${z.totkSeeds} / 900</span>
              <button type="button" class="zelda-btn ${z.totkRecall ? "zelda-btn-gold" : ""}" data-totk-recall>
                Recall ${z.totkRecall ? "ON" : "OFF"}
              </button>
            </div>
            ${
              !z.totkPopped
                ? `
                  <button type="button" class="totk-balloon-btn" data-totk-pop>
                    <span class="totk-balloon-orb" aria-hidden="true">\uD83C\uDFAF</span>
                    <span class="zelda-btn zelda-btn-gold">Pop Korok Balloon!</span>
                  </button>
                  <p class="zelda-sub">Spot the floating Hyrule target to uncover a hidden Korok.</p>
                `
                : `
                  <div class="totk-dialog-inner">
                    <div class="zelda-eyebrow">Korok &middot; Tears of the Kingdom</div>
                    <p class="totk-quote">&ldquo;Yahaha! You found me!&rdquo;</p>
                    <p class="totk-sub">You received a Korok Seed! (${z.totkSeeds} / 900)</p>
                    <button type="button" class="zelda-btn zelda-btn-gold" data-totk-again>Find Another Korok</button>
                  </div>
                `
            }
          `;
        } else if (z.tab === "oot") {
          bodyHtml = `
            <div class="zelda-eyebrow">Ocarina of Time &middot; Interactive Flute</div>
            <p class="zelda-sub">${z.ootMsg}</p>
            <div class="oot-staff">
              <svg viewBox="0 0 360 96" width="100%" height="100%" aria-hidden="true">
                <line x1="10" y1="20" x2="350" y2="20" stroke="#475569" stroke-width="1.2" />
                <line x1="10" y1="36" x2="350" y2="36" stroke="#475569" stroke-width="1.2" />
                <line x1="10" y1="52" x2="350" y2="52" stroke="#475569" stroke-width="1.2" />
                <line x1="10" y1="68" x2="350" y2="68" stroke="#475569" stroke-width="1.2" />
                <line x1="10" y1="84" x2="350" y2="84" stroke="#475569" stroke-width="1.2" />
                ${z.ootBuf
                  .map((nId, i) => {
                    const n = OOT_NOTES.find((x) => x.id === nId);
                    const x = 44 + i * 52;
                    const fill = n.id === "A" ? "#0284c7" : "#facc15";
                    const fg = n.id === "A" ? "#ffffff" : "#0f172a";
                    return `<circle cx="${x}" cy="${n.y}" r="12" fill="${fill}" stroke="#ffffff" stroke-width="1.5"/><text x="${x}" y="${n.y + 4}" text-anchor="middle" font-size="12" font-weight="900" fill="${fg}">${n.label}</text>`;
                  })
                  .join("")}
              </svg>
            </div>
            <div class="oot-notes-row">
              ${OOT_NOTES.map(
                (n) =>
                  `<button type="button" class="oot-note-btn ${n.id === "A" ? "is-a" : ""}" data-oot-note="${n.id}">${n.label}</button>`
              ).join("")}
            </div>
            <div class="zelda-btn-row">
              <button type="button" class="zelda-btn" data-oot-auto="ADUADU">Song of Storms</button>
              <button type="button" class="zelda-btn" data-oot-auto="LURLUR">Zelda\u2019s Lullaby</button>
              <button type="button" class="zelda-btn" data-oot-auto="RADRAD">Song of Time</button>
              <button type="button" class="zelda-btn" data-oot-clear>Clear</button>
            </div>
          `;
        } else if (z.tab === "ss") {
          const ready = z.ssCharge >= 100;
          bodyHtml = `
            <div class="zelda-eyebrow">${
              ready ? "\u2726 Skyward Strike Charged \u2014 Unleash! \u2726" : `Raise Master Sword Skyward (${z.ssCharge}%)`
            }</div>
            <svg viewBox="0 0 120 205" width="110" height="175" style="filter:drop-shadow(0 0 ${Math.round(
              z.ssCharge * 0.34
            )}px ${ready ? "#fde047" : "#38bdf8"})" aria-hidden="true">
              <polygon points="60,8 70,26 67,138 53,138 50,26" fill="${ready ? "#fef9c3" : "#e0f2fe"}" stroke="${ready ? "#f59e0b" : "#38bdf8"}" stroke-width="2.5" />
              <line x1="60" y1="14" x2="60" y2="136" stroke="${ready ? "#fbbf24" : "#7dd3fc"}" stroke-width="2" />
              <path d="M26 140 Q60 122 94 140 L84 154 Q60 142 36 154 Z" fill="#2563eb" stroke="#93c5fd" stroke-width="2" />
              <polygon points="60,134 66,142 60,150 54,142" fill="#fbbf24" />
              <rect x="55" y="150" width="10" height="34" rx="3" fill="#1e3a8a" stroke="#60a5fa" stroke-width="1.5" />
              <circle cx="60" cy="190" r="7" fill="#fbbf24" />
            </svg>
            <div class="ss-bar-track"><div class="ss-bar-fill ${ready ? "is-ready" : ""}" style="width:${z.ssCharge}%"></div></div>
            <div class="zelda-btn-row">
              <button type="button" class="zelda-btn zelda-btn-cyan" data-ss-charge>Raise Sword (+30%)</button>
              <button type="button" class="zelda-btn zelda-btn-gold" data-ss-fire ${ready ? "" : "disabled"}>Unleash Skyward Strike!</button>
            </div>
          `;
        } else if (z.tab === "la") {
          const awake = z.laLit.size >= 8;
          bodyHtml = `
            <div class="zelda-eyebrow">${
              awake ? "\u2726 The Wind Fish Awakens! \u2726" : `Ballad of the Wind Fish (${z.laLit.size} / 8 Instruments)`
            }</div>
            ${
              awake
                ? '<div class="la-windfish-wrap"><div style="font-size:2.8rem">\uD83D\uDC0B\u2728</div><p class="zelda-sub"><em>&ldquo;Koholint Island... a dream remembered.&rdquo;</em></p></div>'
                : '<div class="la-egg">Wind Fish<br/>Egg</div>'
            }
            <div class="la-grid">
              ${LA_INSTRUMENTS.map(
                (ins) => `
                  <button type="button" class="la-inst ${z.laLit.has(ins.id) ? "is-lit" : ""}" data-la-inst="${ins.id}">
                    <div class="la-inst-icon">${ins.icon}</div>
                    <div>${ins.name}</div>
                  </button>
                `
              ).join("")}
            </div>
            <div class="zelda-btn-row">
              <button type="button" class="zelda-btn zelda-btn-gold" data-la-all>Play Full Ballad</button>
              <button type="button" class="zelda-btn" data-la-reset>Reset</button>
            </div>
          `;
        }

        const rainHtml =
          z.tab === "oot" && z.ootEffect === "storm"
            ? `<div class="oot-rain" aria-hidden="true">${Array.from({ length: 30 }, (_, i) => {
                const left = (i * 3.4) % 99;
                const dur = (0.75 + (i % 4) * 0.18).toFixed(2);
                const del = ((i % 7) * 0.14).toFixed(2);
                return `<span class="oot-drop" style="left:${left}%;--oot-dur:${dur}s;--oot-del:${del}s"></span>`;
              }).join("")}</div>`
            : "";

        root.innerHTML = `
          ${rainHtml}
          <div class="zelda-shell">
            ${tabsHtml()}
            <div class="zelda-body">${bodyHtml}</div>
          </div>
        `;
        bindZeldaEvents();
      };

      const bindZeldaEvents = () => {
        root.querySelectorAll("[data-z-tab]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            z.tab = btn.dataset.zTab;
            renderZelda();
          });
        });

        // BotW
        root.querySelectorAll("[data-botw-rune]").forEach((btn) => {
          btn.addEventListener("click", () => {
            z.botwRune = btn.dataset.botwRune;
            renderZelda();
          });
        });
        const hitBtn = root.querySelector("[data-botw-hit]");
        if (hitBtn) {
          hitBtn.addEventListener("click", () => {
            if (!z.botwLaunched) {
              z.botwHits = Math.min(8, z.botwHits + 1);
              playTone(320 + z.botwHits * 65, 0.14, "triangle", 0.12);
              renderZelda();
            }
          });
        }
        const launchBtn = root.querySelector("[data-botw-launch]");
        if (launchBtn) {
          launchBtn.addEventListener("click", () => {
            if (z.botwLaunched) {
              z.botwLaunched = false;
              z.botwHits = 0;
            } else {
              z.botwLaunched = true;
              playTone(180, 0.28, "sawtooth", 0.08);
            }
            renderZelda();
          });
        }
        const spawnBtn = root.querySelector("[data-botw-spawn]");
        if (spawnBtn) {
          spawnBtn.addEventListener("click", () => {
            z.botwBomb = true;
            z.botwBlast = false;
            playTone(520, 0.15, "sine", 0.1);
            renderZelda();
          });
        }
        const detBtn = root.querySelector("[data-botw-det]");
        if (detBtn) {
          detBtn.addEventListener("click", () => {
            if (!z.botwBomb) return;
            z.botwBomb = false;
            z.botwBlast = true;
            playTone(110, 0.36, "sawtooth", 0.12);
            renderZelda();
            setTimeout(() => {
              z.botwBlast = false;
              if (activeOverlay === overlay && z.tab === "botw") renderZelda();
            }, 650);
          });
        }

        // TotK
        const popBtn = root.querySelector("[data-totk-pop]");
        if (popBtn) {
          popBtn.addEventListener("click", () => {
            z.totkPopped = true;
            z.totkSeeds = nextKorokCount();
            playChord([659.25, 880, 1046.5], 0.35, "sine", 0.1, 0.05);
            renderZelda();
          });
        }
        const againBtn = root.querySelector("[data-totk-again]");
        if (againBtn) {
          againBtn.addEventListener("click", () => {
            z.totkPopped = false;
            renderZelda();
          });
        }
        const recallBtn = root.querySelector("[data-totk-recall]");
        if (recallBtn) {
          recallBtn.addEventListener("click", () => {
            z.totkRecall = !z.totkRecall;
            playTone(z.totkRecall ? 740 : 520, 0.22, "triangle", 0.1);
            renderZelda();
          });
        }

        // OoT
        root.querySelectorAll("[data-oot-note]").forEach((btn) => {
          btn.addEventListener("click", () => pushOotNote(btn.dataset.ootNote));
        });
        root.querySelectorAll("[data-oot-auto]").forEach((btn) => {
          btn.addEventListener("click", () => {
            z.ootBuf = [];
            const seq = btn.dataset.ootAuto.split("");
            seq.forEach((n, idx) => {
              setTimeout(() => {
                if (activeOverlay === overlay && z.tab === "oot") pushOotNote(n);
              }, idx * 200);
            });
          });
        });
        const ootClear = root.querySelector("[data-oot-clear]");
        if (ootClear) {
          ootClear.addEventListener("click", () => {
            z.ootBuf = [];
            z.ootEffect = null;
            z.ootMsg = "Play notes (clicks or Arrow keys + A) \u2014 try Song of Storms: A \u25BC \u25B2 A \u25BC \u25B2";
            renderZelda();
          });
        }

        // Skyward Sword
        const ssCharge = root.querySelector("[data-ss-charge]");
        if (ssCharge) {
          ssCharge.addEventListener("click", () => {
            z.ssCharge = Math.min(100, z.ssCharge + 30);
            playTone(420 + z.ssCharge * 5, 0.22, "triangle", 0.1);
            renderZelda();
          });
        }
        const ssFire = root.querySelector("[data-ss-fire]");
        if (ssFire) {
          ssFire.addEventListener("click", () => {
            z.ssCharge = 0;
            playChord([659.25, 987.77, 1318.5], 0.55, "sine", 0.11, 0.04);
            const beam = document.createElement("div");
            beam.className = "ss-beam";
            overlay.appendChild(beam);
            setTimeout(() => {
              if (beam.parentNode) beam.parentNode.removeChild(beam);
            }, 780);
            renderZelda();
          });
        }

        // Link's Awakening
        root.querySelectorAll("[data-la-inst]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = Number(btn.dataset.laInst);
            z.laLit.add(id);
            playTone(LA_INSTRUMENTS[id].freq, 0.34, "triangle", 0.12);
            renderZelda();
          });
        });
        const laAll = root.querySelector("[data-la-all]");
        if (laAll) {
          laAll.addEventListener("click", () => {
            LA_INSTRUMENTS.forEach((ins, idx) => {
              setTimeout(() => {
                if (activeOverlay === overlay && z.tab === "la") {
                  z.laLit.add(ins.id);
                  playTone(ins.freq, 0.32, "triangle", 0.11);
                  renderZelda();
                }
              }, idx * 140);
            });
          });
        }
        const laReset = root.querySelector("[data-la-reset]");
        if (laReset) {
          laReset.addEventListener("click", () => {
            z.laLit = new Set();
            renderZelda();
          });
        }

        // Echoes of Wisdom
        root.querySelectorAll("[data-eow-type]").forEach((btn) => {
          btn.addEventListener("click", (e) => {
            e.stopPropagation();
            z.eowType = btn.dataset.eowType;
            renderZelda();
          });
        });
        const eowClear = root.querySelector("[data-eow-clear]");
        if (eowClear) {
          eowClear.addEventListener("click", (e) => {
            e.stopPropagation();
            z.eowPlaced = [];
            renderZelda();
          });
        }
        const eowStage = root.querySelector("[data-eow-stage]");
        if (eowStage) {
          eowStage.addEventListener("click", (e) => {
            const meta = EOW_ECHOES.find((m) => m.id === z.eowType);
            if (!meta) return;
            z.eowPlaced.push({ type: meta.id, x: e.clientX, y: e.clientY, cost: meta.cost });
            while (z.eowPlaced.reduce((s, item) => s + item.cost, 0) > 3 && z.eowPlaced.length > 1) {
              z.eowPlaced.shift();
            }
            playTone(740, 0.16, "sine", 0.1);
            renderZelda();
          });
        }
      };

      renderZelda();
    },
  });

  // ── 4. God of War (2018) · Norse Rune Tablet ──────────────────────────
  const GOW_RUNES = [
    {
      runes: "ᛗᛁᛞᚷᚨᚱᛞ",
      text: "MIDGARD",
      quote: "The cycle ends here. We must be better than this.",
    },
    {
      runes: "ᛒᛟᚤ",
      text: "BOY.",
      quote: "Read it, boy.",
    },
    {
      runes: "ᛃᛟᛏᚢᚾᚺᛖᛁᛗ",
      text: "JÖTUNHEIM",
      quote: "To the highest peak in all the realms.",
    },
    {
      runes: "ᚨᛚᚠᚺᛖᛁᛗ",
      text: "ALFHEIM",
      quote: "Do not be sorry. Be better.",
    },
    {
      runes: "ᚹᚨᛚᚺᚨᛚᛚᚨ",
      text: "VALHALLA",
      quote: "Keep your expectations low, boy, and you will never be disappointed.",
    },
  ];
  let gowIndex = 0;

  register({
    id: "gow",
    title: "God of War · Norse Rune Tablet",
    aliases: ["boy", "gow", "runes", "kratos", "midgard"],
    hint: "Read it, boy.",
    run: () => {
      const renderContent = (idx) => {
        const entry = GOW_RUNES[idx];
        return `
          <div class="gow-tablet">
            <div class="gow-eyebrow">Elder Futhark &middot; Nine Realms</div>
            <div class="gow-runes" data-gow-runes>${entry.runes}</div>
            <div class="gow-divider" aria-hidden="true"></div>
            <div class="gow-translation" data-gow-text>${entry.text}</div>
            <p class="gow-quote" data-gow-quote>&ldquo;${entry.quote}&rdquo;</p>
            <button type="button" class="gow-next-btn" data-gow-next>Translate Next Rune &rarr;</button>
          </div>
        `;
      };

      const overlay = mountOverlay("ee-gow-overlay", renderContent(gowIndex), {
        label: "God of War Norse Rune Tablet",
      });

      const nextBtn = overlay.querySelector("[data-gow-next]");
      const runesEl = overlay.querySelector("[data-gow-runes]");
      const textEl = overlay.querySelector("[data-gow-text]");
      const quoteEl = overlay.querySelector("[data-gow-quote]");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          gowIndex = (gowIndex + 1) % GOW_RUNES.length;
          const entry = GOW_RUNES[gowIndex];
          if (runesEl) runesEl.textContent = entry.runes;
          if (textEl) textEl.textContent = entry.text;
          if (quoteEl) quoteEl.textContent = `\u201C${entry.quote}\u201D`;
        });
      }
    },
  });

  // ── 5. Portal 2 · Interactive Blue & Orange Portals ───────────────────
  const COMPANION_CUBE_SVG = `
    <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="8" fill="#cbd5e1" stroke="#475569" stroke-width="3" />
      <rect x="14" y="14" width="36" height="36" rx="4" fill="#94a3b8" stroke="#334155" stroke-width="2" />
      <rect x="4" y="4" width="14" height="14" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="2" />
      <rect x="46" y="4" width="14" height="14" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="2" />
      <rect x="4" y="46" width="14" height="14" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="2" />
      <rect x="46" y="46" width="14" height="14" rx="3" fill="#e2e8f0" stroke="#475569" stroke-width="2" />
      <circle cx="32" cy="32" r="11" fill="#f1f5f9" stroke="#ec4899" stroke-width="2" />
      <path d="M32 38 C26 34 25 28 29 27 C31 26.5 32 28.5 32 28.5 C32 28.5 33 26.5 35 27 C39 28 38 34 32 38 Z" fill="#ec4899" />
    </svg>
  `;

  register({
    id: "portal2",
    title: "Portal 2 · Blue & Orange Portals",
    aliases: ["portal", "portals", "portal2", "companion", "aperture"],
    hint: "Now you're thinking with portals!",
    run: () => {
      let rafId = null;
      let nextSide = "blue";
      const bluePos = { x: 18, y: 50 };
      const orangePos = { x: 82, y: 50 };

      const overlay = mountOverlay(
        "ee-portal-overlay",
        `
          <div class="portal-hud-top" data-portal-hud>
            Click or tap anywhere to fire <span class="portal-label-blue">BLUE PORTAL</span> &middot; &ldquo;Now you&rsquo;re thinking with portals!&rdquo;
          </div>
          <div class="portal-stage" data-portal-stage>
            <div class="portal-ring portal-blue" data-portal-blue style="left:18%;top:50%"></div>
            <div class="portal-ring portal-orange" data-portal-orange style="left:82%;top:50%"></div>
            <div class="portal-cube" data-portal-cube>${COMPANION_CUBE_SVG}</div>
          </div>
          <div class="portal-hud-bottom">Speedy thing goes in, speedy thing comes out.</div>
        `,
        {
          label: "Portal 2 Interactive Portals",
          closeOnBackdrop: false,
          onCleanup: () => {
            if (rafId) cancelAnimationFrame(rafId);
          },
        }
      );

      const stage = overlay.querySelector("[data-portal-stage]");
      const blueEl = overlay.querySelector("[data-portal-blue]");
      const orangeEl = overlay.querySelector("[data-portal-orange]");
      const cubeEl = overlay.querySelector("[data-portal-cube]");
      const hudEl = overlay.querySelector("[data-portal-hud]");
      const reducedMotion =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const placeCube = (t) => {
        if (!stage || !cubeEl) return;
        const rect = stage.getBoundingClientRect();
        const bx = (bluePos.x / 100) * rect.width;
        const by = (bluePos.y / 100) * rect.height;
        const ox = (orangePos.x / 100) * rect.width;
        const oy = (orangePos.y / 100) * rect.height;
        const x = bx + (ox - bx) * t;
        const y = by + (oy - by) * t;
        const edgeFade = Math.min(t / 0.14, (1 - t) / 0.14, 1);
        const scale = 0.6 + 0.45 * edgeFade;
        const deg = reducedMotion ? 0 : t * 360;
        cubeEl.style.opacity = String(Math.max(0, Math.min(1, edgeFade)));
        cubeEl.style.transform = `translate3d(${x - 26}px, ${y - 26}px, 0) rotate(${deg}deg) scale(${scale})`;
      };

      const startTime = performance.now();
      const DURATION = 2200;
      const tick = (now) => {
        const t = ((now - startTime) % DURATION) / DURATION;
        placeCube(t);
        rafId = requestAnimationFrame(tick);
      };

      if (reducedMotion) {
        placeCube(0.5);
      } else {
        rafId = requestAnimationFrame(tick);
      }

      if (stage) {
        stage.addEventListener("click", (e) => {
          const rect = stage.getBoundingClientRect();
          const px = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
          const py = Math.max(16, Math.min(84, ((e.clientY - rect.top) / rect.height) * 100));
          if (nextSide === "blue") {
            bluePos.x = px;
            bluePos.y = py;
            if (blueEl) {
              blueEl.style.left = `${px}%`;
              blueEl.style.top = `${py}%`;
            }
            nextSide = "orange";
          } else {
            orangePos.x = px;
            orangePos.y = py;
            if (orangeEl) {
              orangeEl.style.left = `${px}%`;
              orangeEl.style.top = `${py}%`;
            }
            nextSide = "blue";
          }
          if (hudEl) {
            const cls = nextSide === "blue" ? "portal-label-blue" : "portal-label-orange";
            const label = nextSide === "blue" ? "BLUE PORTAL" : "ORANGE PORTAL";
            hudEl.innerHTML = `Click or tap anywhere to fire <span class="${cls}">${label}</span> &middot; &ldquo;Now you&rsquo;re thinking with portals!&rdquo;`;
          }
          if (reducedMotion) placeCube(0.5);
        });
      }
    },
  });

  // ── 6. Destiny 2 · Floating Ghost Companion ───────────────────────────
  const D2_GHOST_LINES = [
    "Eyes up, Guardian.",
    "That wizard came from the Moon.",
    "Whether we wanted it or not, we've stepped into a war with the Cabal on Mars.",
    "Don't do that.",
    "We've woken the Hive!",
  ];
  let d2GhostIndex = 0;

  const D2_GHOST_SVG = `
    <svg class="d2-ghost-svg" viewBox="0 0 100 100" aria-hidden="true">
      <polygon points="50,4 61,27 50,35 39,27" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
      <polygon points="50,96 61,73 50,65 39,73" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
      <polygon points="4,50 27,39 35,50 27,61" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
      <polygon points="96,50 73,39 65,50 73,61" fill="#f1f5f9" stroke="#475569" stroke-width="2" />
      <polygon points="18,18 38,28 28,38" fill="#cbd5e1" stroke="#475569" stroke-width="1.5" />
      <polygon points="82,18 62,28 72,38" fill="#cbd5e1" stroke="#475569" stroke-width="1.5" />
      <polygon points="18,82 38,72 28,62" fill="#cbd5e1" stroke="#475569" stroke-width="1.5" />
      <polygon points="82,82 62,72 72,62" fill="#cbd5e1" stroke="#475569" stroke-width="1.5" />
      <circle cx="50" cy="50" r="18" fill="#1e293b" stroke="#94a3b8" stroke-width="2.5" />
      <circle cx="50" cy="50" r="9" fill="#38bdf8" />
      <circle cx="50" cy="50" r="4.5" fill="#e0f2fe" />
    </svg>
  `;

  register({
    id: "destiny2",
    title: "Destiny 2 · Ghost Companion",
    aliases: ["ghost", "destiny", "destiny2", "guardian", "little light"],
    hint: "Eyes up, Guardian.",
    run: () => {
      const overlay = mountOverlay(
        "ee-d2-overlay",
        `
          <div class="d2-wrap">
            ${D2_GHOST_SVG}
            <div class="d2-panel">
              <div class="d2-speaker">Ghost // Little Light</div>
              <p class="d2-line" data-d2-line>&ldquo;${D2_GHOST_LINES[d2GhostIndex]}&rdquo;</p>
              <button type="button" class="d2-next-btn" data-d2-next>Speak Again &rarr;</button>
            </div>
          </div>
        `,
        { label: "Destiny 2 Ghost Companion" }
      );
      const nextBtn = overlay.querySelector("[data-d2-next]");
      const lineEl = overlay.querySelector("[data-d2-line]");
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          d2GhostIndex = (d2GhostIndex + 1) % D2_GHOST_LINES.length;
          if (lineEl) lineEl.textContent = `\u201C${D2_GHOST_LINES[d2GhostIndex]}\u201D`;
        });
      }
    },
  });

  // ── 7. Persona 5 Royal · Phantom Thieves Calling Card ─────────────────
  const P5_WORDS = [
    [
      { ch: "T", cls: "p5-letter-dark", rot: -6 },
      { ch: "A", cls: "p5-letter-light", rot: 4 },
      { ch: "K", cls: "p5-letter-dark", rot: -4 },
      { ch: "E", cls: "p5-letter-light", rot: 5 },
    ],
    [
      { ch: "Y", cls: "p5-letter-dark", rot: -5 },
      { ch: "O", cls: "p5-letter-light", rot: 6 },
      { ch: "U", cls: "p5-letter-dark", rot: -3 },
      { ch: "R", cls: "p5-letter-light", rot: 4 },
    ],
    [
      { ch: "H", cls: "p5-letter-dark", rot: -7 },
      { ch: "E", cls: "p5-letter-light", rot: 3 },
      { ch: "A", cls: "p5-letter-dark", rot: -4 },
      { ch: "R", cls: "p5-letter-light", rot: 6 },
      { ch: "T", cls: "p5-letter-dark", rot: -5 },
    ],
  ];

  const P5_EMBLEM_HTML =
    '<img class="p5-emblem" src="assets/img/phantom-thieves.png" alt="Phantom Thieves of Hearts emblem" width="317" height="380" />';

  register({
    id: "persona5",
    title: "Persona 5 Royal · Calling Card",
    aliases: ["p5", "p5r", "persona", "callingcard", "phantom", "joker"],
    hint: "Take Your Heart — from the Phantom Thieves.",
    run: () => {
      const ransomHtml = P5_WORDS.map(
        (word) =>
          `<span class="p5-word">${word
            .map(
              (item) =>
                `<span class="p5-letter ${item.cls}" style="transform:rotate(${item.rot}deg)">${item.ch}</span>`
            )
            .join("")}</span>`
      ).join("");

      mountOverlay(
        "ee-p5-overlay",
        `
          <div class="p5-card">
            <div class="p5-ransom" aria-label="Take Your Heart">${ransomHtml}</div>
            ${P5_EMBLEM_HTML}
            <div class="p5-message">
              <div class="p5-salutation">To the Curious Visitor,</div>
              <p class="p5-body">
                You have wandered deep into the hidden corners of this Palace.
                We have decided to make you confess your appreciation for unforgettable worlds &mdash; and we will take your heart!
              </p>
              <div class="p5-sign">&mdash; From, <span>The Phantom Thieves of Hearts</span></div>
            </div>
          </div>
        `,
        { label: "Persona 5 Royal Phantom Thieves Calling Card" }
      );
    },
  });

  // ── 8. Hollow Knight · Hallownest Lore Tablet & Bench ─────────────────
  const HK_LORE = [
    { area: "Hallownest", text: "Higher beings, these words are for you alone." },
    { area: "The Abyss", text: "No cost too great. No mind to think. No will to break." },
    { area: "City of Tears", text: "In wilds beyond they speak your name with reverence and regret." },
    { area: "Dirtmouth", text: "Take a moment to rest upon the bench, wanderer." },
  ];
  let hkIndex = 0;

  const HK_MASK_SVG = `
    <svg class="hk-mask" viewBox="0 0 80 86" aria-hidden="true">
      <path d="M22 6 C14 18 14 34 22 44 C18 56 20 74 40 78 C60 74 62 56 58 44 C66 34 66 18 58 6 C54 18 48 26 40 26 C32 26 26 18 22 6 Z"
        fill="#f8fafc" stroke="#cbd5e1" stroke-width="2" />
      <ellipse cx="30" cy="54" rx="5.5" ry="8" fill="#090b10" />
      <ellipse cx="50" cy="54" rx="5.5" ry="8" fill="#090b10" />
    </svg>
  `;

  const HK_FLOURISH_SVG = `
    <svg class="hk-flourish" viewBox="0 0 280 24" fill="none" aria-hidden="true">
      <path d="M8 12 H112 M168 12 H272" stroke="currentColor" stroke-width="1.2" />
      <path d="M112 12 C122 4 132 4 140 12 C148 4 158 4 168 12 C158 20 148 20 140 12 C132 20 122 20 112 12 Z" stroke="currentColor" stroke-width="1.4" />
      <circle cx="140" cy="12" r="2.8" fill="currentColor" />
      <circle cx="96" cy="12" r="1.8" fill="currentColor" />
      <circle cx="184" cy="12" r="1.8" fill="currentColor" />
    </svg>
  `;

  register({
    id: "hollowknight",
    title: "Hollow Knight · Hallownest Tablet",
    aliases: ["knight", "hollow", "hollowknight", "bench", "hallownest"],
    hint: "Higher beings, these words are for you alone.",
    run: () => {
      const motes = Array.from({ length: 16 }, (_, i) => {
        const left = (i * 13 + 5) % 92;
        const bottom = (i % 4) * 14;
        const dur = (3.6 + (i % 4) * 0.9).toFixed(1);
        const del = ((i % 5) * 0.5).toFixed(1);
        return `<span class="hk-mote" style="left:${left}%;bottom:${bottom}%;--hk-dur:${dur}s;--hk-del:${del}s" aria-hidden="true"></span>`;
      }).join("");

      const entry = HK_LORE[hkIndex];
      const overlay = mountOverlay(
        "ee-hk-overlay",
        `
          ${motes}
          <div class="hk-card">
            ${HK_MASK_SVG}
            ${HK_FLOURISH_SVG}
            <div class="hk-area" data-hk-area>${entry.area}</div>
            <p class="hk-quote" data-hk-quote>&ldquo;${entry.text}&rdquo;</p>
            ${HK_FLOURISH_SVG}
            <div class="hk-actions">
              <button type="button" class="hk-btn" data-hk-rest>Rest at Bench</button>
              <button type="button" class="hk-btn hk-btn-muted" data-hk-next>Next Tablet &rarr;</button>
            </div>
            <div class="hk-status" data-hk-status aria-live="polite"></div>
          </div>
        `,
        { label: "Hollow Knight Hallownest Tablet" }
      );

      const restBtn = overlay.querySelector("[data-hk-rest]");
      const nextBtn = overlay.querySelector("[data-hk-next]");
      const areaEl = overlay.querySelector("[data-hk-area]");
      const quoteEl = overlay.querySelector("[data-hk-quote]");
      const statusEl = overlay.querySelector("[data-hk-status]");

      if (restBtn) {
        restBtn.addEventListener("click", () => {
          const flash = document.createElement("div");
          flash.className = "hk-flash";
          overlay.appendChild(flash);
          setTimeout(() => {
            if (flash.parentNode) flash.parentNode.removeChild(flash);
          }, 800);
          if (statusEl) statusEl.textContent = "\u2726 Health Restored \u00B7 Progress Saved \u2726";
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          hkIndex = (hkIndex + 1) % HK_LORE.length;
          const next = HK_LORE[hkIndex];
          if (areaEl) areaEl.textContent = next.area;
          if (quoteEl) quoteEl.textContent = `\u201C${next.text}\u201D`;
        });
      }
    },
  });

  // ── 9. Alan Wake 1 & 2 · Flashlight, Clicker & Manuscript Pages ───────
  const AW_PAGES = [
    {
      era: "Alan Wake (2010) \u00B7 Departure",
      place: "Bright Falls",
      title: "Page 1 \u2014 Cauldron Lake",
      body: "Stephen King once wrote that nightmares exist outside of logic, and there\u2019s little fun to be had in explanations; they\u2019re antithetical to the poetry of fear. In a horror story, the victim keeps asking why \u2014 but there can be no explanation.",
      quote: "It\u2019s not a lake, it\u2019s an ocean.",
    },
    {
      era: "Alan Wake II (2023) \u00B7 Initiation / Return",
      place: "The Dark Place",
      title: "Page 2 \u2014 The Writer\u2019s Room",
      body: "The story is a monster, and monsters wear many faces. Every draft pulls deeper beneath the surface of Cauldron Lake \u2014 rewriting the dark until the light finally cuts through.",
      quote: "It\u2019s not a loop. It\u2019s a spiral.",
    },
  ];

  register({
    id: "alanwake",
    title: "Alan Wake 1 & 2 · The Clicker",
    aliases: ["wake", "alan", "alanwake", "flashlight", "clicker", "brightfalls", "spiral"],
    hint: "Shine a light in the dark \u2014 then press the Clicker.",
    run: () => {
      let mode = "flashlight";
      let pageIdx = 0;

      const overlay = mountOverlay("ee-aw-overlay", "", {
        label: "Alan Wake Flashlight and Manuscript",
        closeOnBackdrop: false,
      });

      const contentRoot = document.createElement("div");
      overlay.insertBefore(contentRoot, overlay.firstChild);

      const triggerFlash = () => {
        const flash = document.createElement("div");
        flash.className = "aw-flash";
        overlay.appendChild(flash);
        setTimeout(() => {
          if (flash.parentNode) flash.parentNode.removeChild(flash);
        }, 440);
      };

      const renderAw = () => {
        if (mode === "flashlight") {
          contentRoot.innerHTML = `
            <div class="aw-darkness" data-aw-dark></div>
            <div class="aw-hint-pill">Move cursor or tap to aim Flashlight &middot; Bright Falls / The Dark Place</div>
            <div class="aw-clicker-bar">
              <button type="button" class="aw-clicker-btn" data-aw-clicker>&#9211; Press the Clicker</button>
            </div>
          `;
          const darkEl = contentRoot.querySelector("[data-aw-dark]");
          const clickerBtn = contentRoot.querySelector("[data-aw-clicker]");
          const updateBeam = (clientX, clientY) => {
            if (!darkEl) return;
            const xPct = Math.max(0, Math.min(100, (clientX / window.innerWidth) * 100));
            const yPct = Math.max(0, Math.min(100, (clientY / window.innerHeight) * 100));
            darkEl.style.setProperty("--aw-x", `${xPct}%`);
            darkEl.style.setProperty("--aw-y", `${yPct}%`);
          };
          if (darkEl) {
            darkEl.addEventListener("mousemove", (e) => updateBeam(e.clientX, e.clientY));
            darkEl.addEventListener(
              "touchmove",
              (e) => {
                if (e.touches && e.touches[0]) {
                  updateBeam(e.touches[0].clientX, e.touches[0].clientY);
                }
              },
              { passive: true }
            );
            darkEl.addEventListener("click", (e) => updateBeam(e.clientX, e.clientY));
          }
          if (clickerBtn) {
            clickerBtn.addEventListener("click", () => {
              triggerFlash();
              mode = "manuscript";
              renderAw();
            });
          }
        } else {
          const p = AW_PAGES[pageIdx];
          const nextLabel = pageIdx === 0 ? "Read Alan Wake II Page \u2192" : "Read Alan Wake 1 Page \u2192";
          contentRoot.innerHTML = `
            <div class="aw-manuscript-wrap" data-aw-backdrop>
              <div class="aw-paper">
                <div class="aw-paper-head">
                  <span>${p.era}</span>
                  <span>${p.place}</span>
                </div>
                <div class="aw-paper-title">${p.title}</div>
                <p class="aw-paper-body">${p.body}</p>
                <p class="aw-paper-quote">&ldquo;${p.quote}&rdquo;</p>
                <div class="aw-paper-actions">
                  <button type="button" class="aw-page-btn" data-aw-turn>${nextLabel}</button>
                  <button type="button" class="aw-page-btn aw-page-btn-dark" data-aw-back>&#9211; Back to Flashlight</button>
                </div>
              </div>
            </div>
          `;
          const turnBtn = contentRoot.querySelector("[data-aw-turn]");
          const backBtn = contentRoot.querySelector("[data-aw-back]");
          const backdrop = contentRoot.querySelector("[data-aw-backdrop]");
          if (turnBtn) {
            turnBtn.addEventListener("click", () => {
              pageIdx = (pageIdx + 1) % AW_PAGES.length;
              renderAw();
            });
          }
          if (backBtn) {
            backBtn.addEventListener("click", () => {
              triggerFlash();
              mode = "flashlight";
              renderAw();
            });
          }
          if (backdrop) {
            backdrop.addEventListener("click", (e) => {
              if (e.target === backdrop) closeActive();
            });
          }
        }
      };

      renderAw();
    },
  });

  // ── 10. Control · FBC [REDACTED] Case File ────────────────────────────
  register({
    id: "control",
    title: "Control · FBC Case File",
    aliases: ["control", "fbc", "redacted", "oldesthouse", "oldest house", "director"],
    hint: "Classified Federal Bureau of Control dossier \u2014 click to declassify.",
    run: () => {
      const overlay = mountOverlay(
        "ee-ctrl-overlay",
        `
          <div class="ctrl-dossier">
            <div class="ctrl-head">
              <div>
                <div class="ctrl-org">Federal Bureau of Control</div>
                <div class="ctrl-case">OBJECT OF POWER // CASE FILE #42</div>
              </div>
              <svg class="ctrl-pyramid" viewBox="0 0 60 52" aria-hidden="true">
                <polygon points="4,4 56,4 30,48" fill="#18181b" />
              </svg>
            </div>
            <p class="ctrl-body">
              Field agents reported an anomalous signal inside
              <button type="button" class="ctrl-redact" data-ctrl-redact>THE OLDEST HOUSE</button>.
              Parautilitarian readings match previous incidents linked to
              <button type="button" class="ctrl-redact" data-ctrl-redact>THE BOARD</button>
              and resonant echoes from the
              <button type="button" class="ctrl-redact" data-ctrl-redact>ASTRAL PLANE</button>.
              Director oversight has been
              <button type="button" class="ctrl-redact" data-ctrl-redact>AUTHORIZED</button>.
            </p>
            <div class="ctrl-hint" data-ctrl-status>
              Click any black bar above to declassify (0 / 4 revealed).
            </div>
            <div class="ctrl-footer">
              <span class="ctrl-clearance">Clearance: Director</span>
              <button type="button" class="ctrl-btn" data-ctrl-all>Declassify All</button>
            </div>
          </div>
        `,
        { label: "Control FBC Classified Dossier" }
      );

      const bars = Array.from(overlay.querySelectorAll("[data-ctrl-redact]"));
      const statusEl = overlay.querySelector("[data-ctrl-status]");
      const allBtn = overlay.querySelector("[data-ctrl-all]");

      const syncStatus = () => {
        const revealed = bars.filter((b) => b.classList.contains("is-revealed")).length;
        if (statusEl) {
          statusEl.textContent =
            revealed === bars.length
              ? `File fully declassified (${revealed} / ${bars.length} revealed).`
              : `Click any black bar above to declassify (${revealed} / ${bars.length} revealed).`;
        }
        if (allBtn) {
          allBtn.textContent = revealed === bars.length ? "Redact All" : "Declassify All";
        }
      };

      bars.forEach((bar) => {
        bar.addEventListener("click", () => {
          bar.classList.toggle("is-revealed");
          syncStatus();
        });
      });

      if (allBtn) {
        allBtn.addEventListener("click", () => {
          const allOpen = bars.every((b) => b.classList.contains("is-revealed"));
          bars.forEach((b) => b.classList.toggle("is-revealed", !allOpen));
          syncStatus();
        });
      }
    },
  });

  // ── 11. Blue Prince · Randomized Mt. Holly Room Drafter ───────────────
  const BP_ROOMS = [
    { id: "obs", name: "Observatory", tone: "blue", cost: 1, doors: ["N", "S", "E"], dSteps: 0, dGems: 0, dKeys: 1, desc: "Constellations align: gain +1 Key." },
    { id: "con", name: "Conservatory", tone: "green", cost: 0, doors: ["N", "E"], dSteps: 2, dGems: 0, dKeys: 0, desc: "Quiet glasshouse: gain +2 Steps." },
    { id: "lib", name: "Library", tone: "blue", cost: 1, doors: ["N", "S", "W"], dSteps: 1, dGems: 0, dKeys: 1, desc: "Rare folio discovered: +1 Key, +1 Step." },
    { id: "par", name: "Parlor", tone: "blue", cost: 0, doors: ["N", "E", "W"], dSteps: 0, dGems: 2, dKeys: 0, desc: "Three-box puzzle solved: gain +2 Gems." },
    { id: "bil", name: "Billiard Room", tone: "blue", cost: 0, doors: ["S", "E", "W"], dSteps: 0, dGems: 0, dKeys: 1, desc: "Dartboard solved: gain +1 Key." },
    { id: "cty", name: "Courtyard", tone: "green", cost: 1, doors: ["N", "S", "E", "W"], dSteps: 0, dGems: 2, dKeys: 0, desc: "Four open exits: find +2 Gems." },
    { id: "clk", name: "Clock Tower", tone: "blue", cost: 1, doors: ["N", "S"], dSteps: 2, dGems: 0, dKeys: 1, desc: "Chimes at the sacred hour: +1 Key, +2 Steps." },
    { id: "pan", name: "Pantry", tone: "blue", cost: 0, doors: ["S", "E"], dSteps: 4, dGems: 0, dKeys: 0, desc: "Fresh provisions: gain +4 Steps." },
    { id: "vlt", name: "Vault", tone: "blue", cost: 2, doors: ["S"], dSteps: 0, dGems: 1, dKeys: 3, desc: "Steel door opens: +3 Keys, +1 Gem." },
    { id: "chp", name: "Chapel", tone: "red", cost: 0, doors: ["N", "E", "W"], dSteps: -1, dGems: 1, dKeys: 0, desc: "Stained glass shadows: -1 Step, +1 Gem." },
    { id: "drk", name: "Darkroom", tone: "red", cost: 0, doors: ["N", "S", "W"], dSteps: 0, dGems: 1, dKeys: 0, desc: "Breakers trip in the dark: +1 Gem." },
    { id: "bed", name: "Bedroom", tone: "purple", cost: 0, doors: ["S", "W"], dSteps: 3, dGems: 0, dKeys: 0, desc: "Brief rest in Mt. Holly: +3 Steps." },
    { id: "ant", name: "Antechamber", tone: "gold", cost: 1, doors: ["N", "S", "E", "W"], dSteps: 0, dGems: 0, dKeys: 0, desc: "The northern lever clicks — Room 46 awaits!", isRoom46: true },
  ];

  const renderBlueprintSvg = (doors) => {
    const has = (d) => doors.includes(d);
    return `
      <svg class="bp-plan-svg" viewBox="0 0 100 54" fill="none" aria-hidden="true">
        <rect x="24" y="8" width="52" height="38" stroke="rgba(255,255,255,0.85)" stroke-width="2" stroke-dasharray="3 2" />
        ${has("N") ? '<line x1="42" y1="8" x2="58" y2="8" stroke="#fde68a" stroke-width="4" />' : ""}
        ${has("S") ? '<line x1="42" y1="46" x2="58" y2="46" stroke="#fde68a" stroke-width="4" />' : ""}
        ${has("W") ? '<line x1="24" y1="21" x2="24" y2="33" stroke="#fde68a" stroke-width="4" />' : ""}
        ${has("E") ? '<line x1="76" y1="21" x2="76" y2="33" stroke="#fde68a" stroke-width="4" />' : ""}
        <circle cx="50" cy="27" r="3" fill="rgba(255,255,255,0.7)" />
      </svg>
    `;
  };

  const drawRandomRooms = (draftCount, gems) => {
    const regulars = BP_ROOMS.filter((r) => !r.isRoom46);
    const shuffled = regulars.slice();
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = tmp;
    }
    const hand = shuffled.slice(0, 3);
    const ante = BP_ROOMS.find((r) => r.isRoom46);
    if (ante && gems >= ante.cost && (draftCount >= 2 ? Math.random() < 0.65 : Math.random() < 0.25)) {
      hand[2] = ante;
    }
    if (hand.every((r) => r.cost > gems)) {
      const freeRoom = regulars.find((r) => r.cost === 0 && !hand.includes(r));
      if (freeRoom) hand[0] = freeRoom;
    }
    return hand;
  };

  register({
    id: "blueprince",
    title: "Blue Prince · Mt. Holly Draft",
    aliases: ["blueprince", "blue prince", "room46", "room 46", "mtholly", "draft"],
    hint: "Draft random floorplans through Mt. Holly Estate to reach Room 46.",
    run: () => {
      const state = {
        steps: 50,
        gems: 2,
        keys: 1,
        drafted: [],
        lastPick: null,
        hand: [],
      };
      state.hand = drawRandomRooms(0, state.gems);

      const overlay = mountOverlay("ee-bp-overlay", '<div class="bp-modal" data-bp-root></div>', {
        label: "Blue Prince Mt. Holly Room Drafter",
      });
      const root = overlay.querySelector("[data-bp-root]");

      const renderBp = () => {
        if (!root) return;
        const trail = state.drafted.length
          ? `Drafted (${state.drafted.length}): ${state.drafted.slice(-4).join(" \u2192 ")}`
          : "Every draft deals 3 random floorplans from Mt. Holly.";

        const bodyHtml = state.lastPick
          ? `
            <div class="bp-result">
              <div class="bp-result-eyebrow">${
                state.lastPick.isRoom46 ? "\u2605 Room 46 Reached! \u2605" : "Room Drafted onto Blueprint"
              }</div>
              <div class="bp-result-name">${state.lastPick.name}</div>
              <p class="bp-result-desc">${state.lastPick.desc}</p>
              <button type="button" class="bp-action-btn" data-bp-next>
                ${state.lastPick.isRoom46 ? "Start New Day" : "Draft Next Door \u2192"}
              </button>
            </div>
          `
          : `
            <div class="bp-cards">
              ${state.hand
                .map((room) => {
                  const toneCls = room.tone === "blue" ? "" : `bp-card-${room.tone}`;
                  const canAfford = state.gems >= room.cost;
                  const badge = `${room.tone.toUpperCase()} \u00B7 ${
                    room.cost === 0 ? "FREE" : `${room.cost} GEM${room.cost > 1 ? "S" : ""}`
                  }`;
                  return `
                    <button type="button" class="bp-card ${toneCls}" data-bp-pick="${room.id}" ${
                      canAfford ? "" : "disabled"
                    }>
                      <span class="bp-card-badge">${badge}</span>
                      ${renderBlueprintSvg(room.doors)}
                      <span class="bp-card-name">${room.name}</span>
                      <span class="bp-card-desc">${room.desc}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>
          `;

        root.innerHTML = `
          <div class="bp-head">
            <div>
              <div class="bp-eyebrow">Mt. Holly Estate</div>
              <h3 class="bp-title">Draft a Floorplan</h3>
            </div>
            <div class="bp-stats">
              <span class="bp-stat">Steps: ${state.steps}</span>
              <span class="bp-stat">Gems: ${state.gems}</span>
              <span class="bp-stat">Keys: ${state.keys}</span>
            </div>
          </div>
          ${bodyHtml}
          <div class="bp-foot">
            <span>${trail}</span>
            ${
              state.lastPick
                ? ""
                : '<button type="button" class="bp-action-btn" data-bp-reroll>Redraw 3 Rooms</button>'
            }
          </div>
        `;

        root.querySelectorAll("[data-bp-pick]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const pick = state.hand.find((r) => r.id === btn.dataset.bpPick);
            if (!pick || state.gems < pick.cost) return;
            state.steps = Math.max(0, state.steps - 1 + pick.dSteps);
            state.gems = Math.max(0, state.gems - pick.cost + pick.dGems);
            state.keys = Math.max(0, state.keys + pick.dKeys);
            state.drafted.push(pick.name);
            state.lastPick = pick;
            renderBp();
          });
        });

        const nextBtn = root.querySelector("[data-bp-next]");
        if (nextBtn) {
          nextBtn.addEventListener("click", () => {
            if (state.lastPick && state.lastPick.isRoom46) {
              state.steps = 50;
              state.gems = 2;
              state.keys = 1;
              state.drafted = [];
            }
            state.lastPick = null;
            state.hand = drawRandomRooms(state.drafted.length, state.gems);
            renderBp();
          });
        }

        const rerollBtn = root.querySelector("[data-bp-reroll]");
        if (rerollBtn) {
          rerollBtn.addEventListener("click", () => {
            state.hand = drawRandomRooms(state.drafted.length, state.gems);
            renderBp();
          });
        }
      };

      renderBp();
    },
  });

  // ── 12. Ace Attorney · Psyche-Locks (Magatama) ────────────────────────
  const PSYCHE_QUESTIONS = [
    {
      prompt: "Lock 1 / 3 \u2014 \u201CI\u2019ve never even opened the hidden terminal on this website!\u201D",
      choices: [
        { text: "Present Browser History", ok: true },
        { text: "Present Coffee Mug", ok: false },
      ],
    },
    {
      prompt: "Lock 2 / 3 \u2014 \u201COkay fine, I opened it \u2014 but I never hunted any easter eggs!\u201D",
      choices: [
        { text: "Present Trophy Tracker", ok: true },
        { text: "Present Empty Pocket", ok: false },
      ],
    },
    {
      prompt: "Lock 3 / 3 \u2014 \u201CWait... you can\u2019t prove I actually enjoyed finding them!\u201D",
      choices: [
        { text: "Point to Replay Clicks", ok: true },
        { text: "Bluff Wildly", ok: false },
      ],
    },
  ];

  const AA_PADLOCK_SVG = (open) =>
    open
      ? '<svg width="34" height="36" viewBox="0 0 36 38" fill="none" aria-hidden="true"><path d="M12 16 V10 C12 5 24 5 24 10" stroke="#6ee7b7" stroke-width="3" stroke-linecap="round" transform="translate(4,-3) rotate(18 18 12)"/><rect x="6" y="16" width="24" height="18" rx="4" fill="#065f46" stroke="#6ee7b7" stroke-width="2.2"/><circle cx="18" cy="25" r="2.6" fill="#a7f3d0"/></svg>'
      : '<svg width="34" height="36" viewBox="0 0 36 38" fill="none" aria-hidden="true"><path d="M12 17 V11 C12 6 24 6 24 11 V17" stroke="#fca5a5" stroke-width="3.2" stroke-linecap="round"/><rect x="6" y="16" width="24" height="18" rx="4" fill="#991b1b" stroke="#fecaca" stroke-width="2.2"/><circle cx="18" cy="24" r="2.6" fill="#fef2f2"/><line x1="18" y1="26" x2="18" y2="30" stroke="#fef2f2" stroke-width="2.2" stroke-linecap="round"/></svg>';

  register({
    id: "aceattorney",
    title: "Ace Attorney · Psyche-Locks",
    aliases: ["objection", "phoenix", "aceattorney", "ace attorney", "wright", "psyche", "magatama"],
    hint: "Use the emerald Magatama to shatter all 3 crimson Psyche-Locks.",
    run: () => {
      let locksLeft = 3;
      let feedback = "";
      let wrongShake = false;

      const overlay = mountOverlay("ee-aa-overlay", '<div data-aa-root style="width:100%;display:flex;justify-content:center"></div>', {
        label: "Ace Attorney Psyche-Locks",
      });
      const root = overlay.querySelector("[data-aa-root]");

      const flashEmerald = () => {
        const fx = document.createElement("div");
        fx.className = "aa-emerald-flash";
        overlay.appendChild(fx);
        setTimeout(() => {
          if (fx.parentNode) fx.parentNode.removeChild(fx);
        }, 560);
      };

      const renderPsyche = () => {
        if (!root) return;
        const broken = locksLeft === 0;
        const curQ = PSYCHE_QUESTIONS[3 - locksLeft];

        root.innerHTML = `
          <svg class="aa-chains ${broken ? "is-broken" : ""}" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
            <line x1="0" y1="32" x2="400" y2="268" stroke="#7f1d1d" stroke-width="11" stroke-dasharray="16 6" />
            <line x1="400" y1="32" x2="0" y2="268" stroke="#dc2626" stroke-width="11" stroke-dasharray="16 6" />
          </svg>
          <div class="aa-wrap">
            <div class="aa-magatama-pill">
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M13 3 C7 3 3 8 4 14 C5 19 10 22 15 20 C18 19 19 16 17 14 C15 13 13 14 12 13 C11 11 14 9 16 8 C19 7 18 3 13 3 Z" fill="#34d399" stroke="#ecfdf5" stroke-width="1.4"/>
                <circle cx="12" cy="8.5" r="1.5" fill="#064e3b"/>
              </svg>
              <span>Magatama Active &middot; Psyche-Locks: ${locksLeft} / 3</span>
            </div>

            <div class="aa-locks-row">
              ${[1, 2, 3]
                .map((n) => {
                  const isOpen = n > locksLeft;
                  const cls = `aa-lock ${isOpen ? "is-open" : ""} ${
                    !isOpen && wrongShake ? "is-wrong" : ""
                  }`;
                  return `
                    <div class="${cls}">
                      ${AA_PADLOCK_SVG(isOpen)}
                      <span class="aa-lock-label">${isOpen ? "OPEN" : "LOCKED"}</span>
                    </div>
                  `;
                })
                .join("")}
            </div>

            <div class="aa-court-box">
              ${
                broken
                  ? `
                    <div class="aa-speaker aa-speaker-emerald">Phoenix Wright &middot; OBJECTION!</div>
                    <p class="aa-text">
                      <strong>All Psyche-Locks shattered!</strong> &ldquo;Fine, you caught me &mdash; I kept clicking every single secret hidden on this site!&rdquo;
                    </p>
                    <button type="button" class="aa-reset-btn" data-aa-reset>Replay Psyche-Locks</button>
                  `
                  : `
                    <div class="aa-speaker">Secret Heart</div>
                    <p class="aa-text">${curQ.prompt}</p>
                    <div class="aa-choices">
                      ${curQ.choices
                        .map(
                          (c, idx) =>
                            `<button type="button" class="aa-choice-btn" data-aa-pick="${idx}">&#9656; ${c.text}</button>`
                        )
                        .join("")}
                    </div>
                    ${feedback ? `<div class="aa-feedback">${feedback}</div>` : ""}
                  `
              }
            </div>
          </div>
        `;

        root.querySelectorAll("[data-aa-pick]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const choice = curQ.choices[Number(btn.dataset.aaPick)];
            if (choice && choice.ok) {
              locksLeft = Math.max(0, locksLeft - 1);
              wrongShake = false;
              feedback = "\u2726 CRACK! A crimson Psyche-Lock shattered!";
              flashEmerald();
              playChord(locksLeft === 0 ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880], 0.45, "triangle");
            } else {
              wrongShake = true;
              feedback = "The Psyche-Lock refuses to budge \u2014 try presenting the other clue!";
              playTone(170, 0.22, "sawtooth", 0.08);
            }
            renderPsyche();
          });
        });

        const resetBtn = root.querySelector("[data-aa-reset]");
        if (resetBtn) {
          resetBtn.addEventListener("click", () => {
            locksLeft = 3;
            feedback = "";
            wrongShake = false;
            renderPsyche();
          });
        }
      };

      renderPsyche();
    },
  });

  // ── 13. Professor Layton · Puzzle No. 042 ─────────────────────────────
  const PL_HINTS = [
    "Hint 1: Think about the intervals between the clock chimes, not the chimes themselves.",
    "Hint 2: Striking 6 times creates 5 equal gaps \u2014 taking 5 seconds total (1 second per gap).",
    "Hint 3: Striking 12 times creates 11 equal gaps between chimes!",
  ];

  register({
    id: "layton",
    title: "Professor Layton · Puzzle No. 042",
    aliases: ["layton", "puzzle", "picarat", "picarats", "hintcoin", "gentleman"],
    hint: "Every puzzle has an answer \u2014 spend Hint Coins wisely.",
    run: () => {
      let hintsUsed = 0;
      let status = null; // null | 'wrong' | 'correct'

      const overlay = mountOverlay("ee-pl-overlay", '<div class="pl-card" data-pl-root></div>', {
        label: "Professor Layton Puzzle No. 042",
      });
      const root = overlay.querySelector("[data-pl-root]");

      const renderPl = () => {
        if (!root) return;
        const coinsLeft = 3 - hintsUsed;
        const bodyHtml =
          status === "correct"
            ? `
              <div class="pl-solved">
                <div class="pl-solved-eyebrow">Puzzle Solved &middot; +30 Picarats</div>
                <div class="pl-solved-quote">&ldquo;Every puzzle has an answer!&rdquo;</div>
                <p class="pl-solved-exp">6 chimes have 5 gaps (1s each), so 12 chimes have 11 gaps = 11 seconds.</p>
                <button type="button" class="pl-replay-btn" data-pl-reset>Replay Puzzle</button>
              </div>
            `
            : `
              <p class="pl-prompt">
                A London clocktower strikes <strong>6</strong> in exactly <strong>5 seconds</strong>.
                How many seconds does it take to strike <strong>12</strong>?
              </p>
              ${
                hintsUsed > 0
                  ? `<div class="pl-hints-box">${PL_HINTS.slice(0, hintsUsed)
                      .map((h) => `<div>&bull; ${h}</div>`)
                      .join("")}</div>`
                  : ""
              }
              <div class="pl-choices">
                <button type="button" class="pl-choice-btn" data-pl-ans="10">10 sec</button>
                <button type="button" class="pl-choice-btn" data-pl-ans="11">11 sec</button>
                <button type="button" class="pl-choice-btn" data-pl-ans="12">12 sec</button>
              </div>
              ${
                status === "wrong"
                  ? '<div class="pl-wrong">&ldquo;Not quite, Luke &mdash; try spending a Hint Coin!&rdquo;</div>'
                  : ""
              }
            `;

        root.innerHTML = `
          <div class="pl-head">
            <div>
              <div class="pl-num">Puzzle No. 042</div>
              <h3 class="pl-title">The Clocktower Chimes</h3>
            </div>
            <div class="pl-badges">
              <span class="pl-picarats">30 Picarats</span>
              <button type="button" class="pl-hint-btn" data-pl-hint ${
                coinsLeft === 0 || status === "correct" ? "disabled" : ""
              }>Hint (${coinsLeft})</button>
            </div>
          </div>
          ${bodyHtml}
        `;

        const hintBtn = root.querySelector("[data-pl-hint]");
        if (hintBtn) {
          hintBtn.addEventListener("click", () => {
            if (hintsUsed < 3 && status !== "correct") {
              hintsUsed += 1;
              renderPl();
            }
          });
        }
        root.querySelectorAll("[data-pl-ans]").forEach((btn) => {
          btn.addEventListener("click", () => {
            status = btn.dataset.plAns === "11" ? "correct" : "wrong";
            renderPl();
          });
        });
        const resetBtn = root.querySelector("[data-pl-reset]");
        if (resetBtn) {
          resetBtn.addEventListener("click", () => {
            hintsUsed = 0;
            status = null;
            renderPl();
          });
        }
      };

      renderPl();
    },
  });

  // ── 14. Halo · MJOLNIR Mark VI Visor HUD ──────────────────────────────
  const HALO_COMMS = [
    { who: "CORTANA", line: "Wake me... when you need me." },
    { who: "MASTER CHIEF", line: "Thought I\u2019d try shooting my way out. Mix things up a little." },
    { who: "THE ARBITER", line: "Were it so easy." },
    { who: "MASTER CHIEF", line: "Sir. Finishing this fight." },
  ];
  let haloCommIndex = 0;

  register({
    id: "halo",
    title: "Halo · MJOLNIR Visor HUD",
    aliases: ["halo", "117", "spartan", "chief", "cortana", "mjolnir"],
    hint: "Wake me... when you need me.",
    run: () => {
      let shield = 100;
      const comm = HALO_COMMS[haloCommIndex];

      const overlay = mountOverlay(
        "ee-halo-overlay",
        `
          <div class="halo-hud">
            <div class="halo-top">
              <div class="halo-shield-label" data-halo-label>MJOLNIR MK.VI // SHIELDS 100%</div>
              <div class="halo-shield-track" data-halo-track>
                <div class="halo-shield-fill" data-halo-fill style="width:100%"></div>
              </div>
              <button type="button" class="halo-btn" data-halo-shield>Test Shield Drain</button>
            </div>
            <div class="halo-bottom">
              <div class="halo-radar" aria-hidden="true">
                <div class="halo-radar-sweep"></div>
                <div class="halo-radar-ring-1"></div>
                <div class="halo-radar-ring-2"></div>
                <span class="halo-blip halo-blip-self"></span>
                <span class="halo-blip halo-blip-hostile"></span>
                <span class="halo-blip halo-blip-ally"></span>
              </div>
              <div class="halo-comms">
                <div class="halo-comms-who" data-halo-who>UNSC COMMS // ${comm.who}</div>
                <p class="halo-comms-line" data-halo-line>&ldquo;${comm.line}&rdquo;</p>
                <button type="button" class="halo-btn" data-halo-next>Next Transmission &rarr;</button>
              </div>
            </div>
          </div>
        `,
        { label: "Halo MJOLNIR Visor HUD" }
      );

      const labelEl = overlay.querySelector("[data-halo-label]");
      const trackEl = overlay.querySelector("[data-halo-track]");
      const fillEl = overlay.querySelector("[data-halo-fill]");
      const shieldBtn = overlay.querySelector("[data-halo-shield]");
      const whoEl = overlay.querySelector("[data-halo-who]");
      const lineEl = overlay.querySelector("[data-halo-line]");
      const nextBtn = overlay.querySelector("[data-halo-next]");

      if (shieldBtn) {
        shieldBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          shield = shield > 40 ? 20 : 100;
          const isLow = shield < 40;
          if (labelEl) {
            labelEl.classList.toggle("is-low", isLow);
            labelEl.textContent = isLow
              ? "MJOLNIR MK.VI // SHIELDS LOW"
              : `MJOLNIR MK.VI // SHIELDS ${shield}%`;
          }
          if (trackEl) trackEl.classList.toggle("is-low", isLow);
          if (fillEl) fillEl.style.width = `${shield}%`;
          shieldBtn.textContent = isLow ? "Recharge Shields" : "Test Shield Drain";
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          haloCommIndex = (haloCommIndex + 1) % HALO_COMMS.length;
          const next = HALO_COMMS[haloCommIndex];
          if (whoEl) whoEl.textContent = `UNSC COMMS // ${next.who}`;
          if (lineEl) lineEl.textContent = `\u201C${next.line}\u201D`;
        });
      }
    },
  });

  // ── 15. Kagurabachi · Interactive Enten Katana Slash ──────────────────
  const KB_MODES = {
    kuro: {
      fill: "#09090b",
      stroke: "#f8fafc",
      edge: "#ffffff",
      glow: "rgba(255, 255, 255, 0.85)",
      beam: "linear-gradient(90deg, transparent, #09090b, #ffffff, #09090b, transparent)",
    },
    aka: {
      fill: "#7f1d1d",
      stroke: "#fca5a5",
      edge: "#fca5a5",
      glow: "rgba(248, 113, 113, 0.9)",
      beam: "linear-gradient(90deg, transparent, #991b1b, #fecaca, #dc2626, transparent)",
    },
    nishiki: {
      fill: "#18181b",
      stroke: "#fde047",
      edge: "#fde047",
      glow: "rgba(251, 191, 36, 0.9)",
      beam: "linear-gradient(90deg, transparent, #b45309, #fef08a, #f97316, transparent)",
    },
  };

  const makeGoldfishSvg = (fill, stroke) => `
    <svg viewBox="0 0 90 48" width="96" height="50" aria-hidden="true">
      <path d="M22 24 C34 10 56 10 68 24 C56 38 34 38 22 24 Z" fill="${fill}" stroke="${stroke}" stroke-width="2" />
      <path d="M24 24 L4 9 C11 20 11 28 4 39 Z" fill="${stroke}" opacity="0.9" />
      <path d="M44 13 C50 4 58 6 56 15" fill="none" stroke="${stroke}" stroke-width="2" />
      <circle cx="58" cy="22" r="2.3" fill="${stroke}" />
    </svg>
  `;

  register({
    id: "kagurabachi",
    title: "Kagurabachi · Enten Slash",
    aliases: ["kagurabachi", "enten", "chihiro", "kuro", "aka", "nishiki", "goldfish"],
    hint: "Swipe or click across the screen to slash with Enten.",
    run: () => {
      let mode = "kuro";
      let cuts = 0;
      let dragStart = null;
      const siteContainer = document.querySelector(".container-fluid");

      const overlay = mountOverlay(
        "ee-kb-overlay",
        `
          <div class="kb-hud-top" data-kb-hud>
            Swipe or click anywhere to <strong>SLASH WITH ENTEN</strong>
          </div>
          <div class="kb-stage" data-kb-stage></div>
          <div class="kb-modes">
            <button type="button" class="kb-mode-btn is-active" data-kb-mode="kuro">黒 KURO</button>
            <button type="button" class="kb-mode-btn" data-kb-mode="aka">赤 AKA</button>
            <button type="button" class="kb-mode-btn" data-kb-mode="nishiki">錦 NISHIKI</button>
          </div>
        `,
        {
          label: "Kagurabachi Interactive Enten Slash",
          closeOnBackdrop: false,
          onCleanup: () => {
            if (siteContainer) siteContainer.classList.remove("kb-site-jolt");
          },
        }
      );

      const stage = overlay.querySelector("[data-kb-stage]");
      const hud = overlay.querySelector("[data-kb-hud]");

      const unleashSlash = (cx, cy, angleDeg) => {
        if (!stage) return;
        const pal = KB_MODES[mode];
        cuts += 1;
        if (hud) {
          hud.innerHTML = `Swipe or click anywhere to <strong>SLASH WITH ENTEN</strong> (${cuts} cut${cuts === 1 ? "" : "s"})`;
        }

        if (siteContainer) {
          siteContainer.classList.remove("kb-site-jolt");
          void siteContainer.offsetWidth;
          siteContainer.classList.add("kb-site-jolt");
        }

        const rift = document.createElement("div");
        rift.className = "kb-rift";
        rift.style.left = `${cx}px`;
        rift.style.top = `${cy}px`;
        rift.style.setProperty("--kb-ang", `${angleDeg}deg`);
        rift.style.setProperty("--kb-edge", pal.edge);
        rift.style.setProperty("--kb-glow", pal.glow);

        const glint = document.createElement("div");
        glint.className = "kb-glint";
        glint.style.left = `${cx}px`;
        glint.style.top = `${cy}px`;
        glint.style.setProperty("--kb-ang", `${angleDeg}deg`);
        glint.style.setProperty("--kb-beam", pal.beam);
        glint.style.setProperty("--kb-glow", pal.glow);

        stage.appendChild(rift);
        stage.appendChild(glint);

        const rad = (angleDeg * Math.PI) / 180;
        const fishConfigs = [
          { fill: pal.fill, stroke: pal.stroke, dx: Math.cos(rad) * 190, dy: Math.sin(rad) * 190 - 45, rot: angleDeg },
          { fill: "#991b1b", stroke: "#fca5a5", dx: -Math.cos(rad) * 185, dy: -Math.sin(rad) * 185 + 40, rot: angleDeg + 180 },
          { fill: "#18181b", stroke: "#fde047", dx: Math.cos(rad - 0.55) * 145, dy: Math.sin(rad - 0.55) * 145 - 85, rot: angleDeg - 28 },
        ];

        const fishEls = fishConfigs.map((cfg) => {
          const el = document.createElement("div");
          el.className = "kb-fish-fx";
          el.style.left = `${cx}px`;
          el.style.top = `${cy}px`;
          el.style.setProperty("--kb-dx", `${cfg.dx.toFixed(0)}px`);
          el.style.setProperty("--kb-dy", `${cfg.dy.toFixed(0)}px`);
          el.style.setProperty("--kb-frot", `${cfg.rot.toFixed(0)}deg`);
          el.innerHTML = makeGoldfishSvg(cfg.fill, cfg.stroke);
          stage.appendChild(el);
          return el;
        });

        setTimeout(() => {
          [rift, glint, ...fishEls].forEach((node) => {
            if (node.parentNode) node.parentNode.removeChild(node);
          });
        }, 1250);
      };

      if (stage) {
        stage.addEventListener("pointerdown", (e) => {
          dragStart = { x: e.clientX, y: e.clientY };
        });
        stage.addEventListener("pointerup", (e) => {
          if (!dragStart) return;
          const dx = e.clientX - dragStart.x;
          const dy = e.clientY - dragStart.y;
          const mx = (e.clientX + dragStart.x) / 2;
          const my = (e.clientY + dragStart.y) / 2;
          dragStart = null;
          if (Math.hypot(dx, dy) > 26) {
            const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
            const norm = deg > 90 ? deg - 180 : deg < -90 ? deg + 180 : deg;
            unleashSlash(mx, my, Math.max(-42, Math.min(42, norm)));
          } else {
            unleashSlash(e.clientX, e.clientY, cuts % 2 === 0 ? -18 : 16);
          }
        });
      }

      overlay.querySelectorAll("[data-kb-mode]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          mode = btn.dataset.kbMode;
          overlay.querySelectorAll("[data-kb-mode]").forEach((b) => {
            b.classList.toggle("is-active", b === btn);
          });
          unleashSlash(window.innerWidth / 2, window.innerHeight / 2, cuts % 2 === 0 ? -16 : 16);
        });
      });

      // Trigger an initial signature Enten slash on open
      setTimeout(() => {
        if (activeOverlay === overlay) {
          unleashSlash(window.innerWidth / 2, window.innerHeight / 2, -16);
        }
      }, 120);
    },
  });

  // ── 16. Fullmetal Alchemist · Playable Alchemy Lab & Gate of Truth ────
  const FMA_ELEMENTS = [
    { id: "iron", label: "Iron", sym: "Fe" },
    { id: "fire", label: "Fire", sym: "\uD83D\uDF02" },
    { id: "carbon", label: "Carbon", sym: "C" },
    { id: "water", label: "Water", sym: "\uD83D\uDF04" },
    { id: "soul", label: "Soul", sym: "\u2726" },
  ];

  const FMA_RECIPES = {
    "fire+iron": { name: "Automail Arm", tag: "Metal Alchemy", kind: "automail" },
    "carbon+fire": { name: "Flame Alchemist Glove", tag: "Roy Mustang", kind: "glove" },
    "carbon+soul": { name: "Philosopher\u2019s Stone", tag: "Crimson Catalyst", kind: "stone" },
    "fire+soul": { name: "Philosopher\u2019s Stone", tag: "Crimson Catalyst", kind: "stone" },
    "iron+soul": { name: "Alphonse\u2019s Armor Helm", tag: "Blood Seal Bound", kind: "helm" },
    "iron+water": { name: "Ice Alchemy Lance", tag: "Transmuted Blade", kind: "lance" },
    "fire+water": { name: "Alchemical Steam Burst", tag: "Phase Shift", kind: "lance" },
    "carbon+iron": { name: "Forged Steel Blade", tag: "Edward Elric", kind: "lance" },
    "carbon+water": { name: "THE GATE OF TRUTH", tag: "Forbidden Human Transmutation!", kind: "gate" },
    "soul+water": { name: "THE GATE OF TRUTH", tag: "Forbidden Human Transmutation!", kind: "gate" },
  };

  const fmaArtifactSvg = (kind) => {
    if (kind === "stone") {
      return '<svg class="fma-artifact-svg" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,8 84,34 72,88 28,88 16,34" fill="#dc2626" stroke="#fca5a5" stroke-width="3"/><polygon points="50,18 72,38 62,76 38,76 28,38" fill="#ef4444" opacity="0.82"/></svg>';
    }
    if (kind === "helm") {
      return '<svg class="fma-artifact-svg" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8 L58 26 C74 30 82 46 80 72 L66 86 H34 L20 72 C18 46 26 30 42 26 Z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="2.5"/><path d="M32 54 H68 M40 66 H60" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/><circle cx="38" cy="48" r="4" fill="#ef4444"/><circle cx="62" cy="48" r="4" fill="#ef4444"/></svg>';
    }
    if (kind === "glove") {
      return '<svg class="fma-artifact-svg" viewBox="0 0 100 100" aria-hidden="true"><rect x="28" y="24" width="44" height="58" rx="12" fill="#f8fafc" stroke="#fb923c" stroke-width="3"/><circle cx="50" cy="54" r="14" fill="none" stroke="#ea580c" stroke-width="2.2"/><polygon points="50,41 61,61 39,61" fill="none" stroke="#ea580c" stroke-width="2"/></svg>';
    }
    if (kind === "automail") {
      return '<svg class="fma-artifact-svg" viewBox="0 0 100 100" aria-hidden="true"><path d="M32 18 H68 L62 56 L72 82 H28 L38 56 Z" fill="#cbd5e1" stroke="#475569" stroke-width="3"/><circle cx="50" cy="52" r="9" fill="#1e293b" stroke="#60a5fa" stroke-width="2.5"/><line x1="36" y1="32" x2="64" y2="32" stroke="#475569" stroke-width="3"/></svg>';
    }
    return '<svg class="fma-artifact-svg" viewBox="0 0 100 100" aria-hidden="true"><polygon points="50,6 64,46 54,92 46,92 36,46" fill="#93c5fd" stroke="#e0f2fe" stroke-width="2.5"/></svg>';
  };

  register({
    id: "fma",
    title: "Fullmetal Alchemist · Transmutation Lab",
    aliases: ["fma", "alchemy", "alchemist", "edward", "elric", "transmute", "truth"],
    hint: "Combine 2 elements in the Transmutation Circle — or attempt Human Transmutation.",
    run: () => {
      let picked = ["carbon", "soul"];
      let result = null;
      let surging = false;

      const overlay = mountOverlay("ee-fma-overlay", '<div data-fma-root></div>', {
        label: "Fullmetal Alchemist Transmutation Lab",
      });
      const root = overlay.querySelector("[data-fma-root]");

      const flashLightning = () => {
        const svgNS = "http://www.w3.org/2000/svg";
        const bolt = document.createElementNS(svgNS, "svg");
        bolt.setAttribute("viewBox", "0 0 400 400");
        bolt.setAttribute("preserveAspectRatio", "none");
        bolt.setAttribute("class", "fma-lightning");
        bolt.innerHTML = `
          <rect width="400" height="400" fill="rgba(59,130,246,0.22)" />
          <polyline points="200,200 130,110 155,70 90,20" fill="none" stroke="#93c5fd" stroke-width="5" />
          <polyline points="200,200 280,120 260,75 330,30" fill="none" stroke="#60a5fa" stroke-width="5" />
          <polyline points="200,200 120,280 80,260 30,340" fill="none" stroke="#bfdbfe" stroke-width="4" />
          <polyline points="200,200 285,290 325,270 375,355" fill="none" stroke="#93c5fd" stroke-width="4" />
        `;
        overlay.appendChild(bolt);
        setTimeout(() => {
          if (bolt.parentNode) bolt.parentNode.removeChild(bolt);
        }, 680);
      };

      const renderFma = () => {
        if (!root) return;
        if (result && result.kind === "gate") {
          root.innerHTML = `
            <div class="fma-gate">
              <div class="fma-gate-doors">
                <div class="fma-door fma-door-left">GATE</div>
                <div class="fma-void">
                  <svg class="fma-eye" viewBox="0 0 80 80" aria-hidden="true">
                    <ellipse cx="40" cy="40" rx="28" ry="18" fill="#ffffff" />
                    <circle cx="40" cy="40" r="10" fill="#09090b" />
                    <circle cx="43" cy="37" r="3" fill="#ffffff" />
                  </svg>
                </div>
                <div class="fma-door fma-door-right">TRUTH</div>
              </div>
              <div class="fma-gate-eyebrow">Forbidden Human Transmutation</div>
              <h3 class="fma-gate-title">THE GATE OF TRUTH OPENED</h3>
              <button type="button" class="fma-gate-btn" data-fma-reset>Close the Gate &amp; Return</button>
            </div>
          `;
          const resetBtn = root.querySelector("[data-fma-reset]");
          if (resetBtn) {
            resetBtn.addEventListener("click", () => {
              result = null;
              picked = ["iron", "fire"];
              renderFma();
            });
          }
          return;
        }

        const pickedLabels = picked
          .map((id) => {
            const found = FMA_ELEMENTS.find((e) => e.id === id);
            return found ? found.label : id;
          })
          .join(" + ");

        root.innerHTML = `
          <div class="fma-lab">
            <div class="fma-lab-hint">
              Pick 2 elements (${picked.length}/2) &amp; Clap &middot; Try <strong>Water + Carbon</strong>
            </div>
            <div class="fma-circle-stage">
              <svg class="fma-circle-svg ${surging ? "is-surging" : ""}" viewBox="0 0 200 200" fill="none" aria-hidden="true">
                <circle cx="100" cy="100" r="92" stroke="#60a5fa" stroke-width="2.2" />
                <circle cx="100" cy="100" r="82" stroke="#93c5fd" stroke-width="1.2" stroke-dasharray="6 4" />
                <polygon points="100,18 171,141 29,141" stroke="#bfdbfe" stroke-width="1.8" />
                <polygon points="100,182 171,59 29,59" stroke="#60a5fa" stroke-width="1.5" />
              </svg>
              <div class="fma-center">
                ${
                  result
                    ? `${fmaArtifactSvg(result.kind)}
                       <div class="fma-result-name">${result.name}</div>
                       <div class="fma-result-tag">${result.tag}</div>`
                    : `<div class="fma-result-tag">Ready to Transmute</div>
                       <div class="fma-result-name">${pickedLabels || "Select 2"}</div>`
                }
              </div>
            </div>
            <div class="fma-elements">
              ${FMA_ELEMENTS.map(
                (el) => `
                  <button type="button" class="fma-el-btn ${
                    picked.includes(el.id) ? "is-selected" : ""
                  }" data-fma-el="${el.id}">${el.sym} ${el.label}</button>
                `
              ).join("")}
            </div>
            <button type="button" class="fma-clap-btn" data-fma-clap ${
              picked.length < 2 ? "disabled" : ""
            }>&#9889; Clap Hands &middot; Transmute!</button>
          </div>
        `;

        root.querySelectorAll("[data-fma-el]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const id = btn.dataset.fmaEl;
            if (picked.includes(id)) {
              picked = picked.filter((x) => x !== id);
            } else {
              if (picked.length >= 2) picked.shift();
              picked.push(id);
            }
            result = null;
            renderFma();
          });
        });

        const clapBtn = root.querySelector("[data-fma-clap]");
        if (clapBtn) {
          clapBtn.addEventListener("click", () => {
            if (picked.length < 2) return;
            const key = picked.slice().sort().join("+");
            result = FMA_RECIPES[key] || {
              name: "Alchemical Artifact",
              tag: "Equivalent Exchange",
              kind: "lance",
            };
            surging = true;
            flashLightning();
            renderFma();
            setTimeout(() => {
              surging = false;
              if (activeOverlay === overlay && result && result.kind !== "gate") {
                renderFma();
              }
            }, 680);
          });
        }
      };

      renderFma();
    },
  });

  // ── 17. Elden Ring · Site of Grace & Coiled Sword Bonfire ─────────────
  const ER_MESSAGES = [
    "Behold, dog!",
    "Praise the Sun! \\[T]/",
    "Don\u2019t give up, skeleton!",
    "Hidden path ahead, therefore try searching.",
    "Visions of secret...",
  ];

  const ER_GRACE_SVG = `
    <svg class="er-grace-svg" viewBox="0 0 130 130" aria-hidden="true">
      <ellipse cx="65" cy="108" rx="42" ry="8" fill="rgba(250, 204, 21, 0.18)" stroke="rgba(253, 224, 71, 0.45)" stroke-width="1.2" />
      <path d="M65 10 C71 46 84 58 120 65 C84 72 71 84 65 120 C59 84 46 72 10 65 C46 58 59 46 65 10 Z" fill="#facc15" opacity="0.92" />
      <path d="M65 26 C69 50 79 60 104 65 C79 70 69 80 65 104 C61 80 51 70 26 65 C51 60 61 50 65 26 Z" fill="#fef9c3" />
      <circle cx="65" cy="65" r="8" fill="#ffffff" />
    </svg>
  `;

  const ER_BONFIRE_SVG = `
    <svg class="er-bonfire-svg" viewBox="0 0 130 130" aria-hidden="true">
      <!-- Ash & Ember Mound -->
      <ellipse cx="65" cy="108" rx="46" ry="12" fill="#292524" stroke="#78350f" stroke-width="2" />
      <ellipse cx="65" cy="105" rx="30" ry="7" fill="#9a3412" opacity="0.7" />
      <!-- Animated Layered Flames -->
      <g class="er-flame-layer">
        <path d="M65 36 C82 58 96 76 86 102 C78 110 52 110 44 102 C34 76 48 58 65 36 Z" fill="#ea580c" opacity="0.9" />
        <path d="M65 50 C76 66 84 82 78 100 C72 106 58 106 52 100 C46 82 54 66 65 50 Z" fill="#facc15" opacity="0.95" />
        <path d="M65 66 C71 78 75 88 71 99 C68 103 62 103 59 99 C55 88 59 78 65 66 Z" fill="#fef9c3" />
      </g>
      <!-- Coiled Sword Planted Diagonally -->
      <g transform="rotate(14 65 65)">
        <path d="M65 14 L69 24 L66 42 L70 58 L64 78 L67 104 L62 104 L60 76 L65 58 L61 42 L64 24 Z" fill="#cbd5e1" stroke="#475569" stroke-width="1.4" />
        <path d="M51 30 Q65 24 79 30" fill="none" stroke="#94a3b8" stroke-width="4" stroke-linecap="round" />
        <rect x="62" y="10" width="6" height="14" rx="2" fill="#78716c" />
        <circle cx="65" cy="9" r="4" fill="#a8a29e" />
      </g>
    </svg>
  `;

  register({
    id: "eldenring",
    title: "Elden Ring · Grace & Bonfire",
    aliases: ["elden", "eldenring", "elden ring", "grace", "bonfire", "tarnished", "erdtree", "souls"],
    hint: "Touch the Lost Grace or light the Coiled Sword Bonfire.",
    run: () => {
      const er = {
        mode: "grace", // grace | bonfire
        time: "dusk", // dusk | dawn | night
        lit: false,
        hp: 62,
        fp: 50,
        flasks: 5,
        runes: 12400,
        msgIdx: 0,
        appraises: 12,
        summoned: false,
        note: "Touch the golden Site of Grace to rest, pass time, or summon help.",
      };

      const overlay = mountOverlay("ee-er-overlay", '<div data-er-root></div>', {
        label: "Elden Ring Site of Grace and Bonfire",
      });
      const root = overlay.querySelector("[data-er-root]");

      const triggerBloom = () => {
        const fx = document.createElement("div");
        fx.className = "er-bloom";
        overlay.appendChild(fx);
        setTimeout(() => {
          if (fx.parentNode) fx.parentNode.removeChild(fx);
        }, 760);
      };

      const renderEr = () => {
        if (!root) return;
        overlay.classList.toggle("is-dawn", er.time === "dawn");
        overlay.classList.toggle("is-night", er.time === "night");

        const isBonfire = er.mode === "bonfire";
        const embers = Array.from({ length: 18 }, (_, i) => {
          const left = (i * 11 + 4) % 94;
          const bottom = (i % 4) * 14;
          const dur = (3.3 + (i % 4) * 0.75).toFixed(1);
          const del = ((i % 6) * 0.4).toFixed(1);
          return `<span class="er-ember ${isBonfire ? "is-bonfire" : ""}" style="left:${left}%;bottom:${bottom}%;--er-dur:${dur}s;--er-del:${del}s" aria-hidden="true"></span>`;
        }).join("");

        const bannerText = isBonfire ? "BONFIRE LIT" : "LOST GRACE DISCOVERED";
        const promptText = isBonfire
          ? er.lit
            ? "[Y] Rest at Bonfire"
            : "[Y] Light Bonfire"
          : er.lit
          ? "[Y] Rest at Site of Grace"
          : "[Y] Touch Lost Grace";

        const timeLabel = er.time === "dawn" ? "Dawn" : er.time === "night" ? "Nightfall" : "Dusk";

        root.innerHTML = `
          ${embers}
          <div class="er-sanctum">
            <div class="er-hud-top">
              <div class="er-bars" aria-label="Health, FP, and Stamina bars">
                <div class="er-bar-track"><div class="er-bar-fill er-fill-hp" style="width:${er.hp}%"></div></div>
                <div class="er-bar-track is-fp"><div class="er-bar-fill er-fill-fp" style="width:${er.fp}%"></div></div>
                <div class="er-bar-track is-stam"><div class="er-bar-fill er-fill-stam" style="width:100%"></div></div>
              </div>
              <div class="er-mode-switch" role="group" aria-label="Sanctuary style">
                <button type="button" class="er-mode-btn ${!isBonfire ? "is-active" : ""}" data-er-mode="grace">Site of Grace</button>
                <button type="button" class="er-mode-btn ${isBonfire ? "is-active" : ""}" data-er-mode="bonfire">Bonfire</button>
              </div>
            </div>

            <div class="er-center">
              ${
                er.lit
                  ? `<div class="er-banner ${isBonfire ? "is-bonfire" : ""}">${bannerText}</div>`
                  : ""
              }
              <button type="button" class="er-shrine-btn" data-er-touch>
                ${isBonfire ? ER_BONFIRE_SVG : ER_GRACE_SVG}
                <span class="er-prompt-pill">${promptText}</span>
              </button>
              ${
                er.summoned
                  ? '<div class="er-summon-banner">\\\[T]/ Co-op Phantom Summoned &middot; Praise the Sun!</div>'
                  : ""
              }
              <p class="er-note">${er.note}</p>
            </div>

            <div class="er-hud-bottom">
              <div class="er-actions">
                <button type="button" class="er-btn er-btn-crimson" data-er-flask>
                  Drink Crimson Flask (${er.flasks}/12)
                </button>
                <button type="button" class="er-btn" data-er-time>Pass Time (${timeLabel})</button>
                <button type="button" class="er-btn" data-er-appraise>
                  Appraise Sign (${er.appraises})
                </button>
                <button type="button" class="er-btn er-btn-gold" data-er-summon>
                  ${er.summoned ? "Summon Again" : "Touch Golden Summon Sign"}
                </button>
              </div>
              <div class="er-status-row">
                <span>Sign: &ldquo;${ER_MESSAGES[er.msgIdx]}&rdquo;</span>
                <span>${isBonfire ? "Souls" : "Runes"}: ${er.runes.toLocaleString()}</span>
              </div>
            </div>
          </div>
        `;

        root.querySelectorAll("[data-er-mode]").forEach((btn) => {
          btn.addEventListener("click", () => {
            er.mode = btn.dataset.erMode;
            er.note =
              er.mode === "bonfire"
                ? "The Coiled Sword embers crackle softly in the ash."
                : "Golden guidance streams softly from the Site of Grace.";
            renderEr();
          });
        });

        const touchBtn = root.querySelector("[data-er-touch]");
        if (touchBtn) {
          touchBtn.addEventListener("click", () => {
            er.lit = true;
            er.hp = 100;
            er.fp = 100;
            er.flasks = 12;
            er.runes += 1500;
            er.note =
              er.mode === "bonfire"
                ? "Bonfire kindled. Estus Flasks and vitality fully restored."
                : "Rested at the Site of Grace. Flasks of Crimson Tears refilled.";
            triggerBloom();
            playChord(
              er.mode === "bonfire" ? [220, 329.63, 440, 659.25] : [293.66, 440, 587.33, 880],
              0.9,
              "sine",
              0.08,
              0.06
            );
            renderEr();
          });
        }

        const flaskBtn = root.querySelector("[data-er-flask]");
        if (flaskBtn) {
          flaskBtn.addEventListener("click", () => {
            if (er.flasks <= 0) {
              er.note = "Your Flask is empty \u2014 rest at the Grace or Bonfire to refill!";
              playTone(180, 0.18, "sawtooth", 0.06);
            } else {
              er.flasks -= 1;
              er.hp = Math.min(100, er.hp + 35);
              er.note = "Drank from the Flask of Crimson Tears (+35% HP).";
              playChord([523.25, 659.25], 0.35, "sine", 0.09, 0.04);
            }
            renderEr();
          });
        }

        const timeBtn = root.querySelector("[data-er-time]");
        if (timeBtn) {
          timeBtn.addEventListener("click", () => {
            er.time = er.time === "dusk" ? "dawn" : er.time === "dawn" ? "night" : "dusk";
            er.note =
              er.time === "dawn"
                ? "Passed time until Erdtree Dawn."
                : er.time === "night"
                ? "Passed time until Nightfall."
                : "Passed time until Limgrave Dusk.";
            playTone(er.time === "night" ? 261.63 : 392, 0.45, "sine", 0.08);
            renderEr();
          });
        }

        const appBtn = root.querySelector("[data-er-appraise]");
        if (appBtn) {
          appBtn.addEventListener("click", () => {
            er.appraises += 1;
            er.msgIdx = (er.msgIdx + 1) % ER_MESSAGES.length;
            er.hp = Math.min(100, er.hp + 25);
            er.note = `Your message was appraised! (+25% HP) \u2014 \u201C${ER_MESSAGES[er.msgIdx]}\u201D`;
            playChord([659.25, 783.99, 987.77], 0.45, "triangle", 0.08, 0.04);
            renderEr();
          });
        }

        const sumBtn = root.querySelector("[data-er-summon]");
        if (sumBtn) {
          sumBtn.addEventListener("click", () => {
            er.summoned = true;
            er.runes += 5000;
            er.note = "Summoned Gold Phantom Solaire! Engaged in jolly cooperation (+5,000 Runes).";
            triggerBloom();
            playChord([392, 493.88, 587.33, 783.99], 0.7, "sine", 0.08, 0.05);
            renderEr();
          });
        }
      };

      renderEr();
    },
  });

  // ── On-Page Hidden Triggers (Fixed Thematic + Randomized Roamers) ─────
  const FIXED_PAGE_SPOTS = [
    {
      eggId: "expedition33",
      section: "#home",
      pos: "ee-spot-right",
      cls: "ee-spot-e33",
      label: "Hidden monolith number 33",
      html: "33",
    },
    {
      eggId: "alanwake",
      section: "#about",
      pos: "ee-spot-right",
      cls: "ee-spot-aw",
      label: "Hidden light clicker",
      html: "&#9211;",
    },
    {
      eggId: "control",
      section: "#experience",
      pos: "ee-spot-right",
      cls: "ee-spot-ctrl",
      label: "Hidden redacted dossier",
      html: "<span>REDACTED</span>",
    },
    {
      eggId: "aceattorney",
      section: "#publications",
      pos: "ee-spot-right",
      cls: "ee-spot-aa",
      label: "Hidden courtroom objection",
      html: "&#9878;!",
    },
    {
      eggId: "halo",
      section: "#open-source",
      pos: "ee-spot-right",
      cls: "ee-spot-halo",
      label: "Hidden Spartan 117 visor",
      html: "117",
    },
    {
      eggId: "blueprince",
      section: "#travel",
      pos: "ee-spot-right",
      cls: "ee-spot-bp",
      label: "Hidden Mt. Holly floorplan",
      html: '<svg width="15" height="15" viewBox="0 0 18 18" fill="none" aria-hidden="true"><rect x="2" y="2" width="14" height="14" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2.5 1.5"/><line x1="7" y1="2" x2="11" y2="2" stroke="currentColor" stroke-width="2.6"/><circle cx="9" cy="9" r="1.5" fill="currentColor"/></svg>',
    },
  ];

  const RANDOM_ROAMERS = [
    {
      eggId: "totk",
      cls: "ee-spot-totk",
      label: "Hidden Korok leaf",
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3 C7 5 5 10 6 15 C7 19 9.5 21 12 22 C14.5 21 17 19 18 15 C19 10 17 5 12 3 Z" stroke="currentColor" stroke-width="1.8"/><circle cx="9.5" cy="11.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="11.5" r="1.2" fill="currentColor"/></svg>',
    },
    {
      eggId: "gow",
      cls: "ee-spot-gow",
      label: "Hidden Norse rune",
      html: "ᛒᛟᚤ",
    },
    {
      eggId: "portal2",
      cls: "ee-spot-portal",
      label: "Hidden linked portals",
      html: '<span class="ee-spot-pdot ee-spot-pdot-blue" aria-hidden="true"></span><span class="ee-spot-pdot ee-spot-pdot-orange" aria-hidden="true"></span>',
    },
    {
      eggId: "destiny2",
      cls: "ee-spot-d2",
      label: "Hidden Ghost shell",
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><polygon points="12,2 16,8 22,12 16,16 12,22 8,16 2,12 8,8" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/></svg>',
    },
    {
      eggId: "persona5",
      cls: "ee-spot-p5",
      label: "Hidden calling card seal",
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 10 Q12 7 21 10 Q18 17 14 17 Q12 14 10 17 Q6 17 3 10 Z" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="12.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="12.5" r="1.1" fill="currentColor"/></svg>',
    },
    {
      eggId: "hollowknight",
      cls: "ee-spot-hk",
      label: "Hidden Hallownest mask",
      html: '<svg width="15" height="16" viewBox="0 0 24 26" fill="none" aria-hidden="true"><path d="M6 2 C3 6 3 11 6 14 C5 18 6 23 12 24 C18 23 19 18 18 14 C21 11 21 6 18 2 C16 6 14 8 12 8 C10 8 8 6 6 2 Z" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="17" r="1.5" fill="currentColor"/><circle cx="15" cy="17" r="1.5" fill="currentColor"/></svg>',
    },
    {
      eggId: "layton",
      cls: "ee-spot-pl",
      label: "Hidden Hint Coin",
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><text x="12" y="16" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor">?</text></svg>',
    },
    {
      eggId: "kagurabachi",
      cls: "ee-spot-kb",
      label: "Hidden Enten goldfish",
      html: '<svg width="18" height="14" viewBox="0 0 36 22" fill="none" aria-hidden="true"><path d="M10 11 C15 5 24 5 30 11 C24 17 15 17 10 11 Z" stroke="currentColor" stroke-width="1.8"/><path d="M10 11 L2 5 C5 9 5 13 2 17 Z" fill="currentColor"/><circle cx="24" cy="10" r="1.4" fill="currentColor"/></svg>',
    },
    {
      eggId: "fma",
      cls: "ee-spot-fma",
      label: "Hidden transmutation circle",
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="1.6"/><polygon points="12,3.5 19.5,16.5 4.5,16.5" stroke="currentColor" stroke-width="1.4"/></svg>',
    },
    {
      eggId: "eldenring",
      cls: "ee-spot-er",
      label: "Hidden Site of Grace",
      html: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2 C13.2 9 15 10.8 22 12 C15 13.2 13.2 15 12 22 C10.8 15 9 13.2 2 12 C9 10.8 10.8 9 12 2 Z" fill="currentColor"/></svg>',
    },
  ];

  const ROAMER_SLOTS = [
    { section: "#home", pos: "ee-spot-left" },
    { section: "#home", pos: "ee-spot-center" },
    { section: "#about", pos: "ee-spot-left" },
    { section: "#about", pos: "ee-spot-center" },
    { section: "#experience", pos: "ee-spot-left" },
    { section: "#experience", pos: "ee-spot-center" },
    { section: "#publications", pos: "ee-spot-left" },
    { section: "#open-source", pos: "ee-spot-left" },
    { section: "#travel", pos: "ee-spot-left" },
    { section: "#travel", pos: "ee-spot-center" },
  ];

  const mountSpot = (sectionSelector, posClass, spot) => {
    const sec = document.querySelector(sectionSelector);
    if (!sec) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ee-spot ${posClass} ${spot.cls}`.trim();
    btn.setAttribute("aria-label", spot.label);
    btn.setAttribute("title", "?");
    btn.dataset.eeSpot = spot.eggId;
    btn.innerHTML = spot.html;
    if (getDiscovered().has(spot.eggId)) {
      btn.classList.add("is-found");
    }
    btn.addEventListener("click", () => {
      launch(spot.eggId);
      btn.classList.add("is-found");
    });
    sec.appendChild(btn);
  };

  window.addEventListener("DOMContentLoaded", () => {
    FIXED_PAGE_SPOTS.forEach((spot) => mountSpot(spot.section, spot.pos, spot));

    const slots = ROAMER_SLOTS.slice();
    for (let i = slots.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = slots[i];
      slots[i] = slots[j];
      slots[j] = tmp;
    }
    RANDOM_ROAMERS.forEach((spot, idx) => {
      const slot = slots[idx];
      if (slot) mountSpot(slot.section, slot.pos, spot);
    });
  });
})();
