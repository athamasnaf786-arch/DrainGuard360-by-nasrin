// Paste into Extensions > Apps Script of your Google Sheet. Deploy as Web app: Execute as Me, Access: Anyone.
const REPORT_SHEET = "Form Responses 1";   // your Google Form response tab: Timestamp, Machine ID, Machine Status, Cleaning Progress, Remarks
const TOKEN = "change-me";                  // must match TOKEN in the ESP32 sketch (secret)
const CMD_TOKEN = "change-me-too";          // must match CMD_TOKEN in config.js (not secret, only a basic barrier)

const sh_ = n => { const ss = SpreadsheetApp.getActiveSpreadsheet(); return ss.getSheetByName(n) || ss.insertSheet(n); };
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function doGet(e) {
  const p = e.parameter, a = p.action || "getAll";
  if (a === "save" && ["workers", "schedules"].includes(p.key)) {
    const s = sh_("Store"), d = s.getDataRange().getValues(), r = d.findIndex(x => x[0] === p.key);
    if (r < 0) s.appendRow([p.key, p.value]); else s.getRange(r + 1, 2).setValue(p.value);
    return out_({ ok: true });
  }
  if (a === "report") {
    if (p.token !== TOKEN) return out_({ ok: false, error: "bad token" });
    sh_(REPORT_SHEET).appendRow([new Date(), p.machineId, p.status, p.progress, p.remarks]);
    return out_({ ok: true });
  }
  if (a === "command") {   // Start / Stop / Emergency Stop / Return to A from the dashboard
    if (p.token !== CMD_TOKEN || !["start", "stop", "estop", "home"].includes(p.cmd)) return out_({ ok: false, error: "refused" });
    const s = sh_("Store"), d = s.getDataRange().getValues(), r = d.findIndex(x => x[0] === "command"), v = JSON.stringify({ cmd: p.cmd, id: Date.now() });
    if (r < 0) s.appendRow(["command", v]); else s.getRange(r + 1, 2).setValue(v);
    return out_({ ok: true });
  }
  if (a === "poll") {      // the ESP32 asks for the latest command
    if (p.token !== TOKEN) return out_({ ok: false });
    const row = sh_("Store").getDataRange().getValues().find(x => x[0] === "command");
    const c = row ? JSON.parse(row[1]) : {};
    if (c.id) c.age = Date.now() - c.id;
    return out_(c);
  }
  const o = {};
  sh_("Store").getDataRange().getValues().forEach(x => { if (x[0]) try { o[x[0]] = JSON.parse(x[1]); } catch (_) {} });
  const r = sh_(REPORT_SHEET).getDataRange().getValues();
  if (r.length > 1) {
    const l = r[r.length - 1], old = Date.now() - new Date(l[0]) > 5 * 60 * 1000;
    o.machine = { id: l[1], status: old ? "Offline" : l[2], progress: parseInt(l[3]) || 0, remarks: l[4], time: new Date(l[0]).toLocaleString() };
  }
  return out_(o);
}
