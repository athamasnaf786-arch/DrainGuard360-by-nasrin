// Firebase backend. app.js calls api(action, data), same as before.
firebase.initializeApp(FIREBASE_CONFIG);
const AU = firebase.auth(), DB = firebase.database();
const AU2 = firebase.initializeApp(FIREBASE_CONFIG, "second").auth();   // creates workers without logging Admin out
AU2.setPersistence(firebase.auth.Auth.Persistence.NONE);
let offset = 0, watched = [], timer;
DB.ref(".info/serverTimeOffset").on("value", s => offset = s.val() || 0);
const now = () => Date.now() + offset;
const ran = m => (m.runMs || 0) + (m.runAt ? now() - m.runAt : 0);   // time the motor has run, for the road map
const ready = new Promise(ok => { const off = AU.onAuthStateChanged(u => { off(); ok(u); }); });
const val = async p => (await DB.ref(p).get()).val();
const no = m => { throw new Error(m); };
const list = o => Object.entries(o || {}).map(([key, v]) => ({ key, ...v }));
const msgs = o => list(o).sort((a, b) => a.at - b.at);
const workers = async () => list(await val("workers"));
const byEmail = async e => (await workers()).find(w => w.email === String(e).toLowerCase()) || no("Worker not found.");

function watch() {
  watched.forEach(r => r.off()); watched = [];
  if (!sess) return;
  const uid = AU.currentUser.uid, m = sess.machine;
  const paths = sess.role === "admin" ? ["chats", "machines"] : ["chats/" + uid, "machines/" + m, "device/" + m + "/state", "device/" + m + "/trip", "device/" + m + "/progress"];
  paths.forEach(p => { const r = DB.ref(p); watched.push(r); r.on("value", () => {
    clearTimeout(timer);
    timer = setTimeout(() => { inbox(); if (["dash", "mine", "details"].includes(tab) && !document.activeElement.matches("input,select")) fill(true); }, 250);
  }, () => {}); });
}
ready.then(u => { if (u && sess) watch(); });

// Reads the ESP32 status and moves the machine to the right state
async function sync(id) {
  let [m, d, c] = await Promise.all([val("machines/" + id), val("device/" + id), val("commands/" + id)]);
  if (!m) no("Machine not found.");
  d = d || {};
  const online = !!d.at && now() - d.at <= 15000;
  let st = "";
  if (m.trip && d.trip === m.trip) {
    const waiting = c && d.ack !== c.id && now() - c.at < 60000;
    if (d.state === "done" && ["Cleaning Started", "Emergency Stopped"].includes(m.status)) st = "Replace Bin";
    else if (d.state === "stopped" && m.status === "Cleaning Started" && !waiting) st = "Emergency Stopped";
    else if (d.state === "lost" && m.status === "Cleaning Started") st = "Power Lost";
  }
  if (st && sess.role === "worker") {
    const up = { ["machines/" + id + "/status"]: st, ["trips/" + id + "/" + m.trip + "/status"]: st };
    if (st === "Replace Bin") up["trips/" + id + "/" + m.trip + "/finished"] = now();
    if (st === "Power Lost") up["machines/" + id + "/nextDir"] = m.lastDir;
    Object.assign(up, { [`machines/${id}/runMs`]: ran(m), [`machines/${id}/runAt`]: 0 });
    m.runMs = ran(m); m.runAt = 0;
    await DB.ref().update(up); m.status = st;
  }
  if (sess.role === "worker" && m.trip) {   // machine messages for the worker who started the trip
    const text = { "Replace Bin": "Replace the bin.", "Emergency Stopped": "Emergency stop done. Machine stopped.", "Power Lost": "Machine lost power. Check the rake before you start." }[m.status];
    if (text && await val("trips/" + id + "/" + m.trip + "/worker") === AU.currentUser.uid) say(text, m.trip + "_" + m.status.replace(/ /g, ""));
  }
  return { id, name: m.name, online, lastOnline: d.at || 0, status: m.status || "", nextDir: m.nextDir || "AB", lastDir: m.lastDir || "", trip: m.trip || "", runMs: ran(m), progress: online ? d.progress ?? -1 : -1 };
}
function say(text, key) {   // the rules refuse a second write, so no duplicates
  const r = DB.ref("chats/" + AU.currentUser.uid);
  (key ? r.child(key) : r.push()).set({ from: "machine", text, at: now() }).catch(() => {});
}

async function api(action, d = {}) {
  try { return { ok: true, ...await (ACT[action] || no)(d) }; }
  catch (e) {
    if (/PERMISSION_DENIED|permission_denied/.test(e.message)) no("Not allowed. Check the database rules.");
    if (/auth\/(invalid|wrong|user-not)/.test(e.code)) no("Invalid email or password.");
    if (e.code === "auth/too-many-requests") no("Too many attempts. Try again later.");
    throw e;
  }
}
async function me() {
  await ready;
  if (!AU.currentUser) { sess = null; localStorage.removeItem("dgs"); no("Please log in again."); }
  return AU.currentUser.uid;
}
const admin = async () => (await me()) === ADMIN_UID || no("Admin only.");
const chatId = async d => sess.role === "admin" ? (await me(), d.email || chatW) : me();
async function mine() {
  const w = await val("workers/" + await me());
  if (!w || !w.active) { await AU.signOut(); sess = null; localStorage.removeItem("dgs"); no("This account is disabled. Please log in again."); }
  return w;
}
async function ownMsg(d) {
  const uid = await chatId(d), x = msgs(await val("chats/" + uid)).find(m => m.at === d.at && m.from === sess.role) || no("You can change only your own message.");
  return DB.ref("chats/" + uid + "/" + x.key);
}

const ACT = {
  async login({ email, password }) {
    const { user } = await AU.signInWithEmailAndPassword(email, password);
    let s = { role: "admin", name: ADMIN_NAME, machine: "" };
    if (user.uid !== ADMIN_UID) {
      const w = await val("workers/" + user.uid).catch(() => null);
      if (!w || !w.active) { await AU.signOut(); no("This account is disabled. Please contact the Admin."); }
      s = { role: "worker", name: w.name, machine: w.machine };
    }
    s = { token: "fb", email: user.email, ...s };
    setTimeout(watch, 500);
    return s;
  },
  async logout() { watched.forEach(r => r.off()); await AU.signOut(); },
  async changePassword({ current, next }) {
    await me(); if (next.length < 8) no("The new password must be at least 8 characters.");
    const u = AU.currentUser;
    await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, current));
    await u.updatePassword(next);
  },
  async send(d) {
    const uid = await chatId(d), text = String(d.text).trim().slice(0, 500);
    await DB.ref("chats/" + uid).push({ from: sess.role, text, at: now() });
  },
  async chat(d) {
    const uid = await chatId(d);
    return { messages: msgs(await val("chats/" + uid)).filter(m => sess.role !== "admin" || m.from !== "machine").slice(-50).map(m => ({ ...m, email: uid })) };
  },
  async chats() {
    await admin(); const all = await val("chats") || {};
    return { chats: (await workers()).filter(w => w.active).map(w => {
      const m = msgs(all[w.key]).filter(x => x.from !== "machine"), l = m[m.length - 1];
      return { email: w.key, name: w.name, text: l ? l.text : "", at: l ? l.at : 0, times: m.filter(x => x.from === "worker").slice(-20).map(x => x.at) };
    }) };
  },
  async inbox({ after }) {
    const uid = await me(); let all;
    if (sess.role === "admin") all = (await workers()).length ? Object.entries(await val("chats") || {}) : [];
    else all = [[uid, await val("chats/" + uid)]];
    const names = sess.role === "admin" ? Object.fromEntries((await workers()).map(w => [w.key, w.name])) : {};
    return { messages: all.flatMap(([k, o]) => msgs(o).map(m => ({ ...m, email: names[k] || k }))).filter(m => m.from !== sess.role && m.at > after && (sess.role !== "admin" || m.from !== "machine")).sort((a, b) => a.at - b.at).slice(-20) };
  },
  async editMsg(d) { const text = String(d.text).trim().slice(0, 500); await (await ownMsg(d)).update({ text, edited: true }); },
  async delMsg(d) { await (await ownMsg(d)).remove(); },
  async summary() {
    await admin(); const m = (await ACT.machines()).machines;
    return { workers: (await workers()).filter(w => w.active).length, machines: m.length, online: m.filter(x => x.online).length };
  },
  async machines() { await admin(); return { machines: await Promise.all(Object.keys(await val("machines") || {}).map(sync)) }; },
  async workers() { await admin(); return { machines: list(await val("machines")).map(m => ({ id: m.key, name: m.name })), workers: await workers() }; },
  async addWorker(d) {
    await admin();
    const email = d.email.toLowerCase(), name = d.name.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email) || d.password.length < 8) no("Enter a name, a valid email and a password of 8+ characters.");
    if (!d.machine) no("Select a machine.");
    const old = (await workers()).find(w => w.email === email);
    if (old && old.active) no("This email is already registered.");
    let uid = old && old.key;
    if (old) alert("This worker is added again. The OLD password still works.");
    else {
      try { uid = (await AU2.createUserWithEmailAndPassword(email, d.password)).user.uid; await AU2.signOut(); }
      catch (e) { no(e.code === "auth/email-already-in-use" ? "This email already has an account. Delete it in Firebase Authentication first." : e.message); }
    }
    await DB.ref("workers/" + uid).set({ email, name, machine: d.machine, active: true });
  },
  async editWorker(d) {
    await admin(); const w = await byEmail(d.email), up = {};
    if (d.name && d.name.trim()) up.name = d.name.trim();
    if (d.machine) up.machine = d.machine;
    await DB.ref("workers/" + w.key).update(up);
  },
  async removeWorker(d) { await admin(); await DB.ref("workers/" + (await byEmail(d.email)).key + "/active").set(false); },
  async resetPassword(d) { await admin(); await AU.sendPasswordResetEmail(d.email); },
  async addMachine({ id, name }) {
    await admin();
    if (!/^[A-Za-z0-9_-]{3,30}$/.test(id) || !name) no("Enter a machine ID (letters, numbers, - or _) and a name.");
    if (await val("machines/" + id)) no("This machine ID already exists.");
    await DB.ref("machines/" + id).set({ name, nextDir: "AB", status: "" });
  },
  async editMachine({ id, name }) { await admin(); await DB.ref("machines/" + id + "/name").set(name.trim()); },
  async removeMachine({ id }) {
    await admin();
    if ((await workers()).some(w => w.active && w.machine === id)) no("Workers are assigned to this machine. Move or remove them first.");
    await DB.ref("machines/" + id).remove();
  },
  async details({ id }) {
    await admin();
    return { machine: await sync(id), workers: (await workers()).filter(w => w.active && w.machine === id).map(w => w.name),
      records: list(await val("trips/" + id)).sort((a, b) => b.started - a.started).slice(0, 30).map(r => ({ ...r, worker: r.name, machine: id })) };
  },
  async myMachine() {
    const w = await mine(); if (sess.machine !== w.machine) { sess.machine = w.machine; watch(); }
    const m = await sync(w.machine);
    return { machine: m, lastDir: m.lastDir };
  },
  async myHistory() {
    const w = await mine(), uid = await me();
    const r = list(await val("trips/" + w.machine)).filter(x => x.worker === uid).sort((a, b) => b.started - a.started)[0];
    return { record: r && { ...r, machine: w.machine } };
  },
  async command({ type }) {
    const w = await mine(), uid = await me(), id = w.machine, m = await sync(id), path = "machines/" + id;
    const cmd = (c, trip = m.trip) => DB.ref("commands/" + id).set({ id: DB.ref().push().key, cmd: c, trip, at: now() });
    const setStatus = st => DB.ref().update({ [path + "/status"]: st, ["trips/" + id + "/" + m.trip + "/status"]: st });
    if (type !== "bin" && !m.online) no(type === "estop" ? "Machine is Offline. Press the RED button on the machine." : "Machine is Offline.");
    if (type === "estop") {
      await cmd("STOP");
      if (m.status === "Cleaning Started") { await setStatus("Emergency Stopped"); await DB.ref(path).update({ runMs: ran(await val(path)), runAt: 0 }); say("Emergency stop done. Machine stopped.", m.trip + "_EmergencyStopped"); }
    } else if (type === "start") {
      const trip = DB.ref("trips/" + id).push().key, dir = m.nextDir === "BA" ? "BA" : "AB";
      const busy = ["Cleaning Started", "Emergency Stopped", "Replace Bin"];
      const res = await DB.ref(path).transaction(x => x === null ? x : busy.includes(x.status) ? undefined : { ...x, status: "Cleaning Started", trip, runMs: 0, runAt: now(), lastDir: dir, nextDir: dir === "AB" ? "BA" : "AB" });
      if (!res.committed || res.snapshot.val().trip !== trip) no("The machine is not ready. Refresh the screen.");
      await DB.ref("trips/" + id + "/" + trip).set({ worker: uid, name: w.name, started: now(), status: "Cleaning Started", dir });
      await cmd("START_" + dir, trip); say("Machine started.");
    } else if (type === "resume") {
      if (m.status !== "Emergency Stopped") no("The machine is not stopped.");
      await cmd("RESUME_" + m.lastDir + "_" + m.trip); await setStatus("Cleaning Started"); await DB.ref(path + "/runAt").set(now()); say("Machine started again.");
    } else if (type === "bin") {
      if (m.status !== "Replace Bin") no("There is no bin to replace.");
      await setStatus("Bin Replaced"); say("Bin replaced. Ready for the next cleaning.");
    }
  }
};
