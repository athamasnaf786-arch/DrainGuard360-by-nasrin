// DrainGuard360 backend. Deploy as Web app: Execute as Me, Who has access: Anyone.
const SHEET_ID = "1dMmJtBDyz6MfBmZ2XCaCyEeuyWwtnPUyXYA2WW-3Gdg";
const OFFLINE_MS = 30000;          // no heartbeat for this long = Offline (the ESP32 sends one every 5 s)
const HEAD = {
  Messages: ["Worker", "From", "Text", "At"],
  Workers: ["WorkerID", "Name", "Salt", "PasswordHash", "CreatedAt", "Disabled"],
  Assignments: ["Worker ID", "Machine ID", "Assigned At", "Status"],
  Machines: ["MachineID", "Name", "LastHeartbeat", "NextDirection", "Status", "UpdatedAt", "Stage"],
  Commands: ["CommandID", "WorkerID", "MachineID", "Command", "CreatedAt", "Status", "AcknowledgedAt"],
  CleaningHistory: ["RecordID", "WorkerID", "MachineID", "StartedAt", "CompletedAt", "Status", "Remarks"]
};
const P = () => PropertiesService.getScriptProperties(), CH = () => CacheService.getScriptCache();
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const fail_ = m => { throw new Error(m); };
const tab_ = n => { const ss = SpreadsheetApp.openById(SHEET_ID), s = ss.getSheetByName(n) || ss.insertSheet(n); if (s.getLastRow() === 0) s.appendRow(HEAD[n]); return s; };
const all_ = n => tab_(n).getDataRange().getValues().slice(1).filter(r => r[0] !== "");
const same_ = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const find_ = (n, col, v) => { const s = tab_(n), d = s.getDataRange().getValues(); for (let i = 1; i < d.length; i++) if (same_(d[i][col], v)) return { s, r: i + 1, v: d[i] }; return null; };
const hash_ = (salt, pw) => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + pw, Utilities.Charset.UTF_8).map(b => ("0" + (b & 255).toString(16)).slice(-2)).join("");
const dis_ = r => r[5] === true || String(r[5]).toUpperCase() === "TRUE";
const machineOf_ = email => { const a = all_("Assignments").find(r => same_(r[0], email) && r[3] === "Active"); return a ? String(a[1]) : ""; };
const mach_ = r => { const hb = Number(r[2]) || 0; return { id: String(r[0]), name: String(r[1]), online: hb > 0 && Date.now() - hb <= OFFLINE_MS, lastOnline: hb, status: String(r[4] || ""), nextDir: String(r[3] || "AB"), stage: r[6] === "" || r[6] === undefined ? -1 : Number(r[6]) }; };
const rec_ = r => r && { worker: String(r[1]), machine: String(r[2]), started: Number(r[3]) || 0, finished: Number(r[4]) || 0, status: String(r[5]), dir: String(r[6]) };
const lastRec_ = (col, v) => { const d = all_("CleaningHistory"); for (let i = d.length - 1; i >= 0; i--) if (same_(d[i][col], v)) return d[i]; return null; };

// RUN THIS ONCE: type your admin password below, press Run, then delete the password from the code again.
function setupAdmin() {
  const EMAIL = "nasrin@gmail.com", NAME = "Nasrin", PASSWORD = "TYPE-YOUR-PASSWORD-HERE";
  if (PASSWORD.length < 8 || PASSWORD.startsWith("TYPE-")) throw new Error("Type your own password (8+ characters) first.");
  const salt = Utilities.getUuid();
  P().setProperties({ ADMIN_EMAIL: EMAIL.toLowerCase(), ADMIN_NAME: NAME, ADMIN_SALT: salt, ADMIN_HASH: hash_(salt, PASSWORD) });
  if (!P().getProperty("DEVICE_KEY")) P().setProperty("DEVICE_KEY", Utilities.getUuid() + Utilities.getUuid());
  Logger.log("Admin is ready. DEVICE KEY for the ESP32: " + P().getProperty("DEVICE_KEY"));
}

// Logins stay until Logout. A removed worker is blocked at once.
function session_(t) {
  const v = t && P().getProperty("s_" + t); if (!v) return null;
  const s = JSON.parse(v);
  if (s.role === "worker") { const w = find_("Workers", 0, s.email); if (!w || dis_(w.v)) return null; }
  return s;
}
function endSessions_(email, keep) {
  const all = P().getProperties();
  Object.keys(all).forEach(k => { if (k.indexOf("s_") === 0 && k !== "s_" + keep && same_(JSON.parse(all[k]).email, email)) P().deleteProperty(k); });
}
function chat_(a, d, s) {
  const who = s.role === "admin" ? String(d.email || "").toLowerCase() : s.email;
  const msg = r => ({ email: String(r[0]), from: String(r[1]), text: String(r[2]), at: Number(r[3]) });
  if (a === "send") {
    const text = String(d.text || "").trim().slice(0, 500), w = find_("Workers", 0, who);
    if (!text) fail_("Type a message.");
    if (!w || dis_(w.v)) fail_("Choose a worker.");
    tab_("Messages").appendRow([who, s.role, "'" + text, Date.now()]);
    return { ok: true };
  }
  if (a === "chats") {
    if (s.role !== "admin") fail_("Admin only.");
    const all = all_("Messages").map(msg);
    return { ok: true, chats: all_("Workers").filter(w => !dis_(w)).map(w => {
      const m = all.filter(x => same_(x.email, w[0])), l = m[m.length - 1];
      return { email: String(w[0]), name: String(w[1]), text: l ? l.text : "", at: l ? l.at : 0, times: m.filter(x => x.from === "worker").slice(-20).map(x => x.at) };
    }) };
  }
  if (a === "chat") return { ok: true, messages: all_("Messages").filter(r => same_(r[0], who)).slice(-50).map(msg) };
  return { ok: true, messages: all_("Messages").filter(r => r[1] !== s.role && Number(r[3]) > (Number(d.after) || 0) && (s.role === "admin" || same_(r[0], s.email))).slice(-20).map(msg) };
}
function need_(t) { return session_(t) || fail_("Please log in again."); }

function login_(d) {
  const email = String(d.email || "").trim().toLowerCase(), pw = String(d.password || ""), fk = "f_" + email, fails = +CH().get(fk) || 0;
  if (fails >= 5) fail_("Too many attempts. Please try again in 15 minutes.");
  const bad = () => { CH().put(fk, String(fails + 1), 900); fail_("Invalid email or password. Please try again."); };
  let s;
  if (email && email === P().getProperty("ADMIN_EMAIL")) {
    if (hash_(P().getProperty("ADMIN_SALT"), pw) !== P().getProperty("ADMIN_HASH")) bad();
    s = { role: "admin", email, name: P().getProperty("ADMIN_NAME") || "Admin" };
  } else {
    const w = find_("Workers", 0, email);
    if (!w || hash_(String(w.v[2]), pw) !== String(w.v[3])) bad();
    if (dis_(w.v)) fail_("This account is disabled. Please contact the Admin.");
    s = { role: "worker", email, name: String(w.v[1]) };
  }
  CH().remove(fk);
  const token = Utilities.getUuid() + Utilities.getUuid();
  P().setProperty("s_" + token, JSON.stringify(s));
  return { ok: true, token, ...s, machine: s.role === "worker" ? machineOf_(email) : "" };
}

function chpw_(d) {
  const s = need_(d.token), nw = String(d.next || ""), salt = Utilities.getUuid();
  if (nw.length < 8) fail_("The new password must be at least 8 characters.");
  if (s.role === "admin") {
    if (hash_(P().getProperty("ADMIN_SALT"), String(d.current)) !== P().getProperty("ADMIN_HASH")) fail_("The current password is wrong.");
    P().setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hash_(salt, nw) });
  } else {
    const w = find_("Workers", 0, s.email);
    if (!w || hash_(String(w.v[2]), String(d.current)) !== String(w.v[3])) fail_("The current password is wrong.");
    w.s.getRange(w.r, 3, 1, 2).setValues([[salt, hash_(salt, nw)]]);
  }
  endSessions_(s.email, d.token);
  return { ok: true };
}

function admin_(a, d) {
  if (a === "summary") { const m = all_("Machines").map(mach_); return { ok: true, workers: all_("Workers").filter(r => !dis_(r)).length, machines: m.length, online: m.filter(x => x.online).length }; }
  if (a === "workers") return { ok: true, machines: all_("Machines").map(r => ({ id: String(r[0]), name: String(r[1]) })), workers: all_("Workers").map(r => ({ email: String(r[0]), name: String(r[1]), machine: machineOf_(String(r[0])), active: !dis_(r) })) };
  if (a === "addWorker") {
    const email = String(d.email || "").trim().toLowerCase(), name = String(d.name || "").trim(), pw = String(d.password || "");
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || pw.length < 8) fail_("Enter a name, a valid email and a password of at least 8 characters.");
    const old = find_("Workers", 0, email);
    if ((old && !dis_(old.v)) || email === P().getProperty("ADMIN_EMAIL")) fail_("This email is already registered.");
    if (!find_("Machines", 0, d.machine || "")) fail_("Select a machine.");
    const salt = Utilities.getUuid();
    const row = [email, name, salt, hash_(salt, pw), Date.now(), false];
    if (old) old.s.getRange(old.r, 1, 1, 6).setValues([row]); else tab_("Workers").appendRow(row);
    tab_("Assignments").appendRow([email, String(d.machine), Date.now(), "Active"]);
    return { ok: true };
  }
  if (a === "editWorker") {
    const w = find_("Workers", 0, d.email || ""); if (!w) fail_("Worker not found.");
    if (String(d.name || "").trim()) w.s.getRange(w.r, 2).setValue(String(d.name).trim());
    if (d.machine) {
      if (!find_("Machines", 0, d.machine)) fail_("Machine not found.");
      const as = tab_("Assignments"), x = as.getDataRange().getValues().findIndex((r, i) => i > 0 && same_(r[0], d.email) && r[3] === "Active");
      if (x > 0) as.getRange(x + 1, 2, 1, 2).setValues([[String(d.machine), Date.now()]]); else as.appendRow([String(d.email).toLowerCase(), String(d.machine), Date.now(), "Active"]);
    }
    return { ok: true };
  }
  if (a === "resetPassword") {
    const w = find_("Workers", 0, d.email || ""), pw = String(d.password || ""), salt = Utilities.getUuid();
    if (!w) fail_("Worker not found.");
    if (pw.length < 8) fail_("The password must be at least 8 characters.");
    w.s.getRange(w.r, 3, 1, 2).setValues([[salt, hash_(salt, pw)]]);
    endSessions_(d.email);
    return { ok: true };
  }
  if (a === "removeWorker") {
    const w = find_("Workers", 0, d.email || ""); if (!w) fail_("Worker not found.");
    w.s.getRange(w.r, 6).setValue(true);
    endSessions_(d.email);
    const as = tab_("Assignments");
    as.getDataRange().getValues().forEach((r, i) => { if (i > 0 && same_(r[0], d.email) && r[3] === "Active") as.getRange(i + 1, 4).setValue("Ended"); });
    return { ok: true };
  }
  if (a === "machines") return { ok: true, machines: all_("Machines").map(mach_) };
  if (a === "addMachine") {
    const id = String(d.id || "").trim(), name = String(d.name || "").trim();
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(id) || !name) fail_("Enter a machine ID (letters, numbers, - or _) and a name.");
    if (find_("Machines", 0, id)) fail_("This machine ID already exists.");
    tab_("Machines").appendRow([id, name, 0, "AB", "", Date.now()]);
    return { ok: true };
  }
  if (a === "editMachine") {
    const m = find_("Machines", 0, d.id || ""); if (!m) fail_("Machine not found.");
    if (!String(d.name || "").trim()) fail_("Enter a name.");
    m.s.getRange(m.r, 2).setValue(String(d.name).trim());
    return { ok: true };
  }
  if (a === "removeMachine") {
    const m = find_("Machines", 0, d.id || ""); if (!m) fail_("Machine not found.");
    if (all_("Assignments").some(r => same_(r[1], d.id) && r[3] === "Active")) fail_("Workers are assigned to this machine. Move or remove them first.");
    m.s.deleteRow(m.r);
    return { ok: true };
  }
  if (a === "details") {
    const m = find_("Machines", 0, d.id || ""); if (!m) fail_("Machine not found.");
    const names = {}; all_("Workers").forEach(r => names[String(r[0]).toLowerCase()] = String(r[1]));
    const nm = e => names[String(e).toLowerCase()] || String(e);
    return { ok: true, machine: mach_(m.v),
      workers: all_("Assignments").filter(r => same_(r[1], d.id) && r[3] === "Active").map(r => nm(r[0])),
      records: all_("CleaningHistory").filter(r => same_(r[2], d.id)).slice(-30).reverse().map(r => ({ ...rec_(r), worker: nm(r[1]) })) };
  }
  fail_("Unknown action.");
}

function worker_(a, d, s) {
  if (a === "myHistory") return { ok: true, record: rec_(lastRec_(1, s.email)) };
  const mid = machineOf_(s.email);
  if (!mid) fail_("No machine is assigned to you. Ask the Admin.");
  const m = find_("Machines", 0, mid); if (!m) fail_("Machine not found.");
  const mc = mach_(m.v);
  if (a === "myMachine") { const l = rec_(lastRec_(2, mid)); return { ok: true, machine: mc, lastDir: l ? l.dir : "" }; }
  if (a !== "command") fail_("Unknown action.");
  const now = Date.now(), cmd = c => tab_("Commands").appendRow([Utilities.getUuid(), s.email, mid, c, now, "PENDING", ""]);
  const online = () => { if (!mc.online) fail_("Machine is Offline. Request not accepted."); };
  if (d.type === "start") {
    online();
    if (mc.status === "Cleaning Started") fail_("Cleaning is already started. Press Mark Cleaning Finished first.");
    const dir = mc.nextDir === "BA" ? "BA" : "AB";
    tab_("CleaningHistory").appendRow([Utilities.getUuid(), s.email, mid, now, "", "Cleaning Started", dir]);
    cmd("START_" + dir);
    m.s.getRange(m.r, 4, 1, 3).setValues([[dir === "AB" ? "BA" : "AB", "Cleaning Started", now]]);
    m.s.getRange(m.r, 7).setValue("");   // forget the old stage until the sensor reports again
  } else if (d.type === "stop") { online(); cmd("STOP"); }
  else if (d.type === "finish") {
    if (mc.status !== "Cleaning Started") fail_("There is no cleaning to finish.");
    const h = tab_("CleaningHistory"), dd = h.getDataRange().getValues();
    for (let i = dd.length - 1; i > 0; i--) if (same_(dd[i][2], mid) && dd[i][5] === "Cleaning Started") { h.getRange(i + 1, 5, 1, 2).setValues([[now, "Cleaning Finished"]]); break; }
    m.s.getRange(m.r, 5, 1, 2).setValues([["Cleaning Finished", now]]);
  } else fail_("Unknown request.");
  return { ok: true };
}

function doPost(e) {   // the website
  try {
    const d = JSON.parse(e.postData.contents), a = d.action;
    if (a === "login") return out_(login_(d));
    if (a === "logout") { P().deleteProperty("s_" + d.token); return out_({ ok: true }); }
    if (a === "changePassword") return out_(chpw_(d));
    const s = need_(d.token);
    if (["send", "chat", "chats", "inbox"].indexOf(a) >= 0) return out_(chat_(a, d, s));
    return out_(s.role === "admin" ? admin_(a, d) : worker_(a, d, s));
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}

function doGet(e) {    // the ESP32 heartbeat (also returns the next waiting command)
  const p = e.parameter;
  try {
    if (p.action !== "heartbeat") return out_({ ok: true, service: "DrainGuard360" });
    if (!P().getProperty("DEVICE_KEY") || p.key !== P().getProperty("DEVICE_KEY")) fail_("Device authentication failed.");
    const m = find_("Machines", 0, p.machine || ""); if (!m) fail_("Unknown machine.");
    const now = Date.now(), cs = tab_("Commands"), n = cs.getLastRow();
    m.s.getRange(m.r, 3).setValue(now);
    if (p.stage !== undefined && p.stage !== "") m.s.getRange(m.r, 7).setValue(Number(p.stage));
    if (n < 2) return out_({ ok: true });
    const from = Math.max(2, n - 29), d = cs.getRange(from, 1, n - from + 1, 7).getValues();
    let pick = null;
    d.forEach((r, i) => {
      if (p.ack && String(r[0]) === p.ack && r[5] === "PENDING") cs.getRange(from + i, 6, 1, 2).setValues([["ACKNOWLEDGED", now]]);
      else if (r[5] === "PENDING" && same_(r[2], p.machine) && now - Number(r[4]) < 60000 && (!pick || r[3] === "STOP")) pick = r;
    });
    return out_(pick ? { ok: true, id: String(pick[0]), cmd: String(pick[3]) } : { ok: true });
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}
