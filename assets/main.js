/* Shared Blog Interactions: Theme Toggle, Bilingual ZH/EN Switcher, Reading Progress,
   Sticky TOC Spy, Clean Anchor Jumps, Desktop Sidenotes, Lightbox, BibTeX Copy, Filters */
(function () {
  "use strict";

  const root = document.documentElement;
  const safeGet = (k) => { try { return localStorage.getItem(k); } catch (_e) { return null; } };
  const safeSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_e) {} };

  // 1. Light / Dark Theme Toggle (persisted)
  const savedTheme = safeGet("blog-theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    root.setAttribute("data-theme", savedTheme);
  }
  const themeBtn = document.getElementById("theme-toggle");
  function syncThemeIcon() {
    if (!themeBtn) return;
    const isDark = root.getAttribute("data-theme") === "dark";
    themeBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    themeBtn.innerHTML = isDark
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
  syncThemeIcon();
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      safeSet("blog-theme", next);
      syncThemeIcon();
    });
  }

  // 2. Bilingual (ZH / EN) Switcher
  const langBtn = document.getElementById("lang-toggle");
  const isPostPage = !!(langBtn && langBtn.getAttribute("data-alt-url"));

  function applySiteLang(lang) {
    const normalized = lang === "en" ? "en" : "zh";
    root.setAttribute("data-lang", normalized);
    root.lang = normalized === "en" ? "en" : "zh-CN";
    safeSet("blog-lang", normalized);

    if (langBtn) {
      langBtn.textContent = normalized === "en" ? "中文" : "EN";
      langBtn.setAttribute(
        "aria-label",
        normalized === "en" ? "切换到中文" : "Switch to English"
      );
      langBtn.title = normalized === "en" ? "切换到中文" : "Switch to English";
    }

    // Update bilingual post links on index/archive/tags pages
    document.querySelectorAll("a[data-href-zh][data-href-en]").forEach((a) => {
      a.setAttribute("href", normalized === "en" ? a.getAttribute("data-href-en") : a.getAttribute("data-href-zh"));
    });

    // Update bilingual placeholders (e.g., archive search input)
    document.querySelectorAll("[data-placeholder-zh][data-placeholder-en]").forEach((el) => {
      el.setAttribute(
        "placeholder",
        normalized === "en" ? el.getAttribute("data-placeholder-en") : el.getAttribute("data-placeholder-zh")
      );
    });

    // Update document title if bilingual titles are provided
    const tZh = document.body.getAttribute("data-title-zh");
    const tEn = document.body.getAttribute("data-title-en");
    if (tZh && tEn) {
      document.title = normalized === "en" ? tEn : tZh;
    }

    window.dispatchEvent(new CustomEvent("blog-lang-change", { detail: { lang: normalized } }));
  }

  if (isPostPage) {
    // Dedicated language page (e.g., posts/sharedraft/index.html vs posts/sharedraft/en/index.html)
    const pageLang = root.getAttribute("data-lang") || (root.lang === "en" ? "en" : "zh");
    root.setAttribute("data-lang", pageLang);
    safeSet("blog-lang", pageLang);
    if (langBtn) {
      langBtn.textContent = pageLang === "en" ? "中文" : "EN";
      langBtn.addEventListener("click", () => {
        const nextLang = pageLang === "en" ? "zh" : "en";
        safeSet("blog-lang", nextLang);
        const alt = langBtn.getAttribute("data-alt-url");
        if (alt) {
          window.location.href = alt + (window.location.hash || "");
        }
      });
    }
  } else {
    const qLang = new URLSearchParams(window.location.search).get("lang");
    const initLang = qLang === "en" || qLang === "zh" ? qLang : (safeGet("blog-lang") || "zh");
    applySiteLang(initLang);
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        const cur = root.getAttribute("data-lang") === "en" ? "en" : "zh";
        applySiteLang(cur === "en" ? "zh" : "en");
      });
    }
  }

  // 3. Reading Progress Bar + Back-to-Top
  const bar = document.getElementById("reading-progress");
  const backTop = document.getElementById("back-top");
  function updateScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (bar && docH > 0) {
      bar.style.width = Math.min(100, Math.max(0, (scrollTop / docH) * 100)).toFixed(2) + "%";
    }
    if (backTop) {
      backTop.classList.toggle("visible", scrollTop > 480);
    }
  }
  window.addEventListener("scroll", updateScroll, { passive: true });
  updateScroll();
  if (backTop) {
    backTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  // 4. Reliable In-Page Anchor Navigation (sticky header clearance + mobile TOC auto-close)
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const href = link.getAttribute("href");
    if (!href || href === "#") return;
    link.addEventListener("click", (e) => {
      const targetId = href.slice(1);
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      e.preventDefault();

      const mobileToc = link.closest("details.mobile-toc");
      if (mobileToc && mobileToc.hasAttribute("open")) {
        mobileToc.removeAttribute("open");
      }

      const headerOffset = 82;
      const top = targetEl.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      if (history.pushState) {
        history.pushState(null, "", "#" + targetId);
      } else {
        window.location.hash = targetId;
      }
    });
  });

  // 5. Sticky Folding TOC Scroll-Spy (Husky'Log style)
  const tocLinks = Array.from(document.querySelectorAll(".toc-rail a[href^='#']"));
  if (tocLinks.length > 0) {
    const headings = tocLinks
      .map((a) => ({ link: a, el: document.getElementById(a.getAttribute("href").slice(1)) }))
      .filter((x) => x.el);

    function spyTOC() {
      const y = window.scrollY + 115;
      let active = headings[0];
      for (const item of headings) {
        if (item.el.getBoundingClientRect().top + window.scrollY <= y) {
          active = item;
        }
      }
      tocLinks.forEach((a) => a.classList.remove("active"));
      document.querySelectorAll(".toc-item").forEach((li) => li.classList.remove("open"));
      if (active) {
        active.link.classList.add("active");
        const parentItem = active.link.closest(".toc-item");
        if (parentItem) parentItem.classList.add("open");
      }
    }
    window.addEventListener("scroll", spyTOC, { passive: true });
    spyTOC();
  }

  // 6. Right-Rail Desktop Sidenotes Alignment (Husky'Log / Tufte)
  function layoutSidenotes() {
    const rail = document.getElementById("sidenote-rail");
    const grid = document.querySelector(".article-grid");
    if (!rail || !grid || window.innerWidth <= 1260) return;

    const railTop = rail.getBoundingClientRect().top + window.scrollY;
    const refs = Array.from(document.querySelectorAll(".sidenote-ref[data-note]"));
    const wideObstacles = Array.from(
      document.querySelectorAll(".post-figure.wide-figure, .table-block, details.fold-card")
    ).map((f) => {
      const r = f.getBoundingClientRect();
      return { top: r.top + window.scrollY - railTop - 16, bottom: r.bottom + window.scrollY - railTop + 16 };
    });
    rail.innerHTML = "";
    let lastBottom = 0;

    refs.forEach((ref) => {
      const id = ref.getAttribute("data-note");
      const src = document.getElementById("note-" + id);
      if (!src) return;

      const card = document.createElement("div");
      card.className = "sidenote-card";
      card.dataset.note = id;
      card.innerHTML = '<span class="sidenote-num">[' + id + ']</span>' + src.innerHTML;
      rail.appendChild(card);

      const h = card.offsetHeight;
      let top = Math.max(ref.getBoundingClientRect().top + window.scrollY - railTop - 4, lastBottom + 14);
      for (const ob of wideObstacles) {
        if (top < ob.bottom && top + h > ob.top) {
          const above = ob.top - h - 6;
          if (above >= lastBottom + 10) {
            top = above;
          } else {
            top = ob.bottom + 8;
          }
        }
      }
      card.style.top = top + "px";
      lastBottom = top + h;

      ref.addEventListener("mouseenter", () => card.classList.add("hl"));
      ref.addEventListener("mouseleave", () => card.classList.remove("hl"));
    });
  }
  window.addEventListener("load", layoutSidenotes);
  window.addEventListener("resize", layoutSidenotes);
  setTimeout(layoutSidenotes, 350);

  // 7. Click-to-Zoom Lightbox for Figures
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCap = document.getElementById("lightbox-cap");
  if (lightbox && lbImg) {
    document.querySelectorAll(".figure-frame img").forEach((img) => {
      img.addEventListener("click", () => {
        lbImg.src = img.src;
        const fig = img.closest("figure");
        const cap = fig ? fig.querySelector("figcaption") : null;
        if (lbCap) lbCap.innerHTML = cap ? cap.innerHTML : "";
        lightbox.classList.add("open");
      });
    });
    lightbox.addEventListener("click", () => lightbox.classList.remove("open"));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") lightbox.classList.remove("open");
    });
  }

  // 8. BibTeX Copy Button (ZH/EN aware)
  const copyBtn = document.getElementById("copy-bibtex");
  const bibEl = document.getElementById("bibtex-text");
  if (copyBtn && bibEl) {
    copyBtn.addEventListener("click", async () => {
      const isEn = root.getAttribute("data-lang") === "en" || root.lang === "en";
      try {
        await navigator.clipboard.writeText(bibEl.textContent.trim());
        copyBtn.textContent = isEn ? "Copied" : "已复制";
        setTimeout(() => (copyBtn.textContent = isEn ? "Copy" : "复制"), 1600);
      } catch {
        copyBtn.textContent = isEn ? "Select & Copy" : "请手动复制";
      }
    });
  }

  // 9. Blog Index Tag Filter
  const pills = document.querySelectorAll(".filter-pill[data-filter]");
  const cards = document.querySelectorAll(".post-card[data-tags]");
  pills.forEach((p) => {
    p.addEventListener("click", () => {
      pills.forEach((x) => x.classList.remove("active"));
      p.classList.add("active");
      const tag = p.getAttribute("data-filter");
      cards.forEach((c) => {
        const tags = (c.getAttribute("data-tags") || "").split(",");
        c.style.display = tag === "all" || tags.includes(tag) ? "" : "none";
      });
    });
  });

  // 10. Archive Instant Filter
  const searchInput = document.getElementById("archive-search");
  if (searchInput) {
    const items = Array.from(document.querySelectorAll(".archive-list li[data-search]"));
    searchInput.addEventListener("input", () => {
      const q = searchInput.value.trim().toLowerCase();
      items.forEach((li) => {
        const hay = (li.getAttribute("data-search") || "").toLowerCase();
        li.style.display = !q || hay.includes(q) ? "" : "none";
      });
    });
  }

  // 11. Self-Hosted KaTeX Math Rendering (race-free on mobile / WeChat WebView)
  (function initKaTeXMath() {
    let rendered = false;
    function runMath() {
      if (rendered || typeof window.renderMathInElement !== "function") return;
      rendered = true;
      try {
        window.renderMathInElement(document.body, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false },
          ],
          throwOnError: false,
        });
        window.dispatchEvent(new Event("resize"));
      } catch (_err) {
        rendered = false;
      }
    }
    runMath();
    if (!rendered) {
      document.addEventListener("DOMContentLoaded", runMath);
      window.addEventListener("load", runMath);
    }
  })();

  // 12. Interactive Per-Benchmark Tables + Tufte Micro-Bars + SVG Grouped Bar Charts
  (function initBenchmarkVisuals() {
    const isEn = root.getAttribute("data-lang") === "en" || root.lang === "en";
    const TAU_TPS_RE = /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d[\d,]*(?:\.\d+)?)\s*$/;

    const ICON_TABLE =
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2.5" width="12" height="11" rx="1.6"/><path d="M2 6h12M6 6v7.5M10.5 6v7.5"/></svg>';
    const ICON_CHART =
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.2 13.5h11.6"/><rect x="3.2" y="7.8" width="2.4" height="5.7" rx="0.6" fill="currentColor" stroke="none"/><rect x="6.8" y="3.5" width="2.4" height="10" rx="0.6" fill="currentColor" stroke="none"/><rect x="10.4" y="5.8" width="2.4" height="7.7" rx="0.6" fill="currentColor" stroke="none"/></svg>';

    function parseTauTps(raw) {
      const m = TAU_TPS_RE.exec(raw || "");
      if (!m) return null;
      const tau = parseFloat(m[1]);
      const tps = parseFloat(m[2].replace(/,/g, ""));
      if (!Number.isFinite(tau) || !Number.isFinite(tps)) return null;
      return { tauStr: m[1], tpsStr: m[2], tau, tps };
    }

    function classifyRow(tr) {
      const label = (tr.cells[0] ? tr.cells[0].textContent : "").trim();
      if (tr.classList.contains("sd")) return "sd";
      if (/裸跑|Bare Target|Target Bare|\(Bare\)|No Spec/i.test(label)) return "bare";
      if (/官方|Official|Native/i.test(label)) return "official";
      if (/全参|Full FT|Full Fine/i.test(label)) return "fullft";
      if (/从头|Scratch/i.test(label)) return "scratch";
      if (/0 步|0-step|GLS|直挂|Direct/i.test(label)) return "zero";
      return "other";
    }

    function tagDomainHeaders(table) {
      table.querySelectorAll("thead th.cmid").forEach((th) => {
        const txt = th.textContent.trim();
        if (/数学|Math/i.test(txt)) th.classList.add("dom-math");
        else if (/代码|Code/i.test(txt)) th.classList.add("dom-code");
        else if (/对话|Chat/i.test(txt)) th.classList.add("dom-chat");
      });
    }

    function enhanceStaticTauTps(table) {
      table.querySelectorAll("tbody tr:not(.grp-row)").forEach((tr) => {
        Array.from(tr.cells).forEach((td, idx) => {
          if (idx === 0 || td.querySelector(".bm-cell, .bm-vals")) return;
          const parsed = parseTauTps(td.textContent);
          if (!parsed) return;
          td.innerHTML = `<span class="bm-vals"><span class="bm-tau">${parsed.tauStr}</span><span class="bm-slash">/</span><span class="bm-tps">${parsed.tpsStr}</span></span>`;
        });
      });
    }

    function enhanceBmTable(table) {
      tagDomainHeaders(table);
      table.querySelectorAll("tbody").forEach((tbody) => {
        Array.from(tbody.rows).forEach((tr) => {
          if (tr.classList.contains("grp-row")) return;
          const role = classifyRow(tr);
          if (role !== "other" && role !== "sd") tr.classList.add(`is-${role}`);
          tr.dataset.role = role;

          let numericCount = 0;
          let dashCount = 0;
          const cells = Array.from(tr.cells);
          cells.forEach((td, idx) => {
            if (idx === 0) return;
            const raw = td.textContent.trim();
            if (raw === "—" || raw === "-") {
              dashCount++;
              return;
            }
            const parsed = parseTauTps(raw);
            if (parsed) {
              numericCount++;
              td.dataset.tau = String(parsed.tau);
              td.dataset.tps = String(parsed.tps);
              td.dataset.tauStr = parsed.tauStr;
              td.dataset.tpsStr = parsed.tpsStr;
              td.innerHTML =
                `<div class="bm-cell">` +
                `<span class="bm-vals"><span class="bm-tau">${parsed.tauStr}</span><span class="bm-slash">/</span><span class="bm-tps">${parsed.tpsStr}</span></span>` +
                `<span class="bm-bar-track" aria-hidden="true"><span class="bm-bar-fill"></span></span>` +
                `</div>`;
            } else if (idx === cells.length - 1 && role === "sd" && raw && !td.querySelector(".sd-ratio-badge")) {
              td.innerHTML = `<span class="sd-ratio-badge">${td.innerHTML}</span>`;
            }
          });
          if (numericCount === 0 && dashCount >= 2) {
            tr.classList.add("is-na-row");
          }
        });
      });
      updateTableMetrics(table, "both");
    }

    function updateTableMetrics(table, metricMode) {
      const useTps = metricMode === "tps";
      table.querySelectorAll("tbody").forEach((tbody) => {
        const colCells = new Map();
        Array.from(tbody.rows).forEach((tr) => {
          if (tr.classList.contains("grp-row")) return;
          Array.from(tr.cells).forEach((td, idx) => {
            if (td.dataset.tau == null) return;
            if (!colCells.has(idx)) colCells.set(idx, []);
            colCells.get(idx).push({
              td,
              role: tr.dataset.role || "other",
              tau: parseFloat(td.dataset.tau),
              tps: parseFloat(td.dataset.tps),
            });
          });
        });

        colCells.forEach((entries) => {
          let maxVal = 0;
          let bestNonBare = -Infinity;
          let nonBareCount = 0;
          entries.forEach((e) => {
            const v = useTps ? e.tps : e.tau;
            if (v > maxVal) maxVal = v;
            if (e.role !== "bare") {
              nonBareCount++;
              if (v > bestNonBare) bestNonBare = v;
            }
          });

          entries.forEach((e) => {
            const v = useTps ? e.tps : e.tau;
            let pct = 0;
            if (useTps) {
              pct = maxVal > 0 ? (v / maxVal) * 100 : 0;
            } else if (maxVal > 1.02) {
              pct = v <= 1.0 ? 5 : ((v - 1.0) / (maxVal - 1.0)) * 100;
            } else {
              pct = maxVal > 0 ? (v / maxVal) * 100 : 0;
            }
            pct = Math.max(4, Math.min(100, pct));
            const fill = e.td.querySelector(".bm-bar-fill");
            if (fill) fill.style.width = `${pct.toFixed(1)}%`;

            const isBest = nonBareCount >= 2 && e.role !== "bare" && Math.abs(v - bestNonBare) < 1e-6;
            e.td.classList.toggle("is-col-best", isBest);
          });
        });
      });
    }

    function buildHeaderColumns(table) {
      const rows = Array.from(table.querySelectorAll("thead tr"));
      const grid = [];
      rows.forEach((tr, rIdx) => {
        if (!grid[rIdx]) grid[rIdx] = [];
        let cIdx = 0;
        Array.from(tr.cells).forEach((th) => {
          while (grid[rIdx][cIdx]) cIdx++;
          const rs = parseInt(th.getAttribute("rowspan") || "1", 10);
          const cs = parseInt(th.getAttribute("colspan") || "1", 10);
          const text = th.textContent.replace(/\s+/g, " ").trim();
          const isAvg = th.classList.contains("avg-col");
          for (let r = 0; r < rs; r++) {
            if (!grid[rIdx + r]) grid[rIdx + r] = [];
            for (let c = 0; c < cs; c++) {
              grid[rIdx + r][cIdx + c] = { text, isAvg, isTop: rIdx === 0 };
            }
          }
          cIdx += cs;
        });
      });

      const totalCols = grid.reduce((m, row) => Math.max(m, row.length), 0);
      const cols = [];
      for (let c = 0; c < totalCols; c++) {
        const top = grid[0] && grid[0][c] ? grid[0][c].text : "";
        const bot = grid.length > 1 && grid[grid.length - 1][c] ? grid[grid.length - 1][c].text : top;
        const isAvg = Boolean((grid[0] && grid[0][c] && grid[0][c].isAvg) || /均值|Avg/i.test(top) || /均值|Avg/i.test(bot));
        let label = bot || top;
        if (top && bot && top !== bot && /^T\s*=/.test(bot)) {
          const shortTop = top
            .replace(/\s*\([^)]*\)/g, "")
            .replace(/Non-Thinking/i, "NT")
            .replace(/Thinking/i, "Think")
            .replace(/模式/g, "")
            .trim();
          label = `${shortTop} ${bot.replace(/\s+/g, "")}`;
        } else if (/^T\s*=\s*\d+\s*\(/.test(label)) {
          label = label.replace(/\s*\([^)]*\)/g, "").trim();
        }
        cols.push({ idx: c, top, sub: bot, label, isAvg });
      }
      return cols;
    }

    function extractPanelData(panel) {
      const table = panel.querySelector("table.paper-table");
      if (!table) return null;
      const allCols = buildHeaderColumns(table);

      const numericColSet = new Set();
      table.querySelectorAll("tbody td[data-tau]").forEach((td) => {
        numericColSet.add(td.cellIndex);
      });
      const dataCols = allCols.filter((c) => numericColSet.has(c.idx));
      if (!dataCols.length) return null;

      const groups = [];
      table.querySelectorAll("tbody").forEach((tbody, gIdx) => {
        let title = "";
        let sub = "";
        const grpRow = tbody.querySelector("tr.grp-row td");
        if (grpRow) {
          const clone = grpRow.cloneNode(true);
          const subEl = clone.querySelector(".grp-sub");
          if (subEl) {
            sub = subEl.textContent.trim();
            subEl.remove();
          }
          title = clone.textContent.replace(/\s+/g, " ").trim();
        }

        const series = [];
        let bareRow = null;
        Array.from(tbody.rows).forEach((tr) => {
          if (tr.classList.contains("grp-row") || tr.classList.contains("is-na-row")) return;
          const label = (tr.cells[0] ? tr.cells[0].textContent : "").replace(/\s+/g, " ").trim();
          const role = tr.dataset.role || classifyRow(tr);
          const values = {};
          let validCount = 0;
          dataCols.forEach((col) => {
            const td = tr.cells[col.idx];
            if (td && td.dataset.tau != null) {
              values[col.idx] = {
                tau: parseFloat(td.dataset.tau),
                tps: parseFloat(td.dataset.tps),
                tauStr: td.dataset.tauStr,
                tpsStr: td.dataset.tpsStr,
              };
              validCount++;
            }
          });
          if (!validCount) return;
          if (role === "bare") {
            bareRow = { label, role, values };
          } else {
            series.push({ label, role, values });
          }
        });

        if (series.length > 0) {
          groups.push({
            id: gIdx,
            title: title || (isEn ? "All Benchmarks" : "全部测试集"),
            sub,
            series,
            bareRow,
          });
        }
      });

      return { dataCols, groups };
    }

    function seriesPalette(seriesList) {
      const dark = root.getAttribute("data-theme") === "dark";
      const sdRamp = dark
        ? ["#6EB3C8", "#4F9AB2", "#88C7DA", "#3C849B", "#A7D9E7"]
        : ["#235869", "#34788D", "#4F95AA", "#72B0C2", "#96C6D5"];
      const officialColor = dark ? "#DBA232" : "#B88322";
      const fullftColor = dark ? "#E07B56" : "#C95E3A";
      const zeroColor = dark ? "#7EA4B8" : "#6F96A8";
      const scratchColor = dark ? "#7A766E" : "#B6B0A4";
      const otherRamp = dark
        ? ["#8B98A8", "#9D8FB5", "#7CA895", "#B59C7A"]
        : ["#7E8A97", "#8B7D9E", "#5E8B7A", "#9E8465"];

      let sdCount = 0;
      let otherCount = 0;
      return seriesList.map((s) => {
        if (s.role === "sd") return sdRamp[sdCount++ % sdRamp.length];
        if (s.role === "official") return officialColor;
        if (s.role === "fullft") return fullftColor;
        if (s.role === "zero") return zeroColor;
        if (s.role === "scratch") return scratchColor;
        return otherRamp[otherCount++ % otherRamp.length];
      });
    }

    function niceMax(val) {
      if (val <= 0) return 1;
      const exp = Math.pow(10, Math.floor(Math.log10(val)));
      const norm = val / exp;
      let nice;
      if (norm <= 1.2) nice = 1.2;
      else if (norm <= 1.5) nice = 1.5;
      else if (norm <= 2) nice = 2;
      else if (norm <= 2.5) nice = 2.5;
      else if (norm <= 3) nice = 3;
      else if (norm <= 4) nice = 4;
      else if (norm <= 5) nice = 5;
      else if (norm <= 6) nice = 6;
      else if (norm <= 8) nice = 8;
      else nice = 10;
      return nice * exp;
    }

    function escXml(s) {
      return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function renderChart(wrapper) {
      const chartPanel = wrapper.querySelector(".bm-chart-panel");
      const activePanel = wrapper.querySelector(".regime-panel.active");
      if (!chartPanel || !activePanel) return;

      const parsed = extractPanelData(activePanel);
      if (!parsed || !parsed.groups.length) {
        chartPanel.innerHTML = `<div class="bm-chart-empty">${
          isEn ? "No numeric benchmark data in this regime." : "当前模式下无对应分项数据。"
        }</div>`;
        return;
      }

      const { dataCols, groups } = parsed;
      const gIdx = Math.min(wrapper._chartGroupIdx || 0, groups.length - 1);
      wrapper._chartGroupIdx = gIdx;
      const grp = groups[gIdx];
      const useTps = wrapper.dataset.metric === "tps";
      const colors = seriesPalette(grp.series);

      // Compute Y scale
      let rawMax = 0;
      grp.series.forEach((s) => {
        dataCols.forEach((c) => {
          const cell = s.values[c.idx];
          if (!cell) return;
          const v = useTps ? cell.tps : cell.tau;
          if (v > rawMax) rawMax = v;
        });
      });
      let bareRef = null;
      if (grp.bareRow) {
        const bVals = dataCols
          .map((c) => grp.bareRow.values[c.idx])
          .filter(Boolean)
          .map((cell) => (useTps ? cell.tps : cell.tau));
        if (bVals.length) {
          bareRef = bVals.reduce((a, b) => a + b, 0) / bVals.length;
          if (bareRef > rawMax) rawMax = bareRef;
        }
      }
      const yMax = niceMax(rawMax * 1.12);

      // SVG geometry
      const W = 880;
      const H = 300;
      const padL = useTps ? 58 : 48;
      const padR = bareRef != null && bareRef > 0 ? 64 : 20;
      const padT = 28;
      const padB = 46;
      const plotW = W - padL - padR;
      const plotH = H - padT - padB;
      const yOf = (v) => padT + plotH * (1 - v / yMax);

      const nCats = dataCols.length;
      const nSer = grp.series.length;
      const slotW = plotW / nCats;
      const groupPad = Math.max(10, slotW * 0.14);
      const innerW = slotW - groupPad * 2;
      const barGap = nSer > 4 ? 3 : 5;
      const barW = Math.min(36, Math.max(10, (innerW - barGap * (nSer - 1)) / nSer));
      const actualGroupW = barW * nSer + barGap * (nSer - 1);
      const valFontSize = nCats >= 6 || nSer >= 6 ? 9.6 : 10.8;

      const dark = root.getAttribute("data-theme") === "dark";
      const gridColor = dark ? "rgba(239,236,230,0.10)" : "rgba(26,25,23,0.09)";
      const axisColor = dark ? "rgba(239,236,230,0.28)" : "rgba(26,25,23,0.24)";
      const mutedColor = dark ? "rgba(239,236,230,0.58)" : "rgba(26,25,23,0.56)";
      const inkColor = dark ? "#efece6" : "#1a1917";
      const avgBg = dark ? "rgba(110,179,200,0.06)" : "rgba(35,88,105,0.045)";

      let svgParts = [];
      svgParts.push(
        `<svg class="bm-chart-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escXml(grp.title)}">`
      );

      // Subtle tint behind Avg column group
      dataCols.forEach((c, ci) => {
        if (!c.isAvg) return;
        const gx = padL + ci * slotW + 4;
        svgParts.push(
          `<rect x="${gx.toFixed(1)}" y="${padT - 8}" width="${(slotW - 8).toFixed(1)}" height="${plotH + 10}" rx="6" fill="${avgBg}"/>`
        );
      });

      // Horizontal gridlines + Y ticks
      const ticks = 4;
      for (let i = 0; i <= ticks; i++) {
        const val = (yMax / ticks) * i;
        const y = yOf(val);
        const lbl = useTps
          ? Math.round(val).toLocaleString("en-US")
          : val % 1 === 0
            ? val.toFixed(0)
            : val.toFixed(1);
        svgParts.push(
          `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="${i === 0 ? axisColor : gridColor}" stroke-width="${i === 0 ? 1.1 : 1}" ${i > 0 ? 'stroke-dasharray="3 3"' : ""}/>`
        );
        svgParts.push(
          `<text x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" fill="${mutedColor}" font-family="JetBrains Mono, monospace" font-size="10.5">${lbl}</text>`
        );
      }

      // Y-axis unit label
      svgParts.push(
        `<text x="${padL}" y="14" text-anchor="start" fill="${mutedColor}" font-family="JetBrains Mono, monospace" font-size="10.8" font-weight="500">${
          useTps ? (isEn ? "Throughput (TPS)" : "吞吐量 (TPS)") : isEn ? "Acceptance Length (τ)" : "接受长度 (τ)"
        }</text>`
      );

      // Bare target dashed reference line
      if (bareRef != null && bareRef > 0) {
        const by = yOf(bareRef);
        const refLabel = useTps
          ? `${isEn ? "Bare" : "裸跑"} ${Math.round(bareRef)}`
          : `${isEn ? "Bare" : "裸跑"} 1.00`;
        svgParts.push(
          `<line x1="${padL}" y1="${by.toFixed(1)}" x2="${W - padR}" y2="${by.toFixed(1)}" stroke="${mutedColor}" stroke-width="1.1" stroke-dasharray="4 3" opacity="0.72"/>`
        );
        svgParts.push(
          `<text x="${W - padR + 6}" y="${(by + 3.5).toFixed(1)}" text-anchor="start" fill="${mutedColor}" font-family="JetBrains Mono, monospace" font-size="10">${escXml(refLabel)}</text>`
        );
      }

      // Grouped bars & category labels
      dataCols.forEach((col, ci) => {
        const slotCenter = padL + ci * slotW + slotW / 2;
        const startX = slotCenter - actualGroupW / 2;

        grp.series.forEach((s, si) => {
          const cell = s.values[col.idx];
          if (!cell) return;
          const v = useTps ? cell.tps : cell.tau;
          const x = startX + si * (barW + barGap);
          const y = yOf(v);
          const bh = Math.max(1.5, padT + plotH - y);
          const valText = useTps ? cell.tpsStr : cell.tauStr;
          const fill = colors[si];
          const isSd = s.role === "sd";

          svgParts.push(
            `<g class="bm-bar-g" data-si="${si}" data-label="${escXml(s.label)}" data-col="${escXml(col.label)}" data-tau="${escXml(cell.tauStr)}" data-tps="${escXml(cell.tpsStr)}">` +
              `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${fill}"/>` +
              `<text x="${(x + barW / 2).toFixed(1)}" y="${Math.max(padT - 2, y - 5).toFixed(1)}" text-anchor="middle" fill="${isSd ? fill : inkColor}" font-family="JetBrains Mono, monospace" font-size="${valFontSize}" font-weight="${isSd ? 700 : 500}">${escXml(valText)}</text>` +
              `</g>`
          );
        });

        // Category X-axis label
        svgParts.push(
          `<text x="${slotCenter.toFixed(1)}" y="${H - 19}" text-anchor="middle" fill="${col.isAvg ? inkColor : mutedColor}" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="11.8" font-weight="${col.isAvg ? 700 : 500}">${escXml(col.label)}</text>`
        );
        if (col.top && col.top !== col.sub && !/^T\s*=/.test(col.sub) && !col.isAvg) {
          const domShort = col.top.replace(/\s*\([^)]*\)/g, "").trim();
          svgParts.push(
            `<text x="${slotCenter.toFixed(1)}" y="${H - 5}" text-anchor="middle" fill="${mutedColor}" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="10" opacity="0.78">${escXml(domShort)}</text>`
          );
        }
      });

      svgParts.push("</svg>");

      // Build header (group pills or single group title) + hover readout + legend
      const headLeft =
        groups.length > 1
          ? `<div class="bm-group-pills">${groups
              .map(
                (g, idx) =>
                  `<button type="button" class="bm-group-pill${idx === gIdx ? " active" : ""}" data-gidx="${idx}">${escXml(g.title)}</button>`
              )
              .join("")}</div>`
          : `<div class="bm-group-title">${escXml(grp.title)}${grp.sub ? `<span class="bm-group-sub">${escXml(grp.sub)}</span>` : ""}</div>`;

      const defaultReadout = isEn
        ? "Hover bars to inspect exact τ / TPS"
        : "悬停柱条查看 τ / TPS 详情";

      const legendHtml = grp.series
        .map(
          (s, si) =>
            `<span class="bm-legend-item" data-si="${si}"><span class="bm-legend-swatch" style="background:${colors[si]}"></span><span>${escXml(s.label)}</span></span>`
        )
        .join("");

      chartPanel.innerHTML =
        `<div class="bm-chart-head">${headLeft}<span class="bm-chart-readout">${defaultReadout}</span></div>` +
        `<div class="bm-chart-legend">${legendHtml}</div>` +
        `<div class="bm-chart-svg-wrap">${svgParts.join("")}</div>`;

      // Wire group pill switches
      chartPanel.querySelectorAll(".bm-group-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          wrapper._chartGroupIdx = parseInt(btn.getAttribute("data-gidx") || "0", 10);
          renderChart(wrapper);
          layoutSidenotes();
        });
      });

      // Wire interactive series highlight + readout
      const readoutEl = chartPanel.querySelector(".bm-chart-readout");
      const barGroups = Array.from(chartPanel.querySelectorAll(".bm-bar-g"));
      const legendItems = Array.from(chartPanel.querySelectorAll(".bm-legend-item"));

      function highlightSeries(si, barEl) {
        barGroups.forEach((g) => g.classList.toggle("is-dim", si != null && g.getAttribute("data-si") !== String(si)));
        legendItems.forEach((l) => l.classList.toggle("is-dim", si != null && l.getAttribute("data-si") !== String(si)));
        if (readoutEl) {
          if (barEl) {
            const lbl = barEl.getAttribute("data-label");
            const col = barEl.getAttribute("data-col");
            const tau = barEl.getAttribute("data-tau");
            const tps = barEl.getAttribute("data-tps");
            readoutEl.innerHTML = `<strong>${escXml(lbl)}</strong> · ${escXml(col)}: <strong>τ = ${escXml(tau)}</strong> · ${escXml(tps)} TPS`;
          } else {
            readoutEl.textContent = defaultReadout;
          }
        }
      }

      barGroups.forEach((g) => {
        g.addEventListener("mouseenter", () => highlightSeries(g.getAttribute("data-si"), g));
        g.addEventListener("mouseleave", () => highlightSeries(null, null));
      });
      legendItems.forEach((item) => {
        item.addEventListener("mouseenter", () => highlightSeries(item.getAttribute("data-si"), null));
        item.addEventListener("mouseleave", () => highlightSeries(null, null));
      });
    }

    // Enhance all interactive per-benchmark table blocks
    const bmWrappers = Array.from(document.querySelectorAll("[data-bm-table]"));
    bmWrappers.forEach((wrapper) => {
      wrapper.dataset.metric = "both";
      wrapper.dataset.view = "table";
      wrapper._chartGroupIdx = 0;

      const regimeBar = wrapper.querySelector(".regime-bar");
      const panels = Array.from(wrapper.querySelectorAll(".regime-panel[data-panel]"));
      const tabs = Array.from(wrapper.querySelectorAll(".regime-tab[data-tab]"));
      if (!regimeBar || !panels.length) return;

      // Wrap regime-bar + panels + chart-panel inside a crisp editorial card shell
      const shell = document.createElement("div");
      shell.className = "bm-card-shell";
      regimeBar.parentNode.insertBefore(shell, regimeBar);
      shell.appendChild(regimeBar);
      panels.forEach((p) => shell.appendChild(p));

      const chartPanel = document.createElement("div");
      chartPanel.className = "bm-chart-panel";
      shell.appendChild(chartPanel);

      // Build right-side metric & view controls inside regime-bar
      const rightCtrl = document.createElement("div");
      rightCtrl.className = "bm-right-controls";
      rightCtrl.innerHTML =
        `<div class="bm-ctrl-group" role="group" aria-label="${isEn ? "Metric focus" : "指标视角"}">` +
        `<button type="button" class="bm-ctrl-btn is-mono active" data-metric-btn="both">τ / TPS</button>` +
        `<button type="button" class="bm-ctrl-btn is-mono" data-metric-btn="tau">τ</button>` +
        `<button type="button" class="bm-ctrl-btn is-mono" data-metric-btn="tps">TPS</button>` +
        `</div>` +
        `<div class="bm-ctrl-group" role="group" aria-label="${isEn ? "Display mode" : "视图切换"}">` +
        `<button type="button" class="bm-ctrl-btn active" data-view-btn="table">${ICON_TABLE}<span>${isEn ? "Table" : "表格"}</span></button>` +
        `<button type="button" class="bm-ctrl-btn" data-view-btn="chart">${ICON_CHART}<span>${isEn ? "Chart" : "图表"}</span></button>` +
        `</div>`;
      regimeBar.appendChild(rightCtrl);

      // Enhance every table inside panels
      panels.forEach((p) => {
        const tbl = p.querySelector("table.paper-table");
        if (tbl) enhanceBmTable(tbl);
      });

      // Regime tab switching
      tabs.forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.getAttribute("data-tab");
          tabs.forEach((t) => {
            const on = t === btn;
            t.classList.toggle("active", on);
            t.setAttribute("aria-selected", on ? "true" : "false");
          });
          panels.forEach((p) => {
            p.classList.toggle("active", p.getAttribute("data-panel") === target);
          });
          if (wrapper.dataset.view === "chart") renderChart(wrapper);
          requestAnimationFrame(layoutSidenotes);
        });
      });

      // Metric focus switching (τ/TPS | τ | TPS)
      const metricBtns = Array.from(rightCtrl.querySelectorAll("[data-metric-btn]"));
      metricBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const mode = btn.getAttribute("data-metric-btn");
          wrapper.dataset.metric = mode;
          metricBtns.forEach((b) => b.classList.toggle("active", b === btn));
          panels.forEach((p) => {
            const tbl = p.querySelector("table.paper-table");
            if (tbl) updateTableMetrics(tbl, mode);
          });
          if (wrapper.dataset.view === "chart") renderChart(wrapper);
          requestAnimationFrame(layoutSidenotes);
        });
      });

      // Table / Chart view switching
      const viewBtns = Array.from(rightCtrl.querySelectorAll("[data-view-btn]"));
      viewBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const view = btn.getAttribute("data-view-btn");
          wrapper.dataset.view = view;
          viewBtns.forEach((b) => b.classList.toggle("active", b === btn));
          if (view === "chart") renderChart(wrapper);
          requestAnimationFrame(layoutSidenotes);
        });
      });
    });

    // Lightly enhance remaining static tables (T4c, T8, T9, TA8) for unified typography
    document.querySelectorAll("table.paper-table").forEach((tbl) => {
      if (!tbl.closest("[data-bm-table]")) {
        tagDomainHeaders(tbl);
        enhanceStaticTauTps(tbl);
      }
    });

    // Re-render open charts cleanly on Light/Dark theme switch
    if (themeBtn) {
      themeBtn.addEventListener("click", () => {
        bmWrappers.forEach((w) => {
          if (w.dataset.view === "chart") renderChart(w);
        });
      });
    }
  })();
})();
