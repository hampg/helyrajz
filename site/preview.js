"use strict";
(() => {
  const entries = [...document.querySelectorAll(".index a")];
  if (!entries.length) return;
  const show = () => {
    const active = entries.find(a => a.hash === location.hash) || entries[0];
    for (const link of entries) {
      const current = link === active;
      document.getElementById(link.hash.slice(1)).hidden = !current;
      if (current) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  };
  addEventListener("hashchange", show);
  show();
})();
