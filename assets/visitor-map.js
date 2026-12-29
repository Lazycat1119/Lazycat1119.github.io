/* ============================================================================
   Visitor Counter (Vercount) + IP World Map (MapMyVisitors / ClustrMaps)
   Bilingual-aware (ZH / EN)
   ============================================================================ */
(function () {
  "use strict";

  const VISITOR_MAP_CONFIG = {
    provider: "mapmyvisitors", // "mapmyvisitors" | "clustrmaps"
    scriptSrc: "",
    scriptId: "mapmyvisitors",
  };

  const isLocal =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost" ||
    window.location.protocol === "file:";

  function getLang() {
    return document.documentElement.getAttribute("data-lang") === "en" ||
      document.documentElement.lang === "en"
      ? "en"
      : "zh";
  }

  function updateLocalCounterText() {
    if (!isLocal) return;
    const label = getLang() === "en" ? "live on deploy" : "上线后统计";
    document.querySelectorAll("[id^='vercount_value_']").forEach((el) => {
      el.textContent = label;
    });
  }

  function mountVercount() {
    if (isLocal) {
      updateLocalCounterText();
      return;
    }
    const s = document.createElement("script");
    s.defer = true;
    s.src = "https://events.vercount.one/js";
    document.body.appendChild(s);
  }

  function mountVisitorMap() {
    const slot = document.getElementById("visitor-map-slot");
    if (!slot) return;

    if (VISITOR_MAP_CONFIG.scriptSrc && VISITOR_MAP_CONFIG.scriptSrc.trim() !== "") {
      slot.innerHTML = "";
      slot.classList.add("is-live");
      const s = document.createElement("script");
      s.type = "text/javascript";
      s.id = VISITOR_MAP_CONFIG.scriptId || "mapmyvisitors";
      s.src = VISITOR_MAP_CONFIG.scriptSrc.trim();
      s.async = true;
      slot.appendChild(s);
      return;
    }

    const hint =
      getLang() === "en"
        ? 'Live IP Visitor Map · Bind <code>MapMyVisitors</code> / <code>ClustrMaps</code> on deploy'
        : '实时访客 IP 地图 · 上线后绑定 <code>MapMyVisitors</code> / <code>ClustrMaps</code>';

    slot.innerHTML = `
      <div class="visitor-map-placeholder" title="Bind MapMyVisitors or ClustrMaps token in assets/visitor-map.js">
        <svg viewBox="0 0 360 155" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g fill="currentColor" opacity="0.16">
            <path d="M26 36 C42 26, 72 24, 92 34 C104 42, 102 58, 90 66 C82 72, 76 80, 68 84 C58 84, 48 76, 42 66 C32 58, 20 48, 26 36 Z"/>
            <path d="M78 88 C90 86, 104 94, 108 108 C110 122, 100 138, 90 144 C82 142, 78 128, 76 114 C74 102, 72 92, 78 88 Z"/>
            <path d="M150 32 C166 26, 186 28, 196 38 C202 46, 194 56, 180 58 C166 60, 152 54, 148 44 Z"/>
            <path d="M156 64 C172 60, 192 66, 200 82 C206 98, 196 122, 182 128 C168 128, 158 112, 154 94 C150 80, 150 68, 156 64 Z"/>
            <path d="M202 30 C236 22, 286 24, 314 40 C324 52, 314 70, 294 78 C276 84, 258 92, 240 86 C224 80, 208 68, 200 54 C196 44, 196 34, 202 30 Z"/>
            <path d="M276 102 C294 96, 316 102, 322 114 C324 126, 310 134, 294 132 C280 130, 270 116, 276 102 Z"/>
          </g>
          <g fill="#2a6f82">
            <circle cx="274" cy="58" r="3.4" opacity="0.95"/>
            <circle cx="274" cy="58" r="8" fill="#2a6f82" opacity="0.18"/>
            <circle cx="72" cy="54" r="2.6" opacity="0.75"/>
            <circle cx="172" cy="44" r="2.6" opacity="0.75"/>
            <circle cx="290" cy="64" r="2.3" opacity="0.65"/>
            <circle cx="256" cy="80" r="2.3" opacity="0.65"/>
          </g>
        </svg>
        <div class="visitor-map-hint">${hint}</div>
      </div>
    `;
  }

  function init() {
    mountVercount();
    mountVisitorMap();
  }

  window.addEventListener("blog-lang-change", () => {
    updateLocalCounterText();
    if (!VISITOR_MAP_CONFIG.scriptSrc) mountVisitorMap();
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
