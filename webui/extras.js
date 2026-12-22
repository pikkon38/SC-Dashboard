/* ================= 2.1 extras: voice alerts, quantum card, missile warning, emotes,
   scan decoder, pinned screens =================
   All of these only show or say things, or send keys from a button you pressed:
   telemetry never triggers a game action. */

/* ---------- voice alerts ---------- */
const VCATS = {missile:"Incoming missiles", shields:"Shields low or down", hull:"Hull damage", fuel:"Fuel and quantum fuel",
  quantum:"Quantum spool, jump and arrival", vitals:"Health, oxygen and body temperature", contract:"Contract objectives",
  zone:"Armistice zones and crime stat", events:"Downed and death"};
const vDefault = {out:"ipad", voice:"", rate:1, vol:.9, cats:Object.fromEntries(Object.keys(VCATS).map(k => [k, true]))};
let vset = (() => { const v = store.get("voice", {}); return {...vDefault, ...v, cats:{...vDefault.cats, ...(v.cats || {})}}; })();
const saveVoice = () => store.set("voice", vset);
const synth = window.speechSynthesis;
const vLast = {};
let vUnlocked = false;
function unlockVoice(){
  if(vUnlocked || !synth) return; vUnlocked = true;
  try{ const u = new SpeechSynthesisUtterance(" "); u.volume = 0; synth.speak(u); }catch{}
}
["touchend", "click"].forEach(ev => document.addEventListener(ev, unlockVoice, {capture:true, passive:true}));
function pickVoice(){
  if(!synth) return null;
  const vs = synth.getVoices();
  return vs.find(v => v.voiceURI === vset.voice) || vs.find(v => /^en(-|_|$)/i.test(v.lang) && v.localService) || null;
}
// cat: which setting it belongs to; key + gap: don't repeat the same line more often than that.
function say(text, cat, key = text, gap = 8000, test = false){
  if(!test && (vset.out === "off" || !vset.cats[cat])) return;
  const now = Date.now();
  if(!test && vLast[key] && now - vLast[key] < gap) return;
  vLast[key] = now;
  const out = test && vset.out === "off" ? "ipad" : vset.out;
  if((out === "ipad" || out === "both") && synth){
    const u = new SpeechSynthesisUtterance(text), v = pickVoice();
    if(v){ u.voice = v; u.lang = v.lang; }
    u.rate = vset.rate; u.volume = vset.vol;
    if(/missile|critical|down\b/i.test(text)) synth.cancel();  // urgent lines go first
    synth.speak(u);
  }
  if(out === "pc" || out === "both") api("/api/say", {text, volume: vset.vol, rate: vset.rate}).catch(() => {});
}
// Bands with a little hysteresis, so a value wobbling around a limit doesn't keep talking.
const vBand = {};
function worse(key, f, cuts){
  if(f == null){ delete vBand[key]; return null; }
  let b = -1; cuts.forEach((c, i) => { if(f < c) b = i; });
  const prev = vBand[key];
  if(prev !== undefined && b < prev && f < cuts[prev] + .05) b = prev;
  vBand[key] = b;
  return prev !== undefined && b > prev ? b : null;
}
const vPrev = {};
function changed(key, v){ const had = key in vPrev, p = vPrev[key]; vPrev[key] = v; return had && p !== v ? {from: p} : null; }
const gfr = x => x && x.max ? x.current / x.max : null;
const minutes = s => s < 90 ? Math.round(s) + " seconds" : Math.round(s / 60) + " minutes";
function voiceTick(){
  if(!tlive()) return;
  const v = tv("vehicle.state"), a = tv("actor");
  // ship
  const an = v?.annunciators || {};
  const misl = /minor|major/.test(an.misl || "");
  if(changed("misl", misl) && misl) say("Incoming missile", "missile", "misl", 4000);
  const sh = v?.shields;
  const shf = sh ? (sh.level ?? (sh.faces?.length ? Math.min(...sh.faces) : null)) : null;
  const sb = worse("shield", v ? shf : null, [.3, .02]);
  if(sb === 0) say("Shields low", "shields"); else if(sb === 1) say("Shields down", "shields");
  const hb = worse("hull", v ? v.health : null, [.5, .25]);
  if(hb === 0) say("Hull damage", "hull"); else if(hb === 1) say("Hull critical", "hull");
  const ins = v?.flight?.instruments || {};
  const fb = worse("fuel", v ? ins.hydrogen_fuel : null, [.25, .1]);
  if(fb === 0) say("Fuel low", "fuel"); else if(fb === 1) say("Fuel critical", "fuel");
  if(worse("qfuel", v ? ins.quantum_fuel : null, [.2]) === 0) say("Quantum fuel low", "fuel");
  const qt = v?.quantum_travel, qst = qt?.state || "none", dest = qt?.destination?.display_name || "";
  const qc = changed("qt", qst);
  if(qc){
    if(qst === "aligning") say("Quantum drive spooling", "quantum");
    else if(qst === "traveling") say("Quantum jump" + (dest ? " to " + dest : "") + (qt.eta_seconds ? ". Arrival in " + minutes(qt.eta_seconds) : ""), "quantum");
    else if(qc.from === "traveling") say(dest ? "Arrived at " + dest : "Quantum travel complete", "quantum");
  }
  // player
  const vt = a?.vitals || {}, st = a?.state || {};
  const hp = worse("health", a ? gfr(vt.health) : null, [.5, .25]);
  if(hp === 0) say("Health low", "vitals"); else if(hp === 1) say("Health critical", "vitals");
  const ob = worse("oxygen", a ? gfr(vt.oxygen) : null, [.25, .1]);
  if(ob === 0) say("Oxygen low", "vitals"); else if(ob === 1) say("Oxygen critical", "vitals");
  const bt = vt.body_temperature?.current, tbad = bt != null && (bt > 38.5 || bt < 35.5);
  if(changed("temp", a ? tbad : null) && tbad) say(bt > 38.5 ? "Body temperature high" : "Body temperature low", "vitals", "temp", 30000);
  const d = st.tracked_contract?.details;
  const cid = changed("contract", a ? d?.contract_id || "" : null);
  const obj = changed("objective", a ? (d?.contract_id || "") + "|" + (d?.current_objective?.text || "") : null);
  if(cid && d?.title) say("Contract tracked. " + d.title, "contract");
  else if(obj && d?.current_objective?.text) say("Objective updated. " + d.current_objective.text.slice(0, 120), "contract");
  const done = d && d.objectives_total && d.objectives_completed >= d.objectives_total;
  if(changed("cdone", a ? !!done : null) && done) say("Contract complete", "contract");
  const arm = !!st.location?.armistice_zone;
  if(changed("arm", a ? arm : null)) say(arm ? "Entering armistice zone" : "Leaving armistice zone", "zone");
  const cs = st.crime_stat || 0, cc = changed("crime", a ? cs : null);
  if(cc && cs > (cc.from || 0)) say("Warning. Crime stat " + cs, "zone");
}
function voiceEvent(kind){
  if(kind === "actor_downed") say("You are incapacitated", "events");
  else if(kind === "actor_dead") say("You have died", "events");
}
function fillVoice(){
  $("#vOut").value = vset.out;
  $("#vRate").value = vset.rate; $("#vVol").value = vset.vol;
  const vs = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : [];
  $("#vVoice").innerHTML = `<option value="">Default</option>` + vs.map(v => `<option value="${esc(v.voiceURI)}"${v.voiceURI === vset.voice ? " selected" : ""}>${esc(v.name)} · ${esc(v.lang)}</option>`).join("");
  $("#vCats").innerHTML = Object.entries(VCATS).map(([k, l]) => `<label class="vck"><input type="checkbox" data-vc="${k}"${vset.cats[k] ? " checked" : ""}><span>${l}</span></label>`).join("");
}
if(synth) synth.addEventListener?.("voiceschanged", fillVoice);
$("#vOut").addEventListener("change", e => { vset.out = e.target.value; saveVoice(); });
$("#vVoice").addEventListener("change", e => { vset.voice = e.target.value; saveVoice(); say("Voice selected", "", "", 0, true); });
$("#vRate").addEventListener("change", e => { vset.rate = +e.target.value; saveVoice(); say("Speech rate set", "", "", 0, true); });
$("#vVol").addEventListener("change", e => { vset.vol = +e.target.value; saveVoice(); say("Volume set", "", "", 0, true); });
$("#vCats").addEventListener("change", e => { const k = e.target.dataset.vc; if(k){ vset.cats[k] = e.target.checked; saveVoice(); } });
$("#vTest").addEventListener("click", () => { say("Incoming missile", "", "", 0, true); setTimeout(() => say("Quantum jump to Port Olisar. Arrival in 2 minutes", "", "", 0, true), 300); });
fillVoice();

/* ---------- quantum card and missile warning ---------- */
let qcPrev = "none", qcArrivedAt = 0, qcHidden = false, qcDest = "";
function paintQtCard(){
  const v = tv("vehicle.state"), qt = v?.quantum_travel, qst = qt?.state || "none";
  if(qst !== qcPrev){
    if(qcPrev === "traveling" && qst !== "traveling") qcArrivedAt = Date.now();
    if(qst === "aligning" || (qst === "traveling" && qcPrev !== "aligning")) qcHidden = false;
    qcPrev = qst;
  }
  if(qt?.destination?.display_name) qcDest = qt.destination.display_name;
  const arrived = qcArrivedAt && Date.now() - qcArrivedAt < 6000;
  const on = store.get("qtCard", true) && tlive() && !qcHidden && (qst === "aligning" || qst === "traveling" || arrived);
  const c = $("#qtc");
  c.classList.toggle("on", !!on);
  if(!on) return;
  c.classList.toggle("arr", !!arrived && qst !== "traveling" && qst !== "aligning");
  $("#qcState").textContent = qst === "aligning" ? "SPOOLING" : qst === "traveling" ? "IN QUANTUM" : "ARRIVED";
  $("#qcDest").textContent = qcDest || "Quantum travel";
  const ins = v?.flight?.instruments || {};
  $("#qcEta").textContent = qst === "traveling" && qt.eta_seconds != null ? fmtTime(qt.eta_seconds) : qst === "aligning" ? pct(qt.spool_ratio || 0) : "—";
  $("#qcEtaL").textContent = qst === "aligning" ? "Spool" : "ETA";
  $("#qcDist").innerHTML = qt?.remaining_distance_m != null && qst === "traveling" ? fmtDist(qt.remaining_distance_m) : "—";
  $("#qcFuel").textContent = pct(ins.quantum_fuel ?? null);
  // ring: spool while aligning, how far along the jump while traveling
  if(qst === "traveling" && qt.remaining_distance_m != null){ if(!c._d0 || qt.remaining_distance_m > c._d0) c._d0 = qt.remaining_distance_m; }
  else if(qst !== "traveling") c._d0 = 0;
  const f = qst === "aligning" ? (qt.spool_ratio || 0) : qst === "traveling" ? (c._d0 ? 1 - qt.remaining_distance_m / c._d0 : 0) : 1;
  $("#qcRing .rv").style.strokeDashoffset = 1 - Math.max(0, Math.min(1, f));
}
$("#qcRing").innerHTML = `<circle cx="60" cy="60" r="50" fill="none" stroke="var(--sd,#333)" stroke-opacity=".5" stroke-width="8"/>` +
  `<circle class="rv" cx="60" cy="60" r="50" pathLength="1" fill="none" stroke="var(--a)" stroke-width="8" stroke-linecap="round" transform="rotate(-90 60 60)" style="stroke-dasharray:1 2;stroke-dashoffset:1;transition:stroke-dashoffset .5s"/>`;
$("#qcClose").addEventListener("click", () => { qcHidden = true; qcArrivedAt = 0; $("#qtc").classList.remove("on"); });

/* ---------- emotes ---------- */
const EM_WHEEL = [["wave", "Wave"], ["salute", "Salute"], ["point", "Point"], ["clap", "Clap"], ["cheer", "Cheer"], ["laugh", "Laugh"], ["dance", "Dance"], ["sit", "Sit"]];
const EM_MORE = [["agree", "Agree"], ["bow", "Bow"], ["come", "Come here"], ["greet", "Greet"], ["wait", "Wait"], ["flex", "Flex"], ["gloat", "Gloat"],
  ["threaten", "Threaten"], ["whistle", "Whistle"], ["angry", "Angry"], ["bored", "Bored"], ["gasp", "Gasp"], ["cry", "Cry"], ["rude", "Rude"],
  ["atease", "At ease"], ["attention", "Attention"], ["sleep", "Sleep"], ["chicken", "Chicken"], ["asl_hello", "Sign: hello"], ["asl_thanks1", "Sign: thanks"],
  ["asl_yes1", "Sign: yes"], ["asl_no1", "Sign: no"], ["asl_goodbye", "Sign: goodbye"], ["asl_canthear", "Sign: can't hear"]];
$("#emWheel").innerHTML = EM_WHEEL.map(([c, l], i) => `<button class="ew pz" data-emote="${c}" style="--i:${i}"><b>${l}</b></button>`).join("") +
  `<button class="ewc pz" data-emote="stand"><b>Stand</b><small>/stand</small></button>`;
$("#emMore").innerHTML = EM_MORE.map(([c, l]) => `<button class="t c pz" data-emote="${c}"><b>${l}</b></button>`).join("");
async function emote(cmd, el){
  bump(el);
  try{ await api("/api/chat", {text: "/" + cmd}); toast(`<b>/${esc(cmd)}</b> sent to chat`, true); $("#emo").classList.remove("on"); }
  catch(e){ toast(e.code === 401 ? "Wrong PIN. Check Setup." : e.body?.error === "unbound" ? "Set the <b>Chat: type</b> key in Setup first." : online ? esc(e.message) : "Can't reach the PC app."); }
}
$("#emo").addEventListener("click", e => { const b = e.target.closest("[data-emote]"); if(b) emote(b.dataset.emote, b); });
$("#openEmotes").addEventListener("click", () => $("#emo").classList.add("on"));

/* ---------- scan signature decoder ---------- */
// Base radar signatures per rock (Star Citizen 4.7 data). A cluster reads as base × number of rocks.
const RS_SHIP = [["Quantainium", 3170, "Legendary"], ["Stileron", 3185, "Legendary"], ["Savrilium", 3200, "Legendary"],
  ["Ouratite", 3370, "Epic"], ["Riccite", 3385, "Epic"], ["Lindinium", 3400, "Epic"],
  ["Beryl", 3540, "Rare"], ["Taranite", 3555, "Rare"], ["Borase", 3570, "Rare"], ["Gold", 3585, "Rare"], ["Bexalite", 3600, "Rare"],
  ["Laranite", 3825, "Uncommon"], ["Aslarite", 3840, "Uncommon"], ["Titanium", 3855, "Uncommon"], ["Tungsten", 3870, "Uncommon"], ["Agricium", 3885, "Uncommon"], ["Torite", 3900, "Uncommon"],
  ["Hephaestanite", 4180, "Common"], ["Tin", 4195, "Common"], ["Quartz", 4210, "Common"], ["Corundum", 4225, "Common"], ["Copper", 4240, "Common"],
  ["Silicon", 4255, "Common"], ["Iron", 4270, "Common"], ["Aluminum", 4285, "Common"], ["Ice", 4300, "Common"]];
const RS_GROUND = [["Small deposit (hand mining)", 3000, "FPS"], ["Large deposit (ROC)", 4000, "ROC"]];
const RS_SALV = [["Salvage panel", 2000, "Panels"], ["Small wreck debris", 1700, "Wreck"], ["Medium wreck debris", 1850, "Wreck"], ["Large wreck debris", 2400, "Wreck"], ["Capital wreck debris", 3000, "Wreck"]];
let rsMode = store.get("rsMode", "ship"), rsVal = "";
function rsDecode(v, table){
  const out = [];
  table.forEach(([name, base, tier]) => {
    const n = Math.round(v / base);
    if(n < 1 || n > 60) return;
    const err = Math.abs(v - n * base) / v;
    out.push({name, base, tier, n, err});
  });
  return out.sort((a, b) => a.err - b.err || a.n - b.n).filter((x, i) => i < 4 && (x.err < .02 || i === 0));
}
function paintRs(){
  $("#rsVal").textContent = rsVal ? (+rsVal).toLocaleString() : "0";
  $$("#rsSeg button").forEach(b => b.classList.toggle("on", b.dataset.rs === rsMode)); thumb($("#rsSeg"));
  const v = +rsVal;
  if(!v){ $("#rsOut").innerHTML = `<p class="note">Type the number your scanner shows on a rock or cluster.</p>`; return; }
  const r = rsDecode(v, rsMode === "ship" ? RS_SHIP : rsMode === "ground" ? RS_GROUND : RS_SALV);
  $("#rsOut").innerHTML = r.map((x, i) => `<div class="rsr${i ? "" : " best"}${x.err < .002 ? " exact" : ""}"><b class="num">${x.n}×</b><div><b>${esc(x.name)}</b><small>${esc(x.tier)} · ${x.base.toLocaleString()} each${x.err < .002 ? " · exact" : " · off by " + (x.err * 100).toFixed(1) + "%"}</small></div></div>`).join("")
    || `<p class="note">No match. Check the number.</p>`;
}
$("#rsPad").innerHTML = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"].map(k => `<button class="t c pz" data-rk="${k}"><b>${k}</b></button>`).join("");
$("#rs").addEventListener("click", e => {
  const k = e.target.closest("[data-rk]")?.dataset.rk, m = e.target.closest("[data-rs]")?.dataset.rs;
  if(k){ rsVal = k === "C" ? "" : k === "⌫" ? rsVal.slice(0, -1) : (rsVal + k).replace(/^0+/, "").slice(0, 7); paintRs(); }
  if(m){ rsMode = m; store.set("rsMode", m); paintRs(); }
});
$("#openRs").addEventListener("click", () => { $("#rs").classList.add("on"); requestAnimationFrame(paintRs); });

/* ---------- pinned screens (a second device, or a window that always shows one screen) ---------- */
let pinned = qs.get("pin") || store.get("pinDeck", "");
if(pinned && !ORDER.includes(pinned)) pinned = "";
function paintPin(){
  const t = $("#autoTag");
  if(pinned){ t.textContent = "PINNED"; t.classList.add("man"); }
  document.body.classList.toggle("pinned", !!pinned);
}
function setPin(d, keep){
  pinned = d || "";
  if(keep !== false) store.set("pinDeck", pinned);
  if(pinned){ show(pinned); auto = false; } else { auto = false; setAuto(true); followGame(); }
  paintPin();
}
let pinT, pinFor = "";
$("#modes").addEventListener("pointerdown", e => {
  const b = e.target.closest("button[data-d]"); if(!b) return;
  clearTimeout(pinT);
  pinT = setTimeout(() => { longFired = true; haptic(); pinFor = b.dataset.d;
    $("#pinName").textContent = CTX[pinFor]; $("#pinS").classList.add("on"); }, 600);
});
["pointerup", "pointercancel", "pointerleave"].forEach(ev => $("#modes").addEventListener(ev, () => clearTimeout(pinT)));
$("#pinS").addEventListener("click", e => {
  const b = e.target.closest("button"); if(!b) return;
  if(b.id === "pinHere"){ setPin(pinFor); toast(`This screen stays on <b>${CTX[pinFor]}</b>. Tap the status pill to follow the game again.`, true); }
  if(b.id === "pinWin"){ const u = new URL(location.href); u.search = ""; u.searchParams.set("pin", pinFor); window.open(u.href, "_blank"); }
  if(b.id === "pinCopy"){ const u = new URL(location.href); u.search = ""; u.searchParams.set("pin", pinFor);
    navigator.clipboard?.writeText(u.href).then(() => toast("Link copied. Open it on another device.", true), () => toast(esc(u.href))); }
  $("#pinS").classList.remove("on");
});

/* ---------- contract time left ---------- */
function paintContractTime(){
  const d = tv("actor.state.tracked_contract.details"), el = $("#ctLeft");
  const ms = d?.ends_at_unix_ms ? +d.ends_at_unix_ms - Date.now() : null;
  el.textContent = ms == null ? "" : ms <= 0 ? "Expired" : fmtTime(ms / 1000) + " left";
  el.classList.toggle("bad", ms != null && ms < 10 * 60000);
}

function extrasLive(){
  try{ voiceTick(); }catch(e){ console.warn("voice", e); }
  paintQtCard();
  paintContractTime();
}
setInterval(() => { if(!tlive()){ $("#qtc").classList.remove("on"); } }, 2000);
$$("[data-rsopen]").forEach(b => b.addEventListener("click", () => { rsMode = b.dataset.rsopen; $("#rs").classList.add("on"); requestAnimationFrame(paintRs); }));
$("#qtCardOn").value = store.get("qtCard", true) ? "1" : "0";
$("#qtCardOn").addEventListener("change", e => { store.set("qtCard", e.target.value === "1"); paintQtCard(); });
