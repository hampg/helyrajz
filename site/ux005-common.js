"use strict";
(() => {
  const local = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  if (!local) {
    document.querySelector("[data-local-current]")?.setAttribute("hidden","");
    document.querySelector("[data-live]")?.setAttribute("aria-current","page");
  }
  for (const link of document.querySelectorAll("[data-edition-target]")) {
    if (!local) continue;
    const target = link.dataset.editionTarget;
    const page = location.pathname.split("/").at(-1) || "index.html";
    const destination = ["index.html","adattar.html","periodikumok.html","naplo.html","eredmeny.html","modszer.html","kutatasi-program.html","forrasfeltetelek.html"].includes(page) ? page : "index.html";
    link.href = (location.protocol === "file:" ? "../../" + (target === "research" ? "local-research" : "current-preview") + "/site/"
      : "/__helyrajz__/edition/" + target + "/") + destination + location.search + location.hash;
    link.hidden = false;
  }
  if (document.body.dataset.page === "eredmeny") {
    const params = new URLSearchParams(location.search);
    const select = () => {
      const sources = params.get("ful") === "adatok" || location.hash === "#lelohelyek";
      document.getElementById("research-results").hidden = sources;
      document.getElementById("research-sources").hidden = !sources;
      document.getElementById(sources ? "result-tab" : "source-tab").removeAttribute("aria-current");
      document.getElementById(sources ? "source-tab" : "result-tab").setAttribute("aria-current","page");
    };
    addEventListener("hashchange",select);
    select();
  }
})();
