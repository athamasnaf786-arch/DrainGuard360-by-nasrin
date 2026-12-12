const C = CONFIG, A = document.getElementById("app"), KEY = "dg360", $ = s => document.querySelector(s);
const M1 = { id: "DG360-01", name: "Street 1" };
let S = {
  workers: [], machines: [M1], admin: null,
  status: C.API_URL ? {} : { [M1.id]: { id: M1.id, online: true, state: "Idle", progress: 40, remarks: "Sample data (demo mode)", time: Date.now(), last: { status: "Done", remarks: "Sample data", time: Date.now() - 3600000 } } }
};
let user = JSON.parse(sessionStorage.getItem("dgu") || "null"), tab = "", selM = "", LANG = localStorage.getItem("dglang") || "en";

const TA = {
  "Dashboard": "டாஷ்போர்டு", "Workers": "தொழிலாளர்கள்", "Machines": "இயந்திரங்கள்", "Details": "விவரங்கள்", "Settings": "அமைப்புகள்",
  "My Machine": "என் இயந்திரம்", "My History": "என் வரலாறு", "Manage Workers": "தொழிலாளர்களை நிர்வகி", "Manage Machines": "இயந்திரங்களை நிர்வகி",
  "Machine Details & History": "இயந்திர விவரங்கள் மற்றும் வரலாறு", "Total Workers": "மொத்த தொழிலாளர்கள்", "Total Machines": "மொத்த இயந்திரங்கள்",
  "Online Machines": "ஆன்லைன் இயந்திரங்கள்", "Offline Machines": "ஆஃப்லைன் இயந்திரங்கள்", "Add Worker": "தொழிலாளரைச் சேர்", "Name": "பெயர்",
  "Email": "மின்னஞ்சல்", "Password": "கடவுச்சொல்", "Edit": "திருத்து", "Remove": "நீக்கு", "No workers yet.": "இன்னும் தொழிலாளர்கள் இல்லை.",
  "Add New Machine": "புதிய இயந்திரம் சேர்", "Machine ID": "இயந்திர ஐடி", "Machine Name": "இயந்திரப் பெயர்", "Machine": "இயந்திரம்",
  "Current Status": "தற்போதைய நிலை", "Last Online": "கடைசியாக ஆன்லைனில்", "Assigned Workers": "நியமிக்கப்பட்ட தொழிலாளர்கள்",
  "Last Cleaning Status": "கடைசி சுத்தம் செய்த நிலை", "Cleaning Direction": "சுத்தம் செய்யும் திசை", "Last Cleaning Activity": "கடைசி சுத்தம் செய்த செயல்",
  "Assigned Machine ID": "நியமிக்கப்பட்ட இயந்திர ஐடி", "Connection Status": "இணைப்பு நிலை", "Current Recorded Cleaning Status": "பதிவான தற்போதைய சுத்தம் நிலை",
  "Last Recorded Cleaning Activity": "பதிவான கடைசி சுத்தம் செயல்", "Start Cleaning": "சுத்தம் செய்யத் தொடங்கு", "Stop Cleaning": "சுத்தம் செய்வதை நிறுத்து",
  "Mark Cleaning Finished": "சுத்தம் முடிந்தது எனக் குறி", "Last Cleaning Date": "கடைசி சுத்தம் செய்த தேதி", "Last Cleaning Time": "கடைசி சுத்தம் செய்த நேரம்",
  "Account Details": "கணக்கு விவரங்கள்", "Role": "பங்கு", "Admin": "நிர்வாகி", "Change Password": "கடவுச்சொல்லை மாற்று", "Current password": "தற்போதைய கடவுச்சொல்",
  "New password": "புதிய கடவுச்சொல்", "Language": "மொழி", "Logout": "வெளியேறு", "Log in": "உள்நுழை", "Online": "ஆன்லைன்", "Offline": "ஆஃப்லைன்",
  "Never": "இதுவரை இல்லை", "No record yet": "இன்னும் பதிவு இல்லை", "Idle": "காத்திருக்கிறது", "Cleaning": "சுத்தம் செய்கிறது", "Returning": "திரும்புகிறது",
  "Done": "முடிந்தது", "Stopped": "நிறுத்தப்பட்டது", "Emergency stop": "அவசர நிறுத்தம்", "Error": "பிழை",
  "No machine is assigned to you. Ask the Admin.": "உங்களுக்கு இயந்திரம் ஒதுக்கப்படவில்லை. நிர்வாகியிடம் கேளுங்கள்.",
  "Confirm that the area is clear and the safety checks are completed.": "பகுதி பாதுகாப்பாக உள்ளது என்றும் பாதுகாப்புச் சோதனைகள் முடிந்தன என்றும் உறுதிசெய்யவும்.",
  "Confirm the waste is collected and the cleaning is finished.": "குப்பை எடுக்கப்பட்டு சுத்தம் முடிந்தது என்று உறுதிசெய்யவும்.",
  "Cannot reach the server. Retrying…": "சேவையகத்தை அடைய முடியவில்லை. மீண்டும் முயல்கிறது…"
};
const t = k => LANG === "ta" && TA[k] || k;
const TABS = {
  admin: [["dash", "Dashboard", "🏠"], ["workers", "Workers", "👷"], ["machines", "Machines", "⚙️"], ["details", "Details", "📡"], ["settings", "Settings", "🔧"]],
  worker: [["mine", "My Machine", "📡"], ["hist", "My History", "🕘"], ["settings", "Settings", "🔧"]]
};
const TITLE = { dash: "Dashboard", workers: "Manage Workers", machines: "Manage Machines", details: "Machine Details & History", settings: "Settings", mine: "My Machine", hist: "My History" };

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const api = async (a, p = {}) => {
  const u = C.API_URL + "?" + new URLSearchParams({ action: a, ...p });
  try { return await (await fetch(u)).json(); }
  catch (e) { await new Promise(r => setTimeout(r, 1500)); return (await fetch(u)).json(); }   // one quiet retry
};
const sha = async s => "sha256:" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const hp = (id, pw) => sha(id.toLowerCase() + ":" + pw);
const same = async (stored, id, pw) => String(stored).startsWith("sha256:") ? stored === await hp(id, pw) : String(stored) === pw;
const fmt = ms => ms ? new Date(ms).toLocaleString() : t("Never");
const mstat = id => S.status[id] || { online: false, state: "Offline", progress: 0, remarks: "", time: 0, last: null };
const isOn = m => !!mstat(m.id).online;
const dirOf = s => s.online && s.state === "Cleaning" ? "A → B" : s.online && s.state === "Returning" ? "B → A" : "—";
const kv = (k, v) => `<div class="row"><span class="muted">${t(k)}</span><b>${v}</b></div>`;
const pill = (txt, cls) => `<span class="pill ${cls}">${esc(t(txt))}</span>`;
const stCls = s => !s.online || /Emergency|Error/.test(s.state) ? "off" : s.state === "Stopped" ? "warn" : "ok";
const lastTxt = s => s.last ? esc(t(s.last.status)) + " · " + fmt(s.last.time) : t("No record yet");
const mopts = sel => S.machines.map(m => `<option value="${esc(m.id)}"${m.id === sel ? " selected" : ""}>${esc(m.name)} (${esc(m.id)})</option>`).join("");

const norm = () => {
  if (!S.machines.length) S.machines = [M1];
  S.workers = S.workers.map(({ pin, ...w }) => ({ ...w, password: w.password ?? pin, machine: w.machine || S.machines[0].id }));
};
async function load() {
  try {
    if (C.API_URL) {
      const d = await api("getAll");
      if (d.workers) S.workers = d.workers;
      if (d.machines) S.machines = d.machines;
      S.admin = d.admin || null; S.status = d.status || {};
    } else {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d) S = { ...S, ...d };
    }
  } catch (e) { alert("Could not reach the server (" + e.message + ").\nCheck that API_URL in config.js is the latest Web app link, and that the script is deployed for Anyone."); }
  norm();
  if (user && user.role === "worker") { const w = S.workers.find(w => w.id === user.id); if (w) { user.machine = w.machine; user.name = w.name; } }
}
async function save(k) {
  try {
    if (C.API_URL) await api("save", { key: k, value: JSON.stringify(S[k]) });
    else localStorage.setItem(KEY, JSON.stringify(S));
  } catch (e) { alert("Save failed. Check your internet and API_URL."); }
}

function login() {
  A.className = "";
  A.innerHTML = `<div class="hero"><svg viewBox="0 0 48 48" width="60" height="60" aria-hidden="true"><path d="M24 4C24 4 9 21 9 31a15 15 0 0 0 30 0C39 21 24 4 24 4Z" fill="#fff"/><path d="M17 31a7 7 0 0 0 7 7" stroke="#1f8a8a" stroke-width="3" fill="none" stroke-linecap="round"/></svg><h1>DrainGuard360</h1></div><div class="card login">
  <p class="muted">Smart drainage monitoring and cleaning management</p>
  <select id="role"><option value="admin">${t("Admin")}</option><option value="worker">${t("Workers")}</option></select>
  <input id="u" placeholder="${t("Email")}" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false">
  <input id="p" type="password" placeholder="${t("Password")}" autocomplete="current-password" autocapitalize="off" autocorrect="off" spellcheck="false">
  <button data-a="login">${t("Log in")}</button></div>`;
}

const LIVE = {
  dash: () => {
    const on = S.machines.filter(isOn).length;
    return `<div id="live" class="grid"><div class="stat c2"><b>${S.workers.length}</b>${t("Total Workers")}</div><div class="stat c1"><b>${S.machines.length}</b>${t("Total Machines")}</div><div class="stat c4"><b>${on}</b>${t("Online Machines")}</div><div class="stat c5"><b>${S.machines.length - on}</b>${t("Offline Machines")}</div></div>`;
  },
  details: () => {
    const m = S.machines.find(m => m.id === selM) || S.machines[0], s = mstat(m.id);
    const ws = S.workers.filter(w => w.machine === m.id).map(w => esc(w.name)).join(", ") || "—";
    return `<div id="live" class="card"><h2>${esc(m.name)}</h2>${kv("Machine ID", esc(m.id))}${kv("Current Status", pill(s.online ? s.state : "Offline", stCls(s)))}${kv("Last Online", fmt(s.time))}${kv("Assigned Workers", ws)}${kv("Last Cleaning Status", s.last ? esc(t(s.last.status)) : t("No record yet"))}${kv("Cleaning Direction", dirOf(s))}${kv("Last Cleaning Activity", s.last ? esc(s.last.remarks) + " · " + fmt(s.last.time) : t("No record yet"))}</div>`;
  },
  mine: () => {
    const m = S.machines.find(m => m.id === user.machine);
    if (!m) return `<div id="live" class="card"><p class="muted">${t("No machine is assigned to you. Ask the Admin.")}</p></div>`;
    const s = mstat(m.id), pr = Math.min(100, Math.max(0, parseInt(s.progress) || 0));
    const b = (c, cls, ic, k) => `<button class="${cls}" data-a="cmd" data-i="${c}">${ic} ${t(k)}</button>`;
    return `<div id="live" class="card"><h2>${esc(m.name)} ${pill(s.online ? "Online" : "Offline", s.online ? "ok" : "off")}</h2><div class="tank"><i style="width:${pr}%"></i></div>
    ${kv("Assigned Machine ID", esc(m.id))}${kv("Connection Status", t(s.online ? "Online" : "Offline"))}${kv("Current Recorded Cleaning Status", s.time ? esc(t(s.state)) : t("No record yet"))}${kv("Last Recorded Cleaning Activity", lastTxt(s))}${kv("Cleaning Direction", dirOf(s))}
    <div class="ctl">${b("start", "go", "▶", "Start Cleaning")}${b("stop", "ghost", "⏸", "Stop Cleaning")}${b("home", "ghost", "✔", "Mark Cleaning Finished")}</div></div>`;
  },
  hist: () => {
    const m = S.machines.find(m => m.id === user.machine), l = m && mstat(m.id).last;
    return `<div id="live" class="card">${l ? kv("Last Cleaning Date", new Date(l.time).toLocaleDateString()) + kv("Last Cleaning Time", new Date(l.time).toLocaleTimeString()) + kv("Machine ID", esc(m.id)) : `<p class="muted">${t("No record yet")}</p>`}</div>`;
  }
};

const views = {
  dash: LIVE.dash, mine: LIVE.mine, hist: LIVE.hist,
  details: () => `<div class="card"><select data-a="selm">${mopts(selM || S.machines[0].id)}</select></div>${LIVE.details()}`,
  workers: () => `<div class="card"><h3>${t("Add Worker")}</h3>
    <input id="wn" placeholder="${t("Name")}"><input id="we" type="email" placeholder="${t("Email")}" autocapitalize="off"><input id="wp" placeholder="${t("Password")} (6+)">
    <select id="wm">${mopts()}</select><button data-a="addw">${t("Add Worker")}</button></div>
    <div class="card">${S.workers.map((w, i) => `<div class="row"><div class="who"><span class="av">${esc(w.name.charAt(0).toUpperCase())}</span><div><b>${esc(w.name)}</b><br><span class="muted">${esc(w.id)}</span></div></div>
    <div class="act"><select data-a="assign" data-i="${i}">${mopts(w.machine)}</select><button class="small" style="background:var(--water)" data-a="editw" data-i="${i}">${t("Edit")}</button><button class="small" data-a="delw" data-i="${i}">${t("Remove")}</button></div></div>`).join("") || `<p class="muted">${t("No workers yet.")}</p>`}</div>`,
  machines: () => `<div class="card"><h3>${t("Add New Machine")}</h3><input id="mid" placeholder="${t("Machine ID")} (DG360-02)"><input id="mn" placeholder="${t("Machine Name")}"><button data-a="addm">${t("Add New Machine")}</button></div>
    <div class="card">${S.machines.map(m => `<div class="row"><div><b>${esc(m.name)}</b><br><span class="muted">${t("Machine ID")}: ${esc(m.id)}</span></div>
    <div class="act"><button class="small" style="background:var(--water)" data-a="editm" data-m="${esc(m.id)}">${t("Edit")}</button><button class="small" data-a="delm" data-m="${esc(m.id)}">${t("Remove")}</button></div></div>`).join("")}</div>`,
  settings: () => {
    const adm = user.role === "admin";
    return `<div class="card"><h3>${t("Account Details")}</h3>${kv("Name", esc(user.name))}${kv("Email", esc(adm ? C.ADMIN_USER : user.id))}${adm ? kv("Role", t("Admin")) : kv("Machine", esc(user.machine))}</div>
    <div class="card"><h3>${t("Change Password")}</h3><input id="cp" type="password" placeholder="${t("Current password")}"><input id="np" type="password" placeholder="${t("New password")} (6+)"><button data-a="chpw">${t("Change Password")}</button></div>
    <div class="card"><h3>${t("Language")}</h3><select data-a="lang"><option value="en"${LANG === "en" ? " selected" : ""}>English</option><option value="ta"${LANG === "ta" ? " selected" : ""}>தமிழ்</option></select></div>
    <button class="bad" data-a="logout">${t("Logout")}</button>`;
  }
};

function show() {
  if (!user) return login();
  const tabs = TABS[user.role];
  if (!tabs.some(x => x[0] === tab)) tab = tabs[0][0];
  A.className = "in";
  A.innerHTML = `<header><b>DrainGuard<span>360</span></b><div>${esc(user.name)}</div></header><h2 class="pt">${t(TITLE[tab])}</h2><div id="warn" class="muted"></div>${views[tab]()}
  <nav>${tabs.map(x => `<button class="${x[0] === tab ? "on" : ""}" data-a="tab" data-i="${x[0]}"><i>${x[2]}</i>${t(x[1])}</button>`).join("")}</nav>`;
}

A.onclick = async e => {
  const b = e.target.closest("button[data-a]"); if (!b) return;
  const a = b.dataset.a, i = +b.dataset.i, mid = b.dataset.m;
  if (a === "login") {
    const r = $("#role").value, u = $("#u").value.trim().toLowerCase(), p = $("#p").value.trim();
    if (r === "admin" && u === C.ADMIN_USER.trim().toLowerCase() && (S.admin ? await same(S.admin.password, u, p) : !!C.ADMIN_PASS.trim() && p === C.ADMIN_PASS.trim())) user = { role: "admin", name: "Admin" };
    else if (r === "worker") { const w = S.workers.find(w => w.id.toLowerCase() === u); if (w && await same(w.password, w.id, p)) user = { role: "worker", id: w.id, name: w.name, machine: w.machine }; }
    if (!user) return alert("Wrong login details. Check that Admin or Worker is selected, then check the spelling.");
    sessionStorage.setItem("dgu", JSON.stringify(user)); tab = ""; await load(); return show();
  }
  if (a === "logout") { user = null; sessionStorage.clear(); return login(); }
  if (a === "tab") { tab = b.dataset.i; return show(); }
  if (a === "cmd") {
    if (user.role !== "worker") return;
    const c = b.dataset.i;
    if (!C.API_URL) return alert("Machine control needs API_URL in config.js.");
    if (c === "start" && !confirm(t("Confirm that the area is clear and the safety checks are completed."))) return;
    if (c === "home" && !confirm(t("Confirm the waste is collected and the cleaning is finished."))) return;
    try {
      const r = await api("command", { cmd: c, machine: user.machine, token: C.CMD_TOKEN });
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
  if (a === "editm") {
    const m = S.machines.find(m => m.id === mid), name = prompt(t("Machine Name"), m.name);
    if (!name || !name.trim()) return;
    m.name = name.trim(); await save("machines");
  }
  if (a === "delm") {
    if (S.machines.length < 2) return alert("You need at least one machine.");
    if (S.workers.some(w => w.machine === mid)) return alert("Workers are assigned to this machine. Move or remove them first.");
    if (!confirm("Remove this machine?")) return;
    S.machines = S.machines.filter(m => m.id !== mid); await save("machines");
  }
  if (a === "addw") {
    const name = $("#wn").value.trim(), id = $("#we").value.trim().toLowerCase(), pw = $("#wp").value.trim(), machine = $("#wm").value;
    if (!name || !/^\S+@\S+\.\S+$/.test(id) || pw.length < 6) return alert("Enter the name, a valid email and a password of at least 6 characters.");
    if (S.workers.some(w => w.id.toLowerCase() === id)) return alert("This email already exists.");
    S.workers.push({ id, name, password: await hp(id, pw), machine }); await save("workers");
  }
  if (a === "editw") {
    const name = prompt(t("Name"), S.workers[i].name);
    if (!name || !name.trim()) return;
    S.workers[i].name = name.trim(); await save("workers");
  }
  if (a === "delw" && confirm("Remove this worker?")) { S.workers.splice(i, 1); await save("workers"); }
  if (a === "chpw") {
    const cur = $("#cp").value, nw = $("#np").value, adm = user.role === "admin", id = adm ? C.ADMIN_USER.trim().toLowerCase() : user.id;
    if (nw.length < 6) return alert("The new password must be at least 6 characters.");
    const w = adm ? null : S.workers.find(w => w.id === user.id);
    const ok = adm ? (S.admin ? await same(S.admin.password, id, cur) : cur === C.ADMIN_PASS.trim()) : w && await same(w.password, w.id, cur);
    if (!ok) return alert("The current password is wrong.");
    const h = await hp(id, nw);
    if (adm) { S.admin = { password: h }; await save("admin"); } else { w.password = h; await save("workers"); }
    $("#cp").value = ""; $("#np").value = ""; return alert("Password changed.");
  }
  show();
};
A.onchange = async e => {
  const el = e.target.closest("select[data-a]"); if (!el) return;
  const a = el.dataset.a;
  if (a === "lang") { LANG = el.value; localStorage.setItem("dglang", LANG); show(); }
  if (a === "selm") { selM = el.value; show(); }
  if (a === "assign") { S.workers[+el.dataset.i].machine = el.value; await save("workers"); show(); }
};

(async () => { await load(); show(); })();
setInterval(async () => {   // every 10 s: update only the live cards, never the forms, never an alert
  if (!user || !C.API_URL || document.hidden || !["dash", "details", "mine", "hist"].includes(tab)) return;
  try { const d = await api("status"); S.status = d.status || {}; S.offline = false; } catch (e) { S.offline = true; }
  const el = $("#live"); if (el) el.outerHTML = LIVE[tab]();
  const w = $("#warn"); if (w) w.textContent = S.offline ? "⚠ " + t("Cannot reach the server. Retrying…") : "";
}, 10000);
