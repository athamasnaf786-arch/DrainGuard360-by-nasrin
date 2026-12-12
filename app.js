const C = CONFIG, A = document.getElementById("app"), KEY = "dg360", $ = s => document.querySelector(s);
const M1 = { id: "DG360-01", name: "Street 1" };
let S = {
  workers: C.API_URL ? [] : [{ id: "worker01", name: "Demo Worker", password: "1234", machine: M1.id }],
  schedules: [],
  machines: [M1],
  status: { [M1.id]: { id: M1.id, status: "Idle", progress: 40, remarks: "Sample data (demo mode)", time: "" } }
};
let user = JSON.parse(sessionStorage.getItem("dgu") || "null"), tab = "";
const TABS = {
  admin: [["overview", "Overview", "🏠"], ["machine", "Machines", "📡"], ["workers", "Workers", "👷"], ["schedule", "Schedule", "📅"]],
  worker: [["work", "My Work", "🧰"], ["overview", "Overview", "🏠"], ["machine", "Machine", "📡"], ["schedule", "Schedule", "📅"]]
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const api = async (a, p = {}) => {
  const u = C.API_URL + "?" + new URLSearchParams({ action: a, ...p });
  try { return await (await fetch(u)).json(); }
  catch (e) { await new Promise(r => setTimeout(r, 1500)); return (await fetch(u)).json(); }   // one quiet retry
};
const norm = () => {
  if (!S.machines.length) S.machines = [M1];
  S.workers = S.workers.map(({ pin, ...w }) => ({ ...w, password: w.password ?? pin, machine: w.machine || S.machines[0].id }));
};

async function load() {
  try {
    if (C.API_URL) {
      const d = await api("getAll");
      if (d.workers) S.workers = d.workers;
      if (d.schedules) S.schedules = d.schedules;
      if (d.machines) S.machines = d.machines;
      S.status = d.status || {};
    } else {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d) S = { ...S, ...d };
    }
  } catch (e) { alert("Could not reach the server (" + e.message + ").\nCheck that API_URL in config.js is the latest Web app link, and that the script is deployed for Anyone."); }
  norm();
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
  <input id="p" type="password" placeholder="Password" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false">
  <button data-a="login">Log in</button></div>`;
}

const statusClass = st => st === "Offline" || /Emergency|Error/.test(st) ? "off" : st === "Stopped" ? "warn" : "ok";
const visible = () => user.role === "admin" ? S.machines : S.machines.filter(m => m.id === user.machine);
const card = m => {
  const s = S.status[m.id] || { status: "Offline", progress: 0, remarks: "No report received yet", time: "" };
  const pr = Math.min(100, Math.max(0, parseInt(s.progress) || 0)), b = c => `data-a="cmd" data-i="${c}" data-m="${esc(m.id)}"`;
  return `<div class="card"><h2>${esc(m.name)} <span class="pill ${statusClass(s.status)}">${esc(s.status)}</span></h2>
  <p class="muted">${esc(m.id)}</p><div class="tank"><i style="width:${pr}%"></i></div>
  <p>Cleaning progress: <b>${pr}%</b></p>
  <p class="muted">${esc(s.remarks)}${s.time ? " · Last report " + esc(s.time) : ""}</p>
  <div class="ctl"><button class="go" ${b("start")}>▶ Start Cleaning</button><button class="ghost" ${b("stop")}>⏸ Stop</button><button class="ghost" ${b("home")}>↩ Return to A</button><button class="bad" ${b("estop")}>⛔ Emergency Stop</button></div>
  ${user.role === "admin" ? `<button class="small" data-a="delm" data-m="${esc(m.id)}">Remove machine</button>` : ""}</div>`;
};
const cards = () => `<div id="cards">${S.offline ? '<p class="muted">⚠ Cannot reach the server. Retrying…</p>' : ""}${visible().map(card).join("") || '<p class="muted">No machine is assigned to you. Ask the Admin.</p>'}</div>`;
const refreshBtn = '<button class="ghost" data-a="refresh">Refresh</button>';

const views = {
  overview: () => `<div class="grid">
    <div class="stat c1"><b>${S.machines.length}</b>Machines</div>
    <div class="stat c2"><b>${S.workers.length}</b>Workers</div>
    <div class="stat c3"><b>${S.schedules.length}</b>Scheduled jobs</div>
    <div class="stat c4"><b>${S.schedules.filter(j => j.status === "Completed").length}</b>Completed</div></div><br>${cards()}${refreshBtn}`,
  machine: () => `${cards()}
    ${user.role === "admin" ? `<div class="card"><h3>Add machine</h3><input id="mid" placeholder="Machine ID (e.g. DG360-02)"><input id="mn" placeholder="Name (e.g. Street 2)"><button data-a="addm">Add machine</button></div>` : ""}${refreshBtn}`,
  workers: () => `<div class="card"><h3>Add worker</h3>
    <input id="wn" placeholder="Worker name"><input id="wid" placeholder="Worker ID (e.g. worker02)"><input id="wp" placeholder="Password (at least 6 characters)">
    <select id="wm">${S.machines.map(m => `<option value="${esc(m.id)}">${esc(m.name)} (${esc(m.id)})</option>`).join("")}</select>
    <button data-a="addw">Add worker</button></div>
    <div class="card"><h3>Workers</h3>${S.workers.map((w, i) =>
      `<div class="row"><div class="who"><span class="av">${esc(w.name.charAt(0).toUpperCase())}</span><div><b>${esc(w.name)}</b><br><span class="muted">${esc(w.id)} · ${esc(w.machine)}</span></div></div>
      <div><button class="small" style="background:var(--water)" data-a="editw" data-i="${i}">Edit</button> <button class="small" data-a="delw" data-i="${i}">Remove</button></div></div>`).join("") || '<p class="muted">No workers yet. Add one above.</p>'}</div>`,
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
  const a = b.dataset.a, i = +b.dataset.i, mid = b.dataset.m;
  if (a === "login") {
    const r = $("#role").value, u = $("#u").value.trim().toLowerCase(), p = $("#p").value.trim();
    if (r === "admin" && C.ADMIN_PASS.trim() && u === C.ADMIN_USER.trim().toLowerCase() && p === C.ADMIN_PASS.trim()) user = { role: "admin", name: "Admin" };
    else if (r === "worker") { const w = S.workers.find(w => w.id.toLowerCase() === u && w.password === p); if (w) user = { role: "worker", id: w.id, name: w.name, machine: w.machine }; }
    if (!user) return alert("Wrong login details. Check that Admin or Worker is selected, then check the spelling.");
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
      const r = await api("command", { cmd: c, machine: mid, token: C.CMD_TOKEN });
      alert(r.ok ? "Command sent. The machine reacts in a few seconds." : "Command refused. Check CMD_TOKEN in config.js and Code.gs.");
    } catch (e) { alert("Could not send the command. Check your internet and API_URL."); }
    return;
  }
  if (a === "addm") {
    const id = $("#mid").value.trim(), name = $("#mn").value.trim();
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(id) || !name) return alert("Enter a machine ID (letters, numbers, - or _) and a name.");
    if (S.machines.some(m => m.id.toLowerCase() === id.toLowerCase())) return alert("This machine ID already exists.");
    S.machines.push({ id, name }); await save("machines");
  }
  if (a === "delm") {
    if (S.machines.length < 2) return alert("You need at least one machine.");
    if (S.workers.some(w => w.machine === mid)) return alert("Workers are assigned to this machine. Move or remove them first.");
    if (confirm("Remove this machine from the dashboard?")) { S.machines = S.machines.filter(m => m.id !== mid); await save("machines"); }
  }
  if (a === "addw") {
    const id = $("#wid").value.trim(), name = $("#wn").value.trim(), password = $("#wp").value.trim(), machine = $("#wm").value;
    if (!id || !name || password.length < 6) return alert("Enter the name, worker ID and a password of at least 6 characters.");
    if (S.workers.some(w => w.id.toLowerCase() === id.toLowerCase())) return alert("This worker ID already exists.");
    S.workers.push({ id, name, password, machine }); await save("workers");
  }
  if (a === "editw") {
    const w = S.workers[i], name = prompt("Worker name", w.name); if (name === null) return;
    const password = prompt("Password (at least 6 characters)", w.password); if (password === null) return;
    const machine = prompt("Machine ID: " + S.machines.map(m => m.id).join(", "), w.machine); if (machine === null) return;
    if (!name.trim() || password.trim().length < 6 || !S.machines.some(m => m.id === machine.trim())) return alert("Check the name, the password (6+ characters) and the machine ID.");
    S.workers[i] = { ...w, name: name.trim(), password: password.trim(), machine: machine.trim() }; await save("workers");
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
setInterval(async () => {   // every 10 s: update only the machine cards, never the forms, never an alert
  if (!user || !C.API_URL || document.hidden || !["overview", "machine"].includes(tab)) return;
  try { const d = await api("status"); S.status = d.status || {}; S.offline = false; } catch (e) { S.offline = true; }
  const el = $("#cards"); if (el) el.outerHTML = cards();
}, 10000);
