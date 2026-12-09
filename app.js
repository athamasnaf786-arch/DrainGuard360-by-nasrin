const C = CONFIG, A = document.getElementById("app"), KEY = "dg360", $ = s => document.querySelector(s);
let S = {
  workers: [
    { id: "worker01", name: "Demo Worker", pin: "1234" },
    { id: "worker02", name: "Cleaning Worker 2", pin: "1234" },
    { id: "worker03", name: "Cleaning Worker 3", pin: "1234" }
  ],
  schedules: [],
  machine: { id: "DG360-01", status: "Online", progress: 40, remarks: "Sample data (demo mode)", time: "" }
};
let user = JSON.parse(sessionStorage.getItem("dgu") || "null"), tab = "";
const TABS = {
  admin: [["overview", "Overview", "🏠"], ["machine", "Machine", "📡"], ["workers", "Workers", "👷"], ["schedule", "Schedule", "📅"]],
  worker: [["work", "My Work", "🧰"], ["overview", "Overview", "🏠"], ["machine", "Machine", "📡"], ["schedule", "Schedule", "📅"]]
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const api = async (a, p = {}) => (await fetch(C.API_URL + "?" + new URLSearchParams({ action: a, ...p }))).json();

async function load() {
  try {
    if (C.API_URL) {
      const d = await api("getAll");
      if (d.workers) S.workers = d.workers;
      if (d.schedules) S.schedules = d.schedules;
      S.machine = d.machine || { id: "DG360-01", status: "Offline", progress: 0, remarks: "No report received yet", time: "" };
    } else {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d) S = { ...S, ...d };
    }
  } catch (e) { alert("Could not load data. Check API_URL in config.js.\n" + e.message); }
}
async function save(k) {
  try {
    if (C.API_URL) await api("save", { key: k, value: JSON.stringify(S[k]) });
    else localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) { alert("Save failed. Check your internet and API_URL."); }
}

function login() {
  A.innerHTML = `<div class="hero"><svg viewBox="0 0 48 48" width="60" height="60" aria-hidden="true"><path d="M24 4C24 4 9 21 9 31a15 15 0 0 0 30 0C39 21 24 4 24 4Z" fill="#fff"/><path d="M17 31a7 7 0 0 0 7 7" stroke="#1f8a8a" stroke-width="3" fill="none" stroke-linecap="round"/></svg><h1>DrainGuard360</h1></div><div class="card login">
  <p class="muted">Smart drainage monitoring and cleaning management</p>
  <select id="role"><option value="admin">Admin</option><option value="worker">Worker</option></select>
  <input id="u" placeholder="Admin email or Worker ID" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false">
  <input id="p" type="password" placeholder="Password or PIN" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false">
  <button data-a="login">Log in</button></div>`;
}

const statusClass = st => st === "Offline" || /Emergency|Error/.test(st) ? "off" : st === "Stopped" ? "warn" : "ok";
const machine = () => {
  const m = S.machine, pr = Math.min(100, Math.max(0, parseInt(m.progress) || 0));
  return `<div class="card"><h2>${esc(m.id)} <span class="pill ${statusClass(m.status)}">${esc(m.status)}</span></h2>
  <div class="tank"><i style="width:${pr}%"></i></div>
  <p>Cleaning progress: <b>${pr}%</b></p>
  <p class="muted">${esc(m.remarks)}${m.time ? " · Last report " + esc(m.time) : ""}</p>
  <div class="ctl"><button class="go" data-a="cmd" data-i="start">▶ Start Cleaning</button><button class="ghost" data-a="cmd" data-i="stop">⏸ Stop</button><button class="ghost" data-a="cmd" data-i="home">↩ Return to A</button><button class="bad" data-a="cmd" data-i="estop">⛔ Emergency Stop</button></div>
  <button class="ghost" data-a="refresh">Refresh</button></div>`;
};

const views = {
  overview: () => `<div class="grid">
    <div class="stat c1"><b>1</b>Machines</div>
    <div class="stat c2"><b>${S.workers.length}</b>Workers</div>
    <div class="stat c3"><b>${S.schedules.length}</b>Scheduled jobs</div>
    <div class="stat c4"><b>${S.schedules.filter(j => j.status === "Completed").length}</b>Completed</div></div><br>${machine()}`,
  machine,
  workers: () => `<div class="card"><h3>Add worker</h3>
    <input id="wid" placeholder="Worker ID (e.g. worker04)"><input id="wn" placeholder="Worker name"><input id="wp" placeholder="PIN" inputmode="numeric">
    <button data-a="addw">Add worker</button></div>
    <div class="card"><h3>Workers</h3>${S.workers.map((w, i) =>
      `<div class="row"><div class="who"><span class="av">${esc(w.name.charAt(0).toUpperCase())}</span><div><b>${esc(w.name)}</b><br><span class="muted">${esc(w.id)}</span></div></div><div><button class="small" style="background:var(--water)" data-a="editw" data-i="${i}">Edit</button> <button class="small" data-a="delw" data-i="${i}">Remove</button></div></div>`).join("") || '<p class="muted">No workers yet. Add one above.</p>'}</div>`,
  schedule: () => `<div class="card"><h3>New cleaning task</h3>
    <input id="st" placeholder="Task or location (e.g. North Street Drain)">
    <select id="sw">${S.workers.map(w => `<option value="${esc(w.id)}">${esc(w.name)} (${esc(w.id)})</option>`).join("")}</select>
    <input id="sd" type="date"><button data-a="adds">Add schedule</button></div>
    <div class="card"><h3>Schedule</h3>${S.schedules.map((j, i) =>
      `<div class="row"><div><b>${esc(j.task)}</b><br><span class="muted">${esc(j.worker)} · ${esc(j.date)}</span></div>
      <div><span class="pill ${j.status === "Completed" ? "ok" : "warn"}">${esc(j.status)}</span> <button class="small" data-a="dels" data-i="${i}">Remove</button></div></div>`).join("") || '<p class="muted">No tasks yet. Add one above.</p>'}</div>`,
  work: () => {
    const mine = S.schedules.map((j, i) => ({ ...j, i })).filter(j => j.worker === user.id);
    return `<div class="card"><h3>My assigned work</h3>${mine.map(j =>
      `<div class="row"><div><b>${esc(j.task)}</b><br><span class="muted">${esc(j.date)}</span></div>
      <div><span class="pill ${j.status === "Completed" ? "ok" : "warn"}">${esc(j.status)}</span>
      ${j.status !== "Completed" ? `<button class="small" style="background:var(--water)" data-a="done" data-i="${j.i}">Mark done</button>` : ""}</div></div>`).join("") || '<p class="muted">No tasks assigned to you yet.</p>'}</div>`;
  }
};

function show() {
  if (!user) return login();
  const t = TABS[user.role];
  if (!t.some(x => x[0] === tab)) tab = t[0][0];
  A.innerHTML = `<header><b>DrainGuard<span>360</span></b><div>${esc(user.name)} <button data-a="logout">Log out</button></div></header>
  ${views[tab]()}<nav>${t.map(x => `<button class="${x[0] === tab ? "on" : ""}" data-a="tab" data-i="${x[0]}"><i>${x[2]}</i>${x[1]}</button>`).join("")}</nav>`;
}

A.onclick = async e => {
  const b = e.target.closest("[data-a]"); if (!b) return;
  const a = b.dataset.a, i = +b.dataset.i;
  if (a === "login") {
    const r = $("#role").value, u = $("#u").value.trim(), p = $("#p").value;
    if (r === "admin" && u.toLowerCase() === C.ADMIN_USER.trim().toLowerCase() && p.trim() === C.ADMIN_PASS.trim()) user = { role: "admin", name: "Admin" };
    else if (r === "worker") { const w = S.workers.find(w => w.id.toLowerCase() === u.toLowerCase() && w.pin === p.trim()); if (w) user = { role: "worker", id: w.id, name: w.name }; }
    if (!user) return alert(r === "admin" ? "Admin email or password does not match config.js. Check that the first box is set to Admin." : "Worker ID or PIN is wrong.");
    sessionStorage.setItem("dgu", JSON.stringify(user)); tab = ""; await load(); return show();
  }
  if (a === "logout") { user = null; sessionStorage.clear(); return login(); }
  if (a === "tab") { tab = b.dataset.i; return show(); }
  if (a === "refresh") { await load(); return show(); }
  if (a === "cmd") {
    const c = b.dataset.i;
    if (!C.API_URL) return alert("Machine control needs API_URL in config.js (see README).");
    if (c === "start" && !confirm("Is everyone clear of the drain and the machine?")) return;
    try {
      const r = await api("command", { cmd: c, token: C.CMD_TOKEN });
      alert(r.ok ? "Command sent. The machine reacts in a few seconds." : "Command refused. Check CMD_TOKEN in config.js and Code.gs.");
    } catch (e) { alert("Could not send the command. Check your internet and API_URL."); }
    return;
  }
  if (a === "addw") {
    const id = $("#wid").value.trim(), name = $("#wn").value.trim(), pin = $("#wp").value.trim();
    if (!id || !name || !pin) return alert("Enter worker ID, name and PIN.");
    if (S.workers.some(w => w.id === id)) return alert("This worker ID already exists.");
    S.workers.push({ id, name, pin }); await save("workers");
  }
  if (a === "editw") {
    const w = S.workers[i], name = prompt("Worker name", w.name); if (name === null) return;
    const pin = prompt("PIN", w.pin); if (pin === null) return;
    if (!name.trim() || !pin.trim()) return alert("Name and PIN cannot be empty.");
    S.workers[i] = { ...w, name: name.trim(), pin: pin.trim() }; await save("workers");
  }
  if (a === "delw" && confirm("Remove this worker?")) { S.workers.splice(i, 1); await save("workers"); }
  if (a === "adds") {
    const task = $("#st").value.trim(), worker = $("#sw").value, date = $("#sd").value;
    if (!task || !worker || !date) return alert("Enter task, worker and date.");
    S.schedules.push({ task, worker, date, status: "Assigned" }); await save("schedules");
  }
  if (a === "dels" && confirm("Remove this task?")) { S.schedules.splice(i, 1); await save("schedules"); }
  if (a === "done") { S.schedules[i].status = "Completed"; await save("schedules"); }
  show();
};

(async () => { await load(); show(); })();
setInterval(async () => { if (user && C.API_URL && ["overview", "machine"].includes(tab)) { await load(); show(); } }, 5000);
