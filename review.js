// CoachBuilder — exercise review. Opened as coach-builder.html?review, on top of the app: every exercise in a grid of
// squares (4 a row on a phone), to go over them one by one and check each animation; tapping one opens it big, playing,
// with "fine" / "to fix" marks, previous / next, and the joint editor (coach-builder.html?anim) to fix it.
(() => {
"use strict";
const KEY = "cb-review";
let MARK = {}; try { MARK = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
const saveMarks = () => { try { localStorage.setItem(KEY, JSON.stringify(MARK)); } catch (e) {} };
const H = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));

const st = document.createElement("style");
st.textContent = `
#rv{position:fixed;inset:0;z-index:100000;background:#0b0d12;color:#e8ecf4;direction:rtl;font-family:"Rubik",system-ui,sans-serif;display:flex;flex-direction:column}
#rv *{box-sizing:border-box}
#rv .hd{padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 8px;border-bottom:1px solid #1e2230;background:#0f1117;display:flex;flex-direction:column;gap:8px}
#rv .t1{display:flex;align-items:center;gap:8px}
#rv h1{font-size:1.05rem;margin:0 0 2px}
#rv .cnt{font-size:.74rem;color:#8d96aa}
#rv .btn{background:#161a24;border:1px solid #2a3042;color:#e8ecf4;border-radius:10px;padding:7px 11px;font:inherit;font-size:.8rem;font-weight:700;cursor:pointer}
#rv .chips{display:flex;gap:5px;overflow-x:auto;scrollbar-width:none}
#rv .chips::-webkit-scrollbar{display:none}
#rv .rvch{flex:none;background:#161a24!important;border:1px solid #2a3042;color:#cfd5e3;border-radius:999px;padding:5px 10px;font:inherit;font-size:.74rem;font-weight:700;cursor:pointer}
#rv .rvch.on{background:#2b5bff!important;border-color:#2b5bff;color:#fff}
#rv input.q{width:100%;background:#161a24;border:1px solid #2a3042;color:#e8ecf4;border-radius:10px;padding:8px 10px;font:inherit;font-size:.85rem}
#rv .body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:8px 8px calc(env(safe-area-inset-bottom,0px) + 16px)}
#rv h2{font-size:.85rem;color:#9fb0d0;margin:14px 4px 6px}
#rv .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
@media (min-width:700px){#rv .grid{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}}
#rv .card{position:relative;background:#12151d;border:1.5px solid #252b3b;border-radius:10px;overflow:hidden;cursor:pointer;display:flex;flex-direction:column}
#rv .card .im{aspect-ratio:1;background:#0d0f15;display:flex;align-items:center;justify-content:center}
#rv .card img{width:100%;height:100%;object-fit:cover;display:block}
#rv .card .nm{font-size:.6rem;line-height:1.25;padding:4px 4px 5px;color:#cfd5e3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;height:2.5em}
@media (min-width:700px){#rv .card .nm{font-size:.74rem}}
#rv .card.ok{border-color:#2fbf71}#rv .card.bad{border-color:#ff5a6a}
#rv .card .bd{position:absolute;top:4px;left:4px;display:flex;gap:3px}
#rv .card .bd i{font-style:normal;font-size:.58rem;font-weight:800;border-radius:999px;padding:1px 5px;background:rgba(10,12,18,.85)}
#rv .bd .ok{color:#2fbf71}#rv .bd .bad{color:#ff8a95}#rv .bd .fx{color:#7ea6ff}
#rv .pv{position:fixed;inset:0;z-index:100001;background:#0b0d12;display:none;flex-direction:column}
#rv .pv.on{display:flex}
#rv .pv .ph{padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 8px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #1e2230}
#rv .pv .ph .tt{flex:1;min-width:0}
#rv .pv .ph b{display:block;font-size:.95rem}
#rv .pv .ph small{color:#8d96aa;font-size:.72rem}
#rv .pv .host{flex:1;min-height:0;position:relative}
#rv .pv .host .tdmsg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#8d96aa}
#rv .pv .pf{padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 14px);display:flex;flex-direction:column;gap:8px;border-top:1px solid #1e2230}
#rv .pv .row{display:flex;gap:8px}
#rv .pv .row .btn{flex:1;padding:11px 8px;font-size:.88rem}
#rv .btn.ok.on{background:#1f7a4a;border-color:#2fbf71}
#rv .btn.bad.on{background:#7a1f2a;border-color:#ff5a6a}
#rv .btn.ed{background:#2b5bff;border-color:#2b5bff}
#rv .empty{color:#8d96aa;text-align:center;padding:40px 10px;font-size:.85rem}
`;
document.head.appendChild(st);

const root = document.createElement("div"); root.id = "rv";
root.innerHTML = `
<div class="hd">
  <div class="t1"><div style="flex:1;min-width:0"><h1>בדיקת תרגילים</h1><span class="cnt" id="rvCnt"></span></div><button class="btn" id="rvApp">✕ לאפליקציה</button></div>
  <div class="chips" id="rvChips"></div>
  <input class="q" id="rvQ" type="search" placeholder="חיפוש תרגיל">
</div>
<div class="body" id="rvBody"></div>
<div class="pv" id="rvPv">
  <div class="ph"><div class="tt"><b id="rvName"></b><small id="rvEn"></small></div><span class="cnt" id="rvPos"></span><button class="btn" id="rvClose">✕</button></div>
  <div class="host" id="rvHost"></div>
  <div class="pf">
    <div class="row"><button class="btn ok" id="rvOk">✓ תקין</button><button class="btn bad" id="rvBad">✗ לתיקון</button></div>
    <div class="row"><button class="btn" id="rvPrev">→ הקודם</button><button class="btn ed" id="rvEdit">✎ תיקון המפרקים</button><button class="btn" id="rvNext">הבא ←</button></div>
  </div>
</div>`;
document.body.appendChild(root);
for (const ev of ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup", "click", "keydown", "wheel"]) root.addEventListener(ev, e => e.stopPropagation());
const $ = id => document.getElementById(id);

const FILTERS = [["all", "הכל"], ["todo", "לא נבדקו"], ["bad", "לתיקון"], ["ok", "תקינים"], ["fx", "נערכו"]];
let filter = "all", q = "", list = [], shown = [], cur = -1;
const fixed = id => !!(window.animFix && animFix(id));
const grpName = k => (GROUPS.find(g => g.k === k) || {}).he || k;

function build(){
  list = [];
  for (const e of EX){ if (e.own) continue; try { if (ILLV.zframes(e)) list.push(e); } catch (err) {} }
  const order = GROUPS.map(g => g.k);
  list.sort((a, b) => { const ga = order.indexOf(a.g0 || a.g), gb = order.indexOf(b.g0 || b.g); return (ga < 0 ? 99 : ga) - (gb < 0 ? 99 : gb); });
  render();
}
function pass(e){
  const m = MARK[e.id];
  if (filter === "todo" && m) return false;
  if (filter === "bad" && m !== "bad") return false;
  if (filter === "ok" && m !== "ok") return false;
  if (filter === "fx" && !fixed(e.id)) return false;
  if (q && !(e.he || "").toLowerCase().includes(q) && !(e.en || "").toLowerCase().includes(q)) return false;
  return true;
}
function render(){
  const nOk = list.filter(e => MARK[e.id] === "ok").length, nBad = list.filter(e => MARK[e.id] === "bad").length;
  $("rvCnt").textContent = `נבדקו ${nOk + nBad} מתוך ${list.length} · לתיקון ${nBad}`;
  $("rvChips").innerHTML = FILTERS.map(([k, l]) => `<button class="rvch${k === filter ? " on" : ""}" data-f="${k}">${l}</button>`).join("");
  shown = list.filter(pass);
  let html = "", g = null;
  shown.forEach((e, i) => {
    const gk = e.g0 || e.g;
    if (gk !== g){ if (g !== null) html += `</div>`; html += `<h2>${H(grpName(gk))}</h2><div class="grid">`; g = gk; }
    const m = MARK[e.id];
    html += `<div class="card${m ? " " + m : ""}" data-i="${i}" id="rvc-${H(e.id)}"><div class="im"><img src="ex/${H(e.id)}.webp?v=15" alt="" loading="lazy" decoding="async" onerror="this.remove()"></div>
      <div class="bd">${m === "ok" ? `<i class="ok">✓</i>` : m === "bad" ? `<i class="bad">✗</i>` : ""}${fixed(e.id) ? `<i class="fx">נערך</i>` : ""}</div>
      <div class="nm">${H(e.he)}</div></div>`;
  });
  if (g !== null) html += `</div>`;
  $("rvBody").innerHTML = html || `<div class="empty">אין תרגילים כאן</div>`;
}

let mountN = 0;
async function open(i){
  if (i < 0 || i >= shown.length) return;
  cur = i; const e = shown[i], n = ++mountN;
  $("rvPv").classList.add("on");
  $("rvName").textContent = e.he; $("rvEn").textContent = e.en || "";
  $("rvPos").textContent = `${i + 1} / ${shown.length}`;
  $("rvOk").classList.toggle("on", MARK[e.id] === "ok"); $("rvBad").classList.toggle("on", MARK[e.id] === "bad");
  $("rvPrev").disabled = i === 0; $("rvNext").disabled = i === shown.length - 1;
  try { history.replaceState(null, "", location.pathname + location.search.replace(/#.*$/, "") + "#" + encodeURIComponent(e.id)); } catch (err) {}
  const host = $("rvHost"); host.innerHTML = `<div class="tdmsg">טוען…</div>`;
  try {
    const fr = ILLV.zframes(e), mus = (window.MUSX && MUSX[e.id]) || (window.MUS && MUS[(e.g0 || e.g) + "." + (e.sub0 || e.sub)]) || [[], []];
    await TD.mount(host, fr, false, {mus, en: e.en, eq: e.eq, id: e.id, fix: fixed(e.id) ? animFix(e.id) : null, fill: true, fov: 32});
    if (n !== mountN) return;
    const m = host.querySelector(".tdmsg"); if (m && host.querySelector("canvas")) m.remove();
  } catch (err) { if (n === mountN) host.innerHTML = `<div class="tdmsg">לא נטען</div>`; }
}
function close(){ mountN++; try { TD.stop(); } catch (e) {} $("rvPv").classList.remove("on"); $("rvHost").innerHTML = "";
  render(); const e = shown[cur]; if (e){ const c = document.getElementById("rvc-" + e.id); if (c) c.scrollIntoView({block: "center"}); } }
function mark(v){ const e = shown[cur]; if (!e) return; MARK[e.id] = MARK[e.id] === v ? undefined : v; if (!MARK[e.id]) delete MARK[e.id]; saveMarks();
  $("rvOk").classList.toggle("on", MARK[e.id] === "ok"); $("rvBad").classList.toggle("on", MARK[e.id] === "bad");
  // marked: on to the next one (in "not checked" the list itself shrinks, so the same place is the next)
  if (MARK[e.id]) setTimeout(() => { if (filter === "todo"){ shown = list.filter(pass); if (cur < shown.length) open(cur); else close(); } else if (cur < shown.length - 1) open(cur + 1); }, 250); }

$("rvChips").addEventListener("click", ev => { const b = ev.target.closest("[data-f]"); if (!b) return; filter = b.dataset.f; render(); $("rvBody").scrollTop = 0; });
$("rvQ").addEventListener("input", () => { q = $("rvQ").value.trim().toLowerCase(); render(); });
$("rvBody").addEventListener("click", ev => { const c = ev.target.closest(".card"); if (c) open(+c.dataset.i); });
$("rvClose").onclick = close;
$("rvOk").onclick = () => mark("ok"); $("rvBad").onclick = () => mark("bad");
$("rvPrev").onclick = () => open(cur - 1); $("rvNext").onclick = () => open(cur + 1);
$("rvEdit").onclick = () => { const e = shown[cur]; if (e) location.href = location.pathname + "?anim&back=review&ex=" + encodeURIComponent(e.id); };
$("rvApp").onclick = () => { location.href = location.pathname; };

TD.dbg.load().then(() => {
  build();
  // back from the joint editor (#id): that exercise opens again, playing its fix
  const h = decodeURIComponent((location.hash || "").slice(1));
  if (h){ const i = shown.findIndex(e => e.id === h); if (i >= 0) open(i); }
}).catch(() => { $("rvBody").innerHTML = `<div class="empty">אין חיבור לתלת־ממד כרגע</div>`; });
window.RV_onFix = () => { if (!$("rvPv").classList.contains("on")) render(); };
})();
