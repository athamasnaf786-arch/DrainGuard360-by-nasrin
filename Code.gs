/**
 * DrainGuard360 telemetry-only Apps Script starter.
 * This endpoint records verified device heartbeats/reports. It deliberately
 * does NOT expose public worker/admin login or real motor-control endpoints.
 * Store DG_DEVICE_TOKEN in Script Properties before deployment.
 */
const DG_REPORT_SHEET = 'MachineReports';
const DG_OFFLINE_MS = 10000;
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'health') return json_({ok:true,service:'DrainGuard360 telemetry',time:Date.now()});
  if (p.action === 'report') return report_(p);
  if (p.action === 'status') return status_();
  return json_({ok:false,error:'Unsupported action'});
}
function json_(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON)}
function report_(p){
  const token=PropertiesService.getScriptProperties().getProperty('DG_DEVICE_TOKEN');
  if(!token || p.token!==token) return json_({ok:false,error:'Unauthorised device'});
  if(!p.machineId) return json_({ok:false,error:'Missing machineId'});
  const ss=SpreadsheetApp.getActiveSpreadsheet();
  let sh=ss.getSheetByName(DG_REPORT_SHEET); if(!sh) sh=ss.insertSheet(DG_REPORT_SHEET);
  if(sh.getLastRow()===0) sh.appendRow(['Timestamp','MachineID','DeviceStatus','CleaningStatus','Remarks']);
  sh.appendRow([new Date(),p.machineId,String(p.status||'ONLINE'),String(p.cleaning||'UNKNOWN'),String(p.remarks||'Heartbeat')]);
  return json_({ok:true,receivedAt:Date.now()});
}
function status_(){
  const sh=SpreadsheetApp.getActiveSpreadsheet().getSheetByName(DG_REPORT_SHEET);
  if(!sh||sh.getLastRow()<2) return json_({ok:true,machines:[]});
  const rows=sh.getDataRange().getValues().slice(1), latest={};
  rows.forEach(r=>{const id=String(r[1]);if(id && (!latest[id]||new Date(r[0])>new Date(latest[id][0])))latest[id]=r;});
  const now=Date.now();
  return json_({ok:true,machines:Object.keys(latest).map(id=>{const r=latest[id],age=now-new Date(r[0]).getTime();return {id,connection:age<=DG_OFFLINE_MS?'ONLINE':'OFFLINE',ageMs:age,cleaning:r[3],remarks:r[4],lastHeartbeat:new Date(r[0]).toISOString()};})});
}
