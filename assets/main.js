/* Shared Blog Interactions: Theme Toggle, Bilingual ZH/EN Switcher, Reading Progress,
   Sticky TOC Spy, Clean Anchor Jumps, Desktop Sidenotes, Lightbox, BibTeX Copy, Filters */
(function () {
  "use strict";

  const root = document.documentElement;

  // 1. Light / Dark Theme Toggle (persisted)
  const savedTheme = localStorage.getItem("blog-theme");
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
      localStorage.setItem("blog-theme", next);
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
    localStorage.setItem("blog-lang", normalized);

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
    localStorage.setItem("blog-lang", pageLang);
    if (langBtn) {
      langBtn.textContent = pageLang === "en" ? "中文" : "EN";
      langBtn.addEventListener("click", () => {
        const nextLang = pageLang === "en" ? "zh" : "en";
        localStorage.setItem("blog-lang", nextLang);
        const alt = langBtn.getAttribute("data-alt-url");
        if (alt) {
          window.location.href = alt + (window.location.hash || "");
        }
      });
    }
  } else {
    const qLang = new URLSearchParams(window.location.search).get("lang");
    const initLang = qLang === "en" || qLang === "zh" ? qLang : (localStorage.getItem("blog-lang") || "zh");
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
})();
