// DrainGuard360 backend. Paste into script.google.com. Deploy as Web app: Execute as Me, Access: Anyone.
const SHEET_ID = "1dMmJtBDyz6MfBmZ2XCaCyEeuyWwtnPUyXYA2WW-3Gdg";
const REPORT_SHEET = "Form Responses 1";   // Form response tab: Timestamp, Machine ID, Machine Status, Cleaning Progress, Remarks
const TOKEN = "drain360device";            // same as TOKEN in the ESP32 sketch (secret)
const CMD_TOKEN = "drain360cmd";           // same as CMD_TOKEN in config.js

const sh_ = n => { const ss = SpreadsheetApp.openById(SHEET_ID); return ss.getSheetByName(n) || ss.insertSheet(n); };
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const ID_ = /^[A-Za-z0-9_-]{1,30}$/;

function put_(key, value) {
  const s = sh_("Store"), r = s.getDataRange().getValues().findIndex(x => x[0] === key);
  if (r < 0) s.appendRow([key, value]); else s.getRange(r + 1, 2).setValue(value);
}

function doGet(e) {
  const p = e.parameter, a = p.action || "getAll";
  if (a === "save" && ["workers", "machines", "admin"].includes(p.key)) { put_(p.key, p.value); return out_({ ok: true }); }
  if (a === "report") {
    if (p.token !== TOKEN) return out_({ ok: false, error: "bad token" });
    sh_(REPORT_SHEET).appendRow([new Date(), p.machineId, p.status, p.progress, p.remarks]);
    return out_({ ok: true });
  }
  if (a === "command") {   // dashboard buttons: start / stop / estop / home for one machine
    if (p.token !== CMD_TOKEN || !ID_.test(p.machine || "") || !["start", "stop", "estop", "home"].includes(p.cmd)) return out_({ ok: false, error: "refused" });
    put_("command:" + p.machine, JSON.stringify({ cmd: p.cmd, id: Date.now() }));
    return out_({ ok: true });
  }
  if (a === "poll") {      // the ESP32 asks for the latest command of its own machine
    if (p.token !== TOKEN || !ID_.test(p.machine || "")) return out_({ ok: false });
    const row = sh_("Store").getDataRange().getValues().find(x => x[0] === "command:" + p.machine);
    const c = row ? JSON.parse(row[1]) : {};
    if (c.id) c.age = Date.now() - c.id;
    return out_(c);
  }
  if (a === "status") return out_({ status: status_() });   // light call used by the dashboard every 10 s
  const o = {};
  sh_("Store").getDataRange().getValues().forEach(x => { if (x[0] && !String(x[0]).startsWith("command")) try { o[x[0]] = JSON.parse(x[1]); } catch (_) {} });
  o.status = status_();
  return out_(o);
}

function status_() {   // per machine: newest report + last finished cleaning; reads only the last 500 rows
  const s = sh_(REPORT_SHEET), n = s.getLastRow(), st = {}, END = ["Done", "Stopped", "Emergency stop", "Error"];
  if (n < 2) return st;
  const from = Math.max(2, n - 499), r = s.getRange(from, 1, n - from + 1, 5).getValues();
  for (let i = r.length - 1; i >= 0; i--) {
    const l = r[i], id = String(l[1]), ms = +new Date(l[0]);
    if (!id) continue;
    const x = st[id] = st[id] || { id, online: Date.now() - ms <= 300000, state: String(l[2]), progress: parseInt(l[3]) || 0, remarks: String(l[4] || ""), time: ms, last: null };
    if (!x.last && END.includes(String(l[2]))) x.last = { status: String(l[2]), remarks: String(l[4] || ""), time: ms };
  }
  return st;
}
