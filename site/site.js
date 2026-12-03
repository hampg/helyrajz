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
  const params = new URLSearchParams(location.search);
  const creditRows = params.get("nezet") === "nevek" ? data.credits : [];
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
  const active = Object.hasOwn(views, params.get("nezet")) ? params.get("nezet") : "kozles";
  const [title, description, rows, journalFilter] = views[active];
  for (const [key, [label]] of Object.entries(views)) {
    const item = link(label, "?nezet=" + key);
    if (active === key) item.setAttribute("aria-current","page");
    by("datasets").append(item);
  }
  by("dataset-title").textContent = title;
  by("dataset-description").textContent = description;
  by("journal-filter").hidden = !journalFilter;
  const journalSelect = by("journal");
  const statusSelect = by("status");
  if (journalFilter) {
    for (const [key, label] of [...journal].sort((a,b) => a[1].localeCompare(b[1],"hu"))) {
      journalSelect.add(new Option(label,key));
    }
  }
  const issueURL = row => "?" + new URLSearchParams({
    nezet: "kozles", folyoirat: row.journal, ev: row.year, lapszam: row.issue
  });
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
      const heading = state.record === row.id ? row.title : docLink(row.id);
      node = record(heading, [journal.get(row.journal), row.year, row.issue, row.id, row.status].join(" · "), row.credit);
      node.append(el("p",[row.locator,row.note].filter(Boolean).join(" · "),"meta"));
      node.id = row.id;
    } else if (active === "periodikum") {
      const label = link(row.title, "?nezet=lapszam&folyoirat=" + encodeURIComponent(row.id));
      node = record(label, [row.start,row.end,row.status].filter(Boolean).join(" · "),row.digital);
    } else if (active === "lapszam") {
      const label = [journal.get(row.journal),row.year,row.issue].filter(Boolean).join(" · ");
      node = record(row.kind === "Lapszámjelölt" && row.year && row.issue ? link(label, issueURL(row)) : label, statusOf(row),
        count(row.count) + " rögzített közlés");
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
  function highlight() {
    if (!data.documents.length) return;
    const day = new Intl.DateTimeFormat("en-CA", {year:"numeric", month:"2-digit", day:"2-digit",
      timeZone:"Europe/Budapest"}).format(new Date());
    const dailyIndex = Number(day.replaceAll("-", ""));
    const anniversary = data.relations.filter(row => {
      if (!row.url || !row.locator || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
          row.date.slice(5) !== day.slice(5) || row.date >= day) return false;
      const parsed = new Date(row.date + "T00:00:00Z");
      return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0,10) === row.date && doc.has(row.document);
    });
    const historical = anniversary.length ? anniversary[dailyIndex % anniversary.length] : null;
    const row = historical ? doc.get(historical.document) : data.documents[dailyIndex % data.documents.length];
    const featured = by("featured");
    const heading = el("h3");
    heading.append(docLink(row.id));
    featured.append(el("p", historical ? "Ezen a napon" : "Egy tétel a repertóriumból", "meta"), heading,
      el("p", [journal.get(row.journal), row.year, row.issue, row.status].filter(Boolean).join(" · "), "meta"));
    if (historical) {
      featured.append(el("p", date(historical.date) + " · " +
        [historical.subject, historical.relation, historical.object, historical.status].join(" · "), "meta"));
      sourceLinks(featured, [historical.url]);
    }
  }
  if (active === "kozles") highlight();

  const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu,"").trim();
  const search = by("search");
  const clear = by("clear-filters");
  const scope = by("issue-scope");
  const size = 25;
  const searchIndex = new Map();
  let state;
  let page = 0;
  let typing = false;

  function readURL() {
    const query = new URLSearchParams(location.search);
    const journalId = journalFilter ? query.get("folyoirat") || "" : "";
    const issue = active === "kozles" && query.has("lapszam")
      ? {year:query.get("ev"), label:query.get("lapszam")} : null;
    return {text:query.get("q") || "", record:query.get("rekord") || "", journal:journalId,
      status:query.get("allapot") || "", issue};
  }
  function showState() {
    search.value = state.text || state.record;
    journalSelect.querySelector("[data-unknown]")?.remove();
    if (state.journal && !journal.has(state.journal)) {
      const unknown = new Option("Ismeretlen folyóirat · " + state.journal, state.journal);
      unknown.dataset.unknown = "";
      journalSelect.add(unknown);
    }
    journalSelect.value = state.journal;
    statusSelect.value = state.status;
    scope.hidden = !state.issue;
    scope.textContent = state.issue ? ["Lapszámszűrés", journal.get(state.journal) || state.journal,
      state.issue.year, state.issue.label].filter(Boolean).join(" · ") : "";
  }
  function searchable(row) {
    if (!searchIndex.has(row)) {
      const credits = active === "nevek" ? row.documents.map(id => doc.get(id).title).join(" ") : row.credit;
      searchIndex.set(row, normalize([row.id,row.title,credits,row.label,row.year,row.issue,row.date,
        journal.get(row.journal),row.subject,row.object,row.relation].filter(Boolean).join(" ")));
    }
    return searchIndex.get(row);
  }
  function paint() {
    const terms = normalize(state.text).split(/\s+/).filter(Boolean);
    const scoped = Boolean(terms.length || state.record || state.journal || state.status || state.issue);
    const idle = active === "kozles" && !scoped;
    clear.hidden = !scoped;
    by("featured").hidden = !idle || !by("featured").childElementCount;
    const records = by("records");
    if (idle) {
      records.replaceChildren();
      by("pagination").hidden = true;
      by("total").textContent = count(rows.length) + " kereshető közlés";
      return;
    }
    const list = rows.filter(row => (!state.record || row.id === state.record)
      && (!state.journal || row.journal === state.journal)
      && (!state.status || row.status === state.status)
      && (!state.issue || row.issue === state.issue.label && (!state.issue.year || row.year === state.issue.year))
      && (!terms.length || terms.every(term => searchable(row).includes(term))));
    const pages = Math.ceil(list.length / size);
    page = Math.min(page, Math.max(0, pages - 1));
    by("total").textContent = count(list.length) + " találat";
    records.replaceChildren(...list.slice(page * size, (page + 1) * size).map(draw));
    if (!list.length) records.append(el("p", "A szűréshez nincs találat."));
    by("pagination").hidden = pages <= 1;
    by("page-number").textContent = (page + 1) + " / " + pages;
    by("prev").disabled = page === 0;
    by("next").disabled = page + 1 >= pages;
  }
  function update(patch, mode) {
    Object.assign(state, patch);
    const url = new URL(location.href);
    const query = url.searchParams;
    for (const [key, value] of Object.entries({q:state.text.trim(), rekord:state.record, folyoirat:state.journal,
      allapot:state.status, ev:state.issue?.year, lapszam:state.issue?.label})) {
      if (value || value === "" && key === "lapszam" && state.issue) query.set(key, value);
      else query.delete(key);
    }
    query.delete("oldal");
    if (url.href !== location.href) history[mode](null, "", url);
    page = 0;
    paint();
  }
  function restore() {
    state = readURL();
    const requested = new URLSearchParams(location.search).get("oldal") || "";
    page = /^\d{1,6}$/.test(requested) ? Math.max(0, Number(requested) - 1) : 0;
    typing = false;
    showState();
    paint();
  }
  search.addEventListener("input", () => {
    update({text:search.value, record:""}, typing ? "replaceState" : "pushState");
    typing = true;
  });
  search.addEventListener("blur", () => { typing = false; });
  journalSelect.addEventListener("change", () => {
    update({journal:journalSelect.value, issue:null}, "pushState");
    showState();
  });
  statusSelect.addEventListener("change", () => update({status:statusSelect.value}, "pushState"));
  clear.addEventListener("click", () => {
    update({text:"", record:"", journal:"", status:"", issue:null}, "pushState");
    showState();
    search.focus();
  });
  function turnPage(offset) {
    page += offset;
    const url = new URL(location.href);
    if (page > 0) url.searchParams.set("oldal", page + 1);
    else url.searchParams.delete("oldal");
    history.pushState(null, "", url);
    paint();
  }
  by("prev").addEventListener("click", () => turnPage(-1));
  by("next").addEventListener("click", () => turnPage(1));
  addEventListener("popstate", restore);
  restore();
})();
