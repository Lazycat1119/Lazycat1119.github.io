/* ============================================================================
   Site & Page Visit Counter (Vercount)
   Populates #vercount_value_site_pv (top-right corner) and
   #vercount_value_page_pv (post byline) when deployed.
   ============================================================================ */
(function () {
  "use strict";

  const isLocal =
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost" ||
    window.location.protocol === "file:";

  function updateLocalCounterText() {
    if (!isLocal) return;
    document.querySelectorAll("[id^='vercount_value_']").forEach((el) => {
      el.textContent = "—";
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

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountVercount);
  } else {
    mountVercount();
  }
})();
