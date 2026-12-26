//
// Hidden Easter Eggs & Trophies Discovery Tracker
//

(function () {
  const STORAGE_KEY = "smkhan_easter_eggs_v1";
  const registry = [];
  let activeOverlay = null;
  let activeCleanup = null;
  let toastTimer = null;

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
            <span>Type secret commands in <strong>&gt;_ Terminal</strong> to unlock them all.</span>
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

  // ── 3. Zelda: Tears of the Kingdom · Korok Seed ───────────────────────
  const KOROK_KEY = "smkhan_korok_seeds";
  const nextKorokCount = () => {
    try {
      const prev = parseInt(localStorage.getItem(KOROK_KEY) || "0", 10);
      const next = Math.min(900, (Number.isFinite(prev) ? prev : 0) + 1);
      localStorage.setItem(KOROK_KEY, String(next));
      return next;
    } catch (_) {
      return 1;
    }
  };

  register({
    id: "totk",
    title: "Tears of the Kingdom · Korok Seed",
    aliases: ["korok", "totk", "zelda", "yahaha", "hyrule"],
    hint: "Yahaha! You found me!",
    run: () => {
      const seeds = nextKorokCount();
      const overlay = mountOverlay(
        "ee-totk-overlay",
        `
          <div class="totk-dialog">
            <div class="totk-head">
              <span class="totk-speaker">
                <svg class="totk-leaf-svg" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2 C7 4 4 9 5 15 C6 19 9 21 12 22 C15 21 18 19 19 15 C20 9 17 4 12 2 Z" fill="#7cb342" stroke="#d4b872" stroke-width="1.4" />
                  <circle cx="9.5" cy="11.5" r="1.2" fill="#1b2a19" />
                  <circle cx="14.5" cy="11.5" r="1.2" fill="#1b2a19" />
                  <path d="M10.5 15 Q12 16.5 13.5 15" fill="none" stroke="#1b2a19" stroke-width="1.3" stroke-linecap="round" />
                </svg>
                Korok
              </span>
              <span class="totk-game">Tears of the Kingdom</span>
            </div>
            <p class="totk-quote">&ldquo;Yahaha! You found me!&rdquo;</p>
            <p class="totk-sub">You received a Korok Seed. It has a distinct smell.</p>
            <div class="totk-footer">
              <span class="totk-counter">Korok Seeds: ${seeds} / 900</span>
              <button type="button" class="totk-close-pill">&#9660; Close</button>
            </div>
          </div>
        `,
        { label: "Tears of the Kingdom Korok Seed" }
      );
      const closeBtn = overlay.querySelector(".totk-close-pill");
      if (closeBtn) closeBtn.addEventListener("click", closeActive);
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
})();
