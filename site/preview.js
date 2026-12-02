"use strict";
(() => {
  const control = document.querySelector("#theme");
  const labels = {system:"Rendszer", light:"Világos", dark:"Sötét"};
  const modes = Object.keys(labels);
  const media = matchMedia("(prefers-color-scheme: dark)");
  let choice;
  try { choice = localStorage.getItem("hap-design-theme"); } catch {}
  if (!modes.includes(choice)) choice = "system";
  const next = () => modes[(modes.indexOf(choice) + 1) % modes.length];
  const apply = () => {
    document.documentElement.dataset.theme = choice === "system" ? (media.matches ? "dark" : "light") : choice;
    control.textContent = labels[choice];
    control.setAttribute("aria-label", "Megjelenés: " + labels[choice] + ". Következő: " + labels[next()]);
    control.title = control.getAttribute("aria-label");
  };
  control.addEventListener("click", () => {
    choice = next();
    try { localStorage.setItem("hap-design-theme", choice); } catch {}
    apply();
  });
  media.addEventListener("change", apply);
  apply();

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
