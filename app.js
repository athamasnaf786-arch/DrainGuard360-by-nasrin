const A = document.getElementById("app"), $ = s => document.querySelector(s);
let sess = JSON.parse(localStorage.getItem("dgs") || "null"), chatW = "", tab = "", selM = "", LANG = localStorage.getItem("dglang") || "en";
const TA = {
  "Smart Drainage Cleaning Management System": "ஸ்மார்ட் வடிகால் சுத்தம் மேலாண்மை அமைப்பு", "Login": "உள்நுழை", "Email Address": "மின்னஞ்சல் முகவரி", "Password": "கடவுச்சொல்", "Welcome": "வரவேற்கிறோம்",
  "Dashboard": "டாஷ்போர்டு", "Manage Workers": "தொழிலாளர்களை நிர்வகி", "Manage Machines": "இயந்திரங்களை நிர்வகி", "Machine Details & History": "இயந்திர விவரங்கள் மற்றும் வரலாறு", "Settings": "அமைப்புகள்", "Chat": "அரட்டை",
  "My Machine": "என் இயந்திரம்", "Machine": "இயந்திரம்", "My History": "என் வரலாறு", "Workers": "தொழிலாளர்கள்", "Machines": "இயந்திரங்கள்", "Details": "விவரங்கள்",
  "Total Workers": "மொத்த தொழிலாளர்கள்", "Total Machines": "மொத்த இயந்திரங்கள்", "Online Machines": "ஆன்லைன் இயந்திரங்கள்", "Offline Machines": "ஆஃப்லைன் இயந்திரங்கள்",
  "Add New Worker": "புதிய தொழிலாளர் சேர்", "Worker Name": "தொழிலாளர் பெயர்", "Worker Password": "தொழிலாளர் கடவுச்சொல்", "Email": "மின்னஞ்சல்", "Assigned Machine": "நியமிக்கப்பட்ட இயந்திரம்",
  "Status": "நிலை", "Action": "செயல்", "Active": "செயலில்", "Disabled": "முடக்கப்பட்டது", "Add Worker": "தொழிலாளரைச் சேர்", "Edit": "திருத்து", "Remove": "நீக்கு",
  "Add New Machine": "புதிய இயந்திரம் சேர்", "Machine ID": "இயந்திர ஐடி", "Machine Name": "இயந்திரப் பெயர்", "Connection": "இணைப்பு", "Online": "ஆன்லைன்", "Offline": "ஆஃப்லைன்", "No machines yet.": "இன்னும் இயந்திரங்கள் இல்லை.",
  "Current Status": "தற்போதைய நிலை", "Last Online": "கடைசியாக ஆன்லைனில்", "Assigned Workers": "நியமிக்கப்பட்ட தொழிலாளர்கள்", "Last Cleaning Status": "கடைசி சுத்தம் நிலை", "Cleaning Direction": "சுத்தம் செய்யும் திசை",
  "Last Activity": "கடைசி செயல்பாடு", "Cleaning Records": "சுத்தம் செய்த பதிவுகள்", "Worker": "தொழிலாளர்", "Cleaning Started": "சுத்தம் தொடங்கியது", "Cleaning Finished": "சுத்தம் முடிந்தது", "Direction": "திசை",
  "No record yet": "இன்னும் பதிவு இல்லை", "Never": "இதுவரை இல்லை", "MY ASSIGNED MACHINE": "எனக்கு நியமிக்கப்பட்ட இயந்திரம்", "Machine Connection Status": "இயந்திர இணைப்பு நிலை",
  "Current Recorded Cleaning Status": "பதிவான தற்போதைய சுத்தம் நிலை", "No cleaning recorded yet": "இன்னும் சுத்தம் பதிவு இல்லை", "Next trip": "அடுத்த பயணம்",
  "Start Cleaning": "சுத்தம் செய்யத் தொடங்கு", "Stop Cleaning": "சுத்தம் செய்வதை நிறுத்து", "Mark Cleaning Finished": "சுத்தம் முடிந்தது எனக் குறி",
  "Requests are recorded. This website cannot confirm that the machine physically moved.": "கோரிக்கைகள் பதிவு செய்யப்படும். இயந்திரம் உண்மையில் நகர்ந்ததை இந்த இணையதளம் உறுதிப்படுத்த முடியாது.",
  "My Latest Cleaning Record": "என் சமீபத்திய சுத்தம் பதிவு", "Last Cleaning Date": "கடைசி சுத்தம் தேதி", "Last Cleaning Time": "கடைசி சுத்தம் நேரம்", "No cleaning record available yet.": "சுத்தம் பதிவு இன்னும் இல்லை.",
  "Account Details": "கணக்கு விவரங்கள்", "Name": "பெயர்", "Account Role": "கணக்கு பங்கு", "Admin": "நிர்வாகி", "Assigned Machine ID": "நியமிக்கப்பட்ட இயந்திர ஐடி",
  "Change Password": "கடவுச்சொல்லை மாற்று", "Current Password": "தற்போதைய கடவுச்சொல்", "New Password": "புதிய கடவுச்சொல்", "Confirm New Password": "புதிய கடவுச்சொல்லை உறுதிசெய்", "Save Changes": "மாற்றங்களைச் சேமி",
  "Language": "மொழி", "Logout": "வெளியேறு", "Cleaning Flow": "சுத்தம் செய்யும் ஓட்டம்", "Started": "தொடங்கியது", "In the middle": "நடுவில்", "Almost there": "கிட்டத்தட்ட முடிந்தது", "Ended": "முடிந்தது", "Waiting for a sensor reading…": "சென்சார் அளவீட்டுக்காக காத்திருக்கிறது…", "Measured by an ultrasonic sensor. It is approximate.": "அல்ட்ராசோனிக் சென்சாரால் அளவிடப்பட்டது. இது தோராயமானது."
};
const t = k => LANG === "ta" && TA[k] || k;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const fmt = ms => ms ? new Date(ms).toLocaleString() : t("Never");
const dir = d => d === "BA" ? "B → A" : d === "AB" ? "A → B" : "—";
const kv = (k, v) => `<div class="row"><span class="muted">${t(k)}</span><b>${v}</b></div>`;
const pill = on => `<span class="pill ${on ? "ok" : "off"}">${t(on ? "Online" : "Offline")}</span>`;
const stat = (n, k, c) => `<div class="stat ${c}"><b>${n}</b>${t(k)}</div>`;
const langOpts = () => `<option value="en"${LANG === "en" ? " selected" : ""}>English</option><option value="ta"${LANG === "ta" ? " selected" : ""}>தமிழ்</option>`;
const logo = n => `<img class="hlogo" src="icon-192.png" width="${n}" height="${n}" alt="" style="border-radius:6px">`;
const FLOW = ["Started", "In the middle", "Almost there", "Ended"];
function roadMap(m) {
  if (!["Cleaning Started", "Emergency Stopped", "Replace Bin"].includes(m.status)) return "";
  const p = m.progress, done = m.status === "Replace Bin";
  return `<p class="muted">${dir(m.lastDir)}</p><ol class="road">${FLOW.map((x, i) => `<li class="${done || (i < 3 && (i === 0 || p >= [0, 50, 80][i])) ? "on" : ""}">${t(x)}</li>`).join("")}</ol>${p < 0 && !done ? '<p class="muted sm">⚠️ No sensor reading</p>' : ""}`;
}
const TABS = {
  admin: [["dash", "Dashboard", "🏠", "Dashboard"], ["workers", "Manage Workers", "👷", "Workers"], ["machines", "Manage Machines", "⚙️", "Machines"], ["details", "Machine Details & History", "📡", "Details"], ["chat", "Chat", "💬", "Chat"], ["settings", "Settings", "🔧", "Settings"]],
  worker: [["mine", "My Machine", "📡", "My Machine"], ["hist", "My History", "🕘", "My History"], ["mlog", "Machine", "🤖", "Machine"], ["chat", "Chat", "💬", "Chat"], ["settings", "Settings", "🔧", "Settings"]]
};

const run = async (action, data) => { try { await api(action, data); return true; } catch (e) { alert(e.message); if (!sess) login(); return false; } };

function login() {
  A.className = "";
  A.innerHTML = `<div class="lg"><div class="card login"><img src="logo.png" alt="Rin's DrainGuard360, Smart Drainage Cleaning System" style="width:100%;max-width:260px;background:#fff;border-radius:12px">
  <h3>${t("Login")}</h3>
  <input id="u" type="email" placeholder="${t("Email Address")}" autocomplete="username" autocapitalize="off" spellcheck="false">
  <div class="pw"><input id="p" type="password" placeholder="${t("Password")}" autocomplete="current-password"><button class="eye" type="button" data-a="eye" aria-label="Show or hide password">👁</button></div>
  <div id="err" class="err"></div><button data-a="login">${t("Login")}</button>
  <select data-a="lang" aria-label="Language">${langOpts()}</select></div></div>`;
}

const hm = ms => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const hideKey = () => "dghide_" + sess.email;
const hidden = () => JSON.parse(localStorage.getItem(hideKey()) || "[]");
const bubbles = l => { let day = ""; const gone = hidden(); return l.filter(m => !gone.includes(m.email + "|" + m.from + "|" + m.at)).map(m => { const d = new Date(m.at).toDateString(), h = d === day ? "" : `<div class="day">${d === new Date().toDateString() ? "Today" : d}</div>`; day = d; return h + `<div data-id="${esc(m.email)}|${m.from}|${m.at}" data-x="${esc(m.text)}" class="msg ${m.from === sess.role ? "me" : ""}">${m.from === "machine" ? "<b>🤖 Machine</b><br>" : ""}${esc(m.text)}<small>${m.edited ? "edited · " : ""}${hm(m.at)}</small></div>`; }).join("") || '<p class="muted">No messages yet.</p>'; };
const seen = e => "dgread_" + sess.email + "_" + e;
const rows = l => l.sort((a, b) => b.at - a.at).map(c => { const n = c.times.filter(x => x > (+localStorage.getItem(seen(c.email)) || 0)).length; return `<button class="row" data-a="open" data-e="${esc(c.email)}" data-n="${esc(c.name)}"><span class="av">${esc(c.name.charAt(0).toUpperCase())}</span><span class="mid"><b>${esc(c.name)}</b><em>${esc(c.text || "Tap to chat")}</em></span><span class="end">${c.at ? (new Date(c.at).toDateString() === new Date().toDateString() ? hm(c.at) : new Date(c.at).toLocaleDateString()) : ""}${n ? `<i>${n}</i>` : ""}</span></button>`; }).join("") || '<p class="muted">Add a worker first.</p>';
const down = () => { const m = $("#msgs"); if (m) m.scrollTop = m.scrollHeight; };
let chatName = "";
function read(l) { if (l.length) localStorage.setItem(seen(chatW || sess.email), l[l.length - 1].at); return l; }
const ask = () => { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); };
function toast(x) { const d = document.createElement("div"); d.className = "toast"; d.textContent = x; document.body.append(d); setTimeout(() => d.remove(), 5000); }
let checking = false, busy = 0;
async function inbox() {
  if (!sess || checking || busy) return; checking = true;
  try {
    const k = "dgseen_" + sess.email, r = await api("inbox", { after: +localStorage.getItem(k) || 0 });
    if (r.messages.length) {
      const m = r.messages[r.messages.length - 1], x = "💬 " + (m.from === "admin" ? "Admin" : m.from === "machine" ? "Machine" : m.email) + ": " + m.text;
      localStorage.setItem(k, m.at); toast(x);
      if (window.Notification && Notification.permission === "granted" && navigator.serviceWorker) (await navigator.serviceWorker.ready).showNotification("DrainGuard360", { body: x, icon: "icon-192.png" });
    }
    const m = $("#msgs"), L = $(".list");
    if ((tab === "chat" || tab === "mlog") && m) { const end = m.scrollHeight - m.scrollTop - m.clientHeight < 40, l = read((await api("chat", { email: chatW })).messages); m.innerHTML = bubbles(pick(l)); if (end) down(); }
    else if (tab === "chat" && L) L.innerHTML = rows((await api("chats")).chats);
  } catch (e) { if (!sess) login(); }
  checking = false;
}

// Worker: machine messages go in the Machine tab, Admin messages stay in Chat
const pick = l => sess.role === "admin" ? l : l.filter(m => (m.from === "machine") === (tab === "mlog"));
const views = {
  mlog: async () => {
    const r = await api("chat", {});
    setTimeout(down);
    return `<div class="card"><div id="msgs">${bubbles(pick(r.messages))}</div></div>`;
  },
  chat: async () => {
    const admin = sess.role === "admin";
    if (admin && !chatW) return `<div class="card list">${rows((await api("chats")).chats)}</div>`;
    const r = await api("chat", { email: chatW });
    setTimeout(down);
    return `<div class="card"><div class="top">${admin ? '<button class="small g" data-a="back">←</button>' : ""}<b>${esc(admin ? chatName : "Admin")}</b></div><div id="msgs">${bubbles(pick(read(r.messages)))}</div><button class="ghost" data-a="now">${admin ? "🧹 Clean now" : "⚠️ There is a problem"}</button><div class="bar"><input id="ct" maxlength="500" placeholder="Type a message"><button data-a="send">➤</button></div></div>`;
  },
  dash: async () => { const r = await api("summary"); return `<div class="grid">${stat(r.workers, "Total Workers", "c1")}${stat(r.machines, "Total Machines", "c2")}${stat(r.online, "Online Machines", "c3")}${stat(r.machines - r.online, "Offline Machines", "c5")}</div>`; },
  workers: async () => {
    const r = await api("workers"), opts = (sel, blank) => (blank && !sel ? '<option value="">—</option>' : "") + r.machines.map(m => `<option value="${esc(m.id)}"${m.id === sel ? " selected" : ""}>${esc(m.id)} – ${esc(m.name)}</option>`).join("");
    return `<div class="card"><h3>${t("Add New Worker")}</h3><input id="wn" placeholder="${t("Worker Name")}"><input id="we" type="email" placeholder="${t("Email")}" autocapitalize="off"><input id="wp" type="password" placeholder="${t("Worker Password")} (8+)"><select id="wm">${opts()}</select><button data-a="addw">${t("Add Worker")}</button></div>
    <div class="card tw"><table><tr><th>${t("Worker Name")}</th><th>${t("Email")}</th><th>${t("Assigned Machine")}</th><th>${t("Status")}</th><th>${t("Action")}</th></tr>${r.workers.filter(w => w.active).map(w => `<tr><td>${esc(w.name)}</td><td>${esc(w.email)}</td><td>${w.active ? `<select data-a="assign" data-e="${esc(w.email)}">${opts(w.machine, true)}</select>` : "—"}</td><td>${t(w.active ? "Active" : "Disabled")}</td><td>${w.active ? `<button class="small g" data-a="editw" data-e="${esc(w.email)}" data-n="${esc(w.name)}">${t("Edit")}</button> <button class="small g" title="Reset password" data-a="resetw" data-e="${esc(w.email)}">🔑</button> <button class="small" data-a="delw" data-e="${esc(w.email)}">${t("Remove")}</button>` : ""}</td></tr>`).join("")}</table></div>`;
  },
  machines: async () => {
    const r = await api("machines");
    return `<div class="card"><h3>${t("Add New Machine")}</h3><input id="mid" placeholder="${t("Machine ID")} (DG-001)"><input id="mn" placeholder="${t("Machine Name")}"><button data-a="addm">${t("Add New Machine")}</button></div>
    <div class="card tw"><table><tr><th>${t("Machine ID")}</th><th>${t("Machine Name")}</th><th>${t("Connection")}</th><th>${t("Action")}</th></tr>${r.machines.map(m => `<tr><td>${esc(m.id)}</td><td>${esc(m.name)}</td><td>${pill(m.online)}</td><td><button class="small g" data-a="editm" data-m="${esc(m.id)}" data-n="${esc(m.name)}">${t("Edit")}</button> <button class="small" data-a="delm" data-m="${esc(m.id)}">${t("Remove")}</button></td></tr>`).join("")}</table></div>`;
  },
  details: async () => {
    const list = (await api("machines")).machines;
    if (!list.length) return `<div class="card muted">${t("No machines yet.")}</div>`;
    if (!list.some(m => m.id === selM)) selM = list[0].id;
    const r = await api("details", { id: selM }), m = r.machine, last = r.records[0];
    return `<div class="card"><select data-a="selm">${list.map(x => `<option value="${esc(x.id)}"${x.id === selM ? " selected" : ""}>${esc(x.id)} – ${esc(x.name)}</option>`).join("")}</select></div>
    <div class="card"><h3>${esc(m.id)} – ${esc(m.name)} ${pill(m.online)}</h3>${kv("Machine ID", esc(m.id))}${kv("Current Status", t(m.online ? "Online" : "Offline"))}${kv("Last Online", fmt(m.lastOnline))}${kv("Assigned Workers", r.workers.map(esc).join(", ") || "—")}${kv("Last Cleaning Status", last ? esc(t(last.status)) : t("No record yet"))}${kv("Cleaning Direction", last ? dir(last.dir) : "—")}${kv("Last Activity", last ? fmt(last.finished || last.started) : t("No record yet"))}</div>
    <div class="card tw"><h3>${t("Cleaning Records")}</h3><table><tr><th>${t("Worker")}</th><th>${t("Machine ID")}</th><th>${t("Cleaning Started")}</th><th>${t("Cleaning Finished")}</th><th>${t("Direction")}</th><th>${t("Status")}</th></tr>${r.records.map(x => `<tr><td>${esc(x.worker)}</td><td>${esc(x.machine)}</td><td>${fmt(x.started)}</td><td>${x.finished ? fmt(x.finished) : "—"}</td><td>${dir(x.dir)}</td><td>${esc(t(x.status))}</td></tr>`).join("") || `<tr><td colspan="6" class="muted">${t("No record yet")}</td></tr>`}</table></div>`;
  },
  mine: async () => {
    const r = await api("myMachine"), m = r.machine; sess.machine = m.id;
    return `<div class="card"><p class="muted">${t("MY ASSIGNED MACHINE")}</p><h2>${esc(m.id)}</h2><p>${esc(m.name)}</p></div>
    <div class="card">${kv("Machine Connection Status", pill(m.online))}${kv("Current Recorded Cleaning Status", m.status ? esc(t(m.status)) : t("No cleaning recorded yet"))}${kv("Cleaning Direction", dir(r.lastDir))}${kv("Next trip", dir(m.nextDir))}${roadMap(m)}<div class="ctl">${m.status === "Emergency Stopped" ? '<button class="go" data-a="cmd" data-i="resume">🔁 Clear &amp; Start Again</button>' : m.status === "Replace Bin" ? '<h3>🗑️ Replace the Bin</h3><button class="go" data-a="cmd" data-i="bin">✔ Bin Replaced</button>' : m.status === "Cleaning Started" ? '<button class="bad" data-a="cmd" data-i="estop">🛑 Emergency Stop</button>' : `<button class="go" data-a="cmd" data-i="start">▶ ${t("Start Cleaning")}</button>`}</div>
    <p class="muted sm">${t("Requests are recorded. This website cannot confirm that the machine physically moved.")}</p></div>`;
  },
  hist: async () => {
    const r = (await api("myHistory")).record, ms = r && (r.finished || r.started);
    return `<div class="card"><h3>${t("My Latest Cleaning Record")}</h3>${r ? kv("Machine ID", esc(r.machine)) + kv("Last Cleaning Date", new Date(ms).toLocaleDateString()) + kv("Last Cleaning Time", new Date(ms).toLocaleTimeString()) : `<p class="muted">${t("No cleaning record available yet.")}</p>`}</div>`;
  },
  settings: async () => `<div class="card"><h3>${t("Account Details")}</h3>${kv("Name", esc(sess.name))}${kv("Email", esc(sess.email))}${kv("Account Role", t(sess.role === "admin" ? "Admin" : "Worker"))}${sess.role === "worker" ? kv("Assigned Machine ID", esc(sess.machine || "—")) : ""}</div>
    <div class="card"><h3>${t("Change Password")}</h3><input id="cp" type="password" placeholder="${t("Current Password")}"><input id="np" type="password" placeholder="${t("New Password")} (8+)"><input id="np2" type="password" placeholder="${t("Confirm New Password")}"><div id="err" class="err"></div><button data-a="chpw">${t("Save Changes")}</button></div>
    <div class="card"><h3>${t("Language")}</h3><select data-a="lang">${langOpts()}</select></div><button class="bad" data-a="logout">${t("Logout")}</button>`
};

async function fill(quiet) {
  const my = tab;
  try { const h = await views[tab](); if (my === tab && $("#content")) $("#content").innerHTML = h; }
  catch (e) { if (!quiet && my === tab && $("#content")) $("#content").innerHTML = `<div class="card err">${esc(e.message)}</div>`; if (!sess) login(); }
}
async function show() {
  if (!sess) return login();
  const tabs = TABS[sess.role];
  if (!tabs.some(x => x[0] === tab)) tab = tabs[0][0];
  A.className = "in";
  A.innerHTML = `<aside><div class="brand">${logo(34)}<b>Rin's DrainGuard360</b></div><nav>${tabs.map(x => `<button class="${x[0] === tab ? "on" : ""}" data-a="tab" data-i="${x[0]}"><i>${x[2]}</i><span class="lf">${t(x[1])}</span><span class="sf">${t(x[3])}</span></button>`).join("")}</nav></aside>
  <div class="mainc"><header><div><h2 class="pt">${logo(26)}${t(tabs.find(x => x[0] === tab)[1])}</h2><span class="muted sm">${t("Welcome")}, ${esc(sess.name)}</span></div><div class="top"><select data-a="lang" aria-label="Language">${langOpts()}</select><span class="av" title="${esc(sess.email)}">${esc(sess.name.charAt(0).toUpperCase())}</span></div></header><div id="content"><p class="muted">…</p></div></div>`;
  await fill();
}

A.onclick = async e => {
  const b = e.target.closest("button[data-a]"); if (!b) return;
  const a = b.dataset.a, D = b.dataset, v = id => $(id).value.trim();
  if (a === "eye") { const p = $("#p"); p.type = p.type === "password" ? "text" : "password"; return; }
  if (a === "open") { chatW = D.e; chatName = D.n; return fill(); }
  if (a === "back" || (a === "tab" && D.i === "chat")) chatW = "";
  if (a === "back") return fill();
  if (a === "now") { $("#ct").value = sess.role === "admin" ? "Please clean your machine now." : "There is a problem with my machine: "; $("#ct").focus(); return; }
  if (a === "send") { const x = v("#ct"); if (!x) return; const m = $("#msgs"); if (m) { m.insertAdjacentHTML("beforeend", `<div class="msg me">${esc(x)}<small>sending…</small></div>`); down(); } $("#ct").value = ""; if (await run("send", { email: chatW, text: x })) return fill(); const c = $("#ct"); if (c) c.value = x; return; }
  if (a === "resetw") { if (confirm("Send a password reset email to " + D.e + "?") && await run("resetPassword", { email: D.e })) alert("Email sent."); return; }
  if (a === "login") {
    ask();
    const email = v("#u"), password = $("#p").value;
    try { const r = await api("login", { email, password }); sess = { token: r.token, role: r.role, name: r.name, email: r.email, machine: r.machine }; localStorage.setItem("dgs", JSON.stringify(sess)); tab = ""; return show(); }
    catch (er) { $("#err").textContent = er.message; return; }
  }
  if (a === "logout") { try { await api("logout"); } catch (er) {} sess = null; localStorage.removeItem("dgs"); chatW = ""; return login(); }
  if (a === "tab") { tab = D.i; return show(); }
  if (a === "cmd") {
    const msg = { start: "Are the work area and surroundings clear, and have the required safety checks been completed?", resume: "Is the person safe and the area clear? The machine will move now.", bin: "Did you replace the bin?" }[D.i];
    if (msg && !confirm(msg)) return;   // Emergency Stop never waits for a question
    toast("⏳ Sending…"); if (await run("command", { type: D.i })) toast("✅ Sent. The machine reacts in a few seconds."); return fill();
  }
  if (a === "addw") { if (await run("addWorker", { name: v("#wn"), email: v("#we"), password: $("#wp").value, machine: $("#wm").value })) return fill(); return; }
  if (a === "editw") { const n = prompt(t("Worker Name"), D.n); if (n && n.trim() && await run("editWorker", { email: D.e, name: n })) return fill(); return; }
  if (a === "delw") { if (confirm("Are you sure you want to remove this worker?") && await run("removeWorker", { email: D.e })) return fill(); return; }
  if (a === "addm") { if (await run("addMachine", { id: v("#mid"), name: v("#mn") })) return fill(); return; }
  if (a === "editm") { const n = prompt(t("Machine Name"), D.n); if (n && n.trim() && await run("editMachine", { id: D.m, name: n })) return fill(); return; }
  if (a === "delm") { if (confirm("Are you sure you want to remove this machine?") && await run("removeMachine", { id: D.m })) return fill(); return; }
  if (a === "chpw") {
    const nw = $("#np").value, er = $("#err"); er.textContent = "";
    if (nw !== $("#np2").value) { er.textContent = "The new passwords do not match."; return; }
    try { await api("changePassword", { current: $("#cp").value, next: nw }); alert("Password changed."); $("#cp").value = $("#np").value = $("#np2").value = ""; }
    catch (x) { er.textContent = x.message; }
  }
};
A.onchange = async e => {
  const el = e.target.closest("select[data-a]"); if (!el) return;
  if (el.dataset.a === "lang") { LANG = el.value; localStorage.setItem("dglang", LANG); return sess ? show() : login(); }
  if (el.dataset.a === "selm") { selM = el.value; return fill(); }
  if (el.dataset.a === "assign") { if (el.value) await run("editWorker", { email: el.dataset.e, machine: el.value }); return fill(); }
};
A.onkeydown = e => { if (e.key === "Enter" && e.target.id === "p") A.querySelector("[data-a=login]").click(); };

if (navigator.serviceWorker) navigator.serviceWorker.register("sw.js");
show();
addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "ct") $("[data-a=send]").click(); });
setInterval(inbox, 5000);
setInterval(() => { if (sess && !busy && !document.hidden && ["dash", "mine", "details"].includes(tab) && !document.activeElement.matches("input,select")) fill(true); }, 5000);

// Long press (or right click) a message: Edit, Delete for me, Delete for everyone
document.head.insertAdjacentHTML("beforeend", "<style>.msg{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.sheet{position:fixed;inset:0;z-index:100;background:#0007;display:flex;align-items:flex-end}.sheet>div{width:100%;background:#fff;padding:12px;border-radius:16px 16px 0 0}.sheet button{width:100%;margin:4px 0}</style>");
function menu(el) {
  if ($(".sheet")) return;
  const id = el.dataset.id, old = el.dataset.x, [email, from, at] = id.split("|"), mine = from === sess.role;
  const box = document.createElement("div"), opened = Date.now();
  box.className = "sheet";
  box.innerHTML = `<div>${mine ? '<button data-m="edit">✏️ Edit</button>' : ""}<button class="ghost" data-m="me">Delete for me</button>${mine ? '<button class="bad" data-m="all">🗑️ Delete for everyone</button>' : ""}<button class="ghost" data-m="no">Cancel</button></div>`;
  document.body.append(box);
  box.onclick = async e => {
    if (Date.now() - opened < 400) return;   // ignore the finger lifting after the long press
    const c = e.target.dataset.m; if (!c && e.target !== box) return;
    box.remove();
    if (c === "me") localStorage.setItem(hideKey(), JSON.stringify([...hidden(), id]));
    else if (c === "all") { if (!confirm("Delete this message for everyone?") || !await run("delMsg", { email, at: +at })) return; }
    else if (c === "edit") { const x = prompt("Edit message", old); if (!x || !x.trim() || !await run("editMsg", { email, at: +at, text: x })) return; }
    else return;
    fill();
  };
}
let hold, from0;
const stop = () => clearTimeout(hold);
addEventListener("pointerdown", e => { const m = e.target.closest(".msg"); stop(); if (m) { from0 = [e.clientX, e.clientY]; hold = setTimeout(() => menu(m), 500); } });
addEventListener("pointermove", e => { if (from0 && Math.hypot(e.clientX - from0[0], e.clientY - from0[1]) > 10) stop(); });
["pointerup", "pointercancel"].forEach(n => addEventListener(n, stop));
addEventListener("contextmenu", e => { const m = e.target.closest(".msg"); if (m) { e.preventDefault(); stop(); menu(m); } });


// Speed feel: show a busy state at once, and pause background checks while a tap is being sent
document.head.insertAdjacentHTML("beforeend", "<style>button.busy{opacity:.55;pointer-events:none}button.busy::after{content:' …'}</style>");
const handleTap = A.onclick;
A.onclick = async e => {
  const b = e.target.closest("button[data-a]"); if (!b || b.classList.contains("busy")) return;
  if (["eye", "open", "back", "now"].includes(b.dataset.a)) return handleTap(e);
  busy++; b.classList.add("busy");
  try { await handleTap(e); } finally { busy--; b.classList.remove("busy"); }
};
