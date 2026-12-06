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
  const representedTitles = new Set(data.documents.map(row => row.journal));
  const statusText = value => value === "Validált" ? "Forrással ellenőrzött" : value;
  const roleText = value => value === "Közlői kredit" ? "A közlésben feltüntetett név" : value;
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
  const queryURL = values => "?" + new URLSearchParams(values);
  const mobile = matchMedia("(max-width:760px)");
  function fitMenus() {
    document.querySelectorAll(".compact-menu,.dataset-menu").forEach(menu => { menu.open = !mobile.matches; });
  }
  mobile.addEventListener("change", fitMenus);
  fitMenus();
  const tiles = by("live-stats");
  if (tiles) {
    for (const [label, value, query] of [
      ["periodikumot vettünk számba.", data.titles.length, {nezet:"periodikum"}],
      ["periodikumból rögzítettünk közléseket.", representedTitles.size, {nezet:"periodikum",van:"1"}],
      ["lapszámból rögzítettünk legalább egy közlést.", data.quality.represented, {nezet:"lapszam",van:"1"}],
      ["bibliográfiai tételt tartalmaz az adattár.", data.documents.length, {nezet:"kozles",lista:"1"}]
    ]) {
      const row = el("div");
      const item = link("", "adattar.html" + queryURL(query));
      item.append(el("span", count(value), "tile-value"), el("span", label, "tile-label"));
      row.append(item);
      tiles.append(row);
    }
  }

  if (by("journal-index")) {
    const technicalIds = new Set(data.events.map(entry => "#" + entry.id));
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
      page.append(el("h2",entry.title), time.cloneNode(true));
      const unit = /(?:\. szám|lapszám)$/iu.test(entry.title) ? "A lapszámból " : "A forrás alapján ";
      if (entry.count > 0) page.append(el("p", unit + count(entry.count) + " közlést rögzítettünk."));
      if (entry.uncertain > 0) page.append(el("p", count(entry.uncertain) + " tételnél további ellenőrzés szükséges."));
      if (!entry.count && !entry.uncertain) page.append(el("p","A feldolgozás nem adott új bibliográfiai tételt."));
      sourceLinks(page, [entry.url]);
      by("journal-reader").append(page);
    }
    const updateLog = () => {
      const technical = technicalIds.has(location.hash) ||
        new URLSearchParams(location.search).get("naplo") === "technikai" &&
        !(location.hash && document.getElementById(location.hash.slice(1)));
      const entries = [...by("journal-index").querySelectorAll("a")];
      for (const item of entries) item.closest("li").hidden = technicalIds.has(item.hash) !== technical;
      const selected = entries.find(item => !item.closest("li").hidden && item.hash === location.hash) ||
        entries.find(item => !item.closest("li").hidden);
      for (const item of entries) {
        const current = item === selected;
        by(item.hash.slice(1)).hidden = !current;
        if (current) item.setAttribute("aria-current", "true");
        else item.removeAttribute("aria-current");
      }
      for (const [id, current] of [["science-log", !technical], ["technical-log", technical]]) {
        if (current) by(id).setAttribute("aria-current", "page");
        else by(id).removeAttribute("aria-current");
      }
    };
    // The shared design script also listens to hashes; apply the journal scope afterwards.
    document.addEventListener("DOMContentLoaded", () => {
      addEventListener("hashchange", updateLog);
      updateLog();
    });
    by("journal-index").addEventListener("click", event => {
      if (event.target.closest("a") && matchMedia("(max-width:760px)").matches) {
        requestAnimationFrame(() => by("journal-reader").scrollIntoView());
      }
    });
  }

  if (by("results-links")) {
    const openResult = () => {
      if (location.hash === "#nagybanyai-level") by("nagybanyai-level").open = true;
    };
    addEventListener("hashchange", openResult);
    openResult();
    stats("results-stats", [
      ["Bibliográfiai tétel", count(data.documents.length)],
      ["Forrásolt kapcsolati állítás, ellenőrzésre vár", count(data.relations.length)],
      ["Digitális lelőhely hivatkozással", count(data.access.length)]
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
      ...["Előzetes","Ellenőrzésre vár","Validált"].map(status => [statusText(status) + " közlések", count(data.quality.statuses[status] || 0)]),
      ["Kapcsolati állítás, ellenőrzésre vár", count(data.relations.length)],
      ["Lapszám rögzített közléssel", count(data.quality.represented)]
    ]);
    const excluded = data.quality.excluded.access || 0;
    if (excluded) by("quality").after(el("p", count(excluded)
      + " hozzáférési tételhez nincs nyilvánosan megadható forráshivatkozás ebben a kiadásban.", "meta"));
    for (const row of data.tasks) {
      by("tasks").append(record(link(row.title, row.url), row.status, row.description));
    }
    if (!data.tasks.length) by("tasks").append(el("p","Ebben a kiadásban nincs közreadható nyitott feladat."));
    for (const row of releases) {
      by("releases").append(record(link(row.version, "data/" + row.version + ".json"),
        date(row.date) + (row.version === data.version ? " · aktuális" : ""), count(row.count) + " közlés · letölthető adatkiadás (JSON)"));
    }
  }

  if (!by("archive-view")) return;
  by("archive-view").hidden = false;
  const params = new URLSearchParams(location.search);
  const creditRows = data.credits.map(row => ({...row, id:row.label}));
  const entities = kind => data.entities.filter(row => row.kind === kind);
  const views = {
    kozles:["Közlések", "A bibliográfiai tételek cím, név, év és egyéb adatok alapján kereshetők.", data.documents, true],
    periodikum:["Periodikumok", "Címleltár és digitális lelőhelyek. A hozzáférés tételenként eltérhet.", data.titles, false],
    lapszam:["Lapszámleltár", "Lapszámok és egyéb lelőhelyi adatok. A közlésszám azt mutatja, mennyit rögzítettünk az adott számból.", data.issues, true],
    nevek:["Közlői névmutató", "A forrásban feltüntetett nevek és a hozzájuk tartozó közlések.", creditRows, false],
    szemely:["Személyek és a róluk szóló közlések", "Itt követhetők a közlésekben megnevezett személyek, szerepeik és a róluk megjelent írások. Egyes nevek a közlői névmutatóban is szerepelnek.", entities("személy"), false],
    intezmeny:["Intézmények", "A forrásokban szereplő intézmények és kapcsolódó közléseik.", entities("intézmény"), false],
    esemeny:["Események", "Kiállításokra és más történeti eseményekre mutató, forráshoz kötött adatok.", entities("kiállítás"), false],
    mu:["Műalkotások","Azonosított műhivatkozások, megvalósulások és a művekről szóló közlések.", [], false],
    kapcsolat:["Kapcsolatok és forrásaik", "A kapcsolat mellett látható, melyik forrás támasztja alá, és hol tart az ellenőrzése.", data.relations, false]
  };
  const active = Object.hasOwn(views, params.get("nezet")) ? params.get("nezet") : "kozles";
  const [title, description, baseRows, journalFilter] = views[active];
  if (active === "periodikum") document.getElementById("chronology-entry").hidden = false;
  const indexView = ["nevek","szemely","intezmeny"].includes(active);
  const profileKey = indexView ? params.get("adatlap") : null;
  const profile = profileKey == null ? null : baseRows.find(row => row.id === profileKey);
  const bibliography = active === "kozles" || Boolean(profile);
  const kinds = new Map(data.entities.map(row => [row.id,row.kind]));
  const roles = new Map([
    ["közlés névjegye", "Közlői kredit"], ["címben megnevezi", "Címben megnevezett személy vagy intézmény"],
    ["interjúalany", "Interjúalany"], ["kritikai értelmezés", "Kritikai értelmezés közreműködője"]
  ]);
  const related = new Map();
  for (const relation of data.relations) for (const id of relation.endpoints) {
    if (!related.has(id)) related.set(id, new Map());
    const entries = related.get(id);
    if (!entries.has(relation.document)) entries.set(relation.document, new Set());
    // Interpretation links can also point to an exhibition. Do not assign an author role to it.
    const role = relation.relation === "kritikai értelmezés" && kinds.get(id) !== "személy"
      ? "kritikai értelmezés" : roles.get(relation.relation) || relation.relation;
    entries.get(relation.document).add(role);
  }
  const appearances = row => row.documents
    ? new Map(row.documents.map(id => [id, new Set(["Közlői kredit"])]))
    : related.get(row.id) || new Map();
  const summary = new Map();
  if (indexView) for (const row of baseRows) {
    const ids = [...appearances(row).keys()].filter(id => doc.has(id));
    const years = ids.map(id => doc.get(id).year).filter(year => /^\d{4}$/.test(year)).sort();
    summary.set(row.id, {count:ids.length, first:years.at(0), last:years.at(-1), ids});
  }
  const profileRoles = profile ? appearances(profile) : new Map();
  const rows = profile ? summary.get(profile.id).ids.map(id => doc.get(id)) : profileKey == null ? baseRows : [];
  const journalEnabled = journalFilter || Boolean(profile);
  const span = ({first,last}) => !first ? "—" : first === last ? first : first + "–" + last;
  for (const [key, [label]] of Object.entries(views)) {
    const item = link(label, "?nezet=" + key);
    if (active === key) item.setAttribute("aria-current","page");
    by("datasets").append(item);
  }
  by("dataset-menu-label").textContent = "Adattárak · " + title;
  by("dataset-title").textContent = profile?.label || (profileKey != null ? "Az adatlap nem található" : title);
  by("dataset-description").textContent = profile ? "Az itt rögzített közlések és kapcsolataik." :
    description + (indexView ? " Az évek az itt rögzített közlések időszakát jelölik." : "");
  by("journal-filter").hidden = !journalEnabled;
  by("search-label").textContent = indexView && !profile ? "Név keresése" : "Keresés";
  if (indexView && !profile) by("search").placeholder = "Név vagy névalak";
  const detail = by("entity-summary");
  if (profile) {
    detail.hidden = false;
    detail.append(el("p", {személy:"Személyjelölt",intézmény:"Intézményjelölt"}[profile.kind] || "Közlői névalak"), el("p", profile.status, "meta"),
      el("p", count(summary.get(profile.id).count) + " különböző közlés · " + span(summary.get(profile.id))));
    if (profile.url) sourceLinks(detail, [profile.url]);
    if (active === "nevek") detail.append(el("p", "A név mellett akkor jelezzük a közreműködés módját, ha megállapítható a forrásból.", "meta"));
  }
  const journalSelect = by("journal");
  const statusSelect = by("status");
  if (journalEnabled) {
    for (const [key, label] of [...journal].sort((a,b) => a[1].localeCompare(b[1],"hu"))) {
      journalSelect.add(new Option(label,key));
    }
  }
  const issueURL = row => "?" + new URLSearchParams({
    nezet: "kozles", folyoirat: row.journal, ev: row.year, lapszam: row.issue
  });
  const statusOf = row => [statusText(row.status), row.kind].filter(Boolean).join(" · ");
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
    if (bibliography) {
      const recordQuery = new URLSearchParams({nezet:"kozles",rekord:row.id});
      if (profile || state.issue || state.journal) recordQuery.set("innen", location.search.slice(1));
      const heading = state.record === row.id ? row.title : link(row.title, "?" + recordQuery);
      node = record(heading);
      node.classList.add("bibliography");
      if (row.credit) node.prepend(el("p", row.credit, "citation-credit"));
      const venue = el("p", undefined, "citation-venue");
      venue.append(el("cite", journal.get(row.journal)), ...[row.year,row.issue].filter(Boolean).map(part => " · " + part));
      node.append(venue, el("p", [statusText(row.status),row.id,row.locator,row.note].filter(Boolean).join(" · "), "meta"));
      if (profile) node.append(el("p", [...profileRoles.get(row.id)].map(roleText).join(" · "), "meta citation-roles"));
      node.id = row.id;
    } else if (active === "periodikum") {
      const label = link(row.title, "periodikumok.html?folyoirat=" + encodeURIComponent(row.id));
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
      citations(node, (related.get(row.id) || new Map()).keys());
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
      el("p", [journal.get(row.journal), row.year, row.issue, statusText(row.status)].filter(Boolean).join(" · "), "meta"));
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
  const collator = new Intl.Collator("hu", {numeric:true, sensitivity:"base"});
  const compare = (a,b) => collator.compare(a || "", b || "");
  const fieldInputs = {cim:"field-title", kozlo:"field-credit", szam:"field-issue",
    ev_tol:"year-from", ev_ig:"year-to", azonosito:"field-id"};
  const sortOptions = bibliography ? [["ev","Legrégebbi elöl"],["ev-le","Legújabb elöl"],
    ["cim","Cím"],["kozlo","Közlő"]] : indexView ? [["nev","Név szerint"],["kozlesszam","Közlések száma szerint"]] : [];
  const defaultSort = bibliography && !profile ? "" : sortOptions[0]?.[0] || "";
  const sort = by("sort");
  if (sortOptions.length) {
    if (!defaultSort) sort.add(new Option("Kiadási sorrend",""));
    for (const [id,label] of sortOptions) sort.add(new Option(label,id));
  }
  by("sort-filter").hidden = !sortOptions.length;
  by("advanced").hidden = !bibliography;
  const statuses = [...new Set(rows.map(row => row.status).filter(Boolean))].sort(compare);
  for (const value of statuses) statusSelect.add(new Option(statusText(value),value));
  by("status-filter").hidden = statuses.length < 2;
  const connection = by("connection");
  const connectionOptions = [...new Set([...profileRoles.values()].flatMap(values => [...values]))].sort(compare);
  for (const label of connectionOptions) connection.add(new Option(roleText(label),label));
  by("role-filter").hidden = connectionOptions.length < 2;
  const indexKeys = ["q","allapot","rendezes","meret","oldal"];
  function listURL() {
    const back = new URLSearchParams(params.get("mutato") || "");
    const query = new URLSearchParams({nezet:active});
    for (const key of indexKeys) if (back.has(key)) query.set(key, back.get(key));
    return "?" + query;
  }
  function drawIndex(list) {
    const table = el("table", undefined, "name-index");
    const header = table.createTHead().insertRow();
    [active === "intezmeny" ? "Intézmény" : "Név", "Közlés", "Rögzített közlési évek"].forEach((value,i) => {
      const cell = el("th",value,i ? "numeric" : "");
      cell.scope = "col";
      header.append(cell);
    });
    const body = table.createTBody();
    for (const item of list) {
      const meta = summary.get(item.id);
      const query = new URLSearchParams({nezet:active,adatlap:item.id});
      const current = new URLSearchParams(location.search);
      current.delete("nezet");
      if (current.size) query.set("mutato", current.toString());
      const row = body.insertRow();
      row.insertCell().append(link(item.label, "?" + query));
      for (const value of [count(meta.count),span(meta)]) {
        const cell = row.insertCell();
        cell.className = "numeric";
        cell.textContent = value;
      }
    }
    return table;
  }

  function breadcrumbs() {
    const nav = by("breadcrumbs");
    const trail = [];
    if (profileKey != null) trail.push(link(title,listURL()),el("span",profile?.label || "Adatlap"));
    const from = new URLSearchParams(params.get("innen") || "");
    const parentView = from.get("nezet");
    const parent = ["nevek","szemely","intezmeny"].includes(parentView) && from.has("adatlap")
      ? views[parentView][2].find(row => row.id === from.get("adatlap")) : null;
    if (parent) {
      const back = new URLSearchParams({nezet:parentView});
      const remembered = new URLSearchParams(from.get("mutato") || "");
      for (const key of indexKeys) if (remembered.has(key)) back.set(key, remembered.get(key));
      trail.push(link(views[parentView][0][0],"?" + back),link(parent.label,"?" + from));
    }
    const issueJournal = state.journal || from.get("folyoirat");
    if (issueJournal && !profile) {
      const issues = {nezet:"lapszam",folyoirat:issueJournal};
      trail.push(link("Periodikumok","?nezet=periodikum"),
        active === "lapszam" ? el("span",journal.get(issueJournal) || issueJournal)
          : link(journal.get(issueJournal) || issueJournal,queryURL(issues)));
    }
    if (state.issue) trail.push(el("span",[state.issue.year,state.issue.label].filter(Boolean).join(" · ")));
    else if (from.has("lapszam") && !parent) trail.push(link([from.get("ev"),from.get("lapszam")].filter(Boolean).join(" · "),"?" + from));
    if (state.record && trail.length) trail.push(el("span","Egyedi közlés"));
    nav.replaceChildren(...trail);
    nav.hidden = !trail.length;
  }
  const searchIndex = new Map();
  let state;
  let page = 0;
  let typing = "";
  let pageCount = 0;

  function readURL() {
    const query = new URLSearchParams(location.search);
    const journalId = journalEnabled ? query.get("folyoirat") || "" : "";
    const issue = active === "kozles" && query.has("lapszam")
      ? {year:query.get("ev"), label:query.get("lapszam")} : null;
    const requestedSort = query.get("rendezes");
    return {text:query.get("q") || "", record:query.get("rekord") || "", journal:journalId,
      status:statuses.includes(query.get("allapot")) ? query.get("allapot") : "", issue,
      listing: active === "kozles" && query.get("lista") === "1",
      represented: ["lapszam","periodikum"].includes(active) && query.get("van") === "1",
      order:sortOptions.some(([key]) => key === requestedSort) ? requestedSort : defaultSort,
      size:[25,50,100].includes(Number(query.get("meret"))) ? Number(query.get("meret")) : 25,
      connection:connectionOptions.includes(query.get("kapcsolat")) ? query.get("kapcsolat") : "",
      fields:Object.fromEntries(Object.keys(fieldInputs).map(key => [key,bibliography ? query.get(key) || "" : ""]))};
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
    sort.value = state.order;
    connection.value = state.connection;
    by("page-size").value = state.size;
    for (const [key,id] of Object.entries(fieldInputs)) by(id).value = state.fields[key];
    if (Object.values(state.fields).some(Boolean)) by("advanced").open = true;
    scope.hidden = !state.issue && !state.represented;
    scope.textContent = state.issue ? ["Kiválasztott lapszám", journal.get(state.journal) || state.journal,
      state.issue.year, state.issue.label].filter(Boolean).join(" · ") : state.represented ? (active === "periodikum" ? "Periodikumok a bibliográfiában" : "Lapszámok, amelyekből már rögzítettünk közlést") : "";
  }
  function searchable(row) {
    if (!searchIndex.has(row)) {
      const credits = row.credit;
      searchIndex.set(row, normalize(indexView && !profile ? row.label : [row.id,row.title,credits,row.label,row.year,row.issue,row.date,
        journal.get(row.journal),row.subject,row.object,row.relation].filter(Boolean).join(" ")));
    }
    return searchIndex.get(row);
  }
  function paint() {
    const terms = normalize(state.text).split(/\s+/).filter(Boolean);
    const scoped = Boolean(terms.length || state.record || state.journal || state.status || state.issue ||
      state.listing || state.represented || state.connection || active === "kozles" && state.order || Object.values(state.fields).some(Boolean));
    const idle = active === "kozles" && !scoped;
    clear.hidden = !scoped;
    by("featured").hidden = !idle || !by("featured").childElementCount;
    breadcrumbs();
    const records = by("records");
    if (idle) {
      records.replaceChildren();
      by("pagination").hidden = true;
      by("total").textContent = count(rows.length) + " kereshető közlés";
      return;
    }
    const fields = state.fields;
    const textFields = [["title", fields.cim],["credit", fields.kozlo],["issue", fields.szam],["id", fields.azonosito]]
      .filter(([,term]) => term.trim()).map(([key,term]) => [key,normalize(term)]);
    const inYears = row => (!fields.ev_tol && !fields.ev_ig) ||
      /^\d{4}$/.test(row.year) && (!fields.ev_tol || +row.year >= +fields.ev_tol) &&
      (!fields.ev_ig || +row.year <= +fields.ev_ig);
    const list = rows.filter(row => (!state.record || row.id === state.record)
      && (!state.journal || row.journal === state.journal)
      && (!state.status || row.status === state.status)
      && (!state.issue || row.issue === state.issue.label && (!state.issue.year || row.year === state.issue.year))
      && (!state.represented || (active === "periodikum" ? representedTitles.has(row.id) : row.count > 0))
      && (!state.connection || profileRoles.get(row.id)?.has(state.connection))
      && inYears(row) && textFields.every(([key,term]) => normalize(row[key] || "").includes(term))
      && (!terms.length || terms.every(term => searchable(row).includes(term))));
    const byYear = (a,b,direction) => {
      const yearA = /^\d{4}$/.test(a.year) ? +a.year : null;
      const yearB = /^\d{4}$/.test(b.year) ? +b.year : null;
      if (yearA == null || yearB == null) return Number(yearA == null) - Number(yearB == null);
      return direction * (yearA - yearB);
    };
    const byTitle = (a,b) => compare(a.title,b.title) || compare(a.id,b.id);
    const sorts = {nev:(a,b) => compare(a.label,b.label) || compare(a.id,b.id),
      kozlesszam:(a,b) => summary.get(b.id).count - summary.get(a.id).count || compare(a.label,b.label),
      ev:(a,b) => byYear(a,b,1) || compare(a.journal,b.journal) || compare(a.issue,b.issue) || byTitle(a,b),
      "ev-le":(a,b) => byYear(a,b,-1) || compare(a.journal,b.journal) || compare(a.issue,b.issue) || byTitle(a,b),
      cim:byTitle, kozlo:(a,b) => compare(a.credit,b.credit) || byTitle(a,b)};
    if (Object.hasOwn(sorts,state.order)) list.sort(sorts[state.order]);
    const pages = Math.ceil(list.length / state.size);
    pageCount = pages;
    page = Math.min(page, Math.max(0, pages - 1));
    by("total").textContent = count(list.length) + " találat";
    const visible = list.slice(page * state.size, (page + 1) * state.size);
    records.replaceChildren(...(indexView && !profile && visible.length ? [drawIndex(visible)] : visible.map(draw)));
    if (!list.length) records.append(el("p", "Nincs a keresésnek megfelelő találat."));
    by("pagination").hidden = pages <= 1;
    by("page-number").textContent = (page + 1) + " / " + pages;
    by("page-jump").max = pages;
    by("page-jump").value = page + 1;
    by("prev").disabled = page === 0;
    by("next").disabled = page + 1 >= pages;
  }
  function update(patch, mode) {
    Object.assign(state, patch);
    const url = new URL(location.href);
    const query = url.searchParams;
    for (const [key, value] of Object.entries({q:state.text.trim(), rekord:state.record, folyoirat:state.journal,
      allapot:state.status, ev:state.issue?.year, lapszam:state.issue?.label, lista:state.listing ? "1" : "",
      van:state.represented ? "1" : "", rendezes:state.order === defaultSort ? "" : state.order,
      meret:state.size === 25 ? "" : state.size, kapcsolat:state.connection, ...state.fields})) {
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
    typing = "";
    showState();
    paint();
  }
  function bindInput(input, changes) {
    input.addEventListener("input", () => {
      update(changes(input.value), typing === input.id ? "replaceState" : "pushState");
      typing = input.id;
    });
    input.addEventListener("blur", () => { typing = ""; });
  }
  bindInput(search, text => ({text, record:""}));
  for (const [key,id] of Object.entries(fieldInputs)) {
    bindInput(by(id), value => ({fields:{...state.fields,[key]:value}}));
  }
  journalSelect.addEventListener("change", () => {
    update({journal:journalSelect.value, issue:null}, "pushState");
    showState();
  });
  for (const [control,key,convert] of [[statusSelect,"status",String], [sort,"order",String],
    [connection,"connection",String], [by("page-size"),"size",Number]]) {
    control.addEventListener("change", () => update({[key]:convert(control.value)}, "pushState"));
  }
  clear.addEventListener("click", () => {
    update({text:"", record:"", journal:"", status:"", issue:null, listing:false, represented:false,
      connection:"", order:defaultSort, fields:Object.fromEntries(Object.keys(fieldInputs).map(key => [key,""]))}, "pushState");
    showState();
    search.focus();
  });
  function goToPage(index) {
    if (!Number.isInteger(index) || index < 0 || index >= pageCount || index === page) return;
    page = index;
    const url = new URL(location.href);
    if (page > 0) url.searchParams.set("oldal", page + 1);
    else url.searchParams.delete("oldal");
    history.pushState(null, "", url);
    paint();
  }
  const jump = by("page-jump");
  const submitPage = () => { if (jump.checkValidity()) goToPage(Number(jump.value) - 1); };
  by("page-go").addEventListener("click", submitPage);
  jump.addEventListener("keydown", event => { if (event.key === "Enter") submitPage(); });
  by("prev").addEventListener("click", () => goToPage(page - 1));
  by("next").addEventListener("click", () => goToPage(page + 1));
  addEventListener("popstate", restore);
  restore();
})();
