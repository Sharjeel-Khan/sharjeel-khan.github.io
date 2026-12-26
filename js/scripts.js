/*!
* Start Bootstrap - Resume v7.0.6 (https://startbootstrap.com/theme/resume)
* Copyright 2013-2026 Start Bootstrap
* Licensed under MIT (https://github.com/StartBootstrap/startbootstrap-resume/blob/master/LICENSE)
*/
//
// Scripts
//

// Global BibTeX copy handler (referenced by publication buttons)
function fallbackCopyText(text, onSuccess) {
  var tmp = document.createElement("textarea");
  tmp.value = text;
  tmp.setAttribute("readonly", "");
  tmp.style.position = "fixed";
  tmp.style.opacity = "0";
  document.body.appendChild(tmp);
  tmp.select();
  try {
    document.execCommand("copy");
    if (onSuccess) onSuccess();
  } finally {
    document.body.removeChild(tmp);
  }
}

window.copyBibTeX = function copyBibTeX(btn) {
  var item = btn.closest(".pub-item");
  var ta = item ? item.querySelector(".bibtex-data") : null;
  if (!ta) return;
  var text = ta.value.trim();
  var showCopied = function () {
    var origHTML = btn.innerHTML;
    btn.textContent = "Copied!";
    setTimeout(function () {
      btn.innerHTML = origHTML;
    }, 2000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(showCopied)
      .catch(function () {
        fallbackCopyText(text, showCopied);
      });
  } else {
    fallbackCopyText(text, showCopied);
  }
};

window.addEventListener("DOMContentLoaded", () => {
  // ── 1. Bootstrap ScrollSpy & Mobile Navbar Collapse ────────────────────
  const sideNav = document.body.querySelector("#sideNav");
  if (sideNav && window.bootstrap) {
    new bootstrap.ScrollSpy(document.body, {
      target: "#sideNav",
      rootMargin: "0px 0px -40%",
    });
  }

  const reducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const revealSectionImmediately = (target) => {
    if (!target) return;
    if (target.classList.contains("reveal")) {
      target.classList.add("is-visible");
    }
    target.querySelectorAll(".reveal").forEach((el) => {
      el.classList.add("is-visible");
    });
  };

  const navigateToHash = (href) => {
    if (!href || !href.startsWith("#")) return;
    const id = href.slice(1);
    const behavior = reducedMotion ? "auto" : "smooth";
    if (id === "page-top") {
      window.scrollTo({ top: 0, behavior });
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    revealSectionImmediately(target);
    target.scrollIntoView({ behavior, block: "start" });
  };

  const navbarToggler = document.body.querySelector(".navbar-toggler");
  const navbarCollapse = document.body.querySelector("#navbarSupportedContent");
  if (sideNav) {
    const navAnchors = Array.from(
      sideNav.querySelectorAll('a.nav-link[href^="#"], a.navbar-brand[href^="#"]')
    );
    navAnchors.forEach((link) => {
      link.addEventListener("click", (e) => {
        const href = link.getAttribute("href");
        if (!href || !href.startsWith("#")) return;
        e.preventDefault();

        const isMobileOpen =
          navbarToggler &&
          navbarCollapse &&
          window.getComputedStyle(navbarToggler).display !== "none" &&
          navbarCollapse.classList.contains("show");

        if (isMobileOpen) {
          bootstrap.Collapse.getOrCreateInstance(navbarCollapse).hide();
        }

        if (history.pushState) {
          history.pushState(null, "", href);
        }

        window.requestAnimationFrame(() => navigateToHash(href));
      });
    });
  }

  // ── 2. Reading Scroll Progress Bar & Gentle Scroll-Reveal ──────────────
  const progressBar = document.getElementById("scroll-progress");
  if (progressBar) {
    let ticking = false;
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
      progressBar.style.transform = `scaleX(${ratio})`;
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateProgress);
        ticking = true;
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    updateProgress();
  }

  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if (revealEls.length > 0) {
    if (reducedMotion || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "0px 0px -40px 0px", threshold: 0.05 }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    }
  }

  // ── 3. Dark Mode Toggle (Synced Desktop + Mobile) ──────────────────────
  const darkBtn = document.getElementById("dark-mode-toggle");
  const mobileDarkBtn = document.getElementById("mobile-dark-toggle");
  const darkLabel = document.getElementById("dark-mode-label");
  const navLogo = document.getElementById("nav-logo");

  const applyThemeUI = (isDark) => {
    document.documentElement.classList.toggle("dark-mode", isDark);
    document.body.classList.toggle("dark-mode", isDark);
    document.querySelectorAll(".dark-icon-moon").forEach((el) => {
      el.classList.toggle("d-none", isDark);
    });
    document.querySelectorAll(".dark-icon-sun").forEach((el) => {
      el.classList.toggle("d-none", !isDark);
    });
    if (darkLabel) darkLabel.textContent = isDark ? "Light Mode" : "Dark Mode";
    if (darkBtn) darkBtn.setAttribute("aria-pressed", isDark ? "true" : "false");
    if (mobileDarkBtn) {
      mobileDarkBtn.setAttribute("aria-pressed", isDark ? "true" : "false");
    }
    if (navLogo) {
      navLogo.src = isDark ? "assets/img/SK-black.png" : "assets/img/SK.png";
    }
  };

  const toggleTheme = () => {
    const isDark = !document.body.classList.contains("dark-mode");
    localStorage.setItem("darkMode", isDark ? "on" : "off");
    applyThemeUI(isDark);
  };

  applyThemeUI(document.body.classList.contains("dark-mode"));

  if (darkBtn) darkBtn.addEventListener("click", toggleTheme);
  if (mobileDarkBtn) mobileDarkBtn.addEventListener("click", toggleTheme);

  if (window.matchMedia) {
    const colorSchemeMedia = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = (e) => {
      if (localStorage.getItem("darkMode") === null) {
        applyThemeUI(e.matches);
      }
    };
    if (colorSchemeMedia.addEventListener) {
      colorSchemeMedia.addEventListener("change", onSchemeChange);
    }
  }

  // ── 4. Show More Updates Toggle ────────────────────────────────────────
  const showMoreBtn = document.getElementById("show-more-btn");
  const updateList = document.getElementById("update-list");
  const toggleUpdates = () => {
    if (!updateList || !showMoreBtn) return;
    const expanded = updateList.classList.toggle("show-all");
    showMoreBtn.textContent = expanded ? "Show Less" : "Show More Updates";
    showMoreBtn.setAttribute("aria-expanded", expanded ? "true" : "false");
  };
  if (showMoreBtn) {
    showMoreBtn.addEventListener("click", toggleUpdates);
  }

  // ── 5. Publications: Live Counts, Filter & Lightweight Search ──────────
  const filterBtns = Array.from(document.querySelectorAll(".btn-filter"));
  const pubSearchInput = document.getElementById("pub-search");
  const pubSearchClear = document.getElementById("pub-search-clear");
  const pubStatus = document.getElementById("pub-status");
  const pubEmpty = document.getElementById("pub-empty");
  const pubResetBtn = document.getElementById("pub-reset-btn");

  const pubEntries = Array.from(document.querySelectorAll(".pub-item")).map(
    (el) => {
      const subheadings = el.querySelectorAll(".flex-grow-1 > .subheading");
      const title = subheadings[0] ? subheadings[0].textContent.trim() : "";
      const authors = subheadings[1] ? subheadings[1].textContent.trim() : "";
      const venueEl = el.querySelector(".flex-shrink-0 .subheading");
      const venue = venueEl ? venueEl.textContent.trim() : "";
      const category = el.dataset.category || "other";
      return {
        el,
        category,
        title,
        authors,
        venue,
        searchText: `${title} ${authors} ${venue} ${category}`.toLowerCase(),
      };
    }
  );

  const publishedPaperCount = pubEntries.filter(
    (p) => p.category !== "preprint"
  ).length;
  const preprintCount = pubEntries.filter(
    (p) => p.category === "preprint"
  ).length;

  let activeCategory = "all";
  let searchQuery = "";

  const updateFilterCounts = () => {
    const q = searchQuery.trim().toLowerCase();
    const matchedBySearch = q
      ? pubEntries.filter((p) => p.searchText.includes(q))
      : pubEntries;

    filterBtns.forEach((btn) => {
      const cat = btn.dataset.filter;
      const count =
        cat === "all"
          ? matchedBySearch.length
          : matchedBySearch.filter((p) => p.category === cat).length;
      const countSpan = btn.querySelector(".filter-count");
      if (countSpan) countSpan.textContent = `(${count})`;
    });
  };

  const applyPubFilters = () => {
    const q = searchQuery.trim().toLowerCase();
    let visibleCount = 0;

    pubEntries.forEach((entry) => {
      const matchesCat =
        activeCategory === "all" || entry.category === activeCategory;
      const matchesSearch = !q || entry.searchText.includes(q);
      const show = matchesCat && matchesSearch;
      entry.el.style.display = show ? "" : "none";
      if (show) visibleCount++;
    });

    updateFilterCounts();

    if (pubSearchClear) {
      pubSearchClear.classList.toggle("d-none", searchQuery.length === 0);
    }

    if (pubEmpty) {
      pubEmpty.classList.toggle("d-none", visibleCount > 0);
    }

    if (pubStatus) {
      if (activeCategory === "all" && !q) {
        pubStatus.textContent = `${pubEntries.length} total (${publishedPaperCount} peer-reviewed · ${preprintCount} preprints)`;
      } else {
        pubStatus.textContent = `Showing ${visibleCount} of ${pubEntries.length} publications`;
      }
    }
  };

  const resetPubFilters = () => {
    activeCategory = "all";
    searchQuery = "";
    if (pubSearchInput) pubSearchInput.value = "";
    filterBtns.forEach((b) =>
      b.classList.toggle("active", b.dataset.filter === "all")
    );
    applyPubFilters();
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.filter;
      filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
      applyPubFilters();
    });
  });

  if (pubSearchInput) {
    pubSearchInput.addEventListener("input", () => {
      searchQuery = pubSearchInput.value;
      applyPubFilters();
    });
  }

  if (pubSearchClear) {
    pubSearchClear.addEventListener("click", () => {
      searchQuery = "";
      if (pubSearchInput) {
        pubSearchInput.value = "";
        pubSearchInput.focus();
      }
      applyPubFilters();
    });
  }

  if (pubResetBtn) {
    pubResetBtn.addEventListener("click", resetPubFilters);
  }

  applyPubFilters();

  // ── 5b. Open Source (GitHub Activity, Stats & Heatmap) ─────────────────
  (function () {
    const listEl = document.getElementById("oss-activity-list");
    if (!listEl) return;

    const filterBtns = Array.from(document.querySelectorAll(".btn-oss-filter"));
    const moreBtn = document.getElementById("oss-more-btn");
    const updatedEl = document.getElementById("oss-updated");
    const heatmapCard = document.getElementById("oss-heatmap-card");
    const heatmapGrid = document.getElementById("oss-heatmap-grid");
    const heatmapTitle = document.getElementById("oss-heatmap-title");

    const INITIAL_LIMIT = 8;
    let allActivity = [];
    let activeFilter = "all";
    let showAll = false;

    const formatRelativeDate = (iso) => {
      if (!iso) return "";
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return "";
      const diffMs = Date.now() - d.getTime();
      const diffDays = Math.floor(diffMs / 86400000);
      if (diffDays <= 0) return "Today";
      if (diffDays === 1) return "1d ago";
      if (diffDays < 14) return `${diffDays}d ago`;
      if (diffDays < 60) return `${Math.floor(diffDays / 7)}w ago`;
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    };

    const statusClass = (status) => {
      const s = (status || "").toLowerCase();
      if (s === "merged") return "oss-status-merged";
      if (s === "open") return "oss-status-open";
      if (s === "reviewed") return "oss-status-reviewed";
      if (s === "issue") return "oss-status-issue";
      if (s === "commented") return "oss-status-commented";
      if (s === "closed") return "oss-status-closed";
      return "oss-status-commit";
    };

    const updateFilterCounts = () => {
      filterBtns.forEach((btn) => {
        const key = btn.dataset.ossFilter;
        const count =
          key === "all"
            ? allActivity.length
            : allActivity.filter((i) => i.kind === key).length;
        const span = btn.querySelector(".filter-count");
        if (span) span.textContent = `(${count})`;
      });
    };

    const renderList = () => {
      const filtered =
        activeFilter === "all"
          ? allActivity
          : allActivity.filter((item) => item.kind === activeFilter);

      listEl.innerHTML = "";
      if (filtered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "oss-empty";
        empty.textContent = "No recent items in this category.";
        listEl.appendChild(empty);
        if (moreBtn) moreBtn.classList.add("d-none");
        return;
      }

      const visible = showAll ? filtered : filtered.slice(0, INITIAL_LIMIT);
      visible.forEach((item) => {
        const a = document.createElement("a");
        a.className = "oss-item";
        a.href = item.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";

        const main = document.createElement("div");
        main.className = "oss-item-main";

        const meta = document.createElement("div");
        meta.className = "oss-item-meta";

        const badge = document.createElement("span");
        badge.className = `oss-status-badge ${statusClass(item.status)}`;
        badge.textContent = item.status || item.kind;

        const repo = document.createElement("span");
        repo.className = "oss-repo";
        repo.textContent = item.repo;

        const ref = document.createElement("span");
        ref.className = "oss-ref";
        ref.textContent = item.ref;

        meta.appendChild(badge);
        meta.appendChild(repo);
        if (item.ref) meta.appendChild(ref);

        const title = document.createElement("div");
        title.className = "oss-title";
        title.textContent = item.title;

        main.appendChild(meta);
        main.appendChild(title);

        const date = document.createElement("span");
        date.className = "oss-date";
        date.textContent = formatRelativeDate(item.date);

        a.appendChild(main);
        a.appendChild(date);
        listEl.appendChild(a);
      });

      if (moreBtn) {
        if (filtered.length > INITIAL_LIMIT) {
          moreBtn.classList.remove("d-none");
          moreBtn.textContent = showAll
            ? "Show Less"
            : `Show More Activity (${filtered.length - INITIAL_LIMIT} more)`;
          moreBtn.setAttribute("aria-expanded", showAll ? "true" : "false");
        } else {
          moreBtn.classList.add("d-none");
        }
      }
    };

    const renderHeatmap = (weeks, totalCount) => {
      if (!heatmapCard || !heatmapGrid || !Array.isArray(weeks) || weeks.length === 0) {
        return;
      }
      heatmapGrid.innerHTML = "";
      heatmapGrid.style.setProperty("--oss-weeks", String(weeks.length));

      const monthsRow = document.createElement("div");
      monthsRow.className = "oss-heatmap-months";
      const weeksRow = document.createElement("div");
      weeksRow.className = "oss-heatmap-weeks";

      const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
      ];
      let lastMonth = -1;

      weeks.forEach((week, idx) => {
        const monthCell = document.createElement("span");
        monthCell.className = "oss-heat-month";
        const firstDay = week[0];
        if (firstDay && firstDay.date) {
          const m = parseInt(firstDay.date.slice(5, 7), 10) - 1;
          if (m !== lastMonth && (idx === 0 || idx > 1)) {
            monthCell.textContent = monthNames[m] || "";
            lastMonth = m;
          }
        }
        monthsRow.appendChild(monthCell);

        const col = document.createElement("div");
        col.className = "oss-heat-week";
        week.forEach((day) => {
          const cell = document.createElement("span");
          cell.className = `oss-heat-cell heat-${day.level || 0}`;
          if (day.date) {
            const weekday = new Date(`${day.date}T00:00:00Z`).getUTCDay();
            cell.style.gridRowStart = String(weekday + 1);
          }
          const label = `${day.count} contribution${day.count === 1 ? "" : "s"} on ${day.date}`;
          cell.title = label;
          cell.setAttribute("aria-label", label);
          col.appendChild(cell);
        });
        weeksRow.appendChild(col);
      });

      heatmapGrid.appendChild(monthsRow);
      heatmapGrid.appendChild(weeksRow);

      if (heatmapTitle && typeof totalCount === "number") {
        heatmapTitle.textContent = `${totalCount.toLocaleString()} contributions in the last year`;
      }
      heatmapCard.classList.remove("d-none");
    };

    const applyData = (data) => {
      const s = data.stats || {};
      const setEl = (id, val) => {
        const el = document.getElementById(id);
        if (el && val !== undefined && val !== null) el.textContent = String(val);
      };

      setEl("oss-stat-prs", s.totalPrs ?? "—");
      if (typeof s.llvmPrs === "number") {
        setEl("oss-stat-prs-sub", `${s.llvmPrs} in llvm/llvm-project`);
      }

      setEl("oss-stat-reviews", s.reviewedPrs ?? "—");
      if (typeof s.llvmReviews === "number") {
        setEl("oss-stat-reviews-sub", `${s.llvmReviews} in llvm/llvm-project`);
      }

      setEl("oss-stat-repos", s.publicRepos ?? "—");

      if (updatedEl && data.generatedAt) {
        const d = new Date(data.generatedAt);
        if (!Number.isNaN(d.getTime())) {
          updatedEl.textContent = `Updated ${d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}`;
        }
      }

      renderHeatmap(data.calendar, s.contributionsLastYear);

      allActivity = Array.isArray(data.activity) ? data.activity : [];
      updateFilterCounts();
      renderList();
    };

    const fetchLiveFallback = async () => {
      const cacheKey = "ghActivityCache_v1";
      try {
        const cached = JSON.parse(localStorage.getItem(cacheKey) || "null");
        if (cached && Date.now() - cached.ts < 3600000) {
          return cached.data;
        }
      } catch (_) {
        // ignore storage errors
      }
      const user = "Sharjeel-Khan";
      const [profile, prs, reviews] = await Promise.all([
        fetch(`https://api.github.com/users/${user}`).then((r) => r.json()),
        fetch(
          `https://api.github.com/search/issues?q=author:${user}+type:pr&sort=updated&order=desc&per_page=10`
        ).then((r) => r.json()),
        fetch(
          `https://api.github.com/search/issues?q=reviewed-by:${user}+type:pr+-author:${user}&sort=updated&order=desc&per_page=10`
        ).then((r) => r.json()),
      ]);
      const items = [];
      const seen = new Set();
      const repoFrom = (url) => {
        const m = (url || "").match(/\/repos\/([^/]+\/[^/]+)$/);
        return m ? m[1] : "";
      };
      (prs.items || []).forEach((pr) => {
        const repo = repoFrom(pr.repository_url);
        const key = `${repo}:#${pr.number}`;
        if (seen.has(key)) return;
        seen.add(key);
        const merged = Boolean(pr.pull_request && pr.pull_request.merged_at);
        items.push({
          kind: "pr",
          status: merged ? "Merged" : pr.state === "open" ? "Open" : "Closed",
          repo,
          title: pr.title,
          ref: `#${pr.number}`,
          url: pr.html_url,
          date: pr.updated_at || pr.created_at,
        });
      });
      (reviews.items || []).forEach((pr) => {
        const repo = repoFrom(pr.repository_url);
        const key = `${repo}:#${pr.number}`;
        if (seen.has(key)) return;
        seen.add(key);
        items.push({
          kind: "review",
          status: "Reviewed",
          repo,
          title: pr.title,
          ref: `#${pr.number}`,
          url: pr.html_url,
          date: pr.updated_at || pr.created_at,
        });
      });
      items.sort((a, b) => new Date(b.date) - new Date(a.date));
      const data = {
        generatedAt: new Date().toISOString(),
        stats: {
          totalPrs: prs.total_count ?? 0,
          reviewedPrs: reviews.total_count ?? 0,
          publicRepos: profile.public_repos ?? 0,
        },
        calendar: null,
        activity: items,
      };
      try {
        localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
      } catch (_) {
        // ignore storage quota
      }
      return data;
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.ossFilter;
        showAll = false;
        filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        renderList();
      });
    });

    if (moreBtn) {
      moreBtn.addEventListener("click", () => {
        showAll = !showAll;
        renderList();
      });
    }

    fetch("assets/data/github.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch(() => fetchLiveFallback())
      .then(applyData)
      .catch(() => {
        listEl.innerHTML =
          '<div class="oss-empty">View recent open source activity directly on <a href="https://github.com/Sharjeel-Khan" target="_blank" rel="noopener noreferrer">github.com/Sharjeel-Khan</a>.</div>';
      });
  })();

  // ── 6. Travel Data, Auto-Computed Stats & Interactive Region Explorer ──
  const C = {
    na: "#5b8dd9",
    eu: "#e07b39",
    ap: "#2cc4a8",
    af: "#e74c3c",
    me: "#a78bfa",
  };

  const PARKS = [
    { title: "Kings Canyon National Park", latitude: 36.8879, longitude: -118.5551, region: "parks" },
    { title: "Lassen Volcanic National Park", latitude: 40.4977, longitude: -121.4207, region: "parks" },
    { title: "Pinnacles National Park", latitude: 36.4906, longitude: -121.1825, region: "parks" },
    { title: "Sequoia National Park", latitude: 36.4864, longitude: -118.5658, region: "parks" },
    { title: "Yosemite National Park", latitude: 37.8651, longitude: -119.5383, region: "parks" },
  ];

  const CITIES = [
    /* North America */
    { title: "Vancouver, BC, Canada", latitude: 49.2827, longitude: -123.1207, region: "na", country: "Canada", fill: C.na },
    { title: "Washington, D.C., USA", latitude: 38.8921, longitude: -77.0241, region: "na", country: "USA", fill: C.na },
    { title: "Alexandria, Virginia, USA", latitude: 38.8048, longitude: -77.0469, region: "na", country: "USA", fill: C.na },
    { title: "Philadelphia, PA, USA", latitude: 39.952583, longitude: -75.165222, region: "na", country: "USA", fill: C.na },
    { title: "Pittsburgh, PA, USA", latitude: 40.440624, longitude: -79.995888, region: "na", country: "USA", fill: C.na },
    { title: "Chicago, IL, USA", latitude: 41.878113, longitude: -87.629799, region: "na", country: "USA", fill: C.na },
    { title: "Boston, MA, USA", latitude: 42.360081, longitude: -71.058884, region: "na", country: "USA", fill: C.na },
    { title: "New York, NY, USA", latitude: 40.712776, longitude: -74.005974, region: "na", country: "USA", fill: C.na },
    { title: "Buffalo, NY, USA", latitude: 42.886448, longitude: -78.878372, region: "na", country: "USA", fill: C.na },
    { title: "Atlanta, GA, USA", latitude: 33.748997, longitude: -84.387985, region: "na", country: "USA", fill: C.na },
    { title: "Miami, FL, USA", latitude: 25.761681, longitude: -80.191788, region: "na", country: "USA", fill: C.na },
    { title: "Orlando, FL, USA", latitude: 28.538336, longitude: -81.379234, region: "na", country: "USA", fill: C.na },
    { title: "Richmond, VA, USA", latitude: 37.540726, longitude: -77.43605, region: "na", country: "USA", fill: C.na },
    { title: "Stamford, CT, USA", latitude: 41.053429, longitude: -73.538734, region: "na", country: "USA", fill: C.na },
    { title: "San Francisco, CA, USA", latitude: 37.775, longitude: -122.419, region: "na", country: "USA", fill: C.na },
    { title: "Mountain View, CA, USA", latitude: 37.39, longitude: -122.0812, region: "na", country: "USA", fill: C.na },
    { title: "San Diego, CA, USA", latitude: 32.716, longitude: -117.16, region: "na", country: "USA", fill: C.na },
    { title: "Irvine, CA, USA", latitude: 33.6846, longitude: -117.8265, region: "na", country: "USA", fill: C.na },
    { title: "Los Angeles, CA, USA", latitude: 34.052, longitude: -118.244, region: "na", country: "USA", fill: C.na },
    { title: "Las Vegas, NV, USA", latitude: 36.17, longitude: -115.14, region: "na", country: "USA", fill: C.na },
    { title: "Seattle, WA, USA", latitude: 47.608, longitude: -122.332, region: "na", country: "USA", fill: C.na },
    { title: "Portland, OR, USA", latitude: 45.515, longitude: -122.678, region: "na", country: "USA", fill: C.na },
    { title: "Dallas, TX, USA", latitude: 32.7767, longitude: -96.797, region: "na", country: "USA", fill: C.na },
    { title: "Houston, TX, USA", latitude: 29.7604, longitude: -95.3698, region: "na", country: "USA", fill: C.na },

    /* Europe */
    { title: "Vienna, Austria", latitude: 48.2092, longitude: 16.3728, region: "eu", country: "Austria", fill: C.eu },
    { title: "Paris, France", latitude: 48.8567, longitude: 2.351, region: "eu", country: "France", fill: C.eu },
    { title: "Berlin, Germany", latitude: 52.5235, longitude: 13.4115, region: "eu", country: "Germany", fill: C.eu },
    { title: "Frankfurt, Germany", latitude: 50.1109, longitude: 8.6821, region: "eu", country: "Germany", fill: C.eu },
    { title: "Rome, Italy", latitude: 41.8955, longitude: 12.4823, region: "eu", country: "Italy", fill: C.eu },
    { title: "Amsterdam, Netherlands", latitude: 52.3738, longitude: 4.891, region: "eu", country: "Netherlands", fill: C.eu },
    { title: "Oslo, Norway", latitude: 59.9138, longitude: 10.7387, region: "eu", country: "Norway", fill: C.eu },
    { title: "Sunndalsora, Norway", latitude: 62.6735, longitude: 8.5661, region: "eu", country: "Norway", fill: C.eu },
    { title: "Stockholm, Sweden", latitude: 59.3328, longitude: 18.0645, region: "eu", country: "Sweden", fill: C.eu },
    { title: "Kyiv, Ukraine", latitude: 50.4422, longitude: 30.5367, region: "eu", country: "Ukraine", fill: C.eu },
    { title: "Lviv, Ukraine", latitude: 49.839684, longitude: 24.029716, region: "eu", country: "Ukraine", fill: C.eu },
    { title: "Istanbul, Turkey", latitude: 41.0082, longitude: 28.9784, region: "eu", country: "Turkey", fill: C.eu },
    { title: "Ephesus, Turkey", latitude: 37.9484, longitude: 27.3681, region: "eu", country: "Turkey", fill: C.eu },
    { title: "Cappadocia, Turkey", latitude: 38.640388, longitude: 34.846306, region: "eu", country: "Turkey", fill: C.eu },

    /* Africa */
    { title: "Addis Ababa, Ethiopia", latitude: 9.0084, longitude: 38.7575, region: "af", country: "Ethiopia", fill: C.af },

    /* Asia / Pacific */
    { title: "Tokyo, Japan", latitude: 35.6785, longitude: 139.6823, region: "ap", country: "Japan", fill: C.ap },
    { title: "Osaka, Japan", latitude: 34.693737, longitude: 135.502167, region: "ap", country: "Japan", fill: C.ap },
    { title: "Kyoto, Japan", latitude: 35.011635, longitude: 135.768036, region: "ap", country: "Japan", fill: C.ap },
    { title: "Hiroshima, Japan", latitude: 34.385204, longitude: 132.455292, region: "ap", country: "Japan", fill: C.ap },
    { title: "Nara, Japan", latitude: 34.685085, longitude: 135.804993, region: "ap", country: "Japan", fill: C.ap },
    { title: "Hong Kong", latitude: 22.396427, longitude: 114.109497, region: "ap", country: "Hong Kong", fill: C.ap },
    { title: "Sydney, Australia", latitude: -33.86882, longitude: 151.20929, region: "ap", country: "Australia", fill: C.ap },
    { title: "Singapore", latitude: 1.2894, longitude: 103.85, region: "ap", country: "Singapore", fill: C.ap },
    { title: "Kuala Lumpur, Malaysia", latitude: 3.15443, longitude: 101.715103, region: "ap", country: "Malaysia", fill: C.ap },
    { title: "Bali, Indonesia", latitude: -8.340539, longitude: 115.091949, region: "ap", country: "Indonesia", fill: C.ap },
    { title: "Bangkok, Thailand", latitude: 13.7573, longitude: 100.502, region: "ap", country: "Thailand", fill: C.ap },
    { title: "Phuket, Thailand", latitude: 7.951933, longitude: 98.338089, region: "ap", country: "Thailand", fill: C.ap },
    { title: "Hyderabad, India", latitude: 17.385, longitude: 78.4867, region: "ap", country: "India", fill: C.ap },
    { title: "Ahmedabad, India", latitude: 23.0225, longitude: 72.5714, region: "ap", country: "India", fill: C.ap },

    /* Middle East */
    { title: "Abu Dhabi, UAE", latitude: 24.4764, longitude: 54.3705, region: "me", country: "UAE", fill: C.me },
    { title: "Dubai, UAE", latitude: 25.2048, longitude: 55.2708, region: "me", country: "UAE", fill: C.me },
    { title: "Muscat, Oman", latitude: 23.6086, longitude: 58.5922, region: "me", country: "Oman", fill: C.me },
    { title: "Doha, Qatar", latitude: 25.2948, longitude: 51.5082, region: "me", country: "Qatar", fill: C.me },
    { title: "Kuwait City, Kuwait", latitude: 29.3721, longitude: 47.9824, region: "me", country: "Kuwait", fill: C.me },
    { title: "Riyadh, Saudi Arabia", latitude: 24.6748, longitude: 46.6977, region: "me", country: "Saudi Arabia", fill: C.me },
    { title: "Jeddah, Saudi Arabia", latitude: 21.485811, longitude: 39.192505, region: "me", country: "Saudi Arabia", fill: C.me },
  ];

  const REGION_META = {
    na: { label: "North America", center: { latitude: 39.5, longitude: -98 }, zoom: 2.3 },
    eu: { label: "Europe", center: { latitude: 49.5, longitude: 17 }, zoom: 3.1 },
    ap: { label: "Asia / Pacific", center: { latitude: 12, longitude: 112 }, zoom: 2.2 },
    af: { label: "Africa", center: { latitude: 9, longitude: 38.75 }, zoom: 3.6 },
    me: { label: "Middle East", center: { latitude: 24.8, longitude: 49.5 }, zoom: 4.3 },
    parks: { label: "National Parks", center: { latitude: 38.2, longitude: -119.8 }, zoom: 7.5 },
  };

  // Auto-computed site-wide stats
  const uniqueCountries = new Set(CITIES.map((c) => c.country));
  const SITE_STATS = {
    papers: publishedPaperCount,
    totalPubs: pubEntries.length,
    countries: uniqueCountries.size,
    cities: CITIES.length,
    parks: PARKS.length,
  };

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText("stat-papers", `${SITE_STATS.papers} papers`);
  setText("stat-countries", `${SITE_STATS.countries} countries`);
  setText("stat-cities", `${SITE_STATS.cities} cities`);
  setText("stat-parks", `${SITE_STATS.parks} national parks`);
  setText(
    "travel-stats",
    `${SITE_STATS.countries} countries · ${SITE_STATS.cities} cities · ${SITE_STATS.parks} national parks`
  );
  document
    .querySelectorAll(".js-country-count")
    .forEach((el) => (el.textContent = String(SITE_STATS.countries)));
  document
    .querySelectorAll(".js-city-count")
    .forEach((el) => (el.textContent = String(SITE_STATS.cities)));

  const getPlacesByRegion = (regionKey) =>
    regionKey === "parks"
      ? PARKS
      : CITIES.filter((c) => c.region === regionKey);

  // Populate live region chip counts
  const regionChips = Array.from(
    document.querySelectorAll(".region-chip[data-region]")
  );
  regionChips.forEach((chip) => {
    const regionKey = chip.dataset.region;
    const countSpan = chip.querySelector(".region-count");
    if (countSpan) {
      countSpan.textContent = String(getPlacesByRegion(regionKey).length);
    }
  });

  // Map instance & interactive explorer controller
  let mapChart = null;
  let mapImageSeries = null;
  let mapParkSeries = null;
  let mapInitialized = false;
  let pendingMapAction = null;
  let activeRegion = null;
  let selectedPolygon = null;

  const regionPlacesBox = document.getElementById("region-places");
  const mapResetBtn = document.getElementById("map-reset-btn");

  const focusPlaceOnMap = (place) => {
    if (!mapChart) return;
    mapChart.zoomToGeoPoint(
      { latitude: place.latitude, longitude: place.longitude },
      place.region === "parks" ? 8.5 : 6.5,
      true,
      700
    );
    const targetSeries =
      place.region === "parks" ? mapParkSeries : mapImageSeries;
    if (targetSeries) {
      targetSeries.mapImages.each((img) => {
        if (img.dataItem && img.dataItem.dataContext && img.dataItem.dataContext.title === place.title) {
          setTimeout(() => img.showTooltip(), 450);
        }
      });
    }
  };

  const renderRegionPlaces = (regionKey) => {
    if (!regionPlacesBox) return;
    if (!regionKey) {
      regionPlacesBox.classList.add("d-none");
      regionPlacesBox.innerHTML = "";
      return;
    }

    const places = getPlacesByRegion(regionKey);
    const meta = REGION_META[regionKey];
    const headerLabel = `${meta.label} (${places.length})`;

    regionPlacesBox.innerHTML = "";
    const header = document.createElement("div");
    header.className = "region-places-header";
    header.textContent = headerLabel;

    const list = document.createElement("div");
    list.className = "region-places-list";

    places.forEach((place) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "place-pill";
      btn.textContent = place.title;
      btn.addEventListener("click", () => {
        list.querySelectorAll(".place-pill").forEach((p) =>
          p.classList.remove("active")
        );
        btn.classList.add("active");
        ensureMapInit(() => focusPlaceOnMap(place));
      });
      list.appendChild(btn);
    });

    regionPlacesBox.appendChild(header);
    regionPlacesBox.appendChild(list);
    regionPlacesBox.classList.remove("d-none");
  };

  const resetMapView = () => {
    activeRegion = null;
    regionChips.forEach((c) => {
      c.classList.remove("active");
      c.setAttribute("aria-pressed", "false");
    });
    if (mapResetBtn) mapResetBtn.classList.add("d-none");
    renderRegionPlaces(null);
    if (selectedPolygon) {
      selectedPolygon.isActive = false;
      selectedPolygon = null;
    }
    if (mapChart) {
      mapChart.goHome(800);
    }
  };

  const selectRegion = (regionKey, toggleIfSame = true) => {
    if (toggleIfSame && activeRegion === regionKey) {
      resetMapView();
      return;
    }
    activeRegion = regionKey;
    regionChips.forEach((c) => {
      const isCurrent = c.dataset.region === regionKey;
      c.classList.toggle("active", isCurrent);
      c.setAttribute("aria-pressed", isCurrent ? "true" : "false");
    });
    if (mapResetBtn) mapResetBtn.classList.remove("d-none");
    renderRegionPlaces(regionKey);

    const meta = REGION_META[regionKey];
    if (meta) {
      ensureMapInit(() => {
        if (selectedPolygon) {
          selectedPolygon.isActive = false;
          selectedPolygon = null;
        }
        mapChart.zoomToGeoPoint(meta.center, meta.zoom, true, 800);
      });
    }
  };

  regionChips.forEach((chip) => {
    chip.addEventListener("click", () => selectRegion(chip.dataset.region, true));
  });

  if (mapResetBtn) {
    mapResetBtn.addEventListener("click", resetMapView);
  }

  function initMap() {
    if (mapInitialized || typeof am4core === "undefined") return;
    mapInitialized = true;

    am4core.ready(function () {
      am4core.useTheme(am4themes_animated);

      var chart = am4core.create("chartdiv", am4maps.MapChart);
      mapChart = chart;
      chart.responsive.enabled = true;
      chart.chartContainer.wheelable = false;
      chart.geodata = am4geodata_worldLow;
      chart.projection = new am4maps.projections.Miller();

      // Explicit touch-friendly +/- and Home controls
      chart.zoomControl = new am4maps.ZoomControl();
      chart.zoomControl.align = "right";
      chart.zoomControl.valign = "bottom";
      chart.zoomControl.marginRight = 10;
      chart.zoomControl.marginBottom = 10;
      var homeBtn = new am4core.Button();
      homeBtn.events.on("hit", resetMapView);
      homeBtn.icon = new am4core.Sprite();
      homeBtn.padding(7, 5, 7, 5);
      homeBtn.width = 30;
      homeBtn.icon.path =
        "M16,8 L14,8 L14,16 L10,16 L10,10 L6,10 L6,16 L2,16 L2,8 L0,8 L8,0 L16,8 Z M16,8";
      homeBtn.marginBottom = 10;
      homeBtn.parent = chart.zoomControl;
      homeBtn.insertBefore(chart.zoomControl.plusButton);

      // World polygon series
      var worldSeries = chart.series.push(new am4maps.MapPolygonSeries());
      worldSeries.exclude = ["AQ"];
      worldSeries.useGeodata = true;

      var polygonTemplate = worldSeries.mapPolygons.template;
      polygonTemplate.nonScalingStroke = true;
      polygonTemplate.tooltipText = "{name}";
      polygonTemplate.cursorOverStyle = am4core.MouseCursorStyle.pointer;

      var worldHoverState = polygonTemplate.states.create("hover");
      worldHoverState.properties.fill = am4core.color("#adb5bd");

      var worldActiveState = polygonTemplate.states.create("active");
      worldActiveState.properties.fill = am4core.color("#6e89d4");

      // USA polygon series
      var usaSeries = chart.series.push(new am4maps.MapPolygonSeries());
      usaSeries.geodata = am4geodata_usaLow;

      var usPolygonTemplate = usaSeries.mapPolygons.template;
      usPolygonTemplate.nonScalingStroke = true;
      usPolygonTemplate.tooltipText = "{name}";
      usPolygonTemplate.cursorOverStyle = am4core.MouseCursorStyle.pointer;

      var usHoverState = usPolygonTemplate.states.create("hover");
      usHoverState.properties.fill = am4core.color("#c5cbd3");

      var usActiveState = usPolygonTemplate.states.create("active");
      usActiveState.properties.fill = am4core.color("#6e89d4");

      function handlePolygonHit(ev) {
        var target = ev.target;
        if (selectedPolygon === target) {
          resetMapView();
        } else {
          if (selectedPolygon) selectedPolygon.isActive = false;
          chart.zoomToMapObject(target, 3, true, 800);
          target.isActive = true;
          selectedPolygon = target;
          if (mapResetBtn) mapResetBtn.classList.remove("d-none");
        }
      }
      polygonTemplate.events.on("hit", handlePolygonHit);
      usPolygonTemplate.events.on("hit", handlePolygonHit);

      // Cities series (generous touch hit target around crisp pin)
      var imageSeries = chart.series.push(new am4maps.MapImageSeries());
      mapImageSeries = imageSeries;
      var imageSeriesTemplate = imageSeries.mapImages.template;
      var circle = imageSeriesTemplate.createChild(am4core.Sprite);
      circle.scale = 0.55;
      circle.horizontalCenter = "middle";
      circle.verticalCenter = "middle";
      circle.path =
        "M9,0C5.686,0 3,2.686 3,6c0,4.5 6,12 6,12s6-7.5 6-12C15,2.686 12.314,0 9,0z M9,8.5c-1.381,0-2.5-1.119-2.5-2.5s1.119-2.5 2.5-2.5 2.5,1.119 2.5,2.5S10.381,8.5 9,8.5z";
      circle.propertyFields.fill = "fill";

      imageSeriesTemplate.propertyFields.latitude = "latitude";
      imageSeriesTemplate.propertyFields.longitude = "longitude";
      imageSeriesTemplate.horizontalCenter = "middle";
      imageSeriesTemplate.verticalCenter = "middle";
      imageSeriesTemplate.align = "center";
      imageSeriesTemplate.valign = "middle";
      imageSeriesTemplate.width = 20;
      imageSeriesTemplate.height = 20;
      imageSeriesTemplate.nonScaling = true;
      imageSeriesTemplate.tooltipText = "{title}";
      imageSeriesTemplate.cursorOverStyle = am4core.MouseCursorStyle.pointer;
      imageSeriesTemplate.fill = am4core.color("#ffffff");
      imageSeriesTemplate.background.fillOpacity = 0;
      imageSeriesTemplate.background.fill = am4core.color("#ffffff");
      imageSeriesTemplate.setStateOnChildren = true;
      imageSeriesTemplate.states.create("hover");
      imageSeries.data = CITIES;

      // National Parks series
      var parkSeries = chart.series.push(new am4maps.MapImageSeries());
      mapParkSeries = parkSeries;
      var parkTemplate = parkSeries.mapImages.template;
      var triangle = parkTemplate.createChild(am4core.Sprite);
      triangle.scale = 0.55;
      triangle.fill = am4core.color("#3a9e4f");
      triangle.path = "M0,-10 L8.66,5 L-8.66,5 Z";

      parkTemplate.propertyFields.latitude = "latitude";
      parkTemplate.propertyFields.longitude = "longitude";
      parkTemplate.horizontalCenter = "middle";
      parkTemplate.verticalCenter = "middle";
      parkTemplate.align = "center";
      parkTemplate.valign = "middle";
      parkTemplate.width = 20;
      parkTemplate.height = 20;
      parkTemplate.nonScaling = true;
      parkTemplate.tooltipText = "{title}";
      parkTemplate.cursorOverStyle = am4core.MouseCursorStyle.pointer;
      parkTemplate.background.fillOpacity = 0;
      parkTemplate.setStateOnChildren = true;
      parkTemplate.states.create("hover");
      parkSeries.data = PARKS;

      function styleZoomButton(btn, isDark) {
        if (!btn) return;
        btn.background.fill = am4core.color(isDark ? "#21262d" : "#ffffff");
        btn.background.stroke = am4core.color(isDark ? "#30363d" : "#ced4da");
        var hoverState = btn.background.states.getKey("hover");
        if (hoverState) {
          hoverState.properties.fill = am4core.color(isDark ? "#30363d" : "#e9ecef");
        }
        if (btn.label) {
          btn.label.fill = am4core.color(isDark ? "#e6edf3" : "#343a40");
        }
        if (btn.icon) {
          btn.icon.fill = am4core.color(isDark ? "#e6edf3" : "#343a40");
        }
      }

      function applyMapTheme(isDark) {
        styleZoomButton(homeBtn, isDark);
        styleZoomButton(chart.zoomControl.plusButton, isDark);
        styleZoomButton(chart.zoomControl.minusButton, isDark);
        if (isDark) {
          chart.background.fill = am4core.color("#161b22");
          chart.background.fillOpacity = 1;
          worldSeries.mapPolygons.template.fill = am4core.color("#21262d");
          worldSeries.mapPolygons.template.stroke = am4core.color("#30363d");
          worldSeries.mapPolygons.each(function (p) {
            if (!p.isActive) p.fill = am4core.color("#21262d");
            p.stroke = am4core.color("#30363d");
          });
          worldHoverState.properties.fill = am4core.color("#3a4555");
          usaSeries.mapPolygons.template.fill = am4core.color("#1c2128");
          usaSeries.mapPolygons.template.stroke = am4core.color("#30363d");
          usaSeries.mapPolygons.each(function (p) {
            if (!p.isActive) p.fill = am4core.color("#1c2128");
            p.stroke = am4core.color("#30363d");
          });
          usHoverState.properties.fill = am4core.color("#2d3748");
        } else {
          chart.background.fillOpacity = 0;
          worldSeries.mapPolygons.template.fill = am4core.color("#ced4da");
          worldSeries.mapPolygons.template.stroke = am4core.color("#adb5bd");
          worldSeries.mapPolygons.each(function (p) {
            if (!p.isActive) p.fill = am4core.color("#ced4da");
            p.stroke = am4core.color("#adb5bd");
          });
          worldHoverState.properties.fill = am4core.color("#adb5bd");
          usaSeries.mapPolygons.template.fill = am4core.color("#c5cbd3");
          usaSeries.mapPolygons.template.stroke = am4core.color("#adb5bd");
          usaSeries.mapPolygons.each(function (p) {
            if (!p.isActive) p.fill = am4core.color("#c5cbd3");
            p.stroke = am4core.color("#adb5bd");
          });
          usHoverState.properties.fill = am4core.color("#c5cbd3");
        }
      }

      applyMapTheme(document.body.classList.contains("dark-mode"));

      new MutationObserver(function (mutations) {
        mutations.forEach(function (m) {
          if (m.attributeName === "class") {
            applyMapTheme(document.body.classList.contains("dark-mode"));
          }
        });
      }).observe(document.body, { attributes: true });

      if (pendingMapAction) {
        var fn = pendingMapAction;
        pendingMapAction = null;
        setTimeout(fn, 150);
      }
    });
  }

  function ensureMapInit(cb) {
    if (mapChart) {
      if (cb) cb();
      return;
    }
    if (cb) pendingMapAction = cb;
    initMap();
  }

  const travelSection = document.getElementById("travel");
  if (travelSection && "IntersectionObserver" in window) {
    const mapObserver = new IntersectionObserver(
      (entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
          initMap();
          obs.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    mapObserver.observe(travelSection);
  } else {
    initMap();
  }

  // ── 7. Interactive Compiler Command Palette & Konami Terminal ──────────
  (function () {
    const overlay = document.getElementById("cmd-palette-overlay");
    const paletteView = document.getElementById("cmd-palette-view");
    const terminalView = document.getElementById("cmd-terminal-view");
    const cmdInput = document.getElementById("cmd-input");
    const cmdResults = document.getElementById("cmd-results");
    const ktBody = document.getElementById("kt-body");
    const barTitle = document.getElementById("cmd-bar-title");
    const closeBtn = document.getElementById("cmd-close-btn");
    const closeDot = document.getElementById("cmd-close-dot");
    const backBtn = document.getElementById("cmd-back-btn");
    const desktopTrigger = document.getElementById("cmd-palette-toggle");
    const mobileTrigger = document.getElementById("mobile-cmd-toggle");
    const shortcutHint = document.getElementById("cmd-shortcut-hint");

    if (!overlay) return;

    const isMac = /Mac|iPhone|iPad|iPod/i.test(
      navigator.platform || navigator.userAgent || ""
    );
    if (shortcutHint) {
      shortcutHint.textContent = isMac ? "⌘K" : "Ctrl K";
    }

    let termTimers = [];
    let activeIdx = 0;
    let currentFiltered = [];

    const clearTermTimers = () => {
      termTimers.forEach((id) => clearTimeout(id));
      termTimers = [];
    };

    const scrollToSection = (id) => {
      closeModal();
      const target = document.getElementById(id);
      if (target) {
        revealSectionImmediately(target);
        target.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
      }
    };

    const jumpToPaper = (entry) => {
      closeModal();
      resetPubFilters();
      entry.el.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "center",
      });
      entry.el.classList.add("pub-highlight");
      setTimeout(() => entry.el.classList.remove("pub-highlight"), 2200);
    };

    const buildCommands = () => {
      const isDark = document.body.classList.contains("dark-mode");
      const base = [
        {
          group: "Compiler & Actions",
          icon: ">_",
          title: "clang++ -O3 -march=native -flto sharjeel.cpp",
          hint: "Run build",
          keywords: "clang compile terminal konami easter egg build llvm",
          run: () => runCompilerTerminal(),
        },
        {
          group: "Compiler & Actions",
          icon: isDark ? "☀" : "☾",
          title: isDark ? "Switch to Light Mode" : "Switch to Dark Mode",
          hint: "Theme",
          keywords: "dark light mode theme toggle color",
          run: () => {
            toggleTheme();
            closeModal();
          },
        },
        {
          group: "Compiler & Actions",
          icon: "↓",
          title: "Download CV (PDF)",
          hint: "CV.pdf",
          keywords: "resume cv pdf download",
          run: () => {
            closeModal();
            window.open("assets/files/CV.pdf", "_blank", "noopener");
          },
        },
        {
          group: "Navigate",
          icon: "#",
          title: "Home & Recent Updates",
          hint: "#home",
          keywords: "home top updates news",
          run: () => scrollToSection("home"),
        },
        {
          group: "Navigate",
          icon: "#",
          title: "About Me",
          hint: "#about",
          keywords: "about bio background hobbies",
          run: () => scrollToSection("about"),
        },
        {
          group: "Navigate",
          icon: "#",
          title: "Experience",
          hint: "#experience",
          keywords: "experience google meta georgia tech cmu work education",
          run: () => scrollToSection("experience"),
        },
        {
          group: "Navigate",
          icon: "#",
          title: "Publications",
          hint: `${SITE_STATS.totalPubs} entries`,
          keywords: "publications papers research bibtex",
          run: () => scrollToSection("publications"),
        },
        {
          group: "Navigate",
          icon: "#",
          title: "Open Source",
          hint: "@Sharjeel-Khan",
          keywords: "open source github llvm prs reviews commits activity",
          run: () => scrollToSection("open-source"),
        },
        {
          group: "Navigate",
          icon: "#",
          title: "Travel Map",
          hint: `${SITE_STATS.cities} cities`,
          keywords: "travel map countries cities parks",
          run: () => scrollToSection("travel"),
        },
      ];

      Object.keys(REGION_META).forEach((key) => {
        const meta = REGION_META[key];
        const count = getPlacesByRegion(key).length;
        base.push({
          group: "Travel Regions",
          icon: "◎",
          title: `Zoom to ${meta.label}`,
          hint: `${count} places`,
          keywords: `travel map region ${meta.label.toLowerCase()}`,
          run: () => {
            scrollToSection("travel");
            setTimeout(() => selectRegion(key, false), 250);
          },
        });
      });

      pubEntries.forEach((entry) => {
        base.push({
          group: "Publications",
          icon: "§",
          title: entry.title,
          hint: entry.venue,
          keywords: entry.searchText,
          run: () => jumpToPaper(entry),
        });
      });

      return base;
    };

    const renderResults = () => {
      const q = (cmdInput ? cmdInput.value : "").trim().toLowerCase();
      const all = buildCommands();
      const secretMatches =
        q && window.EASTER_EGGS && window.EASTER_EGGS.matchQuery
          ? window.EASTER_EGGS.matchQuery(q).map((item) => ({
              ...item,
              run: () => {
                closeModal();
                item.run();
              },
            }))
          : [];
      const standardMatches = q
        ? all.filter(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              c.hint.toLowerCase().includes(q) ||
              c.keywords.includes(q)
          )
        : all.slice(0, 14);
      currentFiltered = q ? [...secretMatches, ...standardMatches] : standardMatches;

      activeIdx = Math.min(activeIdx, Math.max(currentFiltered.length - 1, 0));
      cmdResults.innerHTML = "";

      if (currentFiltered.length === 0) {
        const empty = document.createElement("div");
        empty.className = "cmd-empty";
        empty.textContent = `No matches for "${q}". Try "clang++", "ASPLOS", "Europe", or "dark".`;
        cmdResults.appendChild(empty);
        return;
      }

      let lastGroup = null;
      currentFiltered.forEach((cmd, idx) => {
        if (cmd.group !== lastGroup) {
          lastGroup = cmd.group;
          const label = document.createElement("div");
          label.className = "cmd-group-label";
          label.textContent = cmd.group;
          cmdResults.appendChild(label);
        }

        const item = document.createElement("button");
        item.type = "button";
        item.className = "cmd-item" + (idx === activeIdx ? " active" : "");
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", idx === activeIdx ? "true" : "false");

        const main = document.createElement("span");
        main.className = "cmd-item-main";
        const icon = document.createElement("span");
        icon.className = "cmd-item-icon";
        icon.textContent = cmd.icon;
        const title = document.createElement("span");
        title.className = "cmd-item-title";
        title.textContent = cmd.title;
        main.appendChild(icon);
        main.appendChild(title);

        const hint = document.createElement("span");
        hint.className = "cmd-item-hint";
        hint.textContent = cmd.hint;

        item.appendChild(main);
        item.appendChild(hint);

        item.addEventListener("mouseenter", () => {
          activeIdx = idx;
          updateActiveItem();
        });
        item.addEventListener("click", () => cmd.run());
        cmdResults.appendChild(item);
      });
    };

    const updateActiveItem = () => {
      const items = cmdResults.querySelectorAll(".cmd-item");
      items.forEach((el, i) => {
        const isCurrent = i === activeIdx;
        el.classList.toggle("active", isCurrent);
        el.setAttribute("aria-selected", isCurrent ? "true" : "false");
        if (isCurrent) el.scrollIntoView({ block: "nearest" });
      });
    };

    const showPaletteView = () => {
      clearTermTimers();
      paletteView.classList.remove("d-none");
      terminalView.classList.add("d-none");
      barTitle.textContent = "clang++ — sharjeel.cpp — command palette";
      activeIdx = 0;
      renderResults();
      setTimeout(() => {
        if (cmdInput) cmdInput.focus();
      }, 20);
    };

    const openPalette = () => {
      overlay.classList.add("kt-active");
      overlay.setAttribute("aria-hidden", "false");
      if (cmdInput) cmdInput.value = "";
      showPaletteView();
    };

    const runCompilerTerminal = () => {
      clearTermTimers();
      overlay.classList.add("kt-active");
      overlay.setAttribute("aria-hidden", "false");
      paletteView.classList.add("d-none");
      terminalView.classList.remove("d-none");
      barTitle.textContent = "clang++ — sharjeel.cpp — 80×24";
      ktBody.innerHTML = "";

      const LINES = [
        { text: "$ clang++ -O3 -march=native -flto sharjeel.cpp", cls: "kt-green", d: 0 },
        { text: "", d: 180 },
        { text: "Parsing... ████████████████ 100%", d: 380 },
        { text: "", d: 560 },
        { text: "-- Module: sharjeel.cpp", cls: "kt-blue", d: 760 },
        { text: `-- Found: ${SITE_STATS.papers} publications        (0 retracted, 0 p-hacked)`, d: 960 },
        { text: "-- Found: compilers & PL          (LLVM backend detected)", d: 1160 },
        { text: "-- Found: video games             (loop unrolling: ∞)", d: 1360 },
        { text: "-- Found: board games             (register alloc via graph coloring ✓)", d: 1560 },
        { text: "-- Found: coding side projects    (heap: fully utilized)", d: 1760 },
        { text: `-- Found: ${SITE_STATS.countries} countries / ${SITE_STATS.cities} cities  (trip count: unbounded)`, d: 1960 },
        { text: `-- Found: ${SITE_STATS.parks} national parks        (branch prediction: always go outside)`, d: 2160 },
        { text: "", d: 2360 },
        { text: "Running optimization passes...", cls: "kt-yellow", d: 2560 },
        { text: "  [InstCombine]   coffee + deadlines → focus", d: 2960 },
        { text: "  [LoopVectorize] unrolling game nights        (factor: ∞)", d: 3300 },
        { text: "  [GVN]           deduplicating travel memories", d: 3640 },
        { text: "  [Inliner]       inlining advisor wisdom", d: 3980 },
        { text: "  [DeadCodeElim]  removing TODOs that never ship", d: 4320 },
        { text: "  [LICM]          hoisting bugs out of prod loops", d: 4660 },
        { text: "", d: 4900 },
        { text: "Linking... ████████████████ 100%", d: 5100 },
        { text: "", d: 5450 },
        { text: "✓ Compilation successful  (0 errors, 0 warnings)", cls: "kt-green", d: 5650 },
        { text: "  binary: sharjeel-khan   size: priceless   runtime: O(1)", cls: "kt-dim", d: 5850 },
        { text: "", d: 6050 },
        { text: "  [esc] to close", cls: "kt-dim", d: 6200 },
      ];

      LINES.forEach((line) => {
        const delay = reducedMotion ? 0 : line.d;
        const t = setTimeout(() => {
          const div = document.createElement("div");
          div.className = "kt-line" + (line.cls ? " " + line.cls : "");
          div.textContent = line.text;
          ktBody.appendChild(div);
          ktBody.scrollTop = ktBody.scrollHeight;
        }, delay);
        termTimers.push(t);
      });

      const cursorTimer = setTimeout(() => {
        const cur = document.createElement("span");
        cur.className = "kt-cursor";
        ktBody.appendChild(cur);
      }, reducedMotion ? 0 : LINES[LINES.length - 1].d + 50);
      termTimers.push(cursorTimer);
    };

    const closeModal = () => {
      clearTermTimers();
      overlay.classList.remove("kt-active");
      overlay.setAttribute("aria-hidden", "true");
    };

    if (desktopTrigger) desktopTrigger.addEventListener("click", openPalette);
    if (mobileTrigger) mobileTrigger.addEventListener("click", openPalette);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (closeDot) closeDot.addEventListener("click", closeModal);
    if (backBtn) backBtn.addEventListener("click", showPaletteView);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });

    if (cmdInput) {
      cmdInput.addEventListener("input", () => {
        activeIdx = 0;
        renderResults();
      });
      cmdInput.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (currentFiltered.length > 0) {
            activeIdx = (activeIdx + 1) % currentFiltered.length;
            updateActiveItem();
          }
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (currentFiltered.length > 0) {
            activeIdx =
              (activeIdx - 1 + currentFiltered.length) % currentFiltered.length;
            updateActiveItem();
          }
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (currentFiltered[activeIdx]) {
            currentFiltered[activeIdx].run();
          }
        }
      });
    }

    // Global shortcuts: Cmd+K / Ctrl+K, Esc, and Konami Code
    const KONAMI = [
      "ArrowUp",
      "ArrowUp",
      "ArrowDown",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "ArrowLeft",
      "ArrowRight",
      "b",
      "a",
    ];
    let konamiIdx = 0;

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (overlay.classList.contains("kt-active")) {
          closeModal();
        } else {
          openPalette();
        }
        return;
      }

      if (e.key === "Escape" && overlay.classList.contains("kt-active")) {
        closeModal();
        return;
      }

      if (overlay.classList.contains("kt-active")) return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea") return;

      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      konamiIdx =
        key === KONAMI[konamiIdx]
          ? konamiIdx + 1
          : key === KONAMI[0]
          ? 1
          : 0;
      if (konamiIdx === KONAMI.length) {
        konamiIdx = 0;
        runCompilerTerminal();
      }
    });
  })();
});
