import { sample, paths } from "./workbench-data.js";
const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const icon = (n) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[n]}"/></svg>`;
const cases = [structuredClone(sample)];
let m = cases[0],
  tab = "Overview",
  filter = "All";
const dialog = $("#detail");
function show(html) {
  $("#dialogBody").innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
function setTab(t) {
  tab = t;
  filter = "All";
  render();
  window.scrollTo(0, 0);
}
function metrics() {
  return [
    [
      new Set(m.claims.map((c) => c.source)).size,
      "Source records",
      "layers",
      "Records",
    ],
    [m.claims.length, "Draft claims", "file", "Draft"],
    [
      m.claims.filter((c) => !c.checked).length,
      "Need review",
      "shield",
      "Review",
    ],
  ]
    .map(
      ([n, s, i, t]) =>
        `<button class="metric" data-tab="${t}"><i>${icon(i)}</i><span><strong>${n}</strong><small>${s}</small></span>${icon("chev")}</button>`,
    )
    .join("");
}
function row(c, i, mode) {
  return `<button class="row" data-claim="${i}"><span class="doc">${icon(c.authority ? "book" : "file")}</span><span><b>${esc(c.source)}</b><small>${mode === "queue" ? "Check source passage · " : ""}${esc(c.pin)}</small></span>${icon("chev")}</button>`;
}
function counsel() {
  return `<aside class="panel"><div class="kicker section-label">RELEASE CONTROL</div><h2>Attorney sign-off</h2><div class="person"><span class="initials">EV</span><span><b>Eleanor Vance</b><small>Responsible attorney</small></span></div><p>Only the assigned attorney can authorize this draft to leave review.</p><div class="bottom">${icon("lock")} ${m.released ? "Signed release available" : "Release locked"}</div><button class="textlink" data-gate>View release requirements →</button></aside>`;
}
function overview() {
  return `<div class="hero"><img src="/assets/case-folio.png" alt=""><div class="kicker">${icon("folder")} MATTER IN FOCUS <span> / </span>${esc(m.id)}</div><h2>${esc(m.title)}</h2><p class="meta">${esc(m.type)} &nbsp;·&nbsp; ${esc(m.court)}</p><button class="secondary" data-tab="Draft">Open matter ${icon("arrow")}</button></div><div class="metrics">${metrics()}</div><div class="grid"><section class="panel"><div class="kicker section-label">CLAIM VERIFICATION</div><div class="heading"><h2>Review queue</h2><button data-tab="Review">View all →</button></div>${m.claims.map((c, i) => (!c.checked ? row(c, i, "queue") : "")).join("") || "<p>All claims checked. The draft still requires attorney sign-off.</p>"}</section>${counsel()}</div>`;
}
function draft() {
  return `<div class="grid"><section class="panel"><div class="kicker section-label">WORKING DRAFT · ${esc(m.id)}</div><div class="heading"><h2>${esc(m.draft)}</h2></div><p>${esc(m.title)}</p>${m.claims.map((c, i) => `<article class="claim"><small class="pill">${c.checked ? "Checked" : "Needs review"}</small><p>${esc(c.text)}</p><button class="textlink" data-claim="${i}">${icon("link")} ${esc(c.source)} · ${esc(c.pin)}</button></article>`).join("")}<button class="secondary" data-add>${icon("plus")} Add claim</button></section>${counsel()}</div>`;
}
function listing() {
  const review = tab === "Review";
  return `<section class="panel"><div class="kicker section-label">${esc(m.id)} / ${esc(m.title)}</div><div class="heading"><h2>${review ? "Claim review" : "Source library"}</h2><button class="secondary" data-add>+ Add record</button></div><div class="filters">${(review ? ["All", "Needs review", "Checked"] : ["All", "Evidence", "Authority"]).map((f) => `<button class="${filter === f ? "active" : ""}" data-filter="${f}">${f}</button>`).join("")}</div>${m.claims.map((c, i) => (filter === "All" || filter === (review ? (c.checked ? "Checked" : "Needs review") : c.authority ? "Authority" : "Evidence") ? row(c, i, review ? "queue" : "records") : "")).join("") || "<p>No matching records.</p>"}</section>`;
}
function render() {
  document.querySelectorAll("nav button").forEach((b) => {
    if (b.dataset.tab === tab) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  $("#title").textContent = {
    Overview: "Litigation workbench",
    Review: "Review queue",
    Records: "Evidence & authority",
    Draft: "Draft workspace",
  }[tab];
  $("#subtitle").textContent =
    tab === "Overview"
      ? "From the case record to a defensible draft."
      : m.title;
  $("#view").innerHTML =
    (cases.length > 1
      ? `<label>Active matter<select id="matter">${cases.map((v, i) => `<option value="${i}" ${m === v ? "selected" : ""}>${esc(v.title)}</option>`).join("")}</select></label>`
      : "") +
    (tab === "Overview" ? overview() : tab === "Draft" ? draft() : listing());
}
function inspect(i) {
  const c = m.claims[i];
  show(
    `<div class="kicker">CLAIM ${i + 1} · ${c.checked ? "CHECKED" : "NEEDS REVIEW"}</div><h2 class="dialog-title">Check the source</h2><p>${esc(c.text)}</p><div class="quote">“${esc(c.quote)}”</div><b>${esc(c.source)}</b><p class="muted">${esc(c.pin)} · ${c.authority ? "Legal authority" : "Matter evidence"}</p><div class="bottom"><button class="primary" data-check="${i}">${c.checked ? "Return to review" : "Mark as checked"}</button><button class="secondary" data-edit="${i}">Edit claim</button></div>`,
  );
}
function edit(i) {
  const c = m.claims[i] || {};
  show(
    `<div class="kicker">DRAFT ASSEMBLY</div><h2 class="dialog-title">${i < 0 ? "Add linked claim" : "Edit linked claim"}</h2><form id="claimForm" data-i="${i}"><label>Draft claim<textarea name="text" required maxlength="4000">${esc(c.text)}</textarea></label><label>Source title<input name="source" required maxlength="200" value="${esc(c.source)}"></label><label>Page, paragraph, or section<input name="pin" required maxlength="150" value="${esc(c.pin)}"></label><label>Exact passage<textarea name="quote" required maxlength="12000">${esc(c.quote)}</textarea></label><label>Source type<select name="kind"><option>Evidence</option><option ${c.authority ? "selected" : ""}>Authority</option></select></label><button class="primary">Save for review</button></form>`,
  );
}
function intake() {
  show(
    `<div class="kicker">MATTER INTAKE</div><h2 class="dialog-title">Start a review file</h2><p class="muted">Use fictional records only. This preview keeps changes for this session.</p><form id="intakeForm"><label>Matter name<input name="title" required maxlength="150"></label><label>Inquiry or initial record<textarea name="inquiry" maxlength="12000" placeholder="Paste the first source passage…"></textarea></label><label>Or import text records<input type="file" name="records" accept=".txt,text/plain" multiple></label><label>Draft title<input name="draft" required value="Case assessment" maxlength="150"></label><p id="err" role="alert"></p><button class="primary">Create review file</button></form>`,
  );
}
function gate() {
  const pending = m.claims.filter((c) => !c.checked).length;
  show(
    `<div class="kicker">RELEASE CONTROL</div><h2 class="dialog-title">Attorney decision</h2><p>Assigned attorney: <b>Eleanor Vance</b></p><div class="quote">${pending ? `${pending} ${pending === 1 ? "claim needs" : "claims need"} a source check.` : "All claim passages have been checked."}</div><p class="muted">A checked claim is not a release approval. Release requires the assigned attorney’s detached signature over this exact review packet.</p><div class="bottom"><button class="secondary" data-packet ${pending ? "disabled" : ""}>Download signing packet</button></div><form id="releaseForm"><label>Attorney signature (.sig)<input required name="signature" type="file" ${pending ? "disabled" : ""}></label><p role="alert" id="releaseResult"></p><button class="primary" ${pending ? "disabled" : ""}>Verify & release draft</button></form>`,
  );
}
function packet() {
  return JSON.stringify({
    version: 1,
    decision: "release",
    attorney: "Eleanor Vance",
    matter: m.id,
    title: m.title,
    draft: m.draft,
    claims: m.claims,
  });
}
function download(text, name) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.tab) setTab(d.tab);
  else if (b.id === "intake") intake();
  else if ("claim" in d) inspect(+d.claim);
  else if ("edit" in d) edit(+d.edit);
  else if ("add" in d) edit(-1);
  else if ("filter" in d) {
    filter = d.filter;
    render();
  } else if ("gate" in d || "team" in d) gate();
  else if ("check" in d) {
    const c = m.claims[+d.check];
    c.checked = !c.checked;
    m.released = false;
    dialog.close();
    render();
  } else if ("packet" in d) download(packet(), "internal-review-packet.json");
});
document.addEventListener("change", (e) => {
  if (e.target.id === "matter") {
    m = cases[+e.target.value];
    render();
  }
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target,
    fd = new FormData(f),
    v = (k) => String(fd.get(k) || "").trim();
  if (f.id === "claimForm") {
    const c = {
      text: v("text"),
      source: v("source"),
      pin: v("pin"),
      quote: v("quote"),
      checked: false,
      authority: v("kind") === "Authority",
    };
    if (![c.text, c.source, c.pin, c.quote].every(Boolean)) return;
    const i = +f.dataset.i;
    if (i < 0) m.claims.push(c);
    else m.claims[i] = c;
    m.released = false;
    dialog.close();
    render();
  }
  if (f.id === "intakeForm") {
    const files = [...f.elements.records.files];
    if (
      !v("title") ||
      !v("draft") ||
      (!v("inquiry") && !files.length) ||
      files.length > 12 ||
      files.some(
        (x) => x.size > 12000 || !x.name.toLowerCase().endsWith(".txt"),
      )
    ) {
      $("#err").textContent =
        "Enter a name, a draft title, and an inquiry or up to 12 .txt records under 12 KB each.";
      return;
    }
    const records = v("inquiry") ? [["Initial inquiry", v("inquiry")]] : [];
    for (const file of files) records.push([file.name, await file.text()]);
    if (records.some((r) => !r[1].trim())) {
      $("#err").textContent = "Each source needs a passage.";
      return;
    }
    m = {
      ...sample,
      id: `INT-${String(cases.length).padStart(3, "0")}`,
      title: v("title"),
      draft: v("draft"),
      type: "New inquiry",
      court: "Intake review",
      claims: records.map(([source, quote]) => ({
        source,
        quote,
        pin: "Opening passage · ¶ 1",
        text: quote.trim().split(/\n/)[0].slice(0, 4000),
        checked: false,
      })),
    };
    cases.push(m);
    dialog.close();
    setTab("Draft");
  }
  if (f.id === "releaseForm") {
    const sig = fd.get("signature");
    if (!sig?.size || sig.size > 1024) {
      $("#releaseResult").textContent = "Select a valid detached signature.";
      return;
    }
    const payload = packet();
    try {
      const signature = btoa(
        String.fromCharCode(...new Uint8Array(await sig.arrayBuffer())),
      );
      const r = await fetch("/api/release", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packet: payload, signature }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.message);
      download(result.draft, "signed-release.txt");
      m.released = true;
      dialog.close();
      render();
    } catch (error) {
      $("#releaseResult").textContent =
        error.message || "Release could not be verified.";
    }
  }
});
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
render();
