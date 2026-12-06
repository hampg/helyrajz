"use strict";
(() => {
  const { current, progress } = HAP;
  const by = id => document.getElementById(id);
  const number = new Intl.NumberFormat("hu-HU");
  const count = value => value == null ? "—" : number.format(value);
  const date = by("census-date");
  date.dateTime = HAP_PROGRAM.updated;
  date.textContent = new Intl.DateTimeFormat("hu-HU", {dateStyle:"long", timeZone:"UTC"})
    .format(new Date(HAP_PROGRAM.updated + "T00:00:00Z"));

  const documentsByTitle = new Map(current.titles.map(title => [title.id, []]));
  for (const doc of current.documents) documentsByTitle.get(doc.journal).push(doc);
  const represented = records => new Set(records.filter(doc => doc.year && doc.issue).map(doc => doc.journal + "/" + doc.year + "/" + doc.issue)).size;
  const byTitle = new Map(HAP_PROGRAM.census.map(row => [row.id, row]));
  const estimateText = values => values ? values.map(count).join(" / ") : "—";

  for (const [label, value] of [
    ["Periodikum a címleltárban", current.titles.length],
    ["Forráshivatkozással ellátott leltársor", current.issues.length],
    ["Lapszám rögzített közléssel", represented(current.documents)],
    ["Nyilvános bibliográfiai tétel", current.documents.length],
    ["Ellenőrzött digitális lapszámhivatkozás", HAP_PROGRAM.digital],
    ["Teljesen ellenőrzött nyomtatott lapszám", HAP_PROGRAM.verified]
  ]) {
    const group = document.createElement("div");
    const term = document.createElement("dt");
    const datum = document.createElement("dd");
    term.textContent = label;
    datum.textContent = count(value);
    group.append(term, datum);
    by("program-stats").append(group);
  }

  by("program-estimate").textContent =
    "A jelenleg becsülhető 1945 utáni anyag közlésszáma: " +
    estimateText(HAP_PROGRAM.postwar) +
    " (alsó, közép- és felső forgatókönyv). A kiadványok teljes közlésszáma egyelőre nem ismert.";

  for (const title of current.titles) {
    const row = byTitle.get(title.id);
    const records = documentsByTitle.get(title.id);
    const tr = document.createElement("tr");
    const heading = document.createElement("th");
    const link = document.createElement("a");
    heading.scope = "row";
    link.textContent = title.title;
    link.href = "periodikumok.html?folyoirat=" + encodeURIComponent(title.id);
    heading.append(link);
    tr.append(heading);
    for (const cell of [count(row?.digital), count(represented(records)), (row?.verified === 0 ? "Még nincs igazolva" : count(row?.verified)),
      count(records.length), estimateText(row?.estimate)]) {
      const td = document.createElement("td");
      td.textContent = cell;
      tr.append(td);
    }
    by("program-titles").append(tr);
  }

  const entities = kind => current.entities.filter(item => item.kind === kind).length;
  const codes = ["L1", "L2-P", "L2-I", "L3-R", "L3-E", "L3-G", "QA", "SOURCE"];
  const aggregateLabels = {
    "L2-P":"helyi név- és személyazonosítási adat összesen",
    "L2-I":"helyi intézmény- vagy helyszínjelölt",
    "L3-R":"helyben rögzített adat a művek fogadtatásáról", "L3-E":"helyi eseményjelölt",
    "L3-G":"helyi forrásolt állítás", SOURCE:"helyi egyezési adat a repertóriumok között"
  };
  const panels = [
    ["Bibliográfia és periodikumleltár", count(current.documents.length) + " közlés.", "Következő mérföldkő 2000–4000 további előzetes közlés és a lapszámok összevetése a forrással."],
    ["Személyi és szakírói adattár", count(current.credits.length) + " közlői névalak, " + count(entities("személy")) + " nyilvános személyjelölt.", "Következő mérföldkő forrással igazolt közlés–szerep kapcsolatok."],
    ["Intézményi adattár", count(entities("intézmény")) + " intézményjelölt.", "Következő mérföldkő 20–35 forrásolt intézményjelölt, elkülönített helyszínekkel."],
    ["Alkotói recepcióbibliográfia", "A jelenlegi személynézet forrásolt, előzetes kapcsolatokat mutat.", "Következő mérföldkő 10–20 alkotó forrásolt recepciós mintája."],
    ["Eseménykronológia", count(entities("kiállítás")) + " kiállításjelölt.", "Következő mérföldkő 30–50 eseményjelölt, külön történeti és közlési idővel."],
    ["Kapcsolati háló", count(current.relations.length) + " forrásolt állítás a nyilvános adattárban.", "Következő mérföldkő 50–90 ellenőrzésre előterjesztett, forráshelyhez kötött állítás."],
    ["Tudományos minőségellenőrzés", count(current.quality.statuses["Ellenőrzésre vár"] || 0) +
      " ellenőrzésre jelzett bibliográfiai tétel.", "Következő feladat az első lapszámminta ellenőrzése két független közreműködővel."],
    ["Forrásfeltárás és repertóriumok", count(HAP_PROGRAM.digital) +
      " digitális lapszámhivatkozás a forrásauditban.", "Következő feladat két történeti kontrollévfolyam és az Aktuális Levél mellékleteinek hozzáférési egyeztetése."]
  ];
  for (const [i, [title, observed, milestone]] of panels.entries()) {
    const code = codes[i];
    const state = progress?.[code];
    const article = document.createElement("article");
    article.className = "record";
    const h = document.createElement("h3");
    h.textContent = title;
    const p = document.createElement("p");
    p.className = "meta";
    p.textContent = observed;
    const detail = document.createElement("p");
    detail.textContent = milestone;
    const updated = document.createElement("p");
    updated.className = "meta";
    updated.textContent = state ? "Utolsó adatváltozás · " + state.last_change : "A legutóbbi adatváltozás ideje nincs rögzítve.";
    if (state?.local_count != null && aggregateLabels[code]) {
      updated.append(" · " + count(state.local_count) + " " + aggregateLabels[code] + " · előzetes");
    }
    article.append(h,p,updated,detail);
    by("program-streams").append(article);
  }
})();
