"use strict";
(() => {
  const {current: data, releases} = HAP;
  const by = id => document.getElementById(id);
  const el = (name, value, cls) => {
    const node = document.createElement(name);
    if (value !== undefined) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  };
  const link = (label, url) => Object.assign(el("a", label), {href: url});
  const journal = new Map(data.titles.map(row => [row.id, row.title]));
  const doc = new Map(data.documents.map(row => [row.id, row]));
  const fmt = new Intl.NumberFormat("hu-HU");
  const count = n => fmt.format(n);
  const date = value => new Intl.DateTimeFormat("hu-HU", {dateStyle:"long", timeZone:"UTC"}).format(new Date(value + "T00:00:00Z"));
  const docLink = (id, label) => link(label || doc.get(id).title, "adattar.html?nezet=kozles&rekord=" + encodeURIComponent(id));
  const stats = (id, rows) => by(id)?.replaceChildren(...rows.map(([key, value]) => {
    const row = el("div");
    row.append(el("dt",key), el("dd",value));
    return row;
  }));
  const record = (heading, meta, text) => {
    const node = el("article", undefined, "record");
    if (meta) node.append(el("p",meta,"meta"));
    const h = el("h3");
    h.append(heading);
    node.append(h);
    if (text) node.append(el("p", text));
    return node;
  };
  const sourceLinks = (node, urls) => {
    if (!urls.length) return;
    const p = el("p", undefined, "meta");
    urls.forEach((url, i) => {
      if (i) p.append(" · ");
      p.append(link(urls.length === 1 ? "Forrás" : "Forrás " + (i + 1), url));
    });
    node.append(p);
  };
  document.querySelectorAll("[data-release]").forEach(node => {
    node.textContent = data.version + " · " + date(data.date);
  });
  stats("live-stats", [
    ["Folyóirat a címleltárban", count(data.titles.length)],
    ["Leltársor forráshivatkozással", count(data.issues.length)],
    ["Lapszám rögzített közléssel", count(data.quality.represented)],
    ["Bibliográfiai tétel", count(data.documents.length)]
  ]);

  if (by("journal-index")) {
    for (const entry of data.events) {
      const row = el("li");
      const item = link("", "#" + entry.id);
      const time = Object.assign(el("time", date(entry.date)), {dateTime:entry.date});
      item.append(time, el("strong", entry.title), el("span", entry.kind, "meta"));
      row.append(item);
      by("journal-index").append(row);
      const page = el("article", undefined, "prose");
      page.id = entry.id;
      page.hidden = true;
      page.append(el("span",entry.kind,"label"), el("h2",entry.title), time.cloneNode(true),
        el("p", "A forrás jegyzékéből " + count(entry.count) + " közlést rögzítettünk. "
          + count(entry.uncertain) + " tételnél jelzett a feldolgozás ellenőrzendő mezőt."));
      sourceLinks(page, [entry.url]);
      by("journal-reader").append(page);
    }
    by("journal-index").addEventListener("click", event => {
      if (event.target.closest("a") && matchMedia("(max-width:760px)").matches) {
        requestAnimationFrame(() => by("journal-reader").scrollIntoView());
      }
    });
  }

  if (by("results-links")) {
    stats("results-stats", [
      ["Bibliográfiai tétel", count(data.documents.length)],
      ["Forrásolt kapcsolati állítás, ellenőrzésre vár", count(data.relations.length)],
      ["Digitális hozzáférési rekord hivatkozással", count(data.access.length)]
    ]);
    const sources = new Map();
    for (const row of data.access) for (const url of row.urls) {
      if (!sources.has(url)) sources.set(url, row);
    }
    for (const [url, row] of sources) {
      by("results-links").append(record(link(row.provider, url), journal.get(row.journal), row.status));
    }
  }

  if (by("method-view")) {
    by("method-view").hidden = false;
    stats("quality", [
      ...["Előzetes","Ellenőrzésre vár","Validált"].map(status => [status + " közlések", count(data.quality.statuses[status] || 0)]),
      ["Kapcsolati állítás, ellenőrzésre vár", count(data.relations.length)],
      ["Leltársor rögzített közléssel", count(data.quality.represented)]
    ]);
    const excluded = data.quality.excluded.access || 0;
    if (excluded) by("quality").after(el("p", count(excluded)
      + " hozzáférési tételhez nincs közzétehető forráslink az aktuális kiadásban.", "meta"));
    for (const row of data.tasks) {
      by("tasks").append(record(link(row.title, row.url), row.status, row.description));
    }
    if (!data.tasks.length) by("tasks").append(el("p","Ebben a kiadásban nincs közreadható nyitott feladat."));
    for (const row of releases) {
      by("releases").append(record(link(row.version, "data/" + row.version + ".json"),
        date(row.date) + (row.version === data.version ? " · aktuális" : ""), count(row.count) + " közlés · szűrt JSON-adatkiadás"));
    }
  }

  if (!by("archive-view")) return;
  by("archive-view").hidden = false;
  const creditRows = data.credits.map(row => ({...row,title:row.label, creditText:row.documents.map(id=>doc.get(id).title).join(" ")}));
  const entities = kind => data.entities.filter(row => row.kind === kind);
  const views = {
    kozles:["Közlések", "Keresés a forráshoz kötött bibliográfiai rekordokban.", data.documents, true],
    periodikum:["Periodikumok", "Címleltár és digitális lelőhelyek. A hozzáférés tételenként eltérhet.", data.titles, false],
    lapszam:["Lapszámleltár", "Forrásolt lapszámjelöltek és egyéb leltárjelzések. A tételszám az aktuális repertóriumot mutatja.", data.issues, true],
    nevek:["Közlői névjegyek", "A bibliográfiai kreditek névalakjai és a hozzájuk tartozó közlések.", creditRows, false],
    szemely:["Személyek és recepció", "A közlésekben megnevezett személyekhez forrásolt állítások kapcsolódnak. A találatok átfedhetik a közlői névjegyeket.", entities("személy"), false],
    intezmeny:["Intézmények", "Forrásokban azonosított intézményjelöltek és a hozzájuk kapcsolt közlések.", entities("intézmény"), false],
    esemeny:["Események", "Kiállításokra és más történeti eseményekre mutató, forráshoz kötött adatok.", entities("kiállítás"), false],
    kapcsolat:["Kapcsolati állítások", "Az olvasatok a forráshely és a bizonytalansági státusz együttese alapján mérlegelhetők.", data.relations, false]
  };
  const params = new URLSearchParams(location.search);
  const active = Object.hasOwn(views, params.get("nezet")) ? params.get("nezet") : "kozles";
  const specific = params.get("rekord");
  const [title, description, rows, journalFilter] = views[active];
  for (const [key, [label]] of Object.entries(views)) {
    const item = link(label, "?nezet=" + key);
    if (active === key) item.setAttribute("aria-current","page");
    by("datasets").append(item);
  }
  by("dataset-title").textContent = title;
  by("dataset-description").textContent = description;
  by("journal-filter").hidden = !journalFilter;
  for (const [key, label] of [...journal].sort((a,b) => a[1].localeCompare(b[1],"hu"))) {
    if (journalFilter && rows.some(row => row.journal === key)) by("journal").add(new Option(label,key));
  }
  const statusOf = row => [row.status, row.kind].filter(Boolean).join(" · ");
  const related = new Map();
  for (const row of data.relations) for (const id of row.endpoints) {
    if (!related.has(id)) related.set(id, new Set());
    related.get(id).add(row.document);
  }
  function citations(node, ids) {
    for (const id of ids) {
      const citation = el("p", undefined, "meta");
      citation.append(docLink(id));
      node.append(citation);
    }
  }
  function draw(row) {
    const source = row.urls || (row.url ? [row.url] : []);
    let node;
    if (active === "kozles") {
      node = record(row.title, [journal.get(row.journal), row.year, row.issue, row.id, row.status].join(" · "), row.credit);
      node.append(el("p",[row.locator,row.note].filter(Boolean).join(" · "),"meta"));
      node.id = row.id;
    } else if (active === "periodikum") {
      const label = link(row.title, "?nezet=lapszam&folyoirat=" + encodeURIComponent(row.id));
      node = record(label, [row.start,row.end,row.status].filter(Boolean).join(" · "),row.digital);
    } else if (active === "lapszam") {
      node = record([journal.get(row.journal),row.year,row.issue].filter(Boolean).join(" · "),
        statusOf(row),count(row.count) + " rögzített közlés");
    } else if (active === "kapcsolat") {
      node = record([row.subject, row.relation, row.object].join(" · "), row.id + " · " + row.status,
        [row.date && "Történeti idő " + row.date, row.publication_year && "Közlés éve " + row.publication_year, row.locator].filter(Boolean).join(" · "));
      citations(node, [row.document]);
    } else {
      node = record(row.label, statusOf(row));
      citations(node, row.documents || related.get(row.id) || []);
    }
    sourceLinks(node, source);
    return node;
  }
  const normalize = value => value.toLocaleLowerCase("hu").normalize("NFD").replace(/\p{Diacritic}/gu,"").trim();
  const search = by("search");
  if (specific) search.value = specific;
  if (journalFilter) by("journal").value = params.get("folyoirat") || "";
  const size = 25;
  let page = 0;
  let recordFilter = specific;
  function paint() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const list = rows.filter(row => {
      if (recordFilter && row.id !== recordFilter) return false;
      if (by("journal").value && row.journal !== by("journal").value) return false;
      if (by("status").value && row.status !== by("status").value) return false;
      const text = normalize([row.id,row.title,row.credit,row.label,row.creditText,row.year,row.issue,row.date,
        journal.get(row.journal),row.subject,row.object,row.relation].filter(Boolean).join(" "));
      return terms.every(term => text.includes(term));
    });
    const pages = Math.ceil(list.length / size);
    by("total").textContent = count(list.length) + " találat";
    by("records").replaceChildren(...list.slice(page * size, (page + 1) * size).map(draw));
    if (!list.length) by("records").append(el("p","A szűréshez nincs találat."));
    by("pagination").hidden = pages <= 1;
    by("page-number").textContent = (page + 1) + " / " + pages;
    by("prev").disabled = page === 0;
    by("next").disabled = page + 1 >= pages;
  }
  function reset() { recordFilter = null; page = 0; paint(); }
  search.addEventListener("input", reset);
  for (const id of ["journal","status"]) by(id).addEventListener("change", reset);
  by("prev").addEventListener("click", () => { page -= 1; paint(); });
  by("next").addEventListener("click", () => { page += 1; paint(); });
  paint();
})();
