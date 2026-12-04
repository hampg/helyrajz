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
    "műhivatkozás":"kapcsolat", "fizikai megvalósulás":"kapcsolat", "periodikum":"periodikum"
  };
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
                el("p", row.kind + " · " + row.assertion_nature, "meta"),
                el("p", row.status, "meta"));
    if (row.alternate_label) line(node, "Névváltozat", row.alternate_label);
    for (const [field,label] of [["subject","Alany"],["object","Tárgy"],["target","Recepció tárgya"],
      ["person_candidate","Személyjelölt"],["name_id","Forrásnévalak"],["place","Helyszín"],["document_id","Közlés"]]) {
      if (row[field]) line(node, label, ref(row[field]));
    }
    if (row.event_kind) line(node, "Eseménytípus", row.event_kind);
    if (row.start) line(node, "Forrásolt kezdés", row.start + " · pontosság: " + row.precision);
    if (row.publication_year) line(node, "Közlés éve", row.publication_year);
    if (row.value !== undefined) line(node, row.kind === "névalak" ? "Forrásnévalak" : "Forrásban közölt érték", row.value);
    if (row.assessment) {
      line(node, "Értékelés", row.assessment);
      line(node, "Preferált érték", row.preferred_value ?? "Nyitott");
      line(node, "Indok", row.reason);
    }
    const p = el("p", undefined, "meta");
    row.evidence.forEach((key,i) => {
      const item = data.evidence[key];
      if (i) p.append(" · ");
      p.append(link(item.citation || item.kind + " · " + item.locator, item.url));
      if (item.citation) {
        p.append(" · " + item.locator, " · Az oldal utolsó frissítése " + item.last_updated,
                 " · Hozzáférés " + item.accessed_at.slice(0, 10), " · ",
                 link("Licence Ouverte", item.license_url), " · ", link("Hivatkozási előírás", item.terms_url));
      }
    });
    node.append(p);
    return node;
  }
  function showCase(item) {
    const node = el("section", undefined, "panel");
    node.id = "l2l3-" + item.id;
    node.append(el("h2", item.title), el("p", data.status, "meta"));
    const index = el("ul");
    for (const id of item.records) {
      const li = el("li");
      li.append(ref(id), " · " + rows.get(id).kind);
      index.append(li);
    }
    node.append(index);
    const claims = data.records.filter(row => row.group === item.group && row.kind === "forrásérték");
    const assessment = data.records.find(row => row.group === item.group && row.kind === "értékelés");
    if (claims.length) {
      node.append(el("h3", "Eltérő forrásértékek"));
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
      by("lelohelyek").before(showCase(item));
    }
  }
  if (document.body.dataset.page === "modszer") {
    const node = el("section", undefined, "panel");
    node.append(el("h2", "Kísérleti L2/L3 adatkiadás"), el("p", data.status),
                link(data.version + " · JSON", "data/" + data.version + ".json"),
                el("p", "Alapjául szolgáló repertóriumkiadás: " + data.l1_version, "meta"));
    const archived = el("p", undefined, "meta");
    archived.append(link("Korábbi L2/L3 kiadás · v0.1 JSON", "data/hap-l2l3-v0.1.json"));
    node.append(archived);
    by("releases").after(node);
  }
  if (document.body.dataset.page === "adattar") {
    const view = params.get("nezet") || "kozles";
    const record = params.get("rekord");
    const picked = rows.get(params.get("l2l3"));
    let matches = picked && rowMode(picked) === view ? [picked] : view === "kozles" ?
      data.records.filter(row => record && (row.document_id === record || row.subject === record)) :
      data.records.filter(row => rowMode(row) === view);
    if (params.get("adatlap") && !picked) matches = [];
    if (!matches.length) return;
    if (picked) {
      const related = data.records.filter(row => row !== picked &&
        ["person_candidate","subject","object","target","place","name_id"].some(key => row[key] === picked.id));
      matches.push(...related);
    }
    const node = el("section", undefined, "panel");
    node.id = "l2l3";
    node.append(el("h2", picked ? "Kísérleti L2/L3 adatlap" : "Kísérleti L2/L3 rekordok"),
                el("p", data.status, "meta"));
    if (picked || record) matches.forEach(row => node.append(show(row)));
    else {
      const list = el("ul");
      for (const row of matches) {
        const li = el("li");
        li.append(ref(row.id), " · " + row.kind);
        list.append(li);
      }
      node.append(list);
    }
    by("archive-view").firstElementChild.after(node);
    if (location.hash === "#l2l3") node.scrollIntoView();
  }
})();
