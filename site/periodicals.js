"use strict";
(() => {
  const view = document.getElementById("periodical-chronology");
  if (!view) return;
  const {titles, policies, research} = HAP_TIMELINE;
  const by = id => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const link = (text, href) => Object.assign(el("a", text), {href});
  const params = new URLSearchParams(location.search);
  const route = values => "periodikumok.html?" + new URLSearchParams(values);
  const detail = titles.find(title => title.id === params.get("folyoirat") || title.aliases?.includes(params.get("folyoirat")));
  const catalog = link("Kereshető periodikumlista", "adattar.html?nezet=periodikum");
  const heading = el("h1", "Periodikumok időrendben");
  const navigation = el("nav", "", "chronology-links");
  navigation.setAttribute("aria-label", "Periodikumok nézetei");
  navigation.append(catalog);
  view.append(navigation,heading);

  function sourceList(sources) {
    const list = el("ul", "", "chronology-sources");
    for (const source of sources) {
      const row = el("li");
      const policy = policies[source.policy];
      row.append(link(policy ? source.kind + " · " + policy.provider : source.kind, source.url));
      if (policy) {
        row.append(el("small", [
          policy.license || "Általános nyílt licenc nincs rögzítve",
          "Gépi adatbányászat: " + policy.research,
          "Automatikus teljes letöltés: " + policy.automation,
          "Nyilvános adatközlés: " + policy.public,
          "Forrásfeltételek ellenőrizve: " + policy.checked,
        ].join(" · ")));
        if (policy.terms?.startsWith("https://")) row.append(link("Felhasználási feltételek", policy.terms));
      } else {
        row.append(el("small","Ehhez az útvonalhoz nincs ellenőrzött forrásjogi besorolás. A felhasználási feltétel nyitott."));
      }
      list.append(row);
    }
    return list;
  }

  function detailView(title) {
    navigation.prepend(link("Periodikumok időrendben", "periodikumok.html"));
    heading.textContent = title.title;
    document.title = title.title + (research ? " · kutatói felület" : " · nyilvános felület") + " · Kőjárat";
    view.append(el("p", title.run));
    const access = title.researchAccess;
    const years = [...new Set([
      ...title.issues.map(issue => issue.year),
      ...(access ? [...access.adtYears, ...Object.keys(access.linksByYear).map(Number),
        ...Object.keys(access.metadataByYear).map(Number),
        ...title.periods.flatMap(([a,b,kind]) => kind === "period"
          ? Array.from({length:b-a+1},(_,i) => a+i) : [])] : []),
    ])].sort((a,b) => b-a);
    if (access) {
      const field = el("section", "", "chronology-access");
      field.append(el("h2","Az Arcanum állományjelzése"));
      field.append(el("p", access.adtYears.length
        ? "A terjesztői jegyzék időhatára: " + yearRanges(access.adtYears).map(([a,b]) => a === b ? a : a + "–" + b).join(", ") +
          ". Az időhatár alapján az egyes lapszámok hozzáférése nyitott."
        : "A vizsgált terjesztői jegyzékben egyelőre nincs azonosított állomány ehhez a címhez."));
      if (access.adtYears.length) {
        const missing = access.adtYears.length - access.alternativeFound.length;
        field.append(el("p", "Az Arcanum évhatárain belül " + access.alternativeFound.length + " évhez rögzítettünk másik lapszám- vagy PDF-hivatkozást. " +
          missing + " évhez még nincs ilyen hivatkozás a leltárban.", "meta"));
      }
      if (access.adtSources.length) field.append(sourceList(access.adtSources));
      if (access.notes.length) {
        const notes = el("details");
        notes.append(el("summary","Források és nyitott kérdések"));
        for (const note of access.notes) {
          const p = el("p",note.text);
          if (note.link) p.append(" ",link(note.link.kind,note.link.url));
          notes.append(p);
        }
        field.append(notes);
      }
      if (title.relevance) {
        const p = el("p","A cím felvételét alátámasztó példa: ","meta");
        p.append(link(title.relevance.kind,title.relevance.url));
        field.append(p);
      }
      view.append(field);
    }
    if (title.routes.length) {
      const routes = el("details");
      routes.append(el("summary","A periodikum általános lelőhelyei és feltételei"), sourceList(title.routes));
      view.append(routes);
    }
    if (!years.length) {
      view.append(el("p","A részletes leltárhoz egyelőre nincs évfolyam- vagy lapszámadat."));
      return;
    }
    const label = el("label","Évfolyam ");
    const select = el("select");
    select.setAttribute("aria-label","Évfolyam");
    view.append(label);
    label.append(select);
    for (const y of years) select.add(new Option(String(y),String(y)));
    const chosen = Number(params.get("ev"));
    select.value = String(years.includes(chosen) ? chosen : years[0]);
    select.addEventListener("change", () => location.assign(route({folyoirat:title.id, ev:select.value})));

    const selected = Number(select.value);
    const selectedIssues = title.issues.filter(issue => issue.year === selected);
    if (access) {
      const summary = el("section", "", "chronology-access");
      summary.append(el("h2", selected + " · hozzáférés"));
      const disputed = access.adtDisputed.includes(selected);
      summary.append(el("p", disputed ? "Arcanum: a terjesztő és a kiadó állományhatára eltér."
        : access.adtYears.includes(selected) ? "Arcanum: az év a terjesztői időhatáron belül van. A tételes lefedettség nyitott."
        : "Arcanum: ehhez az évhez nincs rögzített pozitív állományjelzés."));
      const files = access.linksByYear[selected] || [];
      const metadata = access.metadataByYear[selected] || [];
      if (files.length) {
        const list = el("details");
        list.append(el("summary", "Egyéb digitális fájlcélok lapszámjel nélkül (" + files.length + ")"), sourceList(files));
        summary.append(list);
      }
      if (metadata.length) {
        const list = el("details");
        list.append(el("summary", "További évfolyamrekordok, indexek és közlési források"), sourceList(metadata));
        summary.append(list);
      }
      if (!files.length && !selectedIssues.some(issue => issue.digital.length)) {
        summary.append(el("p","A leltárban ehhez az évhez egyelőre nincs más lelőhelyről lapszám- vagy PDF-hivatkozás.","meta"));
      }
      if (!selectedIssues.length) summary.append(el("p","A Kőjáratban ehhez az évhez egyelőre nincs tételes lapszám- vagy közlésrekord.","meta"));
      view.append(summary);
    }
    for (const row of selectedIssues) {
      const box = el("article", "", "chronology-issue");
      const titleText = row.issue ? row.year + " · " + row.issue + ". lapszám" :
        row.digital.includes("Évfolyamrekord") ? row.year + " · évfolyamrekord" : row.year + " · lapszámjel nélkül";
      box.append(el("h2", titleText));
      box.append(el("p", row.digital.length ? "Digitális forrásjelzés: " + row.digital.join(", ") :
                row.toc ? "Az online tartalomjegyzék elérhető. A teljes digitális lapszám hozzáférése nyitott." :
                "A digitális lapszámhoz nincs tételes forrásjelzés.", "meta"));
      const n = row.published + row.local.length;
      const progress = row.toc ? "Az online tartalomjegyzék feldolgozása dokumentált. A nyomtatott lapszám teljessége nyitott." :
        n ? "A bibliográfia " + n + " tételt tartalmaz. A teljes lapszám feldolgozása nincs igazolva." :
        "A bibliográfiában ehhez az egységhez még nincs rögzített közlés.";
      box.append(el("p", progress));
      if (row.published) {
        const query = new URLSearchParams({nezet:"kozles", folyoirat:title.id, ev:row.year, lapszam:row.public_issue});
        box.append(link("Bibliográfia (" + row.published + " tétel)", "adattar.html?" + query));
      }
      if (row.local.length) {
        const local = el("details");
        local.append(el("summary","További helyi bibliográfiai tételek (" + row.local.length + ")"));
        const list = el("ul");
        for (const item of row.local) {
          const citation = el("li");
          citation.append(link([item.credit,item.title].filter(Boolean).join(" · "),item.link.url),el("small",item.locator));
          list.append(citation);
        }
        local.append(list);
        box.append(local);
      }
      if (row.links.length) box.append(sourceList(row.links));
      else box.append(el("p","A feldolgozáshoz használt lapszámforrás útvonala nincs külön rögzítve.","meta"));
      view.append(box);
    }
  }

  if (detail) {
    detailView(detail);
    return;
  }
  if (params.has("folyoirat")) view.append(el("p","A megadott periodikum nem szerepel ebben a leltárban."));
  function yearRanges(years) {
    const ranges = [];
    for (const year of years) {
      const prev = ranges.at(-1);
      if (prev && prev[1] + 1 === year) prev[1] = year;
      else ranges.push([year,year]);
    }
    return ranges;
  }
  const years = titles.flatMap(title => [...title.periods.flatMap(p => p.slice(0,2)),
    ...title.issues.map(issue => issue.year), ...(title.researchAccess?.adtYears || []),
    ...Object.keys(title.researchAccess?.linksByYear || {}).map(Number),
    ...Object.keys(title.researchAccess?.metadataByYear || {}).map(Number)]);
  const start = Math.floor(Math.min(...years) / 10) * 10;
  const end = Math.max(...years);
  const width = end - start + 1;
  const legend = el("div", "", "chronology-legend");
  for (const [label, cls] of [
    ["Dokumentált megjelenési szakasz","period"],["Kezdőpont vagy bizonytalan határ","boundary"],
    ["Egyedileg adatolt kiadási év","occurrence"],["Dokumentált szünet","gap"],["Digitális lapszám vagy évfolyam jelzése","digital"],
    ["Rögzített közlések","partial"],["Teljes online tartalomjegyzék","toc"],
    ["Igazoltan teljes nyomtatott lapszám","full"],
    ...(research ? [["Arcanum · terjesztői állományhatár","adt"],
      ["Arcanum · eltérő évhatár","adt-disputed"],["Index, éves rekord vagy közlési forrás","index-evidence"]] : []),
  ]) {
    const item = el("span",label);
    item.prepend(el("i","",cls));
    legend.append(item);
  }
  const filters = el("div", "", "chronology-filters");
  const search = Object.assign(el("input"),{type:"search",value:params.get("q") || ""});
  const sort = el("select");
  const searchLabel = el("label","Keresés cím szerint");
  const sortLabel = el("label","Rendezés");
  searchLabel.append(search);
  sortLabel.append(sort);
  for (const [label,value] of [["Cím szerint","cim"],["Legkorábbi jelzett év","ev"]]) sort.add(new Option(label,value));
  sort.value = params.get("rendezes") === "ev" ? "ev" : "cim";
  filters.append(searchLabel,sortLabel);
  const scroll = el("div","","chronology-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("aria-label", "Vízszintesen görgethető közös időtengely");
  const table = el("div","","chronology-table");
  table.style.setProperty("--year-count",width);
  scroll.append(table);
  const jumps = el("div", "", "chronology-jumps");
  for (const [label,target] of [["Kezdet",start],["1945",1945],["Legutóbbi évek",end]]) {
    const button = Object.assign(el("button",label),{type:"button"});
    button.addEventListener("click", () => {
      const track = table.querySelector(".chronology-axis .chronology-track");
      scroll.scrollLeft = track.clientWidth * (target - start) / width;
    });
    jumps.append(button);
  }
  const status = el("p","","meta");
  status.setAttribute("aria-live","polite");
  const trackOrder = research
    ? "A sávok sorrendje felülről: megjelenés, Arcanum, egyéb digitális lelőhely, Kőjárat-feldolgozás. Az Arcanum-sáv a terjesztői jegyzék időhatárát mutatja. Az üres helyhez nincs rögzített adat."
    : "A sávok sorrendje felülről: megjelenés, digitális forrás, feldolgozás. Az üres helyhez nincs rögzített adat.";
  if (research) table.classList.add("research-timeline");
  view.append(el("p",trackOrder),
              legend,filters,status,jumps,scroll);

  function axis() {
    const line = el("div","","chronology-line chronology-axis");
    line.append(el("span","Periodikum","chronology-title"));
    const track = el("div","","chronology-track");
    for (let y = start; y <= end; y += 10) {
      const tick = el("span",String(y),"chronology-tick");
      tick.style.left = 100 * (y - start) / width + "%";
      track.append(tick);
    }
    line.append(track);
    return line;
  }
  function mark(track,first,last,kind,label,href) {
    const shape = href ? link("",href) : el("span");
    shape.className = "chronology-mark " + kind;
    shape.style.left = 100 * (first - start) / width + "%";
    shape.style.width = 100 * (last - first + 1) / width + "%";
    shape.title = label;
    if (href) shape.setAttribute("aria-label",label);
    track.append(shape);
  }
  function row(title) {
    const line = el("div","","chronology-line");
    const name = el("div","","chronology-title");
    name.append(link(title.title,route({folyoirat:title.id})));
    const tracks = el("div","","chronology-tracks");
    const available = new Set();
    const progress = new Map();
    for (const issue of title.issues) {
      if (issue.digital.length || (!research && issue.toc)) available.add(issue.year);
      if (issue.published || issue.local.length || issue.toc) {
        if (!progress.has(issue.year)) progress.set(issue.year,new Set());
        const levels = progress.get(issue.year);
        levels.add(issue.toc ? "toc" : "partial");
      }
    }
    const observed = new Set(title.issues
      .filter(issue => issue.digital.length || issue.published || issue.toc)
      .map(issue => issue.year));
    const publication = [...title.periods,
      ...[...observed].filter(y => !title.periods.some(([first,last]) => first <= y && y <= last))
        .map(y => [y,y,"occurrence"])];
    const access = title.researchAccess;
    for (const year of Object.keys(access?.linksByYear || {})) available.add(Number(year));
    const alternative = [...available].map(y => [y,y,"digital"]);
    const indexYears = new Set([...Object.keys(access?.metadataByYear || {}).map(Number),
      ...(research ? title.issues.filter(issue => issue.toc).map(issue => issue.year) : [])]);
    for (const year of indexYears) {
      if (!available.has(year)) alternative.push([year,year,"index-evidence"]);
    }
    const adt = access ? [
      ...yearRanges(access.adtYears.filter(y => !access.adtDisputed.includes(y))).map(([a,b]) => [a,b,"adt"]),
      ...yearRanges(access.adtDisputed).map(([a,b]) => [a,b,"adt-disputed"]),
    ] : [];
    const tracksInfo = [
      ["Megjelenés",publication],
      ...(research ? [["Arcanum",adt]] : []),
      [research ? "Egyéb digitális lelőhely" : "Digitális forrás",alternative],
      ["Feldolgozás",[...progress].flatMap(([y,levels]) => [...levels].map(level => [y,y,level]))],
    ];
    for (const [label, spans] of tracksInfo) {
      const track = el("div","","chronology-track");
      track.setAttribute("role","group");
      track.setAttribute("aria-label",label + (spans.length ? "" : " · nincs rögzített adat"));
      for (const [first,last,kind] of spans) {
        const spansLabel = label + " · " + title.title + " · " + (first === last ? first : first + "–" + last) +
          ({gap:" · szünet",uncertain:" · bizonytalan határ vagy rendszertelen megjelenés",
            toc:" · teljes online tartalomjegyzék",partial:" · rögzített közlések",
            adt:" · terjesztői állományhatár", "adt-disputed":" · eltérő állományközlés",
            "index-evidence":" · index, éves rekord vagy közlési forrás"}[kind] || "");
        mark(track,first,last,kind,spansLabel,["digital","partial","toc","adt","adt-disputed","index-evidence"].includes(kind)
          ? route({folyoirat:title.id,ev:first}) : null);
      }
      tracks.append(track);
    }
    line.append(name,tracks);
    return line;
  }
  const compare = (a,b) => a.title.localeCompare(b.title,"hu");
  const firstYear = title => title.periods.length ? Math.min(...title.periods.map(p=>p[0])) : Infinity;
  function paint() {
    const query = search.value.toLocaleLowerCase("hu").trim();
    const results = titles.filter(title => title.title.toLocaleLowerCase("hu").includes(query));
    results.sort((a,b) => sort.value === "ev" ? firstYear(a) - firstYear(b) || compare(a,b) : compare(a,b));
    table.replaceChildren(axis(),...results.map(row));
    status.textContent = results.length + " periodikum";
    const qs = new URLSearchParams();
    if (query) qs.set("q",search.value.trim());
    if (sort.value !== "cim") qs.set("rendezes",sort.value);
    if (location.protocol !== "file:") history.replaceState(null,"",qs.size ? "?" + qs : location.pathname);
  }
  search.addEventListener("input",paint);
  sort.addEventListener("change",paint);
  paint();
})();
