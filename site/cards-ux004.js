"use strict";
for (const card of document.querySelectorAll(".use-card")) {
  const button = card.querySelector(".use-turn");
  const front = card.querySelector(".use-front");
  const back = card.querySelector(".use-back");
  const title = button.querySelector("strong").textContent;
  card.addEventListener("click", event => {
    if (!event.target.closest("a, button")) button.click();
  });
  button.addEventListener("click", () => {
    const turned = back.hidden;
    back.hidden = !turned;
    front.hidden = turned;
    button.setAttribute("aria-expanded", turned);
    button.setAttribute("aria-label", title + (turned ? " részleteinek bezárása" : " részleteinek megjelenítése"));
  });
}
