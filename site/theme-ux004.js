"use strict";
(() => {
  const button = document.getElementById("theme");
  const names = {light:"Világos",dark:"Sötét",system:"Rendszer szerinti"};
  const sequence = Object.keys(names);
  const shapes = {
    light:["M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2","M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"],
    dark:["M21 13.2A9 9 0 1 1 10.8 3 7 7 0 0 0 21 13.2Z"],
    system:["M3 4h18v13H3zm9 13v4m-4 0h8"]
  };
  const namespace = "http://www.w3.org/2000/svg";
  const media = matchMedia("(prefers-color-scheme: dark)");
  const key = "hap-design-theme";
  let selected = "system";
  try {
    const saved = localStorage.getItem(key);
    if (sequence.includes(saved)) selected = saved;
  } catch {}
  const next = () => sequence[(sequence.indexOf(selected)+1)%sequence.length];
  function render() {
    document.documentElement.dataset.theme = selected === "system" ? (media.matches ? "dark" : "light") : selected;
    button.dataset.mode = selected;
    const icon = document.createElementNS(namespace,"svg");
    for (const [name,val] of Object.entries({viewBox:"0 0 24 24", fill:"none", stroke:"currentColor",
      "stroke-width":"1.6","stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",focusable:"false"})) icon.setAttribute(name,val);
    for (const d of shapes[selected]) {
      const part = document.createElementNS(namespace,"path");
      part.setAttribute("d",d);
      icon.append(part);
    }
    button.replaceChildren(icon);
    button.title = "Megjelenés: " + names[selected] + ". Váltás erre: " + names[next()].toLocaleLowerCase("hu") + " mód.";
    button.setAttribute("aria-label",button.title);
  }
  button.addEventListener("click", () => {
    selected = next();
    try { localStorage.setItem(key,selected); } catch {}
    render();
  });
  media.addEventListener("change",render);
  render();
})();
