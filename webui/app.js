(() => {
"use strict";
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
const qs = new URLSearchParams(location.search);

/* ================= ship power model ================= */
const SYSTEMS = [
  {id:"weapons", min:1, label:"Weapons", short:"WPN", max:6, reset:4},
  {id:"thrusters", min:1, label:"Thrusters", short:"THR", max:6, reset:4},
  {id:"shields", min:1, label:"Shields", short:"SHD", max:6, reset:4},
  {id:"quantum", label:"Quantum", short:"QTM", max:2, reset:0},
  {id:"radar", label:"Radar", short:"RAD", max:3, reset:1},
  {id:"lifesupport", label:"Life supp", short:"LIFE", max:2, reset:1},
  {id:"coolers", label:"Cooler", short:"CLR", max:4, reset:2},
  {id:"coolers2", label:"Cooler 2", short:"CLR2", max:2, reset:2, extra:true},
  {id:"coolers3", label:"Cooler 3", short:"CLR3", max:2, reset:2, extra:true},
  {id:"coolers4", label:"Cooler 4", short:"CLR4", max:2, reset:2, extra:true},
  {id:"tractor", label:"Tractor", short:"TRC", max:2, reset:0},
];
const SYSMAP = Object.fromEntries(SYSTEMS.map(x => [x.id, x]));
const QUICK = ["weapons", "thrusters", "shields"];
// Pip limits players have confirmed in game, by ship class (the wiki's numbers don't always match).
const SHIP_KNOWN = {
  // Confirmed in game by Donn (4.10): defaults 2/2/2, quantum off, radar 3 (2 linked), life 1, coolers 2+2.
  KRIG_L22_AlphaWolf: {total: 14, coolers: 2, tractor: false,
    max: {weapons: 3, thrusters: 4, shields: 4, quantum: 2, radar: 5, lifesupport: 1, coolers: 2, coolers2: 2},
    min: {radar: 2, lifesupport: 1, coolers: 1, coolers2: 1},
    reset: {weapons: 2, thrusters: 2, shields: 2, quantum: 0, radar: 3, lifesupport: 1, coolers: 2, coolers2: 2}, off: ["quantum"]},
};

const store = {
  get(k, d){ try{ const v = localStorage.getItem("scdash." + k); return v == null ? d : JSON.parse(v); }catch{ return d; } },
  set(k, v){ try{ localStorage.setItem("scdash." + k, JSON.stringify(v)); }catch{} }
};

function defaultProfile(){
  return {name:"", total:22, show:SYSTEMS.filter(x => !x.extra).map(x => x.id), off:[],
    min:Object.fromEntries(SYSTEMS.map(x => [x.id, x.min || 0])),
    max:Object.fromEntries(SYSTEMS.map(x => [x.id, x.max])), reset:Object.fromEntries(SYSTEMS.map(x => [x.id, x.reset]))};
}
let profile = (() => { const d = defaultProfile(), p = store.get("profile", null);
  if(!p) return d;
  return {...d, ...p, show: p.show || d.show, min:{...d.min, ...p.min}, max:{...d.max, ...p.max}, reset:{...d.reset, ...p.reset}}; })();
let state = (() => { const st = store.get("state", null) || {};
  return {levels:{...profile.reset, ...(st.levels || {})}, sysOn:{...Object.fromEntries(SYSTEMS.map(x => [x.id, true])), ...(st.sysOn || {})},
    power: st.power ?? true, toggles: st.toggles || {}, atcAt: st.atcAt || 0,
    counts: {decoy:1, ...(st.counts || {}), missiles: Math.max(1, st.counts?.missiles || 1)}, sliders: {mining:0, spacing:0, ...(st.sliders || {})}}; })();
let binds = {};
let ship = null, detect = false, shipKey = store.get("shipKey", "");
let syncMode = false, showAnyway = false, online = false;
const minOf = s => profile.min?.[s] ?? SYSMAP[s].min ?? 0;
const SYS = () => profile.show.filter(id => SYSMAP[id]);
const save = () => store.set("state", state);
const used = () => SYS().reduce((a, s) => a + (state.sysOn[s] && state.power ? state.levels[s] : 0), 0);  // switched-off systems free their power
const free = () => Math.max(0, profile.total - used());

/* ================= networking ================= */
async function api(path, body){
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try{
    const r = await fetch(path, {method: body ? "POST" : "GET", signal: ctrl.signal,
      headers: {"Content-Type":"application/json", "X-Pin": store.get("pin", "")},
      body: body ? JSON.stringify(body) : undefined});
    const j = await r.json().catch(() => ({}));
    if(!r.ok) throw Object.assign(new Error(j.error || r.status), {code:r.status, body:j});
    return j;
  } finally { clearTimeout(t); }
}

// on: the state a toggle should end up in, sent only when the game reports the current state,
// so the PC app can use the game's explicit on/off action instead of a blind toggle.
async function press(action, count = 1, st, on){
  const b = binds[action];
  if(b && !b.keys && !apiActs.has(action)){ toast(`<b>${esc(b.label)}</b> has no key yet. Set it in Setup${tlive() ? "" : ", or turn on live telemetry"}.`); return false; }
  const body = {action, count};
  if(st) body.state = st;
  if(typeof on === "boolean") body.on = on;
  try{ await api("/api/press", body); return true; }
  catch(e){
    toast(e.code === 401 ? "Wrong PIN. Check Setup." : e.body?.error === "game" ? esc(e.body.message) : e.message === "unbound" ? "That action has no key yet." : "Can't reach the PC app.");
    return false;
  }
}

let appVersion = "";
async function poll(){
  try{
    const s = await api("/api/status");
    online = true;
    // The PC app was updated while this page was open: load the new dashboard.
    if(s.version && appVersion && s.version !== appVersion){ location.reload(); return; }
    if(s.version && !appVersion){ appVersion = s.version; $("#appVer").textContent = s.version.replace(/-dev$/, ""); }
    lastStatus = s;
    if(s.apiActions) setApiActs(s.apiActions);
    if(s.telemetry && !liveSrc) tst = s.telemetry.status;
    paintLink();
    paintTelSetup();
    if(!Object.keys(binds).length) loadBinds();
    detect = !!s.detect;
    onShip(s.ship || null);
    render();
    followGame();
  }catch(e){
    online = false; render();
    $("#dot").className = "dot"; $("#linktext").textContent = e.code === 401 ? "PIN needed" : "Offline";
  }
}
async function loadBinds(){
  try{ binds = (await api("/api/binds")).actions || {}; renderBinds(); markUnbound(); }
  catch{}
}

let toastT;
function toast(html, ok){
  const t = $("#toast"); t.innerHTML = html; t.classList.toggle("ok", !!ok); t.classList.add("on");
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2400);
}
function bump(el){ if(!el) return; el.classList.remove("bump"); void el.offsetWidth; el.classList.add("bump"); }
const esc = t => String(t ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"}[c]));
const shortName = n => String(n || "").replace(/\b(Laser|Ballistic|Repeater|Cannon|Gatling|Scattergun|Distortion)\b/g, m => m[0]).replace(/\s+/g, " ").trim();

/* ================= live telemetry =================
   The PC app passes on the game's telemetry (about 10 frames a second) as server-sent events.
   Everything here only changes what the dashboard shows: CIG's developer terms don't allow a
   telemetry update to trigger a game action, so actions are only ever sent from a button press. */
let T = null, tst = "unavailable", liveSrc = null, lastStatus = null;
let apiActs = new Set(), lastHit = null, paintQ = false, lastPower = "";
const tlive = () => tst === "live" || tst === "stale";
// Read a value from the newest frame: tv("vehicle.state.flight.instruments.speed", 0)
const tv = (path, d) => { if(!T || !tlive()) return d; let o = T; for(const k of path.split(".")){ o = o?.[k]; if(o === undefined) return d; } return o ?? d; };
const avail = k => tv("vehicle.state.flight.settings." + k);
const deployed = st => st === "deployed" || st === "deploying";
// What the game says a dashboard toggle is set to, or undefined when it doesn't say.
function realOn(a){
  if(!T || !tlive()) return undefined;
  const v = tv("vehicle.state"), op = tv("actor.state.operator_mode");
  const fs = k => { const x = avail(k); return x === undefined ? undefined : !!x.active; };
  switch(a){
    case "decoupled": { const c = fs("ifcs_coupled"); return c === undefined ? undefined : !c; }
    case "cruise": return fs("ifcs_cruise_mode");
    case "gsafe": return fs("ifcs_g_safe");
    case "esp": return fs("ifcs_esp");
    case "speed_limiter": return fs("ifcs_speed_limiter");
    case "landing_gear": { const g = tv("vehicle.state.flight.state.gear"); return g ? deployed(g) : undefined; }
    case "vtol": { const g = tv("vehicle.state.flight.state.vtol"); return g ? deployed(g) : undefined; }
    case "lights": return v ? !!v.lights_enabled : undefined;
    case "lamp": return v?.flight ? !!v.flight.settings?.flight_light_amplification : T.turret ? !!T.turret.light_amplification : undefined;
    case "doors": return v?.doors ? v.doors.open_state === "opened" : undefined;
    case "lock_doors": return v?.doors ? v.doors.lock_state === "locked" : undefined;
    case "quantum_mode": return op ? op === "quantum_navigation" : undefined;
    case "scan_mode": return op ? op === "scanning" : undefined;
    case "mining_mode": return op ? op === "mining" : undefined;
    case "salvage_mode": return op ? op === "salvage" : undefined;
    case "missile_mode": return op ? op === "missile" : undefined;
    case "gimbal_toggle": return T.weapons ? !!T.weapons.settings?.gimbals_locked : undefined;
    case "staggered_fire": return T.weapons ? !!T.weapons.settings?.staggered_fire : undefined;
  }
  return undefined;
}
// Whether the game says a power column's system is on, or undefined when it doesn't say.
function realSys(s){
  const p = tv("vehicle.state.power");
  if(!p) return undefined;
  if(s === "weapons") return !!p.weapons;
  if(s === "thrusters") return !!p.engines;
  if(s === "shields") return !!p.shield_generators;
  if(s.startsWith("coolers")) return !!p.coolers;
  if(s === "lifesupport") return !!p.life_support;
  if(s === "radar") return !!p.sensors;
  if(s === "quantum"){ const q = tv("vehicle.state.quantum_travel.state"); return q ? q !== "off" : undefined; }
  return undefined;
}
function applyLivePower(){
  const p = tv("vehicle.state.power");
  if(!p || syncMode) return;
  state.power = !!p.powerplants;
  SYSTEMS.forEach(x => { const r = realSys(x.id); if(r !== undefined) state.sysOn[x.id] = r; });
}
// A toggle the game hasn't confirmed yet pulses until the next frame shows the change (or 3 s pass).
const pending2 = new Map();
function pend(el, a, from){ el.classList.add("pend"); pending2.set(el, {a, from, until: Date.now() + 3000}); }
function settlePending(){
  for(const [el, p] of pending2){
    if(realOn(p.a) !== p.from || Date.now() > p.until){ el.classList.remove("pend"); pending2.delete(el); }
  }
}
function setApiActs(list){
  const next = new Set(list || []);
  if(next.size === apiActs.size && [...next].every(a => apiActs.has(a))) return;
  apiActs = next; markUnbound(); if(Object.keys(binds).length) renderBinds();
}
function paintLink(){
  const dot = $("#dot"), txt = $("#linktext"), s = lastStatus;
  if(!online) return;
  const mk = ship ? (makerName(ship) ? makerName(ship) + " · " : "") : "";
  if(tst === "live"){ dot.className = "dot ok"; txt.textContent = mk + (s && !s.gameFocused ? "Live · no focus" : "Live"); }
  else if(tst === "stale"){ dot.className = "dot warn"; txt.textContent = mk + "Live · no fresh data"; }
  else if(s?.dryRun){ dot.className = "dot warn"; txt.textContent = mk + "Linked · test mode"; }
  else if(s && !s.gameFocused){ dot.className = "dot warn"; txt.textContent = mk + "Game not focused"; }
  else { dot.className = "dot ok"; txt.textContent = mk + "Linked"; }
}
const TEL_TEXT = {
  unavailable: "The PC app can't use telemetry (it's missing its gRPC library). Update the PC app.",
  offline: "Not connected. Start Star Citizen and turn on Game Telemetry in its options (see below).",
  nopass: "Star Citizen is answering, but no passphrase was found in your game profile. Paste it below.",
  badpass: "Star Citizen rejected the passphrase. Copy the current one from Options › Comms and paste it below.",
  waiting: "Star Citizen is answering but has no passphrase yet. Open Options › Comms in the game to make one.",
  live: "Connected: live data from Star Citizen.",
  stale: "Connected, but the game hasn't sent fresh data for a few seconds.",
};
function paintTelSetup(){
  const el = $("#telState"), t = lastStatus?.telemetry;
  if(!el || !t) return;
  let txt = TEL_TEXT[t.status] || t.status;
  if(t.status === "live") txt += ` ${t.actions} game actions work without keybinds.` + (t.passSource === "game" ? " Passphrase read from your game profile." : "");
  if(t.status === "live" && !t.actions) txt += " Game Telemetry Actions looks off in the game's options, so buttons still use keybinds.";
  el.textContent = txt;
  el.style.color = t.status === "live" ? "var(--ok)" : t.status === "stale" ? "var(--warn)" : "";
}

function connectLive(){
  if(!window.EventSource) return;
  liveSrc?.close();
  const pin = store.get("pin", "");
  liveSrc = new EventSource("/api/live" + (pin ? "?pin=" + encodeURIComponent(pin) : ""));
  liveSrc.onmessage = e => {
    let m; try{ m = JSON.parse(e.data); }catch{ return; }
    online = true;
    const was = tst;
    tst = m.st;
    T = m.f || (tlive() ? T : null);
    if(m.act) setApiActs(m.act);
    if(m.ev) m.ev.forEach(onGameEvent);
    if("ship" in m && (tlive() || was !== tst)) onShip(m.ship || null);
    if(was !== tst){ paintLink(); if(!tlive()){ T = null; setDead(null); } }
    if(!paintQ){ paintQ = true; requestAnimationFrame(() => { paintQ = false; paintLive(); }); }
  };
  liveSrc.onerror = () => { if(liveSrc.readyState === 2) setTimeout(connectLive, 3000); };
}

function onGameEvent(kind){
  voiceEvent(kind);
  if(kind === "actor_dead"){ setDead("dead"); if(sd) setSD(false, true); }
  else if(kind === "actor_downed") setDead("downed");
  else if(kind === "actor_respawn" || kind === "actor_spawn" || kind === "actor_enter_seat") setDead(null);
}
// Not every mode sends a respawn event (Arena Commander puts you straight back in a ship), so the tint also
// clears when the frames show you alive again: health back above zero, or a seat or ship again after dying.
let deadSt = null, deadAt = 0, deadSeen = null;
function aliveAgain(){
  if(!deadSt || !tlive()) return;
  const hp = tv("actor.vitals.health.current"), seated = tv("actor.state.locomotion") === "seated", hasShip = !!tv("vehicle.state.class_name");
  const now = {hp: hp ?? null, seated, ship: hasShip};
  if(!deadSeen){ deadSeen = now; return; }
  const back = (deadSeen.hp != null && deadSeen.hp <= 0 && hp > 0) || (!deadSeen.seated && seated) || (!deadSeen.ship && hasShip);
  if(back || (deadSt === "dead" && Date.now() - deadAt > 4000 && (deadSeen.hp == null || deadSeen.hp <= 0) && hp > 0)){ setDead(null); return; }
  deadSeen = {hp: hp == null ? deadSeen.hp : Math.min(deadSeen.hp ?? hp, hp), seated: deadSeen.seated && seated, ship: deadSeen.ship && hasShip};
}
function setDead(st){
  deadSt = st; deadAt = Date.now(); deadSeen = null;
  const fx = store.get("alerts", true);
  document.body.classList.toggle("dead", fx && st === "dead");
  document.body.classList.toggle("downed", fx && st === "downed");
  $("#deadTitle").textContent = st === "downed" ? "INCAPACITATED" : "DECEASED";
  $("#deadSub").textContent = st === "downed" ? "waiting for help" : "waiting to respawn";
}

function alerts(){
  const on = store.get("alerts", true) && tlive(), a = tv("vehicle.state.annunciators") || {};
  const bad = k => /minor|major/.test(a[k] || "");
  document.body.classList.toggle("al-misl", on && bad("misl"));
  document.body.classList.toggle("al-prox", on && /major/.test(a.prox || ""));
  const hit = on && bad("hit");
  if(hit && !lastHit){ const h = $(".hitfx"); h.classList.remove("go"); void h.offsetWidth; h.classList.add("go");
    const b = $(".bub"); b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit"); }
  lastHit = hit;
}

/* ================= what you're doing in game -> which screen =================
   Only the screen changes: no game action is ever sent because of telemetry. */
const CTX = {player:"ON FOOT", start:"BOARDING", ship:"SHIP", flight:"IN FLIGHT", combat:"COMBAT", mining:"MINING", salvage:"SALVAGE"};
const OP_DECK = {mining:"mining", salvage:"salvage", combat:"combat", missile:"combat", turret:"combat", guns:"combat"};
function gameDeck(){
  if(tlive()){
    const v = tv("vehicle.state"), seated = tv("actor.state.locomotion") === "seated";
    if(!v || !seated) return "player";
    const op = tv("actor.state.operator_mode");
    if(OP_DECK[op]) return OP_DECK[op];
    const pw = v.power, landed = !!v.flight?.state?.is_landed;
    if(pw && (!pw.powerplants || !pw.engines)) return "start";
    if(landed) return "ship";
    return "flight";
  }
  // No telemetry: the game log only says whether you're in a ship's seat.
  if(online && detect) return ship ? "flight" : "player";
  return null;
}
function ctxSub(d){
  if(!tlive()) return d === "player" ? "" : ship?.name || "";
  const loc = tv("actor.state.location.hierarchy") || [], last = loc[loc.length - 1];
  if(d === "player") return last?.display_name || "";
  if(d === "start"){ const n = startSteps().filter(s => s.done).length; return n + " of 6"; }
  if(d === "ship") return tv("vehicle.state.flight.state.is_landed") ? "landed" : "";
  if(d === "flight"){ const q = tv("vehicle.state.quantum_travel.state"); return q === "traveling" ? "quantum" : last?.display_name || ""; }
  if(d === "combat"){ const op = tv("actor.state.operator_mode"); return op === "missile" ? "missiles" : op === "turret" ? "turret" : "guns"; }
  return "";
}

/* ================= power: rail, all-systems sheet ================= */
const P2 = (c, a, r) => [c + r * Math.sin(a * Math.PI / 180), c - r * Math.cos(a * Math.PI / 180)];
const arc = (c, a0, a1, r) => { const [x0, y0] = P2(c, a0, r), [x1, y1] = P2(c, a1, r); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
function drawIn(scope){
  if(!scope) return;
  scope.querySelectorAll("path.dr").forEach((p, i) => { const L = p.getTotalLength(); if(!L) return; p.style.transition = "none"; p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
    p.getBoundingClientRect(); p.style.transition = `stroke-dashoffset 1.1s cubic-bezier(.3,1,.4,1) ${i * .06}s`; p.style.strokeDashoffset = 0; });
}
function dial(m, sz){
  const c = sz / 2, r = c - 9, span = 270, g = m > 8 ? 3 : 7, seg = (span - g * (m - 1)) / m; let s = "";
  for(let i = 0; i < m; i++){ const a0 = -135 + i * (seg + g), a1 = a0 + seg, d = arc(c, a0, a1, r);
    s += `<path d="${d}" fill="none" stroke="var(--sd)" stroke-opacity=".45" stroke-width="7" stroke-linecap="round"/>` +
      `<path class="lit" d="${d}" pathLength="1" fill="none" stroke="var(--a)" stroke-width="7" stroke-linecap="round" style="stroke-dasharray:1 2;stroke-dashoffset:1;opacity:0;filter:drop-shadow(0 0 3px var(--a));transition:stroke-dashoffset .5s cubic-bezier(.3,1,.4,1) ${i * .05}s,opacity .2s ${i * .05}s"/>`; }
  return `<svg viewBox="0 0 ${sz} ${sz}">${s}</svg>`;
}
function buildPower(){
  const q = QUICK.filter(id => SYS().includes(id));
  $("#qp").innerHTML = q.map(id => { const x = SYSMAP[id], m = profile.max[id];
    return `<div class="prow" data-s="${id}"><button class="rb" data-dec="${id}">−</button><div class="dial" data-st="${id}">${dial(m, 84)}<div class="v"><b class="num"><span class="lv">0</span><span class="mx">/${m}</span></b><small>${x.short}</small></div></div><button class="rb" data-inc="${id}">+</button></div>`; }).join("");
  $("#qpp").innerHTML = q.map(id => { const x = SYSMAP[id], m = profile.max[id];
    return `<div class="prow pp" data-s="${id}"><div class="h"><span class="lab">${x.label}</span><span class="num"><span class="lv">0</span> / ${m}</span></div><button class="rb" data-dec="${id}">−</button><div class="pips" data-st="${id}">${Array.from({length: m}, () => "<i></i>").join("")}</div><button class="rb" data-inc="${id}">+</button></div>`; }).join("");
  $("#pws").innerHTML = SYS().map(id => { const x = SYSMAP[id], m = profile.max[id];
    return `<div class="pc" data-s="${id}"><span class="lab">${x.short}</span><span class="num lv">0</span><div class="vt" data-col="${id}">${Array.from({length: m}, (_, i) => `<i data-i="${i + 1}"${minOf(id) > 1 && i + 1 <= minOf(id) ? ' class="lk"' : ""}></i>`).join("")}</div><div class="two" style="width:100%;gap:6px"><button class="rb" data-dec="${id}">−</button><button class="rb" data-inc="${id}">+</button></div><button class="mini" data-systoggle="${id}" data-act="pwr_${id}_toggle">ON</button></div>`; }).join("");
  $$("#qp .rb,#qpp .rb,#pws .rb,#pws .mini").forEach(e => e.classList.add("pz"));
  applyTheme();
  render();
  markUnbound();
}

// [main, partner] per manufacturer: saturated so they pop on dark backgrounds
const MAKER_THEMES = {AEGS:["#38b6ff","#6a5cff"], ANVL:["#2dffa6","#19c8ff"], DRAK:["#ffab1f","#ff4f1f"], ORIG:["#eef4ff","#7fbcff"],
  RSI:["#1ee8ff","#3a7bff"], CRUS:["#5b9dff","#b07cff"], MISC:["#9cff3d","#1fe0b4"], ARGO:["#ffd21a","#ff8a1a"], CNOU:["#ff8f1f","#ff3d6e"],
  ESPR:["#c06bff","#ff4fd8"], BANU:["#ffb03d","#ff5f8f"], KRIG:["#ff5a36","#ffb020"], MRAI:["#f4f7ff","#ff3d5a"], GAMA:["#4fd2ff","#9b6bff"],
  TMBL:["#ffc23d","#ff7a2f"], XIAN:["#7dff6a","#2ff0d2"], XNAA:["#7dff6a","#2ff0d2"], GRIN:["#ffe03d","#ff8c2f"]};
const MAKER_LOOKS = ["soft", "flight", "mfd"];  // the photo-inspired looks keep their own palette unless you pick ship maker
const ACC_VARS = ["--a", "--aR", "--a2", "--aA", "--aB", "--aC", "--aT", "--aL", "--aH"];
function applyTheme(){
  const r = root.style;
  const t = store.get("theme", "auto"), pair = t !== "auto" ? [t, partnerOf(t)] : MAKER_THEMES[ship?.maker];
  const acc = store.get("accent", "auto"), useMaker = acc === "maker" || (acc === "auto" && MAKER_LOOKS.includes(root.dataset.skin));
  if(!useMaker || !pair){ ACC_VARS.forEach(v => r.removeProperty(v)); return; }
  const c = pair[0], n = parseInt(c.slice(1), 16), rgb = [n >> 16 & 255, n >> 8 & 255, n & 255].join(",");
  // light Soft surfaces need a darker accent to stay readable
  r.setProperty("--a", c); r.setProperty("--aR", rgb); r.setProperty("--a2", pair[1]);
  r.setProperty("--aA", `rgba(${rgb},.62)`); r.setProperty("--aB", `rgba(${rgb},.22)`); r.setProperty("--aC", `rgba(${rgb},.1)`);
  r.setProperty("--aT", `rgba(${rgb},.18)`); r.setProperty("--aL", `rgba(${rgb},.35)`); r.setProperty("--aH", `rgba(${rgb},.1)`);
}
function hex2hsl(h){ const n = parseInt(h.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let hh = 0, s = 0;
  if(d){ s = d / (1 - Math.abs(2 * l - 1)); hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
  return [(hh + 360) % 360, s, l]; }
const hsl2hex = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
  return "#" + f(0) + f(8) + f(4); };
function partnerOf(c){ const pair = Object.values(MAKER_THEMES).find(p => p[0].toLowerCase() === String(c).toLowerCase()); if(pair) return pair[1];
  if(!/^#[0-9a-f]{6}$/i.test(c)) return "#6a5cff"; const [h, s, l] = hex2hsl(c); return hsl2hex((h + 38) % 360, Math.min(1, s + .1), Math.max(.45, Math.min(.62, l))); }

// A ship's power layout: game-confirmed values first, then the wiki (via the PC
// app), then generic defaults. Starting levels the data doesn't give are filled in
// the way ships usually spawn: coolers and life support full, radar one above its
// minimum, quantum off, and what's left shared between weapons, thrusters and shields.
function shipProfile(next){
  const base = defaultProfile(), known = SHIP_KNOWN[next.class] || {}, p = next.power || {};
  const nCool = known.coolers || p.coolers || 1;
  const show = base.show.filter(id => !(id === "tractor" && (known.tractor === false || p.tractor === false)));
  for(let i = 2; i <= nCool; i++) show.splice(show.indexOf("coolers") + i - 1, 0, "coolers" + i);
  const prof = {...base, name: next.name, show,
    total: known.total || p.total || base.total,
    max: {...base.max, ...(p.max || {}), ...(known.max || {})},
    min: {...base.min, ...(p.min || {}), ...(known.min || {})},
    off: known.off || ["quantum"]};
  if(known.reset){ prof.reset = {...base.reset, ...known.reset}; return prof; }
  const r = {}, mn = id => prof.min[id] || 0;
  show.forEach(id => r[id] = mn(id));
  show.filter(id => id.startsWith("coolers") || id === "lifesupport").forEach(id => r[id] = prof.max[id]);
  if(show.includes("radar")) r.radar = Math.min(prof.max.radar, mn("radar") + 1);
  r.quantum = 0; r.tractor = 0;
  let left = prof.total - show.reduce((a, id) => a + (prof.off.includes(id) ? 0 : r[id]), 0);
  for(let pass = 0; left > 0 && pass < 20; pass++)
    for(const id of ["weapons", "thrusters", "shields"]) if(left > 0 && r[id] < prof.max[id]){ r[id]++; left--; }
  prof.reset = {...base.reset, ...r};
  return prof;
}

// Per-ship pip settings, saved by ship class so manual edits stick.
function onShip(next){
  const key = next ? next.class + (next.power ? "+" : "") + "#" + (next.life || 0) : "";
  const changed = (next?.class || "") !== (ship?.class || "");
  if(changed) showAnyway = false;  // a new ship, or none (left seat, died): back to normal
  if(changed && !next && ship && sd) setSD(false, true);  // left the seat or the ship is gone
  ship = next;
  if(changed){ applyTheme(); paintLink(); }
  if(!next) return;
  if(key === shipKey){ if(changed) buildPower(); return; }  // same ship as last time: keep the pips
  shipKey = key; store.set("shipKey", key);
  const saved = store.get("ship2." + next.class, null);
  profile = saved || shipProfile(next);
  store.set("profile", profile);
  state.levels = {...state.levels, ...profile.reset};
  SYSTEMS.forEach(x => state.sysOn[x.id] = !(profile.off || []).includes(x.id));
  state.atcAt = 0;
  buildPower();
  if(changed) toast(`<b>${esc(next.name)}</b> detected`, true);
}

const lastLv = {};
function render(){
  applyLivePower();
  const f = free();
  SYS().forEach(s => {
    const lv = state.levels[s], mx = profile.max[s], on = state.sysOn[s] && state.power;
    $$(`[data-s="${s}"]`).forEach(row => {
      row.classList.toggle("off", !on);
      $$(".lv", row).forEach(e => { const txt = state.sysOn[s] ? String(lv) : "OFF"; if(e.textContent !== txt){ e.textContent = txt; if(lastLv[s] !== undefined) bump(e); } });
      $$(".lit", row).forEach((p, i) => { p.style.strokeDashoffset = i < lv && on ? 0 : 1; p.style.opacity = i < lv && on ? 1 : 0; });
      $$(".pips i", row).forEach((p, i) => { p.classList.toggle("on", i < lv && on); p.classList.toggle("cap", i >= lv + f); });
      $$(".vt i", row).forEach(p => { const i = +p.dataset.i; p.classList.toggle("on", i <= lv && on); p.classList.toggle("cap", i > lv + f); });
    });
    lastLv[s] = lv;
    $$(`[data-systoggle="${s}"]`).forEach(b => { b.classList.toggle("on", !!state.sysOn[s]); if(b.classList.contains("mini")) b.textContent = state.sysOn[s] ? "ON" : "OFF"; });
  });
  const real = tv("vehicle.state.power");
  $("#pwFree").textContent = `${f} of ${profile.total} free`;
  $("#pwHead").textContent = `${f} of ${profile.total} free · ${syncMode ? "MATCH: tap the pips to copy the game, no keys sent" : "drag a column or tap − +"}`;
  const pb = $("#powerBtn");
  pb.textContent = state.power ? "POWER ON" : "POWER OFF"; pb.classList.toggle("on", state.power); pb.classList.toggle("alarm", !state.power);
  $("#mainPwr").classList.toggle("on", state.power);
  $("#sysNote").textContent = real ? "live power state" : "estimated";
  const nm = ship ? shipLabel(ship) : profile.name || (tlive() && tv("actor.state.player_name")) || "No ship", sn = $("#shipName");
  if(sn.textContent !== nm){ sn.textContent = nm; sn.classList.toggle("long", nm.length > 14); }
  const noLink = !online, noShip = online && detect && !ship && !showAnyway;
  $("#pwrPanel").classList.toggle("noship", noLink || noShip);
  $("#emptyTitle").textContent = noLink ? "NO SIGNAL" : "NO SHIP";
  $("#showAnyway").style.display = noLink ? "none" : "";
  $("#emptyText").textContent = noLink ? "Start the PC app to connect" : "Board a ship to bring power online";
  document.body.classList.toggle("syncing", syncMode);
  $("#matchBtn").classList.toggle("on", syncMode);
  paintScreens();
  save();
}
// "Kruger L-22 Alpha Wolf" -> "L-22 Alpha Wolf": the maker is already in the line above
const shipLabel = sh => sh.maker && sh.name.split(" ").length > 1 && !/\d/.test(sh.name.split(" ")[0]) ? sh.name.split(" ").slice(1).join(" ") : sh.name;
const makerName = sh => sh?.maker && sh.name.split(" ").length > 1 ? sh.name.split(" ")[0] : sh?.maker || "";
const bound = a => !!(binds[a] && binds[a].keys) || apiActs.has(a);

/* ================= sound & haptics ================= */
let actx = null;
// iOS mutes Web Audio in Silent mode unless the page asks for "playback" audio (Safari 16.4+).
try{ if(navigator.audioSession) navigator.audioSession.type = "playback"; }catch{}
function audio(){
  if(!actx){ try{ actx = new (window.AudioContext || window.webkitAudioContext)(); }catch{ return null; } }
  if(actx.state !== "running") actx.resume().catch(() => {});
  return actx;
}
function unlockAudio(){
  const a = audio(); if(!a) return;
  const src = a.createBufferSource();
  src.buffer = a.createBuffer(1, 1, 22050); src.connect(a.destination); src.start(0);
  loadSounds();
}
["touchend", "click"].forEach(ev => document.addEventListener(ev, unlockAudio, {capture:true, passive:true}));
function tone(f0, f1, dur, type = "sine", at = 0, level = 1){
  const a = audio(); if(!a) return;
  const vol = store.get("volume", 0.6) * level; if(!vol) return;
  const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const SOUNDS = ["alarm","sd_cancel","eject","click","tab","tick","deny","step_up","step_down","toggle_on","toggle_off","mode_on","mode_off",
  "pwr_up","pwr_down","pwr_max","pwr_min","sys_on","sys_off","master_on","master_off","reset",
  "boot","quantum","spool_down","brake","lights","gear_down","gear_up","servo","door","comms","autoland",
  "decoy","noise_field","missile_arm","missile_reset","target","ping","scan","pin",
  "laser_on","laser_off","scrape_on","scrape_off","module","jettison",
  "accept","decline","chat","headtrack_on","headtrack_off","recenter","exit_seat"];
const buffers = {};
let soundsLoading = false;
function loadSounds(){
  const a = audio(); if(!a || soundsLoading) return;
  soundsLoading = true;
  SOUNDS.forEach(async n => {
    try{
      const ab = await (await fetch("sounds/" + n + ".wav")).arrayBuffer();
      buffers[n] = await new Promise((ok, bad) => a.decodeAudioData(ab, ok, bad));
    }catch{ soundsLoading = false; }
  });
}
const soundOut = () => store.get("soundOut", store.get("sound", true) ? "ipad" : "off");
let lastPcTick = 0;
function sfx(name, rate = 1){
  const out = soundOut(), vol = store.get("volume", 0.6);
  if(out === "off" || !vol) return;
  if(out === "pc" || out === "both"){
    const now = performance.now();
    if(name !== "tick" || now - lastPcTick > 70){ lastPcTick = now; api("/api/sound", {name, volume: vol}).catch(() => {}); }
  }
  if(out === "ipad" || out === "both") playLocal(name, rate, vol);
}
function playLocal(name, rate, vol){
  const a = audio(); if(!a) return;
  const b = buffers[name];
  if(!b){
    loadSounds();
    if(name === "deny") return tone(170, 140, 0.12, "square", 0, .35);
    const up = /up|_on|max|arm|accept|boot/.test(name), down = /down|_off|min|decline/.test(name);
    return up ? tone(700, 1050, 0.08) : down ? tone(560, 370, 0.08) : tone(2400, 1800, 0.025, "triangle", 0, .7);
  }
  const src = a.createBufferSource(), g = a.createGain();
  src.buffer = b; src.playbackRate.value = rate; g.gain.value = vol;
  src.connect(g).connect(a.destination); src.start();
}
// Which sound each control makes. [on, off] pairs are for toggles and latches.
const SND = {
  flight_ready:"boot", quantum_mode:["quantum","spool_down"], space_brake:"brake", lights:["lights","toggle_off"],
  decoupled:["toggle_on","toggle_off"], cruise:["mode_on","mode_off"], gsafe:["toggle_on","toggle_off"], esp:["toggle_on","toggle_off"],
  speed_limiter:["toggle_on","toggle_off"], landing_gear:["gear_down","gear_up"], vtol:"servo", request_landing:"comms",
  autoland:"autoland", request_docking:"comms", docking_camera:["mode_on","mode_off"], doors:"door", lock_doors:["toggle_on","toggle_off"],
  scan_mode:["scan","mode_off"], ping:"ping", missile_mode:["mode_on","mode_off"], hail:"comms",
  decoy:"decoy", noise:"noise_field", decoy_burst_up:"step_up", decoy_burst_down:"step_down",
  target_:"target", target_unlock:"missile_reset", pin_:"pin", pins_clear:"step_down",
  missile_arm_more:"missile_arm", missile_reset:"missile_reset",
  mining_mode:["mode_on","mode_off"], mining_fire:["laser_on","laser_off"], mining_switch_laser:"servo",
  mining_power_toggle:["pwr_max","pwr_min"], mining_module_:"module", mining_gimbal:"servo", jettison_cargo:"jettison",
  salvage_mode:["mode_on","mode_off"], salvage_fire:["scrape_on","scrape_off"], salvage_cycle_module:"mode_on",
  salvage_gimbal:"servo", salvage_gimbal_reset:"servo", salvage_beam_axis:"servo", salvage_focus_:"target",
  salvage_beam_left:["sys_on","sys_off"], salvage_beam_right:["sys_on","sys_off"],
  salvage_fracture:["laser_on","laser_off"], salvage_disintegrate:["laser_on","laser_off"],
  social_accept:"accept", social_decline:"decline", chat_toggle:"chat",
  headtrack_toggle:["headtrack_on","headtrack_off"], headtrack_recenter:"recenter", exit_seat:"exit_seat",
  lamp:["mode_on","mode_off"], look_behind:["servo","servo"], freelook:["servo","servo"], throttle_min:"pwr_min", throttle_max:"pwr_max",
  speed_limit_up:"step_up", speed_limit_down:"step_down", camera_view:"tab", mobiglas:"boot", starmap:"scan", inventory:"door",
  eject:"eject", emergency_exit:"exit_seat", port_lock_all:["toggle_on","toggle_off"], request_cargo:"comms", wipe_visor:"door",
  gimbal_toggle:["servo","servo"], aim_mode:"servo", weapon_preset_:"step_up", precision_target:["mode_on","mode_off"],
  auto_target:["target","mode_off"], look_ahead:["toggle_on","toggle_off"], subtarget_:"target", pin_set_:"pin",
  decoy_panic:"decoy", missile_arm_less:"missile_reset", staggered_fire:["toggle_on","toggle_off"],
  master_nav:"mode_on", master_scm:"mode_on", qt_engage:"quantum", gmeter_reset:"reset", helmet:"door", flashlight:"lights", medpen:"accept",
};
function actionSound(a, kind){
  if(binds[a] && !binds[a].keys && !apiActs.has(a)) return "deny";
  const key = a in SND ? a : Object.keys(SND).find(k => k.endsWith("_") && a.startsWith(k));
  const e = SND[key];
  const turningOn = kind === "latch" ? !latched.has(a) : kind === "toggle" ? !isOn(a) : true;
  if(Array.isArray(e)) return turningOn ? e[0] : e[1];
  if(e) return e;
  return kind === "toggle" ? (turningOn ? "toggle_on" : "toggle_off") : "click";
}
function soundFor(t){
  const d = t.dataset;
  if(d.inc || d.dec || d.nudge || d.k === "confirm" || t.closest(".vt")) return null;
  if(d.d || d.pg || d.cat || t.classList.contains("lcard") || t.classList.contains("snb")) return "tab";
  if(d.systoggle) return state.sysOn[d.systoggle] ? "sys_off" : "sys_on";
  if(t.id === "powerBtn" || d.sysmain) return state.power ? "master_off" : "master_on";
  if(t.id === "resetBtn" || t.id === "syncBtn") return "reset";
  if(t.id === "matchBtn") return syncMode ? "toggle_off" : "toggle_on";
  if(t.id === "fltReadyBtn" || t.id === "fltReadyBtn2" || t.id === "runStartup") return "boot";
  if(d.zero || d.sp || d.cpl !== undefined) return null;
  if(d.a) return actionSound(d.a, d.k || "tap");
  if(t.id === "testSound") return null;
  return "click";
}
// Android phones support vibrate(). iPhones (iOS 18+) give a light haptic when a native switch
// is toggled, so a hidden one is toggled. iPads have no vibration hardware.
function haptic(){
  if(!store.get("haptics", true)) return;
  if(navigator.vibrate){ navigator.vibrate(12); return; }
  const label = document.createElement("label"), input = document.createElement("input");
  input.type = "checkbox"; input.setAttribute("switch", ""); label.setAttribute("aria-hidden", "true");
  label.style.display = "none"; label.appendChild(input); document.head.appendChild(label);
  label.click(); label.remove();
}

/* ================= power actions ================= */
function shake(el){ el?.animate([{transform:"translateX(0)"}, {transform:"translateX(-5px)"}, {transform:"translateX(5px)"}, {transform:"translateX(0)"}], {duration:260}); }
async function setLevel(s, target){
  const mn = minOf(s);
  // The game's power keys stop at the minimum; only the power button switches a system off.
  if(!state.sysOn[s]){ toast(`<b>${SYSMAP[s].label}</b> is off. Turn it on first.`); sfx("deny"); return; }
  target = Math.max(mn, Math.min(target, profile.max[s], state.levels[s] + free()));
  const diff = target - state.levels[s];
  if(!diff){ $$(`[data-s="${s}"] [data-st], [data-s="${s}"] .vt`).forEach(shake);
    if(target >= state.levels[s] && !free()){ sfx("deny"); toast("No free power. Lower another system first."); } return; }
  sfx(diff > 0 ? "pwr_up" : "pwr_down", 0.85 + target / profile.max[s] * 0.35);
  const prev = state.levels[s];
  state.levels[s] = target; render();
  const act = `pwr_${s}_${diff > 0 ? "up" : "down"}`;
  if(syncMode || !bound(act)) return;  // no game key for this one: the dashboard just tracks it
  const ok = await press(act, Math.abs(diff));
  if(!ok){ state.levels[s] = prev; render(); }
}
function setExtreme(s, max){ sfx(max ? "pwr_max" : "pwr_min"); return setLevel(s, max ? profile.max[s] : minOf(s)); }

let pushing = false;
/* Ships spawn powered down while the dashboard shows them on. FLT READY powers the ship up, waits for it
   to finish booting, then pushes the dashboard's pip levels to it (same as SYNC). */
const FLT_READY_BOOT_MS = 4000;
async function flightReady(btn){
  if(pushing) return;
  if(!(await press("flight_ready"))) return;
  if(!tv("vehicle.state.power")){ state.power = true; render(); }
  toast("Flight ready. Matching power levels when the ship has powered up…", true);
  await new Promise(res => setTimeout(res, FLT_READY_BOOT_MS));
  return pushToShip(btn);
}
async function pushToShip(btn){
  if(pushing) return;
  const sys = SYS().filter(s => state.sysOn[s] && bound(`pwr_${s}_down`) && bound(`pwr_${s}_up`));
  if(!sys.length){ toast("No power keys are set. Check Setup › Keybinds › Power."); return; }
  pushing = true; btn?.classList.add("busy");
  try{
    for(const s of sys) if(!(await press(`pwr_${s}_down`, profile.max[s]))) return;
    for(const s of sys){
      const up = state.levels[s] - minOf(s);
      if(up > 0 && !(await press(`pwr_${s}_up`, up))) return;
    }
    toast("Ship synced to the dashboard's power levels.", true);
  } finally { pushing = false; btn?.classList.remove("busy"); }
}
async function toggleSys(s){
  const real = realSys(s);
  if(real !== undefined){
    // Live telemetry reports this system: send the change and let the next frame update it.
    if(syncMode || !bound(`pwr_${s}_toggle`)){ toast(`<b>${SYSMAP[s].label}</b> power comes from the game. Use its in-game control.`); return false; }
    return press(`pwr_${s}_toggle`, 1, undefined, !real);
  }
  if(syncMode || !bound(`pwr_${s}_toggle`) || await press(`pwr_${s}_toggle`)){ state.sysOn[s] = !state.sysOn[s]; render(); return true; }
  return false;
}
async function mainPower(){
  const real = tv("vehicle.state.power") ? !!tv("vehicle.state.power.powerplants") : undefined;
  if(real !== undefined){ if(!syncMode) await press("pwr_all", 1, undefined, !real); return; }
  if(syncMode || await press("pwr_all")){ state.power = !state.power; render(); }
}
function markUnbound(){
  $$("[data-act],[data-a]").forEach(el => {
    const a = el.dataset.act || el.dataset.a, b = binds[a];
    el.classList.toggle("unbound", !!b && !b.keys && !apiActs.has(a));
  });
}

/* ================= startup sequence ================= */
// Each step is done when the game says so (with telemetry), or when you pressed it here.
function startSteps(){
  const v = tv("vehicle.state"), p = v?.power, doors = v?.doors, gear = v?.flight?.state?.gear;
  const atc = state.atcAt && Date.now() - state.atcAt < 15 * 60000;
  return [
    {id:"power", done: p ? !!p.powerplants : state.power, sub: p ? (p.powerplants ? "Reactor online" : "Ship is powered down") : state.power ? "On (estimated)" : "Off"},
    {id:"ready", done: p ? !!(p.powerplants && p.engines) : !!state.toggles.__ready, sub: p ? (p.engines ? "Engines on" : "Engines off") : state.toggles.__ready ? "Done" : "Boots the ship"},
    {id:"doors", done: doors ? doors.open_state !== "opened" : !isOn("doors"), sub: doors ? (doors.open_state === "opened" ? "Open" : "All shut") : ""},
    {id:"locks", done: doors ? doors.lock_state === "locked" : isOn("lock_doors"), sub: doors ? (doors.lock_state === "locked" ? "Locked" : "Unlocked") : ""},
    {id:"atc", done: !!atc, sub: atc ? "Requested" : "ATC opens the hangar"},
    {id:"gear", done: gear ? !deployed(gear) : !isOn("landing_gear"), sub: gear ? (deployed(gear) ? "Deployed" : "Retracted") : "Once clear of the pad"},
  ];
}
function paintStart(){
  const st = startSteps(); let firstOpen = st.findIndex(s => !s.done);
  st.forEach((s, i) => { const row = $(`[data-step="${s.id}"]`); if(!row) return;
    row.classList.toggle("done", s.done); row.classList.toggle("now", i === firstOpen);
    $(".n", row).textContent = s.done ? "✓" : String(i + 1); $("small", row).textContent = s.sub;
    $("button", row).classList.toggle("pri", i === firstOpen); });
  const n = st.filter(s => s.done).length;
  $("#stCount").textContent = `${n} of 6 done`;
  const left = st.slice(0, 4).filter(s => !s.done).length;
  $("#runLeft").textContent = left ? `${left} step${left > 1 ? "s" : ""}: power, flight ready, doors` : "Ready for takeoff";
}
async function startStep(id){
  const st = startSteps().find(s => s.id === id);
  if(id === "power"){ if(!st.done) await mainPower(); else toast("Power is already on.", true); return; }
  if(id === "ready"){ state.toggles.__ready = true; save(); return flightReady($("#fltReadyBtn")); }
  if(id === "doors"){ if(st.done){ toast("Doors are already shut.", true); return; } return toggleAction("doors", false); }
  if(id === "locks"){ if(st.done){ toast("Doors are already locked.", true); return; } return toggleAction("lock_doors", true); }
  if(id === "atc"){ if(await press("request_landing")){ state.atcAt = Date.now(); save(); sfx("comms"); paintStart(); } return; }
  if(id === "gear"){ if(st.done){ toast("Gear is already up.", true); return; } return toggleAction("landing_gear", false); }
}
// Switch a toggle to a given state (only presses if it isn't there already).
async function toggleAction(a, want){
  const real = realOn(a);
  if(real !== undefined){ if(real !== want) await press(a, 1, undefined, want); return; }
  if(isOn(a) === want) return;
  if(syncMode || await press(a)){ state.toggles[a] = want; save(); paintScreens(); }
}
async function runStartup(btn){
  const st = startSteps();
  btn.classList.add("busy");
  try{
    if(!st[0].done){ await mainPower(); await new Promise(r => setTimeout(r, 600)); }
    if(!st[2].done) await toggleAction("doors", false);
    if(!st[3].done) await toggleAction("lock_doors", true);
    if(!st[1].done){ state.toggles.__ready = true; save(); await flightReady(btn); }
  } finally { btn.classList.remove("busy"); paintStart(); }
}

/* ================= tiles, toggles, latches, sliders ================= */
const COUNTS = {decoy:[1, 10], missiles:[1, 12]};
const SLIDERS = {mining:20, spacing:20};
const latched = new Set();
const initOn = a => !!$(`[data-a="${a}"][data-init="1"]`);
const isOn = a => { const r = realOn(a); return r !== undefined ? r : (state.toggles[a] ?? initOn(a)); };
const ON_TXT = {On:"Off"};
function paintScreens(){
  $$('[data-a][data-k="toggle"]').forEach(el => {
    const on = isOn(el.dataset.a); el.classList.toggle("on", on);
    const s = el.dataset.label ? $("b", el) : $("small", el);
    if(s){ const txt = on ? (el.dataset.on || "On") : (el.dataset.off || "Off"); if(s.textContent !== txt){ s.textContent = txt; } }
  });
  $$('[data-k="latch"]').forEach(el => el.classList.toggle("on", latched.has(el.dataset.a)));
  for(const n of Object.keys(COUNTS)){ const el = $("#cnt-" + n); if(el && el.textContent !== String(state.counts[n])){ el.textContent = state.counts[n]; bump(el); } }
  for(const [n, steps] of Object.entries(SLIDERS)){
    const v = state.sliders[n], sl = $(`[data-slider="${n}"]`); if(!sl) continue;
    $(".sv", sl).textContent = Math.round(v / steps * 100);
  }
  // ship system tiles
  $$("[data-ro]").forEach(el => { const p = tv("vehicle.state.power"), on = p ? !!p[el.dataset.ro] : undefined;
    el.classList.toggle("on", !!on); $("small", el).textContent = on === undefined ? "—" : on ? "On" : "Off"; });
  $$("[data-systoggle].t").forEach(el => { const on = !!state.sysOn[el.dataset.systoggle] && state.power; $("small", el).textContent = on ? "On" : "Off"; el.classList.toggle("on", on); });
  $("#mainPwr small").textContent = state.power ? "On" : "Off";
  // coupled / decoupled
  const dec = isOn("decoupled"); $$("#cplSeg button").forEach(b => b.classList.toggle("on", (b.dataset.cpl === "1") === dec)); thumb($("#cplSeg"));
  const lim = $("#limV"); lim.textContent = isOn("speed_limiter") ? "ON" : "OFF";
  paintStart();
}

// Send queued wheel notches in small batches so stepping stays smooth.
const pendingTicks = {}, flushT = {};
function queueTicks(n, diff){
  pendingTicks[n] = (pendingTicks[n] || 0) + diff;
  clearTimeout(flushT[n]);
  flushT[n] = setTimeout(async () => {
    const d = pendingTicks[n]; pendingTicks[n] = 0;
    if(!d) return;
    const sl = $(`[data-slider="${n}"]`);
    if(!(await press(sl.dataset[d > 0 ? "up" : "down"], Math.abs(d)))){ state.sliders[n] -= d; paintScreens(); save(); }
  }, 90);
}
function setSlider(n, v){
  v = Math.max(0, Math.min(SLIDERS[n], v));
  const diff = v - state.sliders[n];
  if(!diff) return;
  state.sliders[n] = v; paintScreens(); save(); bump($(`[data-slider="${n}"] .v`));
  if(!syncMode) queueTicks(n, diff);
}
async function rezero(n){
  const sl = $(`[data-slider="${n}"]`);
  if(syncMode || await press(sl.dataset.down, SLIDERS[n])){ state.sliders[n] = 0; paintScreens(); save(); sfx("pwr_min"); toast("Re-zeroed. The game is at its lowest setting now.", true); }
}
async function latch(t){
  const a = t.dataset.a, on = !latched.has(a);
  if(syncMode || await press(a, 1, on ? "down" : "up")){ on ? latched.add(a) : latched.delete(a); paintScreens(); }
}
function releaseLatches(){ latched.forEach(a => press(a, 1, "up")); latched.clear(); paintScreens(); }
document.addEventListener("visibilitychange", () => { if(document.hidden) releaseLatches(); });
window.addEventListener("pagehide", releaseLatches);

async function screenAction(t){
  const d = t.dataset, a = d.a, kind = d.k || "tap";
  if(kind === "confirm"){ toast("Hold to confirm."); return; }
  if(kind === "latch") return latch(t);
  if(kind === "mode"){
    if(a === "quantum_mode"){ const r = realOn(a); if(await press(a, 1, undefined, r === undefined ? undefined : !r)) pend(t, a, r); return; }
    await press(a); return;
  }
  const real = kind === "toggle" ? realOn(a) : undefined;
  if(real !== undefined){
    // The game reports this one: ask for the opposite state and let the next frame show it.
    if(syncMode) return;
    if(await press(a, 1, undefined, !real)) pend(t, a, real);
    return;
  }
  if(!syncMode && !(await press(a))) return;
  if(d.count){ const [n, by] = d.count.split(":"), [lo, hi] = COUNTS[n]; state.counts[n] = Math.max(lo, Math.min(hi, state.counts[n] + +by)); }
  if(d.set){ const [n, v] = d.set.split(":"); state.counts[n] = +v; }
  if("mod" in d){ t.classList.add("used"); setTimeout(() => t.classList.remove("used"), 1800); }
  if(kind === "toggle"){ state.toggles[a] = !isOn(a); const s = $("small", t); bump(s); t.classList.remove("sq"); void t.offsetWidth; t.classList.add("sq"); }
  if(a === "request_landing" && t.closest("#d-start")) state.atcAt = Date.now();
  save(); paintScreens();
}

// ---- self destruct alarm ----
// Star Citizen doesn't report self destruct, so the dashboard tracks the press it sent. The alarm runs while
// you're in the seat and stops when you cancel, leave the seat, die, or after SD_MAX (the ship is gone by then).
const SD_MAX = 180000;
let sd = store.get("sd", null), sdTick;
function setSD(on, quiet){
  if(on && detect && !ship){ toast("Self destruct sent, but you're not in a seat the dashboard can see."); on = false; }
  sd = on ? {at: Date.now()} : null;
  store.set("sd", sd);
  paintSD();
  if(!quiet) sfx(on ? "alarm" : "sd_cancel");
}
function paintSD(){
  if(sd && Date.now() - sd.at > SD_MAX){ sd = null; store.set("sd", null); }
  document.body.classList.toggle("sd", !!sd);
  clearInterval(sdTick);
  if(!sd) return;
  const t = () => { const e = Math.floor((Date.now() - sd.at) / 1000); $("#sdTime").textContent = `${Math.floor(e / 60)}:${String(e % 60).padStart(2, "0")}`;
    if(Date.now() - sd.at > SD_MAX) setSD(false, true); };
  t(); sdTick = setInterval(t, 1000);
}

/* ================= live painting ================= */
const pct = v => v == null ? "—" : Math.round(v * 100) + "%";
const fmtTime = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
function fmtDist(m){
  if(m == null) return "";
  if(m >= 1e9) return (m / 1e9).toFixed(1) + " Gm";
  if(m >= 1e6) return (m / 1e6).toFixed(1) + " Mm";
  if(m >= 1e3) return (m / 1e3).toFixed(1) + " km";
  return Math.round(m) + " m";
}
function meter(key, f, txt, cls){
  const el = $(`[data-m="${key}"]`); if(!el) return;
  $("i", el).style.width = f == null ? "0%" : Math.max(0, Math.min(1, f)) * 100 + "%";
  $(".num", el).textContent = txt ?? pct(f);
  el.classList.toggle("warn", cls === "warn"); el.classList.toggle("bad", cls === "bad");
}
const lvlCls = (f, w = .25, b = .1) => f == null ? "" : f <= b ? "bad" : f <= w ? "warn" : "";

// Shield bubble: one arc per face (1, 2 or 4) on a dish; arc length = that face's strength.
const SH_ARCS = {1: [[-178, 178]], 2: [[-86, 86], [94, 266]], 4: [[-42, 42], [138, 222], [228, 312], [48, 132]]};
let shKey = "";
function paintBubble(sh){
  const faces = sh?.faces?.length ? sh.faces.map(f => Math.max(0, Math.min(1, f ?? 0))) : null;
  const n = faces ? (SH_ARCS[faces.length] ? faces.length : 1) : 4, arcs = SH_ARCS[n];
  const col = f => f > .5 ? "var(--a)" : f > .25 ? "var(--warn)" : "var(--bad)";
  const k = n + (faces ? "" : "x");
  if(k !== shKey){
    shKey = k;
    $("#bub").innerHTML = arcs.map(([a, b]) => `<path d="${arc(120, a, b, 101)}" fill="none" stroke="var(--sd)" stroke-opacity=".5" stroke-width="10" stroke-linecap="round"/><path class="dr sf" d="${arc(120, a, b, 101)}" pathLength="1" fill="none" stroke-width="10" stroke-linecap="round" style="stroke-dasharray:1 2"/>`).join("") +
      arcs.map(([a, b]) => { const [x, y] = P2(120, (a + b) / 2, 82); return `<text class="sl" x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="var(--mid)" font-size="11" font-family="inherit" font-weight="800" text-anchor="middle" dominant-baseline="middle"></text>`; }).join("");
  }
  $$("#bub .sf").forEach((p, i) => { const f = faces ? faces[i] ?? faces[0] : 0;
    p.style.transition = "stroke-dashoffset .6s cubic-bezier(.3,1,.4,1),stroke .3s"; p.style.strokeDashoffset = 1 - f; p.style.stroke = col(f); p.style.filter = `drop-shadow(0 0 4px ${col(f)})`; });
  $$("#bub .sl").forEach((t, i) => t.textContent = faces && n > 1 ? Math.round((faces[i] ?? 0) * 100) : "");
  $("#shPct").textContent = sh ? pct(sh.level) : tlive() && tv("vehicle.state") ? "none" : "—";
  $("#shFaces").textContent = faces ? (n === 1 ? "bubble" : n + " faces") : tlive() && tv("vehicle.state") ? "no shields" : "no data";
}
let hpShown = null;
function paintHp(f){
  const col = f == null ? "var(--dim)" : f > .6 ? "var(--ok)" : f > .3 ? "var(--warn)" : "var(--bad)";
  if(!$("#hpRing .hv")) $("#hpRing").innerHTML = `<path d="${arc(100, -135, 135, 88)}" fill="none" stroke="var(--sd)" stroke-opacity=".6" stroke-width="10" stroke-linecap="round"/>` +
    `<path class="hv" d="${arc(100, -135, 135, 88)}" pathLength="1" fill="none" stroke-width="10" stroke-linecap="round" style="stroke-dasharray:1 2;stroke-dashoffset:1;transition:stroke-dashoffset .8s cubic-bezier(.3,1,.4,1),stroke .3s"/>`;
  const p = $("#hpRing .hv"); p.style.strokeDashoffset = 1 - (f ?? 0); p.style.stroke = col; p.style.filter = `drop-shadow(0 0 5px ${col})`;
  const txt = f == null ? "—" : String(Math.round(f * 100));
  if($("#hpV").textContent !== txt){ $("#hpV").textContent = txt; if(hpShown != null) bump($("#hpV")); hpShown = txt; }
}
function cmRing(btn, n, max){
  const f = n == null ? 0 : Math.max(0, Math.min(1, n / max));
  if(!$(".cf", btn)) $("svg", btn).innerHTML = `<path d="${arc(104, -150, 150, 92)}" fill="none" stroke="var(--sd)" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>` +
    `<path class="cf" d="${arc(104, -150, 150, 92)}" pathLength="1" fill="none" stroke="var(--a)" stroke-width="8" stroke-linecap="round" style="stroke-dasharray:1 2;stroke-dashoffset:1;transition:stroke-dashoffset .6s;filter:drop-shadow(0 0 4px var(--a))"/>`;
  $(".cf", btn).style.strokeDashoffset = 1 - f;
}
const cmMax = {decoy: 1, noise: 1};

let uecShown = null, uecAnim;
function rollUec(n){
  if(n == null){ $("#uec").textContent = "—"; uecShown = null; return; }
  if(uecShown === null){ uecShown = n; $("#uec").textContent = n.toLocaleString(); return; }
  if(n === uecShown || uecAnim) return;
  const from = uecShown, t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
    $("#uec").textContent = Math.round(from + (n - from) * e).toLocaleString();
    if(k < 1) uecAnim = requestAnimationFrame(step); else { uecShown = n; uecAnim = null; } };
  uecAnim = requestAnimationFrame(step);
}
const ANN = [["pwr","PWR"],["wpn","WPN"],["thr","THR"],["shld","SHLD"],["cool","COOL"],["qdrv","QDRV"],["radr","RADR"],["prox","PROX"],["hit","HIT"],["misl","MISL"]];
$("#ann").innerHTML = ANN.map(([k, l]) => `<span data-ann="${k}" class="off">${l}</span>`).join("");

function paintLive(){
  settlePending();
  aliveAgain();
  const v = tv("vehicle.state"), A = tv("actor");
  document.body.classList.toggle("tlive", tlive());
  document.body.classList.toggle("tveh", !!v);
  // top bar
  const ins = v?.flight?.instruments || {};
  const sp = ins.speed;
  $("#tSpd").innerHTML = sp == null ? "—" : sp >= 1e5 ? Math.round(sp / 1000).toLocaleString() + "<u>km/s</u>" : Math.round(sp).toLocaleString() + "<u>m/s</u>";
  const al = ins.altitude;
  $("#tAlt").innerHTML = al == null ? "—" : Math.abs(al) >= 10000 ? (al / 1000).toFixed(1) + "<u>km</u>" : Math.round(al) + "<u>m</u>";
  const g = ins.g_meter;
  $("#tG").innerHTML = g ? (g.current || 0).toFixed(1) + `<u>/ ${(g.max || 0).toFixed(1)}</u>` : "—";
  const mm = v?.master_mode, op = tv("actor.state.operator_mode");
  $$("#mmSeg button").forEach(b => b.classList.toggle("on", b.dataset.mode === "quantum" ? op === "quantum_navigation" : !!mm && mm.mode === b.dataset.mode && op !== "quantum_navigation"));
  $("#mmSeg").classList.toggle("spool", !!mm && !mm.spooled);
  thumb($("#mmSeg"));
  // rail
  paintBubble(v?.shields);
  meter("hull", v?.health ?? null, null, lvlCls(v?.health ?? null, .5, .25));
  meter("fuel", ins.hydrogen_fuel ?? null, null, lvlCls(ins.hydrogen_fuel ?? null));
  meter("qt", ins.quantum_fuel ?? null, v && ins.quantum_fuel == null ? "none" : null, lvlCls(ins.quantum_fuel ?? null));
  // ship: gear, annunciators
  const gs = v?.flight?.state?.gear;
  $("#gearNote").textContent = gs ? gs : "—";
  $("#landNote").textContent = gs ? "gear " + (deployed(gs) ? "down" : "up") : "—";
  $$(".gearT").forEach(b => b.classList.toggle("moving", gs === "deploying" || gs === "retracting"));
  const an = v?.annunciators || {};
  $$("#ann span").forEach(l => { const s = an[l.dataset.ann] || ""; l.className = /major/.test(s) ? "major" : /minor/.test(s) ? "minor" : s ? "nom" : "off"; });
  $("#annNote").textContent = v?.annunciators ? "live" : "no data";
  // landing steps
  const lreq = state.atcAt && Date.now() - state.atcAt < 15 * 60000;
  $('[data-lstep="req"]').classList.toggle("done", !!lreq);
  $('[data-lstep="gear"]').classList.toggle("done", isOn("landing_gear"));
  $('[data-lstep="gear"] small').textContent = gs ? (deployed(gs) ? "Deployed" : "Retracted") : isOn("landing_gear") ? "Down" : "Up";
  $('[data-lstep="auto"]').classList.toggle("now", isOn("landing_gear"));
  // quantum
  const qt = v?.quantum_travel, qsn = qt?.state || (qt ? "idle" : "none");
  $("#qtDest").textContent = qt?.destination?.display_name || (qsn === "none" ? "No quantum drive" : "No route set");
  $("#qtState").textContent = ({off:"Drive off", idle:"Ready", aligning:"Aligning", traveling:"Traveling", cooldown:"Cooling down", none:"—"}[qsn] || qsn) +
    (qt?.eta_seconds != null ? ` · ${fmtTime(qt.eta_seconds)} · ${fmtDist(qt.remaining_distance_m)}` : qsn === "aligning" ? ` · ${pct(qt.spool_ratio || 0)}` : "");
  $("#qtRow").classList.toggle("now", qsn === "aligning" || qsn === "traveling");
  // combat
  const W = tv("weapons");
  const cm = t => W?.countermeasures ? W.countermeasures.filter(c => c.type === t).reduce((a, c) => a + (c.amount || 0), 0) : null;
  $$("[data-cmt]").forEach(b => { const t = b.dataset.cmt, n = cm(t); if(n != null) cmMax[t] = Math.max(cmMax[t], n);
    const el = $(".face .num", b); el.textContent = n == null ? "" : n; b.classList.toggle("low", n != null && n <= 2); cmRing(b, n, cmMax[t]); });
  $("#presetName").textContent = W?.preset_name ? `preset ${(W.preset_index || 0) + 1} · ${W.preset_name}` : W ? "" : "—";
  const wl = (W?.weapons || []).map(w => `<div class="${w.contained_in_preset && w.is_powered ? "" : "off"}"><i></i>${esc(shortName(w.name))}</div>`).join("");
  if($("#wpnList").innerHTML !== wl) $("#wpnList").innerHTML = wl;
  $("#wpnList").classList.toggle("none", !W?.weapons?.length);
  // player
  paintPlayer(A);
  alerts();
  const ps = JSON.stringify([tv("vehicle.state.power"), tv("vehicle.state.quantum_travel.state")]);
  if(ps !== lastPower){ lastPower = ps; render(); } else paintScreens();
  followGame();
  extrasLive();
  try{ s3Live(); }catch(e){ console.warn("3D ship", e); }
}
function paintPlayer(a){
  const vt = a?.vitals || {}, st = a?.state || {}, env = a?.environment || {};
  const gf = x => x && x.max ? x.current / x.max : null;
  $("#plRole").textContent = a ? (st.locomotion === "seated" ? (st.crew_role && st.crew_role !== "unspecified" ? st.crew_role : "seated") : st.locomotion || "live").replace("_", " ") : "no data";
  paintHp(gf(vt.health));
  $("#pBpm").textContent = vt.heart_rate ? Math.round(vt.heart_rate) : "—";
  $(".hp").style.setProperty("--beat", vt.heart_rate ? (60 / vt.heart_rate).toFixed(2) + "s" : "1s");
  meter("oxygen", gf(vt.oxygen), null, lvlCls(gf(vt.oxygen), .4, .2));
  meter("hunger", gf(vt.hunger), null, lvlCls(gf(vt.hunger)));
  meter("thirst", gf(vt.thirst), null, lvlCls(gf(vt.thirst)));
  const bt = vt.body_temperature?.current;
  meter("temp", bt == null ? null : (bt - 30) / 12, bt == null ? "—" : bt.toFixed(1) + "°", bt != null && (bt > 38.5 || bt < 35.5) ? "warn" : "");
  const il = vt.intoxication_level;
  meter("intox", il == null ? null : il / 3, il == null ? "—" : ["None", "Tipsy", "Drunk", "Overdose"][il] || il, il > 2 ? "bad" : il > 1 ? "warn" : "");
  $("#eTemp").innerHTML = env.external_temperature != null ? Math.round(env.external_temperature) + "<u>°C</u>" : "—";
  const air = $("#eAir"); air.textContent = a ? (env.breathable_atmosphere ? "Breathable" : "Not breathable") : "—"; air.className = a ? (env.breathable_atmosphere ? "ok" : "bad") : "";
  $("#eRad").innerHTML = env.ambient_radiation_rate != null ? env.ambient_radiation_rate.toFixed(2) + "<u>REM/s</u>" : "—";
  $("#eGrav").innerHTML = vt.gravity != null ? vt.gravity.toFixed(2) + "<u>g</u>" : "—";
  $("#ePres").innerHTML = vt.pressure != null ? vt.pressure.toFixed(2) + "<u>atm</u>" : "—";
  $("#eCrime").textContent = a ? st.crime_stat || 0 : "—";
  const loc = st.location || {}, hier = loc.hierarchy || [];
  $("#locName").textContent = hier.length ? hier[hier.length - 1].display_name || hier[hier.length - 1].id : a ? "Unknown" : "No telemetry";
  $("#locPath").textContent = hier.slice(0, -1).map(h => h.display_name || h.id).join(" › ");
  $("#armistice").style.display = loc.armistice_zone ? "" : "none";
  $("#juris").textContent = loc.jurisdiction ? loc.jurisdiction.display_name || loc.jurisdiction.id : "No jurisdiction";
  rollUec(st.uec_balance ?? null);
  const tc = st.tracked_contract, d = tc?.details;
  $("#ctTitle").textContent = d ? d.title || "Contract" : tc ? "Contract (loading…)" : "No tracked contract";
  $("#ctObj").textContent = d?.current_objective?.text || "";
  const done = d?.objectives_completed || 0, tot = d?.objectives_total || 0;
  $("#ctBar").style.width = tot ? done / tot * 100 + "%" : "0";
  $("#ctCount").textContent = tot ? `${done} of ${tot}` : "";
}

/* ================= screens: decks, auto context, MFD ================= */
const ORDER = ["player", "start", "ship", "flight", "combat", "mining", "salvage"];
let cur = null, auto = true, gameCtx = null;
function show(d){
  if(!$("#d-" + d)) return false;
  if(d === cur) return true;
  const dir = cur ? Math.sign(ORDER.indexOf(d) - ORDER.indexOf(cur)) : 0; cur = d; root.dataset.deck = d;
  const deck = $("#d-" + d); deck.style.setProperty("--dir", dir);
  deck.querySelectorAll(".pnl").forEach((p, i) => { p.style.setProperty("--pi", i); p.querySelectorAll(".t,.fl,.stp,.cm,.radar,.kv>div,.loc").forEach((t, j) => t.style.setProperty("--ti", j)); });
  $$(".deck").forEach(x => x.classList.toggle("on", x === deck)); $$("#modes button").forEach(b => b.classList.toggle("on", b.dataset.d === d)); thumb($("#modes"));
  const c = $(".ctx"); c.classList.remove("swap"); void c.offsetWidth; c.classList.add("swap");
  paintCtx();
  if(root.dataset.skin === "mfd") mfdDeck(d);
  requestAnimationFrame(weigh);
  return true;
}
function paintCtx(){
  const d = gameCtx || cur;
  $("#ctxT").textContent = CTX[d] || "";
  $("#ctxS").textContent = d ? ctxSub(d) : "";
}
function setAuto(on){ if(auto === on) return; auto = on; const t = $("#autoTag"); t.textContent = pinned ? "PINNED" : on ? "AUTO" : "MANUAL"; t.classList.toggle("man", !on || !!pinned); bump(t); }
// A manual pick holds until the game state changes, then the screens follow the game again.
function followGame(){
  const d = gameDeck();
  if(d == null){ paintCtx(); return; }
  const changed = d !== gameCtx, first = gameCtx == null; gameCtx = d;
  paintCtx();
  if(pinned) return;  // this screen was pinned to one deck
  if(!store.get("autoView", true)) return;
  if(changed && !auto) setAuto(true);
  if(auto && d !== cur){ show(d); if(changed && !first) toast(`→ <b>${CTX[d]}</b>`); }
}
const TITLE = {SHIP3D:"SHIP", VITALS:"VITALS", SUIT:"SURROUND", ACT:"ACTIONS", SYS:"SYSTEMS", GEAR:"GEAR", CABIN:"CABIN", START:"STARTUP", BYG:"PRE-FLT",
  ASSIST:"ASSIST", LANDING:"LANDING", VIEW:"VIEW", DEFEND:"DEFEND", TARGET:"TARGET", WPNS:"WEAPONS", LASER:"LASER", MODS:"MODULES", SCAN:"SCAN",
  HEADS:"HEADS", BEAM:"BEAM", GIMB:"GIMBAL"};
const CATS = [["PLYR", ["VITALS", "SUIT", "ACT"]], ["SHIP", ["START", "BYG", "SYS", "GEAR", "CABIN"]], ["FLT", ["ASSIST", "LANDING", "SHIP3D", "VIEW"]], ["CBT", ["DEFEND", "TARGET", "WPNS"]], ["MINE", ["LASER", "MODS", "SCAN"]], ["SALV", ["HEADS", "BEAM", "GIMB"]]];
const DECKP = {player:["VITALS", "SUIT", "ACT"], ship:["SYS", "GEAR", "CABIN"], start:["START", "BYG", "SYS"], flight:["ASSIST", "LANDING", "SHIP3D"],
  combat:["DEFEND", "TARGET", "WPNS"], mining:["LASER", "MODS", "SCAN"], salvage:["HEADS", "BEAM", "GIMB"]};
const catOfPage = p => CATS.find(c => c[1].includes(p))[0];
const homes = new Map(); $$("main [data-page]").forEach(p => { const c = document.createComment(p.dataset.page); p.before(c); homes.set(p, c); });
const PANEL = id => $(`.pnl[data-page="${id}"]`);
const M = [0, 1, 2].map(i => ({i, cat:"FLT", page:null}));
$("#mfds").innerHTML = M.map(m => `<div class="mfd bez" data-i="${m.i}"><div class="keys ktop">${CATS.map(c => `<button class="key" data-cat="${c[0]}">${c[0]}</button>`).join("")}</div>
  <div class="scr"><div class="hd"><b></b><span>MFD ${m.i + 1}</span></div><div class="slot"></div></div><div class="keys kbot"></div></div>`).join("");
function paintKeys(m){
  const el = $(`.mfd[data-i="${m.i}"]`); el.querySelectorAll(".ktop .key").forEach(k => k.classList.toggle("on", k.dataset.cat === m.cat));
  const pages = CATS.find(c => c[0] === m.cat)[1];
  el.querySelector(".kbot").innerHTML = [0, 1, 2, 3, 4].map(n => pages[n] ? `<button class="key${pages[n] === m.page ? " on" : ""}" data-pg="${pages[n]}">${TITLE[pages[n]]}</button>` : `<button class="key blank">·</button>`).join("");
  el.querySelector(".hd b").textContent = m.page ? TITLE[m.page] : "";
}
function place(m, page, anim){
  const el = $(`.mfd[data-i="${m.i}"]`), slot = el.querySelector(".slot"); m.page = page; m.cat = catOfPage(page);
  [...slot.children].forEach(p => homes.get(p)?.after(p)); slot.appendChild(PANEL(page)); paintKeys(m);
  if(anim){ const s = el.querySelector(".scr"); s.classList.remove("swap"); void s.offsetWidth; s.classList.add("swap"); }
}
function restoreAll(){ homes.forEach((c, p) => c.after(p)); M.forEach(m => m.page = null); }
let mfdT = [];
function mfdDeck(d){ const pages = DECKP[d]; if(!pages) return; mfdT.forEach(clearTimeout); restoreAll(); mfdT = M.map((m, n) => setTimeout(() => { place(m, pages[n], true); weigh(); }, n * 90)); }
$("#mfds").addEventListener("click", e => {
  const k = e.target.closest(".key"); if(!k || k.classList.contains("blank")) return; const m = M[+k.closest(".mfd").dataset.i];
  if(k.dataset.cat){ m.cat = k.dataset.cat; paintKeys(m); return; }
  const page = k.dataset.pg; if(page === m.page) return; const other = M.find(o => o.page === page), mine = m.page;
  if(other){ if(mine) place(other, mine, true); else { homes.get(PANEL(page)).after(PANEL(page)); other.page = null; paintKeys(other); } }
  else if(mine){ homes.get(PANEL(mine)).after(PANEL(mine)); }
  place(m, page, true); weigh(); if(auto) setAuto(false);
});

/* ================= looks ================= */
const SKINS = ["soft", "flight", "mfd", "slate", "nebula", "ops", "lagoon"], FLAT = ["flight", "slate", "nebula", "ops", "lagoon"];
function setTheme(t){ root.dataset.theme = t; store.set("lookTheme", t); $$("#thSeg button").forEach(b => b.classList.toggle("on", b.dataset.th === t)); thumb($("#thSeg")); }
function setSkin(s){
  if(!SKINS.includes(s)) s = "soft"; const was = root.dataset.skin; root.dataset.skin = s; store.set("look", s); root.dataset.fam = FLAT.includes(s) ? "flat" : s;
  $$(".lcard").forEach(c => c.classList.toggle("on", c.dataset.skin === s));
  applyTheme(); mfdT.forEach(clearTimeout);
  if(was === "mfd" && s !== "mfd") restoreAll(); if(s === "mfd" && cur) mfdDeck(cur);
  requestAnimationFrame(() => { weigh(); $$(".seg,.modes").forEach(thumb); drawIn($(".rail")); });
}
function setAccent(a){ store.set("accent", a); $$("#accSeg button").forEach(b => b.classList.toggle("on", b.dataset.acc === a)); thumb($("#accSeg")); applyTheme(); }
function thumb(box){ if(!box) return; const on = box.querySelector("button.on"), th = box.querySelector(".th"); if(!th) return;
  if(!on){ th.style.width = "0px"; return; } th.style.left = on.offsetLeft + "px"; th.style.width = on.offsetWidth + "px"; }
addEventListener("resize", () => $$(".seg,.modes").forEach(thumb));
document.fonts?.ready.then(() => { $$(".seg,.modes").forEach(thumb); weigh(); });
// panels fill their height: each grid / flow grows in proportion to the rows it holds
function weigh(){ $$(".pnl>.grid,.pnl>.flow,.pnl>.kv").forEach(g => { let rows;
  if(g.classList.contains("flow")) rows = g.children.length; else { const cols = getComputedStyle(g).gridTemplateColumns.split(" ").length || 1; rows = Math.ceil(g.children.length / cols); }
  g.style.setProperty("--rows", rows); }); }
addEventListener("resize", weigh);

/* touch-reactive 3D press: tilt toward the finger, sink while held, spring back on release */
$$(".t,.rb,.mini,.comms button,.emer,.cm,.radar button,.lcard,.sw2,.v.lim").forEach(e => e.classList.add("pz"));
function tilt(el, e){ const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height,
  amp = Math.max(3, Math.min(14, 1400 / Math.max(r.width, r.height)));
  el.style.setProperty("--ry", ((x - .5) * amp).toFixed(2) + "deg"); el.style.setProperty("--rx", (-(y - .5) * amp).toFixed(2) + "deg");
  el.style.setProperty("--px", (x * 100).toFixed(1) + "%"); el.style.setProperty("--py", (y * 100).toFixed(1) + "%"); }
let held = null;
document.addEventListener("pointerdown", e => { const el = e.target.closest(".pz"); if(!el) return; held = el; tilt(el, e); el.classList.add("pr"); });
document.addEventListener("pointermove", e => { if(held) tilt(held, e); });
const release = () => { if(!held) return; const el = held; held = null; el.classList.remove("pr"); el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); };
document.addEventListener("pointerup", release); document.addEventListener("pointercancel", release);

/* ================= setup ================= */
const BCATS = {power:"Power", flight:"Flight", combat:"Combat", mining:"Mining", salvage:"Salvage", comms:"Player, comms & seat"};
function catOf(id){
  if(id.startsWith("pwr_")) return "power";
  if(id.startsWith("mining_") || id === "jettison_cargo") return "mining";
  if(id.startsWith("salvage_")) return "salvage";
  if(/^(social_|chat_|exit_seat|headtrack_|helmet|flashlight|medpen|inventory|wipe_visor)/.test(id)) return "comms";
  if(/^(decoy|noise|missile_|target_|pin_|pins_|hail|scan_mode|ping|gimbal_|aim_mode|weapon_preset_|staggered_|precision_|auto_target|look_ahead|subtarget_)/.test(id)) return "combat";
  return "flight";
}
let bindCat = "power";
function showBindCat(cat){
  bindCat = cat;
  $$("#bindRows tr").forEach(tr => tr.hidden = catOf(tr.dataset.id) !== cat);
  $("#keysTitle").textContent = BCATS[cat] + " keybinds";
}
function countUnbound(){
  $$(".snb[data-cat]").forEach(b => {
    const n = Object.entries(binds).filter(([id, x]) => catOf(id) === b.dataset.cat && !x.keys && !apiActs.has(id)).length;
    $(".cnt", b).textContent = n ? n + " unbound" : "";
  });
}
function renderBinds(){
  $("#bindRows").innerHTML = Object.entries(binds).map(([id, b]) => `
    <tr data-id="${id}"${b.fromGame ? ' class="fromGame"' : ""}>
      <td>${esc(b.label)}${b.fromGame ? '<br><small class="note">from your game settings</small>' : ""}${b.game ? `<br><small class="note okn">${apiActs.has(id) ? "works through live telemetry now" : "works through live telemetry when it's on"}</small>` : ""}</td>
      <td class="k"><input value="${esc(b.keys || "")}" data-f="keys" autocapitalize="off" autocorrect="off" spellcheck="false"${b.fromGame ? " disabled" : ""}></td>
      <td class="m"><select data-f="mode">${["tap", "hold", "double"].map(m => `<option${m === b.mode ? " selected" : ""}>${m}</option>`).join("")}</select></td>
      <td class="h"><input type="number" value="${b.holdMs || ""}" data-f="holdMs" placeholder="—"></td>
    </tr>`).join("");
  showBindCat(bindCat); countUnbound();
}
function fillProfile(){
  $("#pTotal").value = profile.total;
  $("#sysRows").innerHTML = SYSTEMS.map(x => `
    <tr data-id="${x.id}"><td>${x.label}</td>
      <td><input type="checkbox" data-f="show" ${profile.show.includes(x.id) ? "checked" : ""}></td>
      <td><input type="number" min="0" max="20" data-f="min" value="${minOf(x.id)}"></td>
      <td><input type="number" min="1" max="20" data-f="max" value="${profile.max[x.id]}"></td>
      <td><input type="number" min="0" max="20" data-f="reset" value="${profile.reset[x.id]}"></td></tr>`).join("");
  $("#pin").value = store.get("pin", "");
  $("#pName").value = profile.name || "";
  $("#pTheme").value = store.get("theme", "auto");
}

/* ================= input ================= */
let longFired = false, longT;
document.addEventListener("click", async e => {
  if(longFired){ longFired = false; return; }
  const t = e.target.closest("button, .vt i");
  if(!t) return;
  const d = t.dataset;
  const snd = soundFor(t); if(snd) sfx(snd);
  haptic();

  if(t.closest(".scrim") && !t.closest(".sheet")) return;
  if(d.page){
    $$(".snb").forEach(x => x.classList.toggle("on", x === t));
    $$(".spage").forEach(p => p.classList.toggle("on", p.id === "pg-" + d.page));
    if(d.cat) showBindCat(d.cat);
    $(".spages").scrollTop = 0;
    return;
  }
  if(d.d !== undefined && t.closest("#modes")){ if(show(d.d) && store.get("autoView", true) && gameCtx && d.d !== gameCtx) setAuto(false); else if(d.d === gameCtx) setAuto(true); return; }
  if(t.id === "ctx" && pinned){ setPin(""); toast("Unpinned: following the game again"); return; }
  if(t.id === "ctx"){ setAuto(true); if(gameCtx && gameCtx !== cur) show(gameCtx); toast(gameCtx ? "Following the game again" : "Waiting for the game: turn on live telemetry for automatic screens"); return; }
  if(t.closest(".vt")) return;  // pips: handled by the drag code
  if(d.skin){ setSkin(d.skin); return; }
  if(d.th){ setTheme(d.th); return; }
  if(d.acc){ setAccent(d.acc); return; }
  if(t.id === "thm"){ setTheme(root.dataset.theme === "dark" ? "light" : "dark"); return; }
  if(t.id === "openLook"){ $("#lk").classList.add("on"); requestAnimationFrame(() => { thumb($("#thSeg")); thumb($("#accSeg")); }); return; }
  if(t.id === "openSetup"){ fillProfile(); $("#setup").classList.add("on"); return; }
  if(t.id === "closeSetup"){ $("#setup").classList.remove("on"); return; }
  if(t.id === "openEm"){ $("#em").classList.add("on"); return; }
  if(t.id === "openPw"){ $("#pw").classList.add("on"); return; }
  if(d.cpl !== undefined){ const want = d.cpl === "1"; if(isOn("decoupled") !== want){ sfx(want ? "toggle_on" : "toggle_off"); await toggleAction("decoupled", want); } return; }
  if(d.sp) return startStep(d.sp);
  if(t.id === "runStartup") return runStartup(t);
  if(d.systoggle) return toggleSys(d.systoggle);
  if(d.sysmain || t.id === "powerBtn") return mainPower();
  if(d.inc) return setLevel(d.inc, state.levels[d.inc] + 1);
  if(d.dec) return setLevel(d.dec, state.levels[d.dec] - 1);
  if(t.id === "resetBtn"){ if(syncMode || await press("pwr_reset")){ state.levels = {...state.levels, ...profile.reset}; render(); } return; }
  if(t.id === "showAnyway"){ showAnyway = true; render(); return; }
  if(t.id === "matchBtn"){
    syncMode = !syncMode; render();
    if(syncMode){ toast("Match mode: tap the pips to copy what the game shows. No keys are sent. Tap Match again when done.", true); return; }
    SYS().forEach(id => { profile.reset[id] = state.sysOn[id] ? state.levels[id] : profile.reset[id]; });
    store.set("profile", profile);
    if(ship) store.set("ship2." + ship.class, profile);
    toast(`Saved as the default for <b>${esc(ship ? ship.name : "this ship")}</b>.`, true);
    return;
  }
  if(t.id === "syncBtn") return pushToShip(t);
  if(t.id === "fltReadyBtn" || t.id === "fltReadyBtn2"){ state.toggles.__ready = true; save(); return flightReady(t); }
  if(d.zero) return rezero(d.zero);
  if(d.nudge){ const [n, by] = d.nudge.split(":"); sfx(+by > 0 ? "step_up" : "step_down"); return setSlider(n, state.sliders[n] + +by); }
  if(d.a) return screenAction(t);
  if(t.id === "saveBinds"){
    const next = structuredClone(binds);
    $$("#bindRows tr").forEach(tr => {
      const b = next[tr.dataset.id];
      b.keys = $("[data-f=keys]", tr).value.trim().toLowerCase().replace(/\s+/g, "");
      b.mode = $("[data-f=mode]", tr).value;
      const h = parseInt($("[data-f=holdMs]", tr).value, 10);
      if(h > 0) b.holdMs = h; else delete b.holdMs;
    });
    try{ await api("/api/binds", {actions: next}); binds = next; markUnbound(); countUnbound(); render(); toast("Keybinds saved on your PC.", true); }
    catch(err){ toast(online ? "Not saved: " + esc(err.message) : "Can't reach the PC app."); }
    return;
  }
  if(t.id === "testSound"){
    ["pwr_up", "pwr_down", "click", "laser_on", "accept"].forEach((k, i) => setTimeout(() => sfx(k), i * 450));
    setTimeout(() => { $("#audioState").textContent = `Audio: ${actx ? actx.state : "unavailable"}` +
      (navigator.audioSession ? ` · session: ${navigator.audioSession.type}` : " · no audio session support (iPadOS 16.4+ needed to ignore Silent mode)"); }, 400);
    return;
  }
  if(t.id === "saveTelPass"){
    try{ await api("/api/telemetry", {passphrase: $("#telPass").value}); toast("Passphrase saved. Reconnecting to the game…", true); setTimeout(poll, 1500); }
    catch(err){ toast(online ? "Not saved: " + esc(err.message) : "Can't reach the PC app."); }
    return;
  }
  if(t.id === "reloadBinds"){ await loadBinds(); toast("Reloaded keybinds.", true); return; }
  if(t.id === "saveProfile"){
    const num = (v, lo) => Math.max(lo, parseInt(v, 10) || 0);
    store.set("theme", $("#pTheme").value);
    const next = {name: $("#pName").value.trim(), total: num($("#pTotal").value, 1), show:[], min:{}, max:{}, reset:{}};
    $$("#sysRows tr").forEach(tr => {
      const id = tr.dataset.id;
      if($("[data-f=show]", tr).checked) next.show.push(id);
      next.max[id] = num($("[data-f=max]", tr).value, 1);
      next.min[id] = Math.min(num($("[data-f=min]", tr).value, 0), next.max[id]);
      next.reset[id] = Math.max(next.min[id], Math.min(num($("[data-f=reset]", tr).value, 0), next.max[id]));
      state.levels[id] = Math.min(state.levels[id], next.max[id]);
    });
    if(!next.show.length) next.show = ["weapons"];
    profile = next;
    if(ship) store.set("ship2." + ship.class, profile);
    store.set("profile", profile); buildPower(); toast("Ship applied.", true);
    return;
  }
});
// close a sheet by tapping outside it
$$(".scrim").forEach(s => s.addEventListener("click", e => { if(e.target === s){ s.classList.remove("on"); $$(".cov.open", s).forEach(c => c.classList.remove("open")); } }));
// emergency covers: tap the cover to lift it; it drops again after 8 s
$$(".cov").forEach(c => c.addEventListener("click", e => { if(e.target.closest(".sw2")) return;
  c.classList.toggle("open"); sfx(c.classList.contains("open") ? "servo" : "toggle_off"); clearTimeout(c._t); if(c.classList.contains("open")) c._t = setTimeout(() => c.classList.remove("open"), 8000); }));

/* Power pips in the all-systems sheet: tap or drag a column to set its level. */
let pipDrag = null;
function levelAt(s, y){
  let lv = 0;
  $$(`.vt[data-col="${s}"] i`).forEach(p => { const r = p.getBoundingClientRect(); if(y <= r.bottom - r.height * .4) lv = Math.max(lv, +p.dataset.i); });
  return lv;
}
document.addEventListener("pointerdown", e => {
  const col = e.target.closest(".vt"); if(!col) return;
  const s = col.dataset.col, from = state.levels[s];
  let lv = levelAt(s, e.clientY);
  if(lv === from && e.target.closest("i")) lv = from - 1;  // tapping the top lit pip lowers by one
  pipDrag = {s, from, lv, room: from + free()};
  preview(lv);
});
function preview(lv){ const d = pipDrag; d.lv = Math.max(0, Math.min(lv, profile.max[d.s], d.room)); state.levels[d.s] = d.lv; render(); }
document.addEventListener("pointermove", e => { if(pipDrag) preview(levelAt(pipDrag.s, e.clientY)); });
document.addEventListener("pointerup", () => {
  if(!pipDrag) return;
  const {s, from, lv} = pipDrag; pipDrag = null;
  state.levels[s] = from; haptic();
  setLevel(s, lv);
});
document.addEventListener("pointercancel", () => { if(pipDrag){ state.levels[pipDrag.s] = pipDrag.from; pipDrag = null; render(); } });

// Hold-to-confirm buttons (medpen, autoland, jettison, exit seat, emergency switches).
let confT, confEl;
document.addEventListener("pointerdown", e => {
  longFired = false;
  const c = e.target.closest('[data-k="confirm"]');
  if(!c) return;
  confEl = c; c.classList.add("arming");
  confT = setTimeout(async () => {
    longFired = true; c.classList.remove("arming"); haptic();
    const a = c.dataset.a;
    if(a !== "self_destruct") sfx(actionSound(a, "tap"));
    const ok = syncMode || await press(a);
    if(ok && a === "self_destruct"){ setSD(!sd); $("#em").classList.remove("on"); }
    if(ok && a !== "self_destruct") toast(`<b>${esc(binds[a]?.label || a)}</b>`, true);
    c.closest(".cov")?.classList.remove("open");
  }, a2hold(c));
});
const a2hold = c => /self_destruct|eject|emergency_exit/.test(c.dataset.a) ? 1000 : 700;
["pointerup", "pointercancel"].forEach(ev => document.addEventListener(ev, () => { clearTimeout(confT); confEl?.classList.remove("arming"); confEl = null; }));
// Long-press − / + = all the way down / up.
document.addEventListener("pointerdown", e => {
  const k = e.target.closest("[data-inc],[data-dec]");
  if(!k) return;
  longT = setTimeout(() => { longFired = true; haptic(); k.dataset.inc ? setExtreme(k.dataset.inc, true) : setExtreme(k.dataset.dec, false); }, 550);
});
["pointerup", "pointercancel", "pointerleave"].forEach(ev => document.addEventListener(ev, () => clearTimeout(longT)));
document.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("gesturestart", e => e.preventDefault());
document.addEventListener("dblclick", e => e.preventDefault(), {passive:false});

$("#fbSound").value = soundOut();
$("#fbHaptics").value = store.get("haptics", true) ? "1" : "0";
$("#fbVolume").value = store.get("volume", 0.6);
$("#fbSound").addEventListener("change", e => { store.set("soundOut", e.target.value); sfx("toggle_on"); });
$("#fbHaptics").addEventListener("change", e => { store.set("haptics", e.target.value === "1"); haptic(); });
$("#fbVolume").addEventListener("change", e => { store.set("volume", +e.target.value); sfx("pwr_up"); });
$("#pin").addEventListener("change", e => { store.set("pin", e.target.value.trim()); poll(); connectLive(); });
$("#autoView").value = store.get("autoView", true) ? "1" : "0";
$("#alertsOn").value = store.get("alerts", true) ? "1" : "0";
$("#autoView").addEventListener("change", e => { store.set("autoView", e.target.value === "1"); followGame(); });
$("#alertsOn").addEventListener("change", e => { store.set("alerts", e.target.value === "1"); if(e.target.value !== "1") setDead(null); alerts(); });

/* ================= start ================= */
setTheme(qs.get("theme") || store.get("lookTheme", "dark"));
setSkin(qs.get("skin") || store.get("look", "soft"));
setAccent(store.get("accent", "auto"));
buildPower(); fillProfile(); paintSD();
show(pinned || qs.get("d") || store.get("lastDeck", "flight"));
if(pinned){ auto = false; paintPin(); }
addEventListener("beforeunload", () => store.set("lastDeck", cur));
paintLive(); weigh();
requestAnimationFrame(() => drawIn($(".rail")));
poll(); setInterval(poll, 2000); connectLive();
})();
