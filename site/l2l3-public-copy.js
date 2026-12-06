"use strict";
(() => {
  const { current } = HAP;
  const data = HAP_L2L3;
  const by = id => document.getElementById(id);
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  const link = (text, href) => Object.assign(el("a", text), {href});
  const docs = new Map(current.documents.map(row => [row.id, row]));
  const rows = new Map(data.records.map(row => [row.id, row]));
  const mode = {
    "személyjelölt":"szemely", "névalak":"szemely", "recepció":"szemely",
    "szerepállítás":"szemely", "intézmény":"intezmeny", "helyszín":"intezmeny",
    "megnevezett program":"intezmeny", "esemény":"esemeny", "állítás":"kapcsolat",
    "forrásérték":"kapcsolat", "értékelés":"kapcsolat",
    "műhivatkozás":"mu", "fizikai megvalósulás":"kapcsolat", "periodikum":"periodikum"
  };
  const kinds = {"személyjelölt":"Személy", "névalak":"Név a forrásban", "recepció":"A róla szóló közlés",
    "szerepállítás":"Közreműködés", "intézmény":"Intézmény", "helyszín":"Helyszín",
    "megnevezett program":"Program", "esemény":"Esemény", "állítás":"Kapcsolat",
    "forrásérték":"Forrásadat", "értékelés":"Kutatói értékelés", "műhivatkozás":"Mű",
    "fizikai megvalósulás":"A mű fizikai megvalósulása", "periodikum":"Periodikum"};
  const natures = {"forrásban dokumentált adat":"Forrásból rögzítve",
    "kutatói következtetés":"Kutatói következtetés","kutatói értékelés":"Kutatói értékelés"};
  const displayState = "Előzetes adat. A forráshelyet ellenőriztük, a független ellenőrzés még hátravan.";
  const params = new URLSearchParams(location.search);
  const rowMode = row => row.kind === "forrásérték" && rows.get(row.subject)?.kind === "esemény" ? "esemeny" : mode[row.kind];
  const route = id => {
    if (docs.has(id)) return "adattar.html?" + new URLSearchParams({nezet:"kozles",rekord:id});
    return "adattar.html?" + new URLSearchParams({nezet:rowMode(rows.get(id)),l2l3:id}) + "#l2l3";
  };
  function title(row) {
    return row.label || row.predicate || row.role || row.field ||
      (row.kind === "értékelés" ? "Kutatói értékelés" : String(row.value ?? row.kind));
  }
  function ref(id) {
    return link(docs.get(id)?.title || title(rows.get(id)), route(id));
  }
  function line(node, label, value) {
    const p = el("p");
    p.append(el("strong", label + " "), value instanceof Node ? value : String(value));
    node.append(p);
  }
  function show(row) {
    const node = el("article", undefined, "record");
    node.id = row.id;
    node.append(el("h3", title(row)),
                el("p", [kinds[row.kind],natures[row.assertion_nature]].filter((value,i,all) => value && all.indexOf(value)===i).join(" · "), "meta"));
    if (row.alternate_label) line(node, "Névváltozat", row.alternate_label);
    for (const [field,label] of [["subject","Amiről a forrás szól"],["object","Amivel kapcsolatba hozza"],["target","Akiről vagy amiről a közlés szól"],
      ["person_candidate","A forrásban megnevezett személy"],["name_id","A forrásban szereplő név"],["place","Helyszín"],["document_id","Közlés"]]) {
      if (row[field]) line(node, label, ref(row[field]));
    }
    if (row.event_kind) line(node, "Eseménytípus", row.event_kind);
    if (row.start) line(node, "A kezdés dátuma a forrás szerint", row.start + " · pontosság: " + row.precision);
    if (row.publication_year) line(node, "A forrás megjelenési éve", row.publication_year);
    if (row.value !== undefined) line(node, row.kind === "névalak" ? "A forrásban szereplő név" : "A forrás adata", row.value);
    if (row.assessment) {
      line(node, "Értékelés", row.assessment);
      line(node, "A kutatás jelenlegi álláspontja", row.preferred_value ?? "A források alapján egyelőre nem tudunk választani.");
      line(node, "Indok", row.reason);
    }
    const p = el("p", undefined, "meta");
    row.evidence.forEach((key,i) => {
      const item = data.evidence[key];
      if (i) p.append(" · ");
      p.append(link(item.citation || item.kind + " · " + item.locator, item.url));
      if (item.citation) {
        p.append(" · " + item.locator, " · Az oldal utolsó frissítése " + item.last_updated,
                 " · Megtekintve " + item.accessed_at.slice(0, 10), " · ",
                 link("Licence Ouverte", item.license_url), " · ", link("Hivatkozási előírás", item.terms_url));
      }
    });
    node.append(p, el("p", displayState, "meta"));
    return node;
  }
  function showCase(item) {
    const node = el("section", undefined, "panel");
    node.id = "l2l3-" + item.id;
    node.append(el("h2", item.title), el("p", displayState, "meta"));
    const index = el("ul");
    for (const id of item.records) {
      const li = el("li");
      li.append(ref(id));
      index.append(li);
    }
    node.append(index);
    const claims = data.records.filter(row => row.group === item.group && row.kind === "forrásérték");
    const assessment = data.records.find(row => row.group === item.group && row.kind === "értékelés");
    if (claims.length) {
      node.append(el("h3", "Mit mondanak a források?"));
      claims.forEach(row => node.append(show(row)));
      if (assessment) node.append(show(assessment));
    } else {
      node.append(el("p", "Az eltérő záródátumok forrásadatai és kutatói értékelése ebben a csomagban még nem hozzáférhetők.", "meta"));
    }
    return node;
  }
  if (document.body.dataset.page === "eredmeny") {
    const index = document.querySelector(".result-index ul");
    for (const item of data.cases) {
      const li = el("li");
      li.append(link(item.title, "#l2l3-" + item.id));
      index.append(li);
      by("research-results").append(showCase(item));
    }
  }
  if (document.body.dataset.page === "modszer") {
    const node = el("section", undefined, "panel");
    node.append(el("h2", "Kísérleti adatkiadás · személyek, művek és kapcsolatok"), el("p", displayState),
                link(data.version + " · JSON", "data/" + data.version + ".json"),
                el("p", "Alapjául szolgáló repertóriumkiadás: " + data.l1_version, "meta"));
    const archived = el("p", undefined, "meta");
    archived.append(link("Az előző kísérleti adatkiadás (v0.1, JSON)", "data/hap-l2l3-v0.1.json"));
    node.append(archived);
    by("releases").after(node);
  }
  if (document.body.dataset.page === "adattar") {
    const view = params.get("nezet") || "kozles";
    const requested = params.get("l2l3");
    const picked = rows.get(requested);
    const periods = new Map(current.titles.map(row => [row.id, row.title]));
    const connect = row => row.kind === "állítás";
    const linked = (row, id) => [row.subject,row.object,row.target,row.person_candidate,row.place].includes(id);
    const recordsFor = id => data.records.filter(row => row.id !== id && linked(row,id));
    const nameOf = id => docs.get(id)?.title || rows.get(id)?.label || id;
    const types = {
      szemely:["Személyekhez kapcsolt források", ["személyjelölt"]],
      intezmeny:["Intézmények, helyszínek és programok", ["intézmény","helyszín","megnevezett program"]],
      esemeny:["A forrásokban szereplő események", ["esemény"]],
      mu:["Műalkotások a forrásokban", ["műhivatkozás"]],
      kapcsolat:["Forrásokban dokumentált kapcsolatok", ["állítás"]]
    };
    const archive = by("archive-view");
    const node = el("section", undefined, "panel");
    node.id = "l2l3";
    const brief = el("p", displayState, "meta");

    function bibliography(title, publications, empty) {
      const section = el("section", undefined, "ux-summary");
      section.append(el("h3",title));
      const grouped = Map.groupBy(publications, row => row.document_id);
      if (!grouped.size) {
        if (empty) section.append(el("p",empty,"meta"));
        return section;
      }
      const list = el("ul");
      const entries = [...grouped].sort(([a],[b]) => Number(docs.get(a)?.year || 9999) - Number(docs.get(b)?.year || 9999));
      for (const [id, claims] of entries) {
        const li = el("li");
        const doc = docs.get(id);
        if (doc) {
          if (doc.credit) li.append(doc.credit + " · ");
          li.append(ref(id), " · ", el("cite", periods.get(doc.journal)),
            " ", [doc.year,doc.issue].filter(Boolean).join(" · "));
        } else {
          li.append("A bibliográfiai tétel ebben a kiadásban nem érhető el.");
        }
        const evidence = el("details");
        evidence.append(el("summary","Szerep, besorolás és források"));
        for (const claim of claims) evidence.append(show(claim));
        li.append(evidence);
        list.append(li);
      }
      section.append(list);
      return section;
    }

    function sourceNames(matches) {
      const names = matches.filter(row => row.kind === "névalak");
      const section = el("section", undefined, "ux-summary");
      section.append(el("h3","A forrásokban szereplő nevek"));
      if (!names.length) section.append(el("p","Ehhez az adatlaphoz nincs külön rögzített névalak.","meta"));
      const list = el("ul");
      for (const [value, occurrences] of Map.groupBy(names, row => row.value)) {
        const entry = el("li",value);
        const details = el("details");
        details.append(el("summary","Előfordulások és források (" + occurrences.length + ")"));
        for (const row of occurrences) details.append(show(row));
        entry.append(details);
        list.append(entry);
      }
      section.append(list);
      return section;
    }

    function linksSection(title, items, render) {
      const section = el("section", undefined, "ux-summary");
      section.append(el("h3",title));
      const list = el("ul");
      for (const item of items) {
        const li = el("li");
        li.append(render(item));
        list.append(li);
      }
      section.append(list);
      return section;
    }

    function profile(row) {
      const matches = recordsFor(row.id);
      if (row.kind === "személyjelölt") {
        
        const roles = matches.filter(item => item.kind === "szerepállítás" && item.person_candidate === row.id);
        const authored = roles.filter(item => item.role === "szerző");
        const other = roles.filter(item => item.role !== "szerző");
        const personReception = matches.filter(item => item.kind === "recepció" && item.target === row.id);
        const works = [...new Set(matches.filter(item => connect(item) && item.predicate === "alkotójaként nevezi meg"
          && item.object === row.id && rows.get(item.subject)?.kind === "műhivatkozás").map(item => item.subject))];
        node.append(sourceNames(matches),
          bibliography(authored.length ? "Saját közlések (" + new Set(authored.map(item=>item.document_id)).size + ")" : "Saját közlések",authored,"Ehhez a személyhez egyelőre nincs szerzőként kapcsolt közlés."));
        if (other.length) {
          node.append(linksSection("Egyéb közreműködések szerep szerint", [...Map.groupBy(other, item=>item.role)],
            ([label, items]) => el("span",label + " · " + new Set(items.map(item=>item.document_id)).size + " közlés")));
          node.append(bibliography("Az egyéb közreműködések közlései",other));
        }
        const periodicalRoles = matches.filter(item => connect(item) && item.subject === row.id && item.role);
        if (periodicalRoles.length) {
          const section = el("section",undefined,"ux-summary");
          section.append(el("h3","Periodikumokhoz kötött szerepek"));
          for (const [role, claims] of Map.groupBy(periodicalRoles, item=>item.role)) {
            const details = el("details");
            details.append(el("summary",role+" · "+new Set(claims.map(item=>item.object)).size+" periodikum"));
            for (const claim of claims) details.append(show(claim));
            section.append(details);
          }
          node.append(section);
        }
        node.append(bibliography("A személyről szóló közlések",personReception,"Ehhez a személyhez egyelőre nincs ilyen külön rögzített közlés."));
        for (const work of works) {
          node.append(linksSection("Kapcsolódó mű", [work], ref));
          node.append(bibliography("A műről szóló közlések",recordsFor(work).filter(item=>item.kind==="recepció" && item.target===work)));
        }
      } else {
        const bibliographic = matches.filter(item => item.kind === "recepció" && item.target === row.id);
        if (bibliographic.length) node.append(bibliography("A műről vagy eseményről szóló közlések",bibliographic));
        const values = matches.filter(item => item.kind === "forrásérték");
        const evaluations = matches.filter(item => item.kind === "értékelés");
        if (values.length) {
          node.append(el("h3","A források adatai"));
          for (const item of values) node.append(show(item));
        }
        if (evaluations.length) {
          node.append(el("h3","Kutatói értékelés"));
          for (const item of evaluations) node.append(show(item));
        }
      }
      const connections = matches.filter(item => connect(item) && !(row.kind === "személyjelölt" && item.subject === row.id && item.role));
      if (connections.length) {
        const detail = el("details",undefined,"ux-summary");
        detail.append(el("summary","Kapcsolódó művek, intézmények, események és források (" + connections.length + ")"));
        for (const claim of connections) detail.append(show(claim));
        node.append(detail);
      }
      const origins = el("details",undefined,"ux-summary");
      origins.append(el("summary","Az adatlap alapjául szolgáló források és az ellenőrzés állapota"),show(row));
      node.append(origins);
    }

    if (requested) {
      const mainPanel = by("records").closest("section");
      mainPanel.hidden = true;
      if (!picked) {
        node.append(el("h2","Az adatlap ebben a kiadásban nem érhető el."),link("Vissza az adattárhoz","adattar.html?nezet="+view));
      } else {
        const actual = rowMode(picked);
        node.append(link("Vissza a listához","adattar.html?nezet="+actual+(params.get("q") ? "&q="+encodeURIComponent(params.get("q")) : "")),
                    el("h2",title(picked)),picked.kind === "személyjelölt"
                      ? el("p","A forráshelyet ellenőriztük. A személyazonosság független ellenőrzése még hátravan.","meta")
                      : brief);
        profile(picked);
      }
    } else if (params.get("adatlap")) {
      return;
    } else if (view === "kozles" && params.get("rekord")) {
      const entries = data.records.filter(row => row.document_id === params.get("rekord") && row.kind !== "névalak");
      if (!entries.length) return;
      const more = el("details");
      more.append(el("summary","A közléshez kapcsolt forrásolt adatok"), brief);
      for (const row of entries) more.append(show(row));
      node.append(more);
    } else if (types[view]) {
      if (view === "mu") by("records").closest("section").hidden = true;
      const [heading, allowed] = types[view];
      node.append(el("h2",heading),brief);
      const query = params.get("q") || "";
      const form = el("form");
      const search = Object.assign(el("input"),{type:"search",value:query,placeholder:"Név vagy cím"});
      search.setAttribute("aria-label","Keresés a forrásolt adatlapok között");
      form.append(search);
      const table = el("table",undefined,"ux-person-list");
      const body = table.createTBody();
      const indexed = data.records.filter(row => allowed.includes(row.kind));
      const normalize = value => String(value).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
      function paint() {
        body.replaceChildren();
        const needle = normalize(search.value.trim());
        const hits = indexed.map(row => {
          const label = row.kind === "állítás" ? [nameOf(row.subject),row.predicate,nameOf(row.object)].join(" · ") : title(row);
          const matches = recordsFor(row.id);
          const spellings = matches.filter(item=>item.kind==="névalak").map(item=>item.value).join(" ");
          return {row,label,matches,spellings};
        }).filter(item => normalize(item.label + " " + item.spellings).includes(needle))
          .sort((a,b) => a.label.localeCompare(b.label,"hu"));
        for (const {row,label,matches} of hits) {
          const tr = body.insertRow();
          const href = route(row.id);
          const suffix = search.value ? href.replace("#l2l3","&q="+encodeURIComponent(search.value)+"#l2l3") : href;
          tr.insertCell().append(link(label,suffix));
          const works = new Set(matches.filter(item=>item.document_id && ["szerepállítás","recepció"].includes(item.kind))
            .map(item=>item.document_id));
          tr.insertCell().textContent = view === "szemely" ? (works.size ? works.size + " közvetlenül kapcsolt közlés" : "Személyazonosság ellenőrzésre vár")
            : view === "intezmeny" ? kinds[row.kind] : "";
        }
        status.textContent = hits.length ? hits.length + " találat" : "Ehhez a kereséshez nincs találat.";
      }
      form.addEventListener("submit",event=>event.preventDefault());
      search.addEventListener("input",paint);
      const status = el("p",undefined,"meta");
      status.setAttribute("role","status");
      node.append(form,status,table);
      paint();
    } else return;
    archive.querySelector(".dataset-menu").after(node);
    if (location.hash === "#l2l3") node.scrollIntoView();
  }
})();
