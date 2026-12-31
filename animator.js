// CoachBuilder — animation editor. Opened as coach-builder.html?anim (or animator.html), on top of the app, using
// the app's own 3D engine (TD), exercises (EX) and fixes store (ANIMFIX / animSave). Every exercise animation is
// listed by body area; pick one, scrub the timeline to the moment two body parts pass through each other, drag the
// joint (IK keeps the limbs' lengths and bends like a body), and save. Fixes are joint moves on a key pose, or an
// in-between move that fades in and out around the moment it was made.
//
// Two ways in: the full screen above (every exercise in a list), and in place - inside an exercise's own window, on its
// animation (AE_boot({mount, id, close})): the same tools without the list.
window.AE_boot = OPT => {
"use strict";
OPT = OPT || {};
const INL = !!OPT.mount, AC = new AbortController(), on = (t, ev, f, o) => t.addEventListener(ev, f, Object.assign({signal: AC.signal}, o === true ? {capture: true} : o));
const T = () => window.THREE;
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- styles
const css = `
#ae{position:fixed;inset:0;z-index:100000;display:grid;direction:rtl;font-family:"Rubik",system-ui,sans-serif;color:#e8ecf4;
  background:#0b0c10;grid-template-columns:290px minmax(0,1fr) 310px;grid-template-rows:58px minmax(0,1fr) auto;
  grid-template-areas:"hd hd hd" "ls vp pn" "ls tl pn"}
#ae *{box-sizing:border-box}
#ae button,#ae select{all:unset;box-sizing:border-box;font:inherit;color:inherit;cursor:pointer}
#ae select{appearance:auto}
#ae .hd{grid-area:hd;display:flex;align-items:center;gap:10px;padding:0 14px;border-bottom:1px solid #1e2230;background:#0f1117}
#ae .hd h1{font-size:1.05rem;margin:0;font-weight:800;white-space:nowrap}
#ae .hd .cur{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.15}
#ae .hd .cur b{font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ae .hd .cur small{color:#8a93a8;font-size:.78rem;direction:ltr;text-align:right}
#ae .st{font-size:.8rem;color:#8a93a8;white-space:nowrap}
#ae .st.dirty{color:#ffcc66}#ae .st.ok{color:#5fd39a}
#ae .btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;border:1px solid #2a3042;background:#171a23;border-radius:10px;padding:7px 12px;font-size:.88rem;font-weight:600;white-space:nowrap}
#ae .btn:hover{background:#1f2330}
#ae .btn.pri{background:linear-gradient(180deg,#3b82f6,#2563eb);border-color:#3b82f6;color:#fff}
#ae .btn.pri:disabled{opacity:.45;cursor:default}
#ae .btn.on{background:#24324d;border-color:#4d7cff;color:#cfe0ff}
#ae .btn.sm{padding:5px 9px;font-size:.8rem;border-radius:8px}
#ae .ls{grid-area:ls;display:flex;flex-direction:column;min-height:0;border-left:1px solid #1e2230;background:#0f1117}
#ae .ls .top{padding:10px;display:grid;gap:8px;border-bottom:1px solid #1e2230}
#ae .ls input{width:100%;background:#171a23;border:1px solid #2a3042;border-radius:10px;padding:8px 10px;color:inherit;font:inherit;font-size:.9rem}
#ae .aechips{display:flex;gap:6px;flex-wrap:wrap}
#ae .ls .scroll{overflow:auto;flex:1;padding:4px 0 20px}
#ae .ls h3{position:sticky;top:0;z-index:1;margin:0;padding:10px 12px 6px;font-size:.82rem;color:#9fb2d8;background:#0f1117;font-weight:800;letter-spacing:.02em;display:flex;justify-content:space-between}
#ae .ls h3 span{color:#5d6580;font-weight:600}
#ae .aeit{display:flex;align-items:center;gap:8px;width:100%;text-align:right;border:0;background:none;padding:7px 12px;border-radius:0}
#ae .aeit:hover{background:#151925}
#ae .aeit.sel{background:#1c2740;box-shadow:inset -3px 0 0 #4d7cff}
#ae .aeit .nm{flex:1;min-width:0;font-size:.86rem;line-height:1.25}
#ae .aeit .nm small{display:block;color:#6f7892;font-size:.72rem;direction:ltr;text-align:right}
#ae .bdg{font-size:.7rem;border-radius:999px;padding:2px 7px;font-weight:700;white-space:nowrap}
#ae .bdg.w{background:#3a1d22;color:#ff8a94}#ae .bdg.f{background:#1d3a2c;color:#6fe0a6}#ae .bdg.q{background:#1b1e28;color:#4c5368}
#ae .vp{grid-area:vp;position:relative;min-height:0;background:radial-gradient(90% 80% at 50% 40%,#1a1d26,#0b0c10)}
#ae .vp .host{position:absolute;inset:0}
#ae .vid{position:absolute;inset:0;z-index:20;background:#0b0c10f2;display:flex;flex-direction:column;gap:8px;padding:10px;overflow:auto}
#ae .vid .vbox{position:relative;align-self:center;max-width:100%}
#ae .vid video{display:block;max-width:100%;max-height:52vh;border-radius:10px;background:#000}
#ae .vid canvas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none}
#ae .vid .vrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center}
#ae .vid input[type=range]{width:100%}
#ae .vid .btn.done{border-color:#5fd39a;color:#5fd39a}
#ae .vp .host canvas{display:block;touch-action:none}
#ae .vp .tdmsg{position:absolute;inset:auto 0 50% 0;text-align:center;color:#8a93a8}
#ae .vp .aetag{position:absolute;top:10px;right:10px;display:flex;flex-direction:column;gap:6px;align-items:flex-start;pointer-events:none}
#ae .pill{background:rgba(15,17,23,.85);border:1px solid #2a3042;border-radius:999px;padding:5px 11px;font-size:.82rem;font-weight:700;backdrop-filter:blur(6px)}
#ae .pill.key{border-color:#4d7cff;color:#cfe0ff}#ae .pill.mid{border-color:#a78bfa;color:#e2d8ff}
#ae .vp .aeone{position:absolute;top:10px;left:10px;display:flex;flex-direction:column;gap:5px;align-items:flex-start;direction:ltr}
#ae .aeone>*{direction:rtl}
#ae .aeone label,#ae .aeone button{display:flex;align-items:center;gap:5px;background:rgba(15,17,23,.85);border:1px solid #2a3042;border-radius:999px;padding:4px 9px;font-size:.72rem;font-weight:700;color:#cfd5e3;backdrop-filter:blur(6px);cursor:pointer}
#ae .aeone input{margin:0;width:13px;height:13px;accent-color:#4d7cff}
#ae .aeone label.on{border-color:#4d7cff;color:#cfe0ff}
#ae.inl .aeone{top:8px;left:8px}
#ae .pill.hit{border-color:#ff5a6a;color:#ffc2c8;background:rgba(58,18,24,.9)}
#ae .views{display:flex;gap:6px;flex-wrap:nowrap;overflow-x:auto}
#ae #aeLbls{position:absolute;inset:0;overflow:hidden;pointer-events:none}
#ae .vp .lbl{position:absolute;pointer-events:none;transform:translate(-50%,-150%);font-size:.7rem;font-weight:700;background:rgba(10,12,16,.8);padding:2px 6px;border-radius:6px;white-space:nowrap}
#ae .tl{grid-area:tl;border-top:1px solid #1e2230;background:#0f1117;padding:8px 12px 10px;display:grid;gap:6px}
#ae .tl .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#ae .tl .time{font-variant-numeric:tabular-nums;font-size:.85rem;color:#9fb2d8;min-width:92px;direction:ltr;text-align:center}
#ae .tl canvas{width:100%;height:64px;display:block;border-radius:8px;cursor:pointer;touch-action:none}
#ae .tl .leg{display:flex;gap:14px;font-size:.72rem;color:#6f7892;flex-wrap:wrap}
#ae .tl .leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-left:5px;vertical-align:-1px}
#ae .pn{grid-area:pn;border-right:1px solid #1e2230;background:#0f1117;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:14px}
#ae .pn h2{font-size:.8rem;margin:0 0 8px;color:#9fb2d8;font-weight:800;letter-spacing:.02em}
#ae .sec{background:#12151d;border:1px solid #1e2230;border-radius:14px;padding:12px}
#ae .jgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#ae .jb{display:flex;align-items:center;gap:6px;justify-content:flex-start;border:1px solid #2a3042;background:#171a23;border-radius:10px;padding:7px 9px;font-size:.82rem;font-weight:600}
#ae .jb i{width:10px;height:10px;border-radius:50%;flex:none}
#ae .jb.sel{border-color:#fff;background:#24324d}
#ae .jb.full{grid-column:1/-1}
#ae .sl{display:grid;gap:4px;margin-top:10px}
#ae .sl label{display:flex;justify-content:space-between;font-size:.8rem;color:#c7d0e3}
#ae .sl label span{color:#6f7892;font-size:.72rem}
#ae .sl input[type=range]{width:100%;accent-color:#4d7cff}
#ae .slr{display:flex;align-items:center;gap:8px}
#ae .slr input{flex:1;min-width:0}
#ae .nb{width:38px;height:38px;flex:none;display:grid;place-items:center;border:1px solid #2a3042;background:#171a23;border-radius:10px;font-size:1.2rem;font-weight:700}
#ae .nb:active{background:#24324d;border-color:#4d7cff}
#ae .selname{font-size:1.05rem;font-weight:800;margin-bottom:2px}
#ae .seldesc{font-size:.78rem;color:#8a93a8;margin-bottom:6px}
#ae .tg{display:flex;align-items:center;gap:8px;font-size:.84rem;margin-top:6px;cursor:pointer}
#ae .tg input{accent-color:#4d7cff;width:18px;height:18px}
#ae .hits{display:grid;gap:6px;font-size:.82rem}
#ae .hits div{background:#24151a;border:1px solid #4a2530;color:#ffc2c8;border-radius:10px;padding:6px 9px}
#ae .hits .none{background:#14231b;border-color:#24503a;color:#9be8bf}
#ae .mbar{display:none}
#ae .drawer-x{display:none}
@media (max-width:900px){
  #ae{grid-template-columns:1fr;grid-template-rows:auto 50dvh auto minmax(0,1fr);grid-template-areas:"hd" "vp" "tl" "pn";overflow:hidden;height:100dvh;position:fixed}
  #ae .pn{overflow:auto!important;padding:10px 10px 30px;gap:10px}
  #ae .tl{padding:6px 10px 8px;gap:4px}
  #ae .tl canvas{height:46px}
  #ae .tl .leg,#ae [data-a=back],#ae [data-a=fwd],#ae #aeSpd,#ae [data-a=export],#ae [data-a=redo],#ae [data-a=top]{display:none}
  #ae .tl .row{flex-wrap:nowrap;overflow-x:auto}
  #ae .tl .time{min-width:0;font-size:.75rem}
  #ae .jgrid{display:flex;overflow-x:auto;gap:6px;padding-bottom:4px}
  #ae .jb{flex:none}
  #ae .views{gap:4px}
  #ae .hd .st{display:none}
  #ae .hd .cur{flex-basis:100%;order:-1}
  #ae .hd .cur small{display:none}
  #ae .hd{flex-wrap:wrap;padding:8px 10px;gap:6px}
  #ae .hd h1{display:none}
  #ae .ls{position:fixed;inset:0;z-index:5;display:none}
  #ae.lsopen .ls{display:flex}
  #ae .mbar{display:inline-flex}
  #ae .drawer-x{display:block}
  #ae .pn{border:0}
  /* as in the in-place editor: no view buttons, the figure big and the joint sliders in a column on its left */
  #ae:not(.inl){grid-template-columns:minmax(0,1fr) minmax(120px,34%);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"hd hd" "vp pn" "tl tl"}
  #ae .views{display:none!important}
  #ae:not(.inl) .pn{padding:6px 8px 10px;gap:8px;border-right:1px solid #1e2230}
  #ae:not(.inl) .jgrid{display:flex;flex-wrap:nowrap;overflow-x:auto;gap:4px}
  #ae:not(.inl) .jb{flex:none;padding:5px 7px;font-size:.74rem}
  #ae:not(.inl) .sec{padding:8px}
  #ae:not(.inl) .sl label{flex-direction:column;gap:1px;font-size:.76rem}
  #ae:not(.inl) .nb,#ae:not(.inl) .seldesc,#ae:not(.inl) .what,#ae:not(.inl) .hitsec{display:none}
  #ae:not(.inl) .tl canvas{order:-1}
  #ae:not(.inl) .tl{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 14px)}
}
/* in place: inside the exercise's window, on its own animation */
#ae.inl{position:relative;inset:auto;z-index:1;height:100%;overflow:hidden;background:none;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto minmax(130px,27%);grid-template-areas:"hd" "vp" "tl" "pn"}
#ae.inl .hd{display:flex;flex-wrap:nowrap;padding:8px 10px;gap:6px;background:none}
#ae.inl :is(.hd h1,.hd .cur,.hd .mbar,.hd [data-a=vid],.hd [data-a=export],.ls,.tl .leg,.tl [data-a=phit],.tl [data-a=nhit],.tl [data-a=back],.tl [data-a=fwd],.what,.hitsec,.views [data-a=top]){display:none}
#ae.inl .hd .st{display:block;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;order:3;text-align:center}
#ae.inl .hd [data-a=exit]{order:5}#ae.inl .hd .pri{order:4}#ae.inl .hd [data-a=redo]{display:inline-flex}
#ae.inl .hd .btn{padding:8px 10px}
#ae.inl .tl{background:none;padding:8px 10px}
#ae.inl .tl .row{flex-wrap:nowrap;overflow-x:auto}
#ae.inl .tl .time{display:none}
#ae.inl .tl canvas{height:48px}
#ae.inl .pn{border:0;background:none;padding:8px 10px 18px;gap:10px;overflow:auto;overscroll-behavior:contain}
#ae.inl .jgrid{display:flex;overflow-x:auto;gap:6px;padding-bottom:4px}
#ae.inl .jb{flex:none}
#ae.inl .sec{padding:10px}
#ae.inl .sec.js{padding:0;border:0;background:none;position:sticky;top:-8px;z-index:2;background:#0f1117}
#ae.inl .sec.js h2{display:none}
#ae.inl .aetag{top:8px;right:8px}
/* the coach asked: as little as possible on screen, the figure big, and the joint sliders in a column on the figure's
   left (no scrolling down to reach them); no view buttons (one finger turns the view, two fingers zoom) */
#ae.inl{grid-template-columns:minmax(0,1fr) minmax(120px,34%);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"hd hd" "vp pn" "tl tl"}
#ae.inl .views{display:none!important}
#ae.inl .pn{padding:6px 8px 10px;gap:8px;border-right:1px solid #1e2230}
#ae.inl .sec{padding:8px}
#ae.inl .jgrid{display:flex!important;flex-wrap:nowrap;overflow-x:auto;gap:4px;padding-bottom:2px}
#ae.inl .sec.js{position:static;background:none}
#ae.inl .jb{flex:none;padding:5px 7px;font-size:.74rem}
#ae.inl .sec.js{padding:0;border:0}
#ae.inl .sl{margin-top:8px}
#ae.inl .sl label{flex-direction:column;gap:1px;font-size:.7rem}
#ae.inl .slr{gap:4px}
#ae.inl .nb{display:none}
#ae.inl .sl input[type=range]{height:30px}
#ae.inl .sl label span{font-size:.68rem}
#ae.inl .selname{font-size:.92rem}
#ae.inl .seldesc{display:none}
#ae.inl .tl .row{gap:4px}
/* the timeline slider sits above the buttons, well clear of the phone's bottom edge (its swipe-home strip) */
#ae.inl .tl canvas{order:-1;height:52px}
#ae.inl .tl{padding-bottom:calc(env(safe-area-inset-bottom,0px) + 14px)}
`;

// ---------------------------------------------------------------- helpers
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const EN = typeof LANG !== "undefined" && LANG === "en";
const H = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const mul = (a, s) => [a[0]*s, a[1]*s, a[2]*s], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const len = a => Math.hypot(a[0], a[1], a[2]), nrm = a => { const l = len(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const copy = o => JSON.parse(JSON.stringify(o));
// rotate p about axis (unit) through o by angle
function rotAbout(p, o, ax, a){ const v = sub(p, o), c = Math.cos(a), s = Math.sin(a);
  const r = add(add(mul(v, c), mul(cross(ax, v), s)), mul(ax, dot(ax, v) * (1 - c))); return add(o, r); }
// the rotation taking unit u to unit v, applied to p about o
function rotFromTo(p, o, u, v){ const ax = cross(u, v), s = len(ax), c = dot(u, v); if (s < 1e-6) return p.slice(); return rotAbout(p, o, mul(ax, 1/s), Math.atan2(s, c)); }
// closest distance between segments p1q1, p2q2 (and the closest points)
function segSeg(p1, q1, p2, q2){
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r);
  let s, t;
  if (a < 1e-9 && e < 1e-9){ s = t = 0; }
  else if (a < 1e-9){ s = 0; t = clamp(f / e, 0, 1); }
  else { const c = dot(d1, r); if (e < 1e-9){ t = 0; s = clamp(-c / a, 0, 1); }
    else { const b = dot(d1, d2), den = a*e - b*b; s = den > 1e-9 ? clamp((b*f - c*e) / den, 0, 1) : 0; t = (b*s + f) / e;
      if (t < 0){ t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1){ t = 1; s = clamp((b - c) / a, 0, 1); } } }
  const c1 = add(p1, mul(d1, s)), c2 = add(p2, mul(d2, t)); return {d: len(sub(c1, c2)), c1, c2};
}

// ---------------------------------------------------------------- body: collision capsules
// [name, from, to, radius, part of the from-end ignored (it joins the parent)]
function capsules(k, side){
  const C = [], put = (id, a, b, r, cut) => { if (a && b) C.push({id, a: cut ? add(a, mul(sub(b, a), cut)) : a, b, r}); };
  put("torso", k.neck, k.pelv, 8.5); put("head", k.head, k.head, 8.5);
  for (const s of ["L", "R"]){
    put("ua" + s, k["sh"+s], k["el"+s], 4, 0.45); put("fa" + s, k["el"+s], k["wr"+s], 3.1);
    if (k["wr"+s] && k["el"+s]) put("hd" + s, k["wr"+s], add(k["wr"+s], mul(nrm(sub(k["wr"+s], k["el"+s])), 7)), 2.6);
    put("th" + s, k["hp"+s], k["kn"+s], 5.8, 0.35); put("sn" + s, k["kn"+s], k["ft"+s], 4); put("ft" + s, k["ft"+s], k["ft"+s], 3.5);
  }
  return C;
}
const ADJ = new Set(["torso|head","uaL|faL","uaR|faR","faL|hdL","faR|hdR","thL|snL","thR|snR","snL|ftL","snR|ftR","torso|uaL","torso|uaR","torso|thL","torso|thR","thL|thR"]);
const adj = (a, b) => ADJ.has(a + "|" + b) || ADJ.has(b + "|" + a);
function collisions(k, depthMin){
  const C = capsules(k), out = [];
  for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++){
    const A = C[i], B = C[j]; if (adj(A.id, B.id)) continue;
    // thighs side by side touch at the hips: only the knee halves count
    const r = segSeg(A.a, A.b, B.a, B.b), depth = A.r + B.r - r.d;
    if (depth > depthMin) out.push({a: A.id, b: B.id, depth, p: mul(add(r.c1, r.c2), 0.5)});
  }
  // the thighs (adjacent at the hips) only from the middle down
  const thL = C.find(c => c.id === "thL"), thR = C.find(c => c.id === "thR");
  if (thL && thR){ const m = (c) => add(c.a, mul(sub(c.b, c.a), 0.5)), r = segSeg(m(thL), thL.b, m(thR), thR.b), depth = thL.r + thR.r - 1.5 - r.d;
    if (depth > depthMin) out.push({a: "thL", b: "thR", depth, p: mul(add(r.c1, r.c2), 0.5)}); }
  return out.sort((x, y) => y.depth - x.depth);
}

// ---------------------------------------------------------------- names
const PARTHE = {torso:"גו", head:"ראש", ua:"זרוע", fa:"אמה", hd:"כף יד", th:"ירך", sn:"שוק", ft:"כף רגל"};
const JHE = {all:"כל הדמות", wr:"שורשי כף היד", el:"מרפקים", ft:"קרסוליים", kn:"ברכיים", hp:"ירכיים", head:"ראש וצוואר", neck:"עמוד שדרה (גו)", pelv:"אגן", sh:"כתפיים"};
const JDESC = {
  wr:"גוררים — המרפק מתיישר ומתכופף לבד, הזרוע שומרת על אורכה. כיפוף והטיה של כף היד במחוונים",
  el:"גוררים — המרפק מסתובב סביב הזרוע, כף היד נשארת במקום",
  ft:"גוררים — הברך מתכופפת לבד, הרגל שומרת על אורכה",
  kn:"גוררים — הברך מסתובבת פנימה/החוצה, כף הרגל נשארת במקום",
  head:"גוררים להטיה, ובמחוון — סיבוב הראש",
  neck:"גוררים — כל פלג הגוף העליון מתכופף מהאגן",
  pelv:"גוררים — האגן זז, כפות הרגליים נשארות על הרצפה",
  hp:"במחוונים — כל הרגל זזה ממפרק הירך. גרירה מזיזה את האגן",
  sh:"במחוונים — הזרוע זזה ממפרק הכתף. גרירה מזיזה את השכמה, והזרוע באה איתה"};

// ---------------------------------------------------------------- state
const S = {
  list: [], id: null, e: null, fr: null, fix: {}, saved: "{}", undo: [], redo: [],
  cur: null, ed: null, t: 0, playing: false, speed: 0.5, last: 0,
  sel: "wrL", sideOf: {L: "שמאל", R: "ימין"}, handsStay: false,
  depth: 3, hitsTL: [], filter: "all", q: "", scan: {}, scanQ: [],
};

// ---------------------------------------------------------------- DOM
const st = el("style", null, css); document.head.appendChild(st);
if (!INL){ document.title = "עורך אנימציות — CoachBuilder"; document.body.style.overflow = "hidden"; }
const root = el("div", INL ? "inl" : null); root.id = "ae";
root.innerHTML = `
<div class="hd">
  <button class="btn sm mbar" data-a="lsopen">☰ תרגילים</button>
  <h1>עורך אנימציות</h1>
  <div class="cur"><b id="aeName">בחרו תרגיל מהרשימה</b><small id="aeEn"></small></div>
  <span class="st" id="aeSt"></span>
  <button class="btn sm" data-a="undo" title="${EN ? "Undo" : "צעד אחורה"}">↶ ${EN ? "Undo" : "אחורה"}</button>
  <button class="btn sm" data-a="redo" title="${EN ? "Redo" : "צעד קדימה"}">↷ ${EN ? "Redo" : "קדימה"}</button>
  <button class="btn sm" data-a="vid">🎥 תנועה מסרטון</button>
  <button class="btn pri" data-a="save" id="aeSave" disabled>💾 שמירה</button>
  <button class="btn sm" data-a="export" title="הורדת כל התיקונים כקובץ">⬇ ייצוא</button>
  <button class="btn sm" data-a="exit">${INL ? "✕ סיום" : /[?&]back=review\b/.test(location.search) ? "→ לבדיקת התרגילים" : "✕ לאפליקציה"}</button>
</div>
<aside class="ls">
  <div class="top">
    <div class="row" style="display:flex;gap:6px;align-items:center"><input id="aeQ" type="search" placeholder="חיפוש תרגיל"><button class="btn sm drawer-x" data-a="lsclose">✕</button></div>
    <div class="aechips">
      <button class="btn sm on" data-f="all">הכל</button>
      <button class="btn sm" data-f="hit">⚠ עם חיתוכים</button>
      <button class="btn sm" data-f="fix">✓ ערוכים</button>
    </div>
    <div class="st" id="aeScan"></div>
  </div>
  <div class="scroll" id="aeList"></div>
</aside>
<div class="vp">
  <div class="host" id="aeHost"></div>
  <div id="aeLbls"></div>
  <div class="aetag" id="aeTag"></div>
  <div class="aeone" id="aeOneBox"></div>
</div>
<div class="tl">
  <div class="views row">
    <button class="btn sm" data-a="rotL">⟲ 90°</button>
    <button class="btn sm" data-a="rotR">90° ⟳</button>
    <button class="btn sm" data-a="top">מלמעלה</button>
    <button class="btn sm" data-a="zin">＋</button>
    <button class="btn sm" data-a="zout">－</button>
    <button class="btn sm" data-a="lbl" id="aeLblBtn">שמות מפרקים</button>
  </div>
  <div class="row">
    <button class="btn sm" data-a="play" id="aePlay">▶ הפעלה</button>
    <button class="btn sm" data-a="pkey">⏮ תנוחה קודמת</button>
    <button class="btn sm" data-a="nkey">תנוחה הבאה ⏭</button>
    <button class="btn sm" data-a="back">‹ פריים</button>
    <button class="btn sm" data-a="fwd">פריים ›</button>
    <button class="btn sm" data-a="phit" style="color:#ff8a94">⚠ חיתוך קודם</button>
    <button class="btn sm" data-a="nhit" style="color:#ff8a94">חיתוך הבא ⚠</button>
    <span class="time" id="aeTime">0.00 / 0.00</span>
    <select id="aeSpd" class="btn sm"><option value="0.25">מהירות ¼</option><option value="0.5" selected>מהירות ½</option><option value="1">מהירות רגילה</option></select>
  </div>
  <canvas id="aeTL"></canvas>
  <div class="leg"><span><i style="background:#2f4f8f"></i>תנוחה (מפתח)</span><span><i style="background:#1b2030"></i>מעבר בין תנוחות</span><span><i style="background:#ff4d5e"></i>חיתוך בין איברים</span><span><i style="background:#ffd166;border-radius:50%"></i>תיקון שמור</span></div>
</div>
<div class="pn">
  <div class="sec what"><h2>עובדים על</h2><div id="aeWhat" class="seldesc" style="font-size:.86rem;color:#c7d0e3"></div></div>
  <div class="sec js"><h2>בחירת מפרק</h2><div class="jgrid" id="aeJ"></div></div>
  <div class="sec" id="aeCtl"></div>
  <div class="sec hitsec"><h2>חיתוכים ברגע הזה</h2><div class="hits" id="aeHits"></div>
    <div class="sl"><label>רגישות <span id="aeDepthV"></span></label><input type="range" id="aeDepth" min="0" max="6" step="0.5" value="3"></div></div>
  <div class="sec"><h2>איפוס</h2><div class="row" style="display:flex;gap:6px;flex-wrap:wrap">
    <button class="btn sm" data-a="rjoint">איפוס המפרק ברגע הזה</button>
    <button class="btn sm" data-a="rall">איפוס כל התרגיל</button></div></div>
</div>`;
(OPT.mount || document.body).appendChild(root);
const $ = id => document.getElementById(id);
// keep the app underneath from seeing the editor's touches (its screen swipes)
for (const ev of ["touchstart", "touchmove", "touchend", "pointerdown", "pointermove", "pointerup", "click", "keydown", "wheel"]) root.addEventListener(ev, e => e.stopPropagation());

// ---------------------------------------------------------------- the list
function groupOf(e){ return e.g0 || e.g; }
function buildList(){
  const out = [];
  for (const e of EX){ if (e.own) continue; let fr = null; try { fr = ILLV.zframes(e); } catch(err){} if (fr) out.push(e); }
  S.list = out;
  S.scanQ = out.map(e => e.id);
  renderList(); scanSome();
}
function badge(id){
  const f = animFix(id), sc = S.scan[id];
  let b = "";
  if (sc != null) b += sc > 0 ? `<span class="bdg w">⚠ ${sc}</span>` : "";
  else b += `<span class="bdg q">…</span>`;
  if (f) b += `<span class="bdg f">✓ נערך</span>`;
  return b;
}
function renderList(){
  if (INL) return;
  const q = S.q.trim().toLowerCase(), box = $("aeList");
  const by = {};
  for (const e of S.list){
    if (q && !(e.he || "").toLowerCase().includes(q) && !(e.en || "").toLowerCase().includes(q)) continue;
    if (S.filter === "hit" && !(S.scan[e.id] > 0)) continue;
    if (S.filter === "fix" && !animFix(e.id)) continue;
    (by[groupOf(e)] = by[groupOf(e)] || []).push(e);
  }
  const order = GROUPS.map(g => g.k).concat(Object.keys(by).filter(k => !GROUPS.some(g => g.k === k)));
  let html = "";
  for (const g of order){ const L = by[g]; if (!L || !L.length) continue;
    const G = GROUPS.find(x => x.k === g);
    html += `<h3>${H(G ? G.he : "אחר")}<span>${L.length}</span></h3>`;
    for (const e of L) html += `<button class="aeit${e.id === S.id ? " sel" : ""}" data-id="${H(e.id)}"><span class="nm">${H(e.he)}<small>${H(e.en)}</small></span>${badge(e.id)}</button>`;
  }
  box.innerHTML = html || `<div class="st" style="padding:14px">אין תרגילים</div>`;
  const n = Object.keys(S.scan).length, hit = Object.values(S.scan).filter(x => x > 0).length;
  $("aeScan").textContent = n < S.list.length ? `סורק חיתוכים… ${n}/${S.list.length}` : `${S.list.length} אנימציות · ${hit} עם חיתוכים · ${S.list.filter(e => animFix(e.id)).length} ערוכות`;
}
// background scan of every animation for collisions (keys and the moves between them, with saved fixes)
function scanOne(e){
  const fr = ILLV.zframes(e); if (!fr) return 0;
  const f = animFix(e.id), keys = ILLV.frames3d(fr, false).map(TD.dbg.to3d);
  if (f && f.k) for (const i in f.k){ const k = keys[+i]; if (!k) continue; for (const n in f.k[i]){ const d = f.k[i][n]; if (Array.isArray(d) && k[n]) k[n] = add(k[n], d); } }
  let moments = 0, prev = false;
  const test = k => collisions(k, S.depth).length > 0;
  const pairs = []; for (let i = 0; i + 1 < keys.length; i++) pairs.push([i, i + 1]);
  if (!pairs.length) return test(keys[0]) ? 1 : 0;
  for (const [a, b] of pairs){
    for (let s = 0; s <= 10; s++){ const t = s / 10; let k;
      try { k = TD.dbg.lerpKeys(keys[a], keys[b], t); } catch(err){ k = keys[a]; }
      const L = f && f.m && f.m[a + "-" + b];
      if (L) for (const m of L){ const w = t <= m.u ? Math.pow(Math.sin(Math.PI/2*t/m.u), 2) : Math.pow(Math.sin(Math.PI/2*(1-t)/(1-m.u)), 2);
        for (const n in m.d){ const d = m.d[n]; if (Array.isArray(d) && k[n]) k[n] = add(k[n], mul(d, w)); } }
      const h = test(k); if (h && !prev) moments++; prev = h; }
    prev = false;
  }
  return moments;
}
function scanSome(){
  const t0 = performance.now();
  while (S.scanQ.length && performance.now() - t0 < 25){ const id = S.scanQ.shift(), e = BYID[id]; try { S.scan[id] = scanOne(e); } catch(err){ S.scan[id] = 0; } }
  renderListSoon();
  if (S.scanQ.length) setTimeout(scanSome, 16);
}
let rl = 0; function renderListSoon(){ if (rl) return; rl = setTimeout(() => { rl = 0; renderList(); }, 250); }

// ---------------------------------------------------------------- opening an exercise
async function openEx(id){
  if (S.id && dirty() && !confirm("יש שינויים שלא נשמרו בתרגיל הזה. לעבור בלי לשמור?")) return;
  const e = BYID[id]; if (!e) return;
  S.id = id; S.e = e; S.fr = ILLV.zframes(e); S.fix = copy(animFix(id) || {}); delete S.fix.t; FMK = null; S.one = false;
  // the wrist's turn saved by an earlier version ([bend, tilt, turn]) moves to the forearm's own turn: the same picture, one slider
  for (const d of [...Object.values(S.fix.k || {}), ...Object.values(S.fix.m || {}).flat().map(m => m.d || {})]) for (const q of ["L", "R"]){ const w = d["_w" + q];
    if (w && w.length > 2){ if (w[2]){ const c = d["_jp" + q] || [0, 0]; d["_jp" + q] = [c[0] - w[2], c[1] || 0]; } d["_w" + q] = [w[0] || 0, w[1] || 0]; } }
  S.saved = JSON.stringify(S.fix); S.undo = []; S.redo = []; S.t = 0; S.playing = false;
  $("aeName").textContent = e.he; $("aeEn").textContent = e.en;
  root.classList.remove("lsopen");
  renderList(); status();
  const host = $("aeHost"); host.innerHTML = `<div class="tdmsg">טוען…</div>`;
  const mus = MUSX[e.id] || MUS[(e.g0||e.g) + "." + (e.sub0||e.sub)] || [[],[]];
  await TD.mount(host, S.fr, false, {mus, en: e.en, eq: e.eq, id: e.id, fix: S.fix, fill: true, fov: 32});
  if (S.id !== id) return;
  S.cur = TD.dbg.cur; S.ed = S.cur && S.cur.ed;
  if (!S.ed){ host.querySelector(".tdmsg") && (host.querySelector(".tdmsg").textContent = "לא נטען"); return; }
  
  // which key side is the model's left (labels say the body's own left / right)
  S.sideOf = {L: "שמאל", R: "ימין"};
  try { const f = S.ed.show(0), Mo = S.ed.Mo; if (Mo && Mo.bones.handL){ const w = new (T().Vector3)(); Mo.bones.handL.getWorldPosition(w);
      const dL = len(sub([w.x, w.y, w.z], f.wrL)), dR = len(sub([w.x, w.y, w.z], f.wrR)); if (dR < dL) S.sideOf = {L: "ימין", R: "שמאל"}; } } catch(err){}
  addHandles(); if (!INL) scanTimeline(); renderJoints(); renderCtl(); show(0);
}

// ---------------------------------------------------------------- handles in the 3D view
let HANDLES = {}, HIT = [], labelsOn = false;
const JOINTS = ["head", "neck", "pelv", "shL", "shR", "elL", "elR", "wrL", "wrR", "hpL", "hpR", "knL", "knR", "ftL", "ftR"];
// the model's own side (L / R) of a joint: the drawing's letters may be the other way round, and the turns kept on the
// model's hands and feet (_w wrist, _jp forearm, _ja ankle, _jg fingers) go by the model's
const mside = n => S.sideOf[n.slice(-1)] === "שמאל" ? "L" : "R";
const JONE = new Set(["all", "head", "neck", "pelv"]);   // joints that have no other side
const jcol = n => n === "all" ? 0xff8a00 : JONE.has(n) ? 0xb69cff : 0x4da3ff;
const isSel = n => n === S.sel || (!S.one && n === twin(S.sel));
const JHE1 = {wr: "שורש כף היד", el: "מרפק", ft: "קרסול", kn: "ברך", hp: "ירך", sh: "כתף"};
function jName(n){ const b = n.replace(/[LR]$/, ""); return S.one && JHE1[b] ? JHE1[b] + " " + S.sideOf[n.slice(-1)] : JHE[b]; }
function partName(p){ const b = p.replace(/[LR]$/, ""), s = /[LR]$/.test(p) ? " " + S.sideOf[p.slice(-1)] : ""; return PARTHE[b] + s; }
function addHandles(){
  const TH = T(), sc = S.ed.scene; HANDLES = {}; HIT = [];
  const g = new TH.SphereGeometry(1, 18, 14);
  for (const n of JOINTS){
    const m = new TH.Mesh(g, new TH.MeshBasicMaterial({color: jcol(n), transparent: true, opacity: 0.9, depthTest: false}));
    m.renderOrder = 999; sc.add(m); HANDLES[n] = m;
  }
  const hg = new TH.SphereGeometry(1, 16, 12);
  for (let i = 0; i < 6; i++){ const m = new TH.Mesh(hg, new TH.MeshBasicMaterial({color: 0xff2d44, transparent: true, opacity: 0.55, depthTest: false}));
    m.renderOrder = 998; m.visible = false; sc.add(m); HIT.push(m); }
}
// where a joint is on the screen's body: the model's own bone (the drawing's points can be a little off it)
const BONE = {sh: "uarm", el: "farm", wr: "hand", hp: "thigh", kn: "shin", ft: "foot"};
function jpos(n, f){ const Mo = S.ed && S.ed.Mo; if (!Mo || !f[n]) return f[n];
  const b = Mo.bones[n === "pelv" ? "root" : n === "neck" || n === "head" ? n : BONE[n.slice(0, 2)] + mside(n)]; if (!b) return f[n];
  const w = new (T().Vector3)(); b.getWorldPosition(w); if (n === "head"){ const u = axes(f).up; return [w.x + u[0] * 6, w.y + u[1] * 6, w.z + u[2] * 6]; } return [w.x, w.y, w.z]; }
// direction arrows (the coach: see where each slider turns the joint): touching a slider (or its name) draws, on the
// joint, where its + side goes: a curved arrow round the turn's axis, or a straight one for a move. The direction is
// measured, not written down: the slider is tried a little, the bone's turn read, and everything put back
const ABONE = {wr: "hand", el: "farm", sh: "uarm", hp: "thigh", kn: "shin", ft: "foot", head: "head", neck: "chest", pelv: "root"};
let ARW = null;
function arrowClear(){ if (ARW){ ARW.g.parent && ARW.g.parent.remove(ARW.g); ARW.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); ARW = null; } if (S.ed) S.ed.render(); }
function arrowFor(id){
  arrowClear();
  const T = window.THREE, n = S.sel; if (!T || !S.ed || !S.ed.Mo || ED || id === "gw") return;
  const b = n.replace(/[LR]$/, ""), side = /[LR]$/.test(n), Mo = S.ed.Mo;
  // both sides move together unless "one side" is ticked: an arrow on each
  const names = [n, ...(side && !S.one && twin(n) ? [twin(n)] : [])], bones = names.map(m => Mo.bones[(ABONE[b] || "") + (side ? mside(m) : "")]).filter(Boolean);
  if (!bones.length) return;
  const q0 = bones.map(x => x.getWorldQuaternion(new T.Quaternion())), p0 = bones.map(x => x.getWorldPosition(new T.Vector3()));
  const move = /^(fw|up|sd)$/.test(id), base = HELD[id] ? heldNow(id, n) : id === "hy" ? hyNow() : 0, st = move ? 5 : 8;
  const saved = JSON.stringify(S.fix), u = S.undo.length, rd = S.redo.slice();
  try { beginEdit(n, id); sliderMove(id, base + st); } catch (e){}
  const q1 = bones.map(x => x.getWorldQuaternion(new T.Quaternion())), p1 = bones.map(x => x.getWorldPosition(new T.Vector3()));
  ED = null; S.fix = JSON.parse(saved); S.undo.length = u; S.redo = rd; applyFix(); show(S.t);
  const mat = new T.MeshBasicMaterial({color: 0xff8a00, depthTest: false}), G = new T.Group(), parts = [];
  bones.forEach((bone, k) => {
    const g = new T.Group();
    const cone = (at, dir) => { const c = new T.Mesh(new T.ConeGeometry(2.6, 6.5, 16), mat); c.position.copy(at); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()); c.renderOrder = 999; g.add(c); };
    if (move){ const d = p1[k].clone().sub(p0[k]); if (d.length() < 0.2) return; d.normalize();
      const a = d.clone().multiplyScalar(4), e = d.clone().multiplyScalar(20), tube = new T.Mesh(new T.TubeGeometry(new T.LineCurve3(a, e), 1, 1, 8), mat); tube.renderOrder = 999; g.add(tube); cone(e, d); }
    else { const dq = q1[k].clone().multiply(q0[k].clone().invert()); if (dq.w < 0){ dq.x = -dq.x; dq.y = -dq.y; dq.z = -dq.z; dq.w = -dq.w; }
      const sn = Math.hypot(dq.x, dq.y, dq.z); if (sn < 1e-4) return; const ax = new T.Vector3(dq.x / sn, dq.y / sn, dq.z / sn);
      // the arc starts on the side facing the camera's up, so it reads from where the coach looks
      let r0 = new T.Vector3(0, 1, 0).applyQuaternion(S.ed.cam.quaternion); r0.addScaledVector(ax, -r0.dot(ax)); if (r0.length() < 0.1){ r0 = new T.Vector3(1, 0, 0); r0.addScaledVector(ax, -r0.dot(ax)); } r0.normalize();
      const pts = []; for (let i = 0; i <= 24; i++) pts.push(r0.clone().applyAxisAngle(ax, -1.6 + 3.6 * i / 24).multiplyScalar(15));
      const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 1, 8), mat); tube.renderOrder = 999; g.add(tube);
      const end = pts[pts.length - 1], tan = ax.clone().cross(end).normalize(); cone(end.clone().addScaledVector(tan, 2.5), tan); }
    g.position.copy(p0[k]); G.add(g); parts.push({g, bone}); });
  if (!parts.length) return;
  S.ed.scene.add(G); ARW = {g: G, parts, sel: n, id}; S.ed.render();
}
// where the locked feet stand: a mark on the floor under each foot
let FMK = null;
function footMarks(f){
  const T = window.THREE; if (!T || !S.ed) return;
  if (ARW) for (const x of ARW.parts) x.bone.getWorldPosition(x.g.position);
  if (!FMK){ FMK = ["L", "R"].map(() => { const m = new T.Mesh(new T.RingGeometry(7, 9.5, 40), new T.MeshBasicMaterial({color: 0x4d9bff, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false}));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 2; S.ed.scene.add(m); return m; }); }
  // a fixed floor under the feet: a faint grid, so a slide shows against it
  // (on the scene's own floor, where the body lies / stands: the first pose's feet are in the air in a leg raise)
  if (!FMK.grid){ const k0 = S.ed.keys0 && S.ed.keys0[0], fy = S.ed.floorY;
    if (k0 && fy != null){ const g = new T.GridHelper(400, 40, 0x3a4664, 0x262d40); g.material.transparent = true; g.material.opacity = 0.7; g.material.depthWrite = false;
      g.position.set(k0.pelv ? k0.pelv[0] : 0, fy + 0.3, k0.pelv ? k0.pelv[2] : 0); S.ed.scene.add(g); FMK.grid = g; } }
  FMK.forEach((m, i) => { const p = f && f["ft" + "LR"[i]]; m.visible = lockF("LR"[i]) && !!p && (S.ed.floorY == null || p[1] - S.ed.floorY < 20); if (m.visible) m.position.set(p[0], S.ed.floorY != null ? S.ed.floorY + 0.6 : p[1] - 8.3, p[2]); });
}
function placeHandles(f){
  S.jp = {}; for (const n of JOINTS){ const m = HANDLES[n], p = jpos(n, f); S.jp[n] = p; if (!m) continue; m.visible = !!p; if (!p) continue;
    m.position.set(p[0], p[1], p[2]); m.scale.setScalar(isSel(n) ? 3.2 : 2.3);
    m.material.color.setHex(isSel(n) ? 0xffffff : jcol(n)); }
  footMarks(f);
  const hits = INL ? [] : collisions(f, S.depth);
  HIT.forEach((m, i) => { const h = hits[i]; m.visible = !!h; if (h){ m.position.set(h.p[0], h.p[1], h.p[2]); m.scale.setScalar(5 + h.depth); } });
  return hits;
}
function project(p){ const TH = T(), v = new TH.Vector3(p[0], p[1], p[2]).project(S.ed.cam), cv = S.ed.cv;
  return {x: (v.x + 1) / 2 * cv.clientWidth, y: (1 - v.y) / 2 * cv.clientHeight, z: v.z}; }
// the same point on the labels layer (the canvas may sit off the viewport's corner)
function projectVp(p){ const q = project(p), a = S.ed.cv.getBoundingClientRect(), b = $("aeLbls").parentNode.getBoundingClientRect();
  return {x: q.x + a.left - b.left, y: q.y + a.top - b.top, z: q.z}; }
function drawLabels(f){
  const box = $("aeLbls"); if (!S.ed){ box.innerHTML = ""; return; }
  if (!labelsOn){ const n = S.sel, q = f[n] && projectVp(S.jp[n]); box.innerHTML = q ? `<div class="lbl" style="left:${q.x}px;top:${q.y}px;color:#fff">${H(jName(n))}</div>` : ""; return; }
  box.innerHTML = JOINTS.filter(n => f[n]).map(n => { const q = projectVp(S.jp[n]); const c = "#" + jcol(n).toString(16).padStart(6, "0");
    return `<div class="lbl" style="left:${q.x}px;top:${q.y}px;color:${isSel(n) ? "#fff" : c}">${H(jName(n))}</div>`; }).join("");
}

// ---------------------------------------------------------------- time
function where(t){ return S.ed.where(t); }
// the key being edited at this moment: a key pose (hold, or at the very start / end of a move), or an in-between
function target(t){
  const w = where(t);
  if (w.hold || w.e < 0.03) return {kind: "key", i: w.a};
  if (w.e > 0.97) return {kind: "key", i: w.b};
  const lo = Math.min(w.a, w.b), hi = Math.max(w.a, w.b), u = w.a < w.b ? w.e : 1 - w.e;
  return {kind: "mid", seg: lo + "-" + hi, u, lo, hi};
}
function show(t){
  if (!S.ed) return;
  const T0 = S.ed.TOTAL || 1; S.t = ((t % T0) + T0) % T0;
  const f = S.ed.show(S.t); S.f = f;
  const hits = placeHandles(f); S.ed.render(); drawLabels(f);
  $("aeTime").textContent = `${S.t.toFixed(2)} / ${T0.toFixed(2)} שנ'`;
  const tg = target(S.t), w = where(S.t);
  let tag = tg.kind === "key" ? `<span class="pill key">✎ ${EN ? "Pose" : "תנוחה"} ${tg.i + 1} ${EN ? "of" : "מתוך"} ${S.ed.keys.length}</span>`
    : `<span class="pill mid">✎ מעבר: תנוחה ${w.a + 1} ← ${w.b + 1}  (${Math.round((w.a < w.b ? w.e : 1 - w.e) * 100)}%)</span>`;
  if (hits.length) tag += `<span class="pill hit">⚠ ${hits.length === 1 ? "חיתוך" : hits.length + " חיתוכים"}: ${H(partName(hits[0].a))} ↔ ${H(partName(hits[0].b))}</span>`;
  $("aeTag").innerHTML = tag;
  $("aeWhat").innerHTML = tg.kind === "key"
    ? `שינוי כאן משנה את <b>תנוחה ${tg.i + 1}</b> — וכל המעבר אליה וממנה זז איתה.`
    : `שינוי כאן הוא <b>תיקון מעבר</b> בין תנוחה ${Math.min(w.a, w.b) + 1} ל־${Math.max(w.a, w.b) + 1}: מלא ברגע הזה, ונעלם בהדרגה עד התנוחות עצמן.`;
  $("aeHits").innerHTML = hits.length ? hits.slice(0, 5).map(h => `<div>⚠ ${H(partName(h.a))} נכנס/ת ב${H(partName(h.b))} <small style="opacity:.7">(${h.depth.toFixed(1)})</small></div>`).join("")
    : `<div class="none">✓ אין חיתוכים ברגע הזה</div>`;
  drawTL();
}
function scanTimeline(){
  if (INL){ S.hitsTL = []; return; }
  const T0 = S.ed.TOTAL || 1, N = Math.max(60, Math.round(T0 * 40)), out = [];
  for (let i = 0; i < N; i++){ const t = i / N * T0; let d = 0; try { const f = S.ed.frameAt(t), h = collisions(f, S.depth); d = h.length ? h[0].depth : 0; } catch(err){} out.push(d); }
  S.hitsTL = out;
  S.scan[S.id] = (() => { let n = 0, p = false; for (const d of out){ if (d > 0 && !p) n++; p = d > 0; } return n; })();
  renderListSoon();
}

// ---------------------------------------------------------------- the timeline bar
const tl = $("aeTL");
function keyTimes(){ const L = [], TL = S.ed.TL; let t = 0; for (const x of TL){ L.push({i: x.a, t0: t, t1: t + x.hold}); t += x.hold + x.move; } return L; }
function drawTL(){
  if (!S.ed) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = tl.clientWidth, Hh = tl.clientHeight;
  if (tl.width !== W * dpr || tl.height !== Hh * dpr){ tl.width = W * dpr; tl.height = Hh * dpr; }
  const c = tl.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, Hh);
  const T0 = S.ed.TOTAL || 1, X = t => W - t / T0 * W;   // right to left (Hebrew)
  c.fillStyle = "#1b2030"; c.fillRect(0, 16, W, Hh - 22);
  // key holds
  c.font = "700 11px Rubik,system-ui"; c.textAlign = "center";
  for (const k of keyTimes()){ const a = X(k.t1), b = X(k.t0); c.fillStyle = "#2f4f8f"; c.fillRect(a, 16, Math.max(3, b - a), Hh - 22);
    c.fillStyle = "#cfe0ff"; c.fillText(String(k.i + 1), (a + b) / 2, 12); }
  // collisions
  const N = S.hitsTL.length;
  for (let i = 0; i < N; i++){ const d = S.hitsTL[i]; if (!d) continue; const a = X((i + 1) / N * T0), b = X(i / N * T0);
    c.fillStyle = `rgba(255,77,94,${clamp(0.45 + d / 8, 0.45, 1)})`; c.fillRect(a, 30, b - a + 0.5, Hh - 40); }
  // saved / pending fixes
  c.fillStyle = "#ffd166";
  const dot = x => { c.beginPath(); c.arc(x, Hh - 9, 3.5, 0, 7); c.fill(); };
  if (S.fix.k) for (const k of keyTimes()) if (S.fix.k[k.i] && Object.keys(S.fix.k[k.i]).length) dot(X((k.t0 + k.t1) / 2));
  if (S.fix.m){ let t = 0; for (const x of S.ed.TL){ const lo = Math.min(x.a, x.b), hi = Math.max(x.a, x.b), L = S.fix.m[lo + "-" + hi];
      if (L) for (const m of L){ const u = x.a < x.b ? m.u : 1 - m.u, ee = u; // eased progress → time (invert the ease)
        const uu = ee < 0.5 ? Math.sqrt(ee / 2) : 1 - Math.sqrt((1 - ee) / 2); dot(X(t + x.hold + uu * x.move)); }
      t += x.hold + x.move; } }
  // playhead
  const px = X(S.t); c.fillStyle = "#fff"; c.fillRect(px - 1, 0, 2, Hh); c.beginPath(); c.moveTo(px - 6, 0); c.lineTo(px + 6, 0); c.lineTo(px, 8); c.fill();
}
let tlDrag = false;
const tlTime = e => { const r = tl.getBoundingClientRect(); return clamp((r.right - e.clientX) / r.width, 0, 0.9999) * (S.ed ? S.ed.TOTAL : 1); };
tl.addEventListener("pointerdown", e => { if (!S.ed) return; tlDrag = true; tl.setPointerCapture(e.pointerId); stopPlay(); show(tlTime(e)); });
tl.addEventListener("pointermove", e => { if (tlDrag) show(tlTime(e)); });
tl.addEventListener("pointerup", () => { tlDrag = false; });
on(window, "resize", () => { drawTL(); if (S.f) drawLabels(S.f); });

// ---------------------------------------------------------------- play
function loop(ts){ if (!S.playing || !S.ed) return; const dt = S.last ? (ts - S.last) / 1000 : 0; S.last = ts; show(S.t + dt * S.speed); requestAnimationFrame(loop); }
function startPlay(){ if (!S.ed) return; S.playing = true; S.last = 0; $("aePlay").textContent = "⏸ עצירה"; requestAnimationFrame(loop); }
function stopPlay(){ S.playing = false; if ($("aePlay")) $("aePlay").textContent = "▶ הפעלה"; }
$("aeSpd").addEventListener("change", e => { S.speed = +e.target.value; });

// ---------------------------------------------------------------- fixes: reading and writing the delta at this moment
function entry(tg, create){
  const F = S.fix;
  if (tg.kind === "key"){ F.k = F.k || {}; if (!F.k[tg.i]){ if (!create) return null; F.k[tg.i] = {}; } return F.k[tg.i]; }
  F.m = F.m || {}; const L = F.m[tg.seg] = F.m[tg.seg] || [];
  let m = L.find(x => Math.abs(x.u - tg.u) < 0.06);
  if (!m){ if (!create) return null; m = {u: clamp(tg.u, 0.05, 0.95), d: {}}; L.push(m); L.sort((a, b) => a.u - b.u); }
  return m.d;
}
function clean(){
  const F = S.fix;
  const z = d => Array.isArray(d) ? Math.hypot(...d) < 0.05 : Math.abs(d) < 0.05;
  if (F.k){ for (const i in F.k){ for (const n in F.k[i]) if (z(F.k[i][n])) delete F.k[i][n]; if (!Object.keys(F.k[i]).length) delete F.k[i]; } if (!Object.keys(F.k).length) delete F.k; }
  if (F.m){ for (const s in F.m){ F.m[s] = F.m[s].filter(m => { for (const n in m.d) if (z(m.d[n])) delete m.d[n]; return Object.keys(m.d).length; }); if (!F.m[s].length) delete F.m[s]; } if (!Object.keys(F.m).length) delete F.m; }
}
function pushUndo(){ S.undo.push(JSON.stringify(S.fix)); if (S.undo.length > 200) S.undo.shift(); S.redo = []; }
function applyFix(){ S.ed.setFix(S.fix); }
function dirty(){ const a = copy(S.fix); return JSON.stringify(a) !== S.saved; }
function status(msg, cls){ const s = $("aeSt"); if (!s) return; if (INL && msg){ if (cls) toast(msg); msg = ""; } if (msg){ s.textContent = msg; s.className = "st " + (cls || ""); }
  else if (!S.id){ s.textContent = ""; } else if (dirty()){ s.textContent = INL ? "●" : "● שינויים שלא נשמרו"; s.title = "שינויים שלא נשמרו"; s.className = "st dirty"; }
  else { s.textContent = animFix(S.id) ? "✓ שמור" : ""; s.className = "st ok"; }
  $("aeSave").disabled = !S.id || !dirty(); }

// ---------------------------------------------------------------- how far a body really goes
// Every joint moves only within a person's range. A pose that already goes further keeps its own range (a fix never
// makes a pose jump), but nothing is pushed beyond it.
const RANGE = {
  flex: 150,                                  // elbow / knee: bends up to 150°, never backward
  swivel: {el: 60, kn: 50},                   // elbow turns round the arm line (the shoulder's rotation); the knee hardly
  arm: [["back", 0.87], ["across", 0.8]],     // upper arm: ~60° behind the body, across the chest
  leg: [["back", 0.5], ["out", 0.75], ["across", 0.45]], // thigh: ~30° behind, ~50° out to the side, ~27° across
  trunk: 60,                                  // the trunk bends at most 60° from where it was, in one move
  wrist: {wf: [-70, 80], wd: [-25, 30]},      // wrist: back 70° / toward the palm 80°; to the sides 25° / 30°
};
function limbDirs(f0, s){ const ax = axes(f0), out = mul(ax.lat, s === "L" ? 1 : -1);
  return {back: mul(ax.fwd, -1), out, across: mul(out, -1)}; }
// the upper arm / thigh direction u kept within the range (u0 = where it was when the move began)
function limitDir(f0, s, leg, u0, u){
  const D = limbDirs(f0, s), L = leg ? RANGE.leg : RANGE.arm; let w = u.slice();
  for (let it = 0; it < 4; it++){ let ok = true;
    for (const [k, mx0] of L){ const mx = Math.max(mx0, dot(u0, D[k])), c = dot(w, D[k]); if (c > mx + 1e-4){ w = nrm(add(w, mul(D[k], mx - c))); ok = false; } }
    if (ok) break; }
  return w;
}
// apply it to a solved limb in o: turns the middle and end joints about the root
function limitLimb(f0, o, s, leg){
  const A = (leg ? "hp" : "sh") + s, B = (leg ? "kn" : "el") + s, C = (leg ? "ft" : "wr") + s, root = o[A] || f0[A];
  if (!o[B] || !root) return;
  const u0 = nrm(sub(f0[B], f0[A])), u = nrm(sub(o[B], root)), w = limitDir(f0, s, leg, u0, u);
  if (dot(u, w) > 0.99999) return;
  o[B] = rotFromTo(o[B], root, u, w); if (o[C]) o[C] = rotFromTo(o[C], root, u, w);
}
const limbOK = (f0, s, leg, root, mid) => { const u0 = nrm(sub(f0[(leg ? "kn" : "el") + s], f0[(leg ? "hp" : "sh") + s])), u = nrm(sub(mid, root));
  return dot(u, limitDir(f0, s, leg, u0, u)) > 0.9999; };

// ---------------------------------------------------------------- IK: what moves when a joint is pulled to P
function twoBone(r, m, e, P, flexMax){ // root, middle (elbow/knee), end; end pulled to P; bend stays on the side it was
  const l1 = len(sub(m, r)), l2 = len(sub(e, m)); let d = sub(P, r), dl = len(d);
  let mx = (l1 + l2) * 0.999, mn = Math.abs(l1 - l2) + 0.5;
  // bending no further than flexMax (or than it already was)
  if (flexMax){ const a = (180 - flexMax) * D2R; mn = Math.max(mn, Math.min(Math.sqrt(l1*l1 + l2*l2 - 2*l1*l2*Math.cos(a)), len(sub(e, r)))); }
  if (dl > mx){ d = mul(nrm(d), mx); dl = mx; } if (dl < mn){ d = mul(nrm(d), mn); dl = mn; }
  const dir = mul(d, 1 / dl), E = add(r, d);
  let pole = sub(m, r); pole = sub(pole, mul(dir, dot(pole, dir)));
  if (len(pole) < 1e-3){ pole = cross(dir, [0, 0, 1]); if (len(pole) < 1e-3) pole = cross(dir, [1, 0, 0]); }
  pole = nrm(pole);
  const a = (l1*l1 - l2*l2 + dl*dl) / (2 * dl), h = Math.sqrt(Math.max(0, l1*l1 - a*a));
  return {m: add(add(r, mul(dir, a)), mul(pole, h)), e: E};
}
function swivel(r, m, e, P, maxDeg){ // middle joint turned about the root→end line, toward P (at most maxDeg)
  const ax = nrm(sub(e, r)), foot = add(r, mul(ax, dot(sub(m, r), ax))), rad = len(sub(m, foot));
  let q = sub(P, foot); q = sub(q, mul(ax, dot(q, ax))); if (len(q) < 1e-3) return m.slice();
  if (maxDeg != null && rad > 1e-3){ const q0 = nrm(sub(m, foot)), q1 = nrm(q), a = Math.atan2(dot(cross(q0, q1), ax), dot(q0, q1)), lim = maxDeg * D2R;
    if (Math.abs(a) > lim) return rotAbout(m, foot, ax, Math.sign(a) * lim); }
  return add(foot, mul(nrm(q), rad));
}
// a swivel that also keeps the upper arm / thigh in its range (backs off toward where it was)
function swivelIn(f0, s, leg, P){
  const r = f0[(leg ? "hp" : "sh") + s], m = f0[(leg ? "kn" : "el") + s], e = f0[(leg ? "ft" : "wr") + s];
  let c = swivel(r, m, e, P, leg ? RANGE.swivel.kn : RANGE.swivel.el);
  for (let i = 0; i < 8 && !limbOK(f0, s, leg, r, c); i++) c = add(m, mul(sub(c, m), 0.5));
  return limbOK(f0, s, leg, r, c) ? c : m.slice();
}
// body axes of a frame: up (pelvis → neck), lat (right → left in key letters), fwd
function axes(f){ const up = nrm(sub(f.neck, f.pelv)); let lat = sub(f.shL, f.shR); lat = nrm(sub(lat, mul(up, dot(lat, up))));
  // forward = where the face is (the drawings set the head a little in front of the neck)
  let fwd = cross(up, lat); if (f.head && dot(sub(f.head, f.neck), fwd) < 0) fwd = mul(fwd, -1);
  return {up, lat, fwd}; }
function mirrorVec(f, v){ const {lat} = axes(f); return sub(v, mul(lat, 2 * dot(v, lat))); }
const twin = n => /[LR]$/.test(n) ? n.slice(0, -1) + (n.slice(-1) === "L" ? "R" : "L") : null;   // the same joint on the other side
// new positions for the joints that move when joint n is pulled to P (from the frame f0)
function solve(f0, n, P){
  const o = {}, s = n.slice(-1), b = n.replace(/[LR]$/, "");
  if (b === "wr"){ const r = twoBone(f0["sh"+s], f0["el"+s], f0["wr"+s], P, RANGE.flex); o["el"+s] = r.m; o["wr"+s] = r.e; limitLimb(f0, o, s, false); }
  else if (b === "ft"){ // a straight leg bends its knee to the front
    const h = f0["hp"+s], k0 = f0["kn"+s], e = f0["ft"+s], w = nrm(sub(e, h)), off = sub(k0, add(h, mul(w, dot(sub(k0, h), w))));
    const r = twoBone(h, len(off) < 3 ? add(k0, mul(axes(f0).fwd, 6)) : k0, e, P, RANGE.flex); o["kn"+s] = r.m; o["ft"+s] = r.e; limitLimb(f0, o, s, true); }
  else if (b === "el") o["el"+s] = swivelIn(f0, s, false, P);
  else if (b === "kn"){ o["kn"+s] = swivelIn(f0, s, true, P);
    // a (nearly) straight leg has no bend to swing: dragging the knee sideways rolls the whole leg out / in instead (the knee turn)
    const h = f0["hp"+s], k = f0["kn"+s], e = f0["ft"+s], bent = Math.acos(clamp(dot(nrm(sub(k, h)), nrm(sub(e, k))), -1, 1));
    if (bent < 0.35){ const ax = axes(f0), out = mul(ax.lat, s === "R" ? -1 : 1), deg = clamp(dot(sub(P, k), out) / Math.max(10, len(sub(k, h))) * 90, -45, 45), j = "_jl" + mside(n), c = f0[j] || [0, 0];
      o[j] = [(c[0] || 0) + deg * (1 - bent / 0.35), c[1] || 0]; } }
  else if (b === "sh"){ // the shoulder blade: up / down, forward / back; the arm comes along
    const k = "_js" + mside(n), c = f0[k] || [0, 0], d = sub(P, f0[n]), ax = axes(f0), lim = (id, x) => clamp(x, HRNG[id][0], HRNG[id][1]);
    o[k] = [lim("cu", c[0] + dot(d, ax.up) * 4), lim("cf", (c[1] || 0) + dot(d, ax.fwd) * 4)]; }
  else if (n === "head"){ // nod / tilt about the neck, kept within 75° of the trunk's line
    const L = len(sub(f0.head, f0.neck)), up = axes(f0).up; let d = nrm(sub(P, f0.neck));
    const ang = Math.acos(clamp(dot(d, up), -1, 1)), lim = 75 * D2R;
    if (ang > lim){ const ax = nrm(cross(up, d)); d = rotAbout(add(f0.neck, up), f0.neck, ax, lim); d = nrm(sub(d, f0.neck)); }
    o.head = add(f0.neck, mul(d, L)); }
  else if (n === "neck"){ // the trunk bends at the pelvis: everything above it turns with it
    const L = len(sub(f0.neck, f0.pelv)), u0 = nrm(sub(f0.neck, f0.pelv)); let u1 = nrm(sub(P, f0.pelv));
    { const a = Math.acos(clamp(dot(u0, u1), -1, 1)), lim = RANGE.trunk * D2R; if (a > lim){ const ax = nrm(cross(u0, u1)); u1 = nrm(sub(rotAbout(add(f0.pelv, u0), f0.pelv, ax, lim), f0.pelv)); } }
    for (const j of ["neck", "head", "shL", "shR", "elL", "elR", "wrL", "wrR"]) if (f0[j]) o[j] = rotFromTo(f0[j], f0.pelv, u0, u1);
    o.neck = add(f0.pelv, mul(u1, L));
    if (S.handsStay) for (const q of ["L", "R"]){ const r = twoBone(o["sh"+q], o["el"+q], f0["wr"+q], f0["wr"+q]); o["el"+q] = r.m; o["wr"+q] = f0["wr"+q]; } }
  else if (b === "hp") return solve(f0, "pelv", add(f0.pelv, sub(P, f0[n])));
  else if (n === "pelv"){ // the hips move, the feet stay planted (knees re-bend), the upper body comes along
    const d = sub(P, f0.pelv);
    for (const j of ["pelv", "hpL", "hpR", "neck", "head", "shL", "shR", "elL", "elR", "wrL", "wrR"]) if (f0[j]) o[j] = add(f0[j], d);
    for (const q of ["L", "R"]){ const r = twoBone(o["hp"+q], f0["kn"+q], f0["ft"+q], f0["ft"+q]);
      // knee bent from the moved hip, toward where it pointed
      const r2 = twoBone(o["hp"+q], add(f0["kn"+q], d), f0["ft"+q], f0["ft"+q]); o["kn"+q] = r2.m; o["ft"+q] = f0["ft"+q]; void r; }
    if (S.handsStay) for (const q of ["L", "R"]){ const r = twoBone(o["sh"+q], o["el"+q], f0["wr"+q], f0["wr"+q]); o["el"+q] = r.m; o["wr"+q] = f0["wr"+q]; } }
  return o;
}

// a joint turned by an angle (degrees), the way the anatomy names it; + is the first word on its slider
function turn(f0, n, id, v){
  const s = n.slice(-1), sd = s === "L" ? 1 : -1, ax = axes(f0), o = {}, a = v * D2R;
  // turning the up direction toward the front, and the down direction outward (whichever way the drawing's letters go)
  const fwdTurn = dot(cross(ax.lat, ax.up), ax.fwd) > 0 ? 1 : -1, out = mul(ax.lat, sd), outTurn = dot(cross(ax.fwd, mul(ax.up, -1)), out) > 0 ? 1 : -1;
  if (id === "sf" || id === "sa" || id === "hf" || id === "ha"){ const leg = id[0] === "h", A = (leg ? "hp" : "sh") + s, B = (leg ? "kn" : "el") + s, C = (leg ? "ft" : "wr") + s;
    const w = id[1] === "f" ? [ax.lat, -a * fwdTurn] : [ax.fwd, a * outTurn];   // hanging down: forward and up / out to the side
    o[B] = rotAbout(f0[B], f0[A], w[0], w[1]); o[C] = rotAbout(f0[C], f0[A], w[0], w[1]); limitLimb(f0, o, s, leg); }
  else if (id === "sr" || id === "hr"){ // + turns the front of the upper arm / thigh outward
    const leg = id === "hr", A = f0[(leg ? "hp" : "sh") + s], M = (leg ? "kn" : "el") + s, E = (leg ? "ft" : "wr") + s, B = f0[M], C = f0[E], u = nrm(sub(B, A));
    const q = dot(cross(u, ax.fwd), out) > 0 ? 1 : -1;
    if (dot(u, nrm(sub(C, B))) < 0.94) o[E] = rotAbout(C, B, u, a * q);   // bent: the forearm / shin swings round
    else { const k = (leg ? "_jl" : "_jr") + mside(n), c = f0[k] || [0, 0]; o[k] = [c[0] + (leg ? v : -v), c[1] || 0]; } }   // a straight limb turns on its own line
  else if (id === "ef" || id === "kf"){ const leg = id === "kf", A = f0[(leg ? "hp" : "sh") + s], B = f0[(leg ? "kn" : "el") + s], C = f0[(leg ? "ft" : "wr") + s];
    const u = nrm(sub(B, A)), w = nrm(sub(C, B)); let h = cross(u, w); const now = Math.atan2(len(h), dot(u, w));
    // a straight limb bends the way the joint allows: the elbow to the front, the knee to the back
    h = len(h) > 0.03 ? nrm(h) : nrm(cross(u, mul(ax.fwd, leg ? -1 : 1)));
    o[(leg ? "ft" : "wr") + s] = rotAbout(C, B, h, clamp(now + a, 0, RANGE.flex * D2R) - now); }
  else if (id === "tf" || id === "ts" || id === "tt"){ const w = id === "tf" ? [ax.lat, a * fwdTurn] : id === "ts" ? [ax.fwd, a * (dot(cross(ax.fwd, ax.up), ax.lat) > 0 ? 1 : -1)] : [ax.up, a * (dot(cross(ax.up, ax.fwd), ax.lat) > 0 ? 1 : -1)];
    for (const j of ["neck", "head", "shL", "shR", "elL", "elR", "wrL", "wrR"]) if (f0[j]) o[j] = rotAbout(f0[j], f0.pelv, w[0], w[1]);
    if (S.handsStay) for (const q of ["L", "R"]){ const r = twoBone(o["sh"+q], o["el"+q], f0["wr"+q], f0["wr"+q]); o["el"+q] = r.m; o["wr"+q] = f0["wr"+q]; } }
  return o;
}

// ---------------------------------------------------------------- an edit in progress (drag or slider)
let ED = null;
// feet locked to the floor: the same place in every pose (TD.feetLocked: the coach's choice, else on when the drawn feet stay put)
const lockF = q => !!(S.ed && TD.feetLocked && TD.feetLocked(S.fix, S.ed.keys0, q));
function beginEdit(n, id){
  stopPlay(); pushUndo();
  // with the feet locked a foot is moved (and its toes turned) once for the whole exercise: in the first pose, which every pose stands on
  const tg = /^ft[LR]$/.test(n) && lockF(n.slice(-1)) && (!id || !HELD[id] || id === "at") ? {kind: "key", i: 0} : target(S.t), d = entry(tg, true);
  ED = {n, tg, f0: copy(S.f), d0: copy(d), P0: S.f[n] ? S.f[n].slice() : null};
}
function moveEdit(P, extra, outs){
  if (!ED) return;
  const d = entry(ED.tg, true);
  // reset to the state at the start, then add this move's change
  for (const k in d) delete d[k]; Object.assign(d, copy(ED.d0));
  const put = o => { for (const j in o){ if (j[0] === "_"){ const a = ED.f0[j] || [0, 0], c = d[j] || [0, 0]; d[j] = [c[0] + o[j][0] - a[0], c[1] + o[j][1] - (a[1] || 0)]; continue; }
    const ch = sub(o[j], ED.f0[j]); d[j] = add(d[j] || [0, 0, 0], ch); } };
  if (P) put(solve(ED.f0, ED.n, P));
  // both sides move together, by the same amount, unless "one side only" is ticked (the coach asked): the other side takes this side's move mirrored,
  // from wherever it is, so the two sides of a lunge keep their own places. (The hip's drag moves the pelvis: once)
  const n2 = S.one ? null : twin(ED.n);
  if (P && n2 && ED.f0[n2] && ED.n.slice(0, 2) !== "hp") put(solve(ED.f0, n2, add(ED.f0[n2], mirrorVec(ED.f0, sub(P, ED.f0[ED.n])))));
  if (extra) extra(d);
  if (outs) for (const o of outs) if (o) put(o);
  applyFix(); show(S.t);
}
function endEdit(){ if (!ED) return; ED = null; clean(); applyFix(); scanTimeline(); show(S.t); status(); renderCtl(); }

// drag in the 3D view: grab the nearest joint marker; anything else turns the view
const vpHost = $("aeHost");
let drag = null;
// a second finger always means zoom / slide, also when the first one landed on a joint: that joint goes back to where it was
const PT = new Map(); let pinch = null;
const pinchInfo = () => { const [a, b] = [...PT.values()]; return {d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}; };
vpHost.addEventListener("pointerdown", e => { if (e.pointerType !== "touch") return; if (e.isPrimary) PT.clear(); PT.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (PT.size < 2 || !S.ed) return; e.stopImmediatePropagation(); if (PT.size > 2) return;
  if (drag){ drag = null; ED = null; S.fix = JSON.parse(S.undo.pop()); applyFix(); scanTimeline(); show(S.t); status(); renderCtl(); }
  const c = S.ed.cam3(), i = pinchInfo(); pinch = {d0: Math.max(10, i.d), x: i.x, y: i.y, dist0: c.dist}; }, true);
vpHost.addEventListener("pointerdown", e => {
  if (!S.ed || !S.f) return;
  const r = S.ed.cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = null, bd = e.pointerType === "touch" ? 36 : 22;
  for (const n of JOINTS){ if (!S.f[n]) continue; const q = project(S.jp[n]); const d = Math.hypot(q.x - x, q.y - y); if (d < bd){ bd = d; best = n; } }
  if (!best) return;
  e.stopPropagation(); e.preventDefault();
  S.sel = best; renderJoints(); renderCtl();
  beginEdit(best);
  // drag on the plane through the joint, facing the camera
  const TH = T(), cam = S.ed.cam, n = new TH.Vector3(); cam.getWorldDirection(n);
  const p0 = new TH.Vector3(...S.jp[best]);
  drag = {off: sub(S.f[best], S.jp[best]), plane: new TH.Plane().setFromNormalAndCoplanarPoint(n, p0), id: e.pointerId};
  try { vpHost.setPointerCapture(e.pointerId); } catch(err){}
}, true);
vpHost.addEventListener("pointermove", e => {
  if (!drag) return; e.stopPropagation();
  const TH = T(), r = S.ed.cv.getBoundingClientRect(), ray = new TH.Raycaster();
  ray.setFromCamera(new TH.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), S.ed.cam);
  const hit = new TH.Vector3(); if (!ray.ray.intersectPlane(drag.plane, hit)) return;
  const P = add([hit.x, hit.y, hit.z], drag.off);
  if (!drag.raf){ drag.raf = requestAnimationFrame(() => { if (drag){ drag.raf = 0; moveEdit(drag.P); } }); }
  drag.P = P;
}, true);
const dragEnd = e => { if (!drag) return; e.stopPropagation(); if (drag.P) moveEdit(drag.P); drag = null; endEdit(); };
vpHost.addEventListener("pointerup", dragEnd, true); vpHost.addEventListener("pointercancel", dragEnd, true);
// orbit happens in the engine; keep markers and labels in step
vpHost.addEventListener("pointermove", () => { if (!drag && S.ed && S.f){ requestAnimationFrame(() => { placeHandles(S.f); S.ed.render(); drawLabels(S.f); }); } });
// two fingers (the coach asked): spread / pinch to zoom in and out, and move both to slide the view to a spot,
// so a hand or a foot can be looked at up close; the one-finger turn and the joint drags stay as they were
vpHost.addEventListener("pointermove", e => { if (!PT.has(e.pointerId)) return; PT.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (!pinch) return; e.stopPropagation(); e.preventDefault(); if (PT.size < 2) return;   // the finger left after a pinch does not turn the view
  const i = pinchInfo(), c = S.ed.cam3(), TH = T(), cam = S.ed.cam, h = S.ed.cv.getBoundingClientRect().height || 400;
  // slide: the spot under the fingers follows them
  const k = 2 * c.dist * Math.tan((cam.fov || 40) * Math.PI / 360) / h, rt = new TH.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new TH.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
  c.ctr.addScaledVector(rt, -(i.x - pinch.x) * k).addScaledVector(up, (i.y - pinch.y) * k); pinch.x = i.x; pinch.y = i.y;
  S.ed.setCam(null, null, clamp(pinch.dist0 * pinch.d0 / Math.max(10, i.d), 25, 2000));
  requestAnimationFrame(() => { if (S.f){ placeHandles(S.f); S.ed.render(); drawLabels(S.f); } }); }, true);
const pinchEnd = e => { PT.delete(e.pointerId); if (pinch && !PT.size) pinch = null; };
vpHost.addEventListener("pointerup", pinchEnd, true); vpHost.addEventListener("pointercancel", pinchEnd, true);
vpHost.addEventListener("touchmove", e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});
vpHost.addEventListener("wheel", e => { if (!S.ed) return; e.preventDefault(); const c = S.ed.cam3(); S.ed.setCam(null, null, clamp(c.dist * (e.deltaY > 0 ? 1.1 : 0.9), 25, 2000)); show(S.t); }, {passive: false});

// ---------------------------------------------------------------- the panel
function renderJoints(){
  // one button for both sides of a joint; the dots on the body are there on each side
  const cur = S.sel.replace(/[LR]$/, "");
  $("aeJ").innerHTML = ["all", "head", "neck", "pelv", "sh", "el", "wr", "hp", "kn", "ft"].map(b => `<button class="jb${b === cur ? " sel" : ""}" data-j="${b}"><i style="background:#${jcol(JONE.has(b) ? b : b + "L").toString(16).padStart(6, "0")}"></i>${H(JHE[b])}</button>`).join("");
  if (INL){ const b = $("aeJ").querySelector(".sel"), J = $("aeJ"); if (b){ const x = b.getBoundingClientRect(), y = J.getBoundingClientRect(); J.scrollLeft += (x.left + x.right) / 2 - (y.left + y.right) / 2; } }
}
// each control: a slider and − / + for small, exact steps
// (ABS: these show where the joint is now; the others move from here)
const HELD = {wf: ["_w", 0], wd: ["_w", 1], pr: ["_jp", 0], fg: ["_jg", 0], hv: ["_jh", 0], af: ["_ja", 0], ai: ["_ja", 1], at: ["_ja", 2], cu: ["_js", 0], cf: ["_js", 1], er: ["_jr", 0], kr: ["_jl", 0]};   // turns kept on the model's own bones: [key, index]
const HRNG = {wf: RANGE.wrist.wf, wd: RANGE.wrist.wd, pr: [-120, 120], fg: [-60, 40], hv: [-60, 60], af: [-50, 25], ai: [-25, 35], at: [-30, 45], cu: [-15, 35], cf: [-25, 25], er: [-90, 90], kr: [-45, 45]};
const ABS = new Set(["hy", ...Object.keys(HELD)]);
const TURN = new Set(["sf", "sa", "sr", "ef", "hf", "ha", "hr", "kf", "tf", "ts", "tt"]);   // a limb or the trunk turned about a joint
function sliders(defs){
  return defs.map(([id, lab, ends, min, max, val]) => `<div class="sl"><label>${lab} <span>${ends}</span></label>
    <div class="slr"><button class="nb" data-n="${id}" data-v="1" aria-label="${lab} +">+</button><input type="range" data-s="${id}" min="${min}" max="${max}" step="1" value="${val || 0}" dir="ltr"><button class="nb" data-n="${id}" data-v="-1" aria-label="${lab} −">−</button></div></div>`).join("");
}
function heldNow(id, n){ const [k, i] = HELD[id], w = S.f && S.f[k + mside(n)]; return w ? Math.round(w[i] || 0) : 0; }
function hyNow(){ if (!S.f) return 0; return Math.round(S.f._hy || 0); }
function renderCtl(){
  const n = S.sel, b = n.replace(/[LR]$/, "");
  let html = `<div class="selname">${H(jName(n))}</div>${INL ? "" : `<div class="seldesc">${H(JDESC[b] || "")}</div>`}`;
  const D = (id, lab, ends) => [id, lab, ends, HRNG[id][0], HRNG[id][1], heldNow(id, n)];
  const move = (lab, out) => [["fw", lab + " קדימה / אחורה", "+ קדימה · − אחורה", -30, 30], ["up", lab + " למעלה / למטה", "+ למעלה · − למטה", -30, 30], ["sd", lab + " לצד", out, -30, 30]];
  if (b === "sh") html += sliders([["sf", "כפיפה / פשיטה", "+ הזרוע קדימה ולמעלה · − אחורה", -90, 90], ["sa", "הרחקה / קירוב", "+ הזרוע לצד · − לגוף", -90, 90], ["sr", "סיבוב הזרוע", "+ החוצה · − פנימה", -90, 90],
      D("cu", "שכמה למעלה / למטה", "+ הרמה · − הורדה"), D("cf", "שכמה קדימה / אחורה", "+ קדימה · − אחורה")]);
  else if (b === "el") html += sliders([["ef", "כפיפה / יישור", "+ כפיפה · − יישור", -90, 90], D("pr", "סיבוב האמה", "+ כף היד למטה · − למעלה"), D("er", "כיוון המרפק", "+ החוצה · − פנימה")]);
  else if (b === "wr") html += sliders([D("wf", "כיפוף שורש כף היד", "+ לכיוון כף היד · − אחורה"), D("wd", "הטיית כף היד לצד", ""), D("pr", "סיבוב כף היד (עם האמה)", "+ למטה · − למעלה"), D("hv", "כיוון כף היד", "+ האצבעות החוצה · − פנימה"), D("fg", "אצבעות", "+ סגירה · − פתיחה"),
      ...move("היד", "+ החוצה · − פנימה")]);
  else if (b === "hp") html += sliders([["hf", "כפיפה / פשיטה", "+ הירך קדימה ולמעלה · − אחורה", -90, 90], ["ha", "הרחקה / קירוב", "+ הרגל לצד · − פנימה", -60, 60], ["hr", "סיבוב הירך", "+ החוצה · − פנימה", -45, 45]]);
  else if (b === "kn") html += sliders([["kf", "כפיפה / יישור", "+ כפיפה · − יישור", -90, 90], D("kr", "כיוון הברך", "+ החוצה · − פנימה")]);
  else if (b === "ft") html += sliders([D("af", "כפות הרגליים למעלה / למטה", "+ אצבעות למעלה · − פוינט"), D("ai", "הטיית כף הרגל", "+ פנימה · − החוצה"), D("at", "כיוון האצבעות", "+ החוצה · − פנימה"), ...move("הרגל", "+ החוצה · − פנימה")]);
  else if (n === "head") html += sliders([["nod", "הטיה קדימה / אחורה", "+ סנטר לחזה · − מבט למעלה", -60, 60], ["tilt", "הטיה לצד", "+ אוזן לכתף " + S.sideOf.L, -45, 45], ["hy", "סיבוב הראש", "מבט ימינה ↔ שמאלה", -80, 80, hyNow()]]);
  // the whole figure: moved as one, in every pose (against the floor and the equipment), by its own forward / up / side
  else if (n === "all"){ const o = S.fix.offS || [0, 0, 0]; html += sliders([["ofw", "קדימה / אחורה", "+ קדימה · − אחורה", -80, 80, o[0]], ["oup", "למעלה / למטה", "+ למעלה · − למטה", -60, 60, o[1]], ["osd", "לצד", "+ לצד " + S.sideOf.L + " · − לצד " + S.sideOf.R, -80, 80, o[2]]]); }
  else if (n === "neck") html += sliders([["tf", "כפיפה / פשיטה", "+ קדימה · − אחורה", -60, 60], ["ts", "כפיפה לצד", "+ לצד " + S.sideOf.L, -40, 40], ["tt", "סיבוב הגו", "+ לצד " + S.sideOf.L, -50, 50]]);
  else html += sliders(move("האגן", "+ לצד " + S.sideOf.L));
  // both sides by default; ticking the box moves only one, and shows which one with a button to change over
  // one side only: a small switch at the top left of the view (the coach: out of the panel, at hand)
  $("aeOneBox").innerHTML = /[LR]$/.test(n) ? `<label class="${S.one ? "on" : ""}"><input type="checkbox" id="aeOne" ${S.one ? "checked" : ""}> צד אחד</label>${S.one ? `<button id="aeSide" title="${H(jName(twin(n)))}">⇄ ${H(jName(twin(n)).split(" ").pop())}</button>` : ""}` : "";
  // grip width: both hands slide along the bar (wide / narrow grip), for the whole exercise
  if (/^(wr|el)[LR]$/.test(n) && S.f && S.f.wrL && S.f.wrR) html += sliders([["gw", "רוחב אחיזה", "+ רחבה · − צרה", -25, 25, Math.round(+S.fix.gw || 0)]]);
  if (/^(ft|kn|hp)/.test(n)) html += `<label class="tg"><input type="checkbox" id="aeLock" ${lockF() ? "checked" : ""}> כפות הרגליים נעולות לרצפה</label>`;
  if (/^(neck|pelv)$/.test(n)) html += `<label class="tg"><input type="checkbox" id="aeHS" ${S.handsStay ? "checked" : ""}> כפות הידיים נשארות במקום (אחיזה)</label>`;
  $("aeCtl").innerHTML = html;
  const one = $("aeOne"), sd = $("aeSide"), again = () => { show(S.t); renderJoints(); renderCtl(); };
  if (one) one.onchange = () => { S.one = one.checked; arrowClear(); again(); };
  if (sd) sd.onclick = () => { S.sel = twin(S.sel); again(); };
  const hs = $("aeHS"); if (hs) hs.onchange = () => { S.handsStay = hs.checked; };
  const lk = $("aeLock"); if (lk) lk.onchange = () => { pushUndo(); S.fix.lockF = lk.checked; applyFix(); scanTimeline(); show(S.t); status(); };
  if (ARW && ARW.sel !== S.sel) arrowClear();   // (the arrow stays after a slide; another joint drops it)
  for (const lb of $("aeCtl").querySelectorAll(".sl")){ const r = lb.querySelector("input[type=range]"); if (r) lb.querySelector("label").addEventListener("click", () => arrowFor(r.dataset.s)); }
  for (const inp of $("aeCtl").querySelectorAll("input[type=range]")){
    const id = inp.dataset.s;
    if (/^o(fw|up|sd)$/.test(id)){ inp.addEventListener("pointerdown", () => { stopPlay(); pushUndo(); });
      inp.addEventListener("input", () => { if (!S.ed) return; setOff(id, +inp.value || 0); });
      inp.addEventListener("change", () => { scanTimeline(); status(); }); continue; }
    if (id === "gw"){ inp.addEventListener("pointerdown", () => { stopPlay(); pushUndo(); });
      inp.addEventListener("input", () => { if (!S.ed) return; S.fix.gw = +inp.value || 0; if (!S.fix.gw) delete S.fix.gw; applyFix(); show(S.t); });
      inp.addEventListener("change", () => { scanTimeline(); status(); }); continue; }
    inp.addEventListener("pointerdown", () => { if (!S.ed) return; if (!ARW || ARW.id !== id || ARW.sel !== S.sel) arrowFor(id); if (!ED) beginEdit(S.sel); });
    inp.addEventListener("input", () => { if (!S.ed) return; if (!ED) beginEdit(S.sel, id); sliderMove(id, +inp.value); });
    inp.addEventListener("change", () => { if (ED){ endEdit(); } if (!ABS.has(id)) inp.value = 0; });
  }
}
// the whole figure's move: kept as the slider values (offS) and as the move itself (off, in the drawing's space: forward
// is where the figure faces in its first pose, level; lying down, toward its head)
function setOff(id, v){
  const o = (S.fix.offS || [0, 0, 0]).slice(); o[["ofw", "oup", "osd"].indexOf(id)] = v;
  const k0 = S.ed.keys0[0], ax = axes(k0);
  let fw = [ax.fwd[0], 0, ax.fwd[2]]; if (len(fw) < 0.3) fw = [ax.up[0], 0, ax.up[2]]; fw = len(fw) > 1e-3 ? nrm(fw) : [1, 0, 0];
  let lt = [ax.lat[0], 0, ax.lat[2]]; lt = sub(lt, mul(fw, dot(lt, fw))); lt = len(lt) > 1e-3 ? nrm(lt) : [0, 0, 1];
  const off = add(add(mul(fw, o[0]), [0, o[1], 0]), mul(lt, o[2]));
  if (!o[0] && !o[1] && !o[2]){ delete S.fix.off; delete S.fix.offS; } else { S.fix.off = off; S.fix.offS = o; }
  applyFix(); show(S.t);
}
// − / +: one small step (1 unit, or 2° for turns)
function nudge(id, sgn){
  if (!S.ed) return;
  if (/^o(fw|up|sd)$/.test(id)){ stopPlay(); pushUndo(); const o = S.fix.offS || [0, 0, 0]; setOff(id, clamp(o[["ofw", "oup", "osd"].indexOf(id)] + sgn, -80, 80)); scanTimeline(); status(); renderCtl(); return; }
  if (id === "gw"){ stopPlay(); pushUndo(); S.fix.gw = clamp((+S.fix.gw || 0) + sgn, -25, 25); if (!S.fix.gw) delete S.fix.gw; applyFix(); scanTimeline(); show(S.t); status(); renderCtl(); return; }
  const deg = /^(nod|tilt|hy)$/.test(id) || HELD[id] || TURN.has(id), st = deg ? 2 : 1;
  beginEdit(S.sel, id);
  let v = sgn * st;
  if (id === "hy") v = clamp(hyNow() + v, -80, 80);
  if (HELD[id]) v = clamp(heldNow(id, S.sel) + v, HRNG[id][0], HRNG[id][1]);
  sliderMove(id, v); endEdit();
}
function sliderMove(id, v){
  const f0 = ED.f0, n = ED.n, ax = axes(f0);
  if (HELD[id]){ const [k0, i] = HELD[id];
    const m = mside(n), ch = v - ((f0[k0 + m] || [0, 0])[i] || 0);   // the same change on both sides
    moveEdit(null, d => { for (const q of S.one ? [m] : ["L", "R"]){ const k = k0 + q, c = (ED.d0[k] || [0, 0]).slice(); c[i] = (c[i] || 0) + ch; for (let j = 0; j < Math.max(2, i + 1); j++) c[j] = c[j] || 0; d[k] = c; } }); return; }
  if (TURN.has(id)){ const o = S.one ? null : twin(n); moveEdit(null, null, [turn(f0, n, id, v), o && f0[o] ? turn(f0, o, id, v) : null]); return; }
  if (id === "hy"){ const base = f0._hy || 0; moveEdit(null, d => { d._hy = (ED.d0._hy || 0) + (v - base); }); return; }
  if (id === "nod" || id === "tilt"){ const L = len(sub(f0.head, f0.neck)), ax2 = id === "nod" ? ax.lat : ax.fwd;
    moveEdit(rotAbout(f0.head, f0.neck, ax2, v * D2R * (id === "nod" ? -1 : 1))); void L; return; }
  const dir = id === "fw" ? ax.fwd : id === "up" ? ax.up : mul(ax.lat, /R$/.test(n) ? -1 : 1);   // sideways: outward for a limb
  moveEdit(add(f0[n], mul(dir, v)));
}

// ---------------------------------------------------------------- buttons
root.addEventListener("click", e => {
  const nb = e.target.closest("[data-n]"); if (nb){ nudge(nb.dataset.n, +nb.dataset.v); return; }
  const j = e.target.closest("[data-j]"); if (j){ const b = j.dataset.j; S.sel = JONE.has(b) ? b : S.sel.startsWith(b) ? S.sel : b + "L"; renderJoints(); renderCtl(); if (S.f){ placeHandles(S.f); S.ed.render(); drawLabels(S.f); } return; }
  const x = e.target.closest(".aeit[data-id]"); if (x){ openEx(x.dataset.id); return; }
  const fb = e.target.closest("[data-f]"); if (fb){ S.filter = fb.dataset.f; root.querySelectorAll("[data-f]").forEach(b => b.classList.toggle("on", b === fb)); renderList(); return; }
  const a = e.target.closest("[data-a]"); if (!a) return;
  const act = a.dataset.a;
  if (act === "lsopen") root.classList.add("lsopen");
  if (act === "lsclose") root.classList.remove("lsopen");
  if (act === "exit"){ if (!canLeave()) return; if (INL){ leave(); OPT.close && OPT.close(); return; } // opened from the exercise review: back to it, on this exercise
    if (/[?&]back=review\b/.test(location.search)){ location.href = location.pathname + "?review" + (S.id ? "#" + encodeURIComponent(S.id) : ""); return; }
    location.href = location.pathname + (S.id ? "?open=" + encodeURIComponent(S.id) : ""); }
  if (act === "export") exportAll();
  if (!S.ed) return;
  if (act === "play") S.playing ? stopPlay() : startPlay();
  if (act === "back" || act === "fwd"){ stopPlay(); show(S.t + (act === "fwd" ? 1 : -1) / 30); }
  if (act === "nkey" || act === "pkey"){ stopPlay(); const K = keyTimes(), N = K.length; let c = 0; K.forEach((k, i) => { if (k.t0 <= S.t + 1e-6) c = i; });   // the pose now, or the one just left
    const nx = act === "nkey" ? (c + 1) % N : S.t > K[c].t1 + 1e-6 ? c : (c + N - 1) % N; show((K[nx].t0 + K[nx].t1) / 2); }
  if (act === "nhit" || act === "phit"){ stopPlay(); const N = S.hitsTL.length, T0 = S.ed.TOTAL; if (!N) return;
    const starts = []; for (let i = 0; i < N; i++) if (S.hitsTL[i] && !S.hitsTL[(i - 1 + N) % N]){
      // the deepest moment of this collision
      let bi = i, bd = 0; for (let k = i; k < i + N && S.hitsTL[k % N]; k++) if (S.hitsTL[k % N] > bd){ bd = S.hitsTL[k % N]; bi = k % N; } starts.push(bi / N * T0); }
    if (!starts.length){ status("✓ אין חיתוכים בתרגיל הזה", "ok"); setTimeout(() => status(), 1800); return; }
    starts.sort((p, q) => p - q);
    const nx = act === "nhit" ? (starts.find(t => t > S.t + 0.02) ?? starts[0]) : ([...starts].reverse().find(t => t < S.t - 0.02) ?? starts[starts.length - 1]); show(nx); }
  if (act === "undo" && S.undo.length){ S.redo.push(JSON.stringify(S.fix)); S.fix = JSON.parse(S.undo.pop()); applyFix(); scanTimeline(); show(S.t); status(); renderCtl(); }
  if (act === "redo" && S.redo.length){ S.undo.push(JSON.stringify(S.fix)); S.fix = JSON.parse(S.redo.pop()); applyFix(); scanTimeline(); show(S.t); status(); renderCtl(); }
  if (act === "rjoint"){ pushUndo(); const tg = target(S.t), d = entry(tg, false);
    if (d){ const b = S.sel.replace(/[LR]$/, "");   // what this joint's own moves write, on both sides (for the trunk and the pelvis: every point)
      const own = {head: ["head", "_hy"], sh: ["el", "wr", "_js", "_jr"], el: ["el", "wr", "_jp", "_jr"], wr: ["wr", "el", "_w", "_jp", "_jg", "_jh"], hp: ["kn", "ft", "_jl"], kn: ["kn", "ft", "_jl"], ft: ["ft", "kn", "_ja"]}[b];
      const other = k => S.one && /[LR]$/.test(k) && (k[0] === "_" ? k.slice(-1) !== mside(S.sel) : k.slice(-1) !== S.sel.slice(-1));   // one side only: the other stays
      for (const k of Object.keys(d)) if (own ? own.includes(k.replace(/[LR]$/, "")) && !other(k) : k[0] !== "_") delete d[k]; }
    clean(); applyFix(); scanTimeline(); show(S.t); status(); renderCtl(); }
  if (act === "rall"){ if (!confirm("לאפס את כל התיקונים בתרגיל הזה?")) return; pushUndo(); S.fix = {}; applyFix(); scanTimeline(); show(S.t); status(); renderCtl(); }
  if (act === "save") save();
  if (act === "vid") vidOpen();
  if (act === "vclose") vidClose();
  if (act === "vfile") $("aeVF").click();
  if (act === "vkey") vidToKey(+a.dataset.i);
  if (act === "vstep"){ const v = $("aeVV"); if (v){ v.pause(); v.currentTime = clamp(v.currentTime + (+a.dataset.v) / 30, 0, v.duration || 0); } }
  if (act === "rotL" || act === "rotR"){ const c = S.ed.cam3(); S.ed.setCam(c.az + (act === "rotL" ? -1 : 1) * Math.PI / 2, c.el, null); show(S.t); }
  if (act === "top"){ const c = S.ed.cam3(); S.ed.setCam(c.az, c.el > 1 ? 0.22 : 1.18, null); show(S.t); }
  if (act === "zin" || act === "zout"){ const c = S.ed.cam3(); S.ed.setCam(null, null, c.dist * (act === "zin" ? 0.85 : 1.18)); show(S.t); }
  if (act === "lbl"){ labelsOn = !labelsOn; a.classList.toggle("on", labelsOn); drawLabels(S.f); }
});
$("aeQ").addEventListener("input", e => { S.q = e.target.value; renderList(); });
$("aeDepth").addEventListener("input", e => { S.depth = +e.target.value; $("aeDepthV").textContent = depthTxt(); if (S.ed){ scanTimeline(); show(S.t); } });
const depthTxt = () => S.depth <= 1 ? "גבוהה — גם נגיעה קלה" : S.depth <= 3 ? "רגילה" : "נמוכה — רק חיתוך עמוק";
$("aeDepthV").textContent = depthTxt();
on(window, "keydown", e => {
  if (e.target.matches && e.target.matches("input[type=search],input:not([type])")) return;
  if (e.key === " "){ e.preventDefault(); S.playing ? stopPlay() : startPlay(); }
  if (e.key === "ArrowLeft"){ stopPlay(); show(S.t + 1/30); }
  if (e.key === "ArrowRight"){ stopPlay(); show(S.t - 1/30); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z"){ e.preventDefault(); root.querySelector(`[data-a=${e.shiftKey ? "redo" : "undo"}]`).click(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s"){ e.preventDefault(); save(); }
}, true);


// ---------------------------------------------------------------- motion from a video
// The joints of a person in a video (MediaPipe pose) become key poses: each key keeps the model's own limb lengths,
// and takes the directions of the limbs from the chosen video frame.
const MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MPM = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const VD = {pl: null, loading: null, res: null, url: null, used: {}};
function vidLoad(){
  if (VD.loading) return VD.loading;
  VD.loading = (async () => {
    const m = await import(MP + "/vision_bundle.mjs");
    const fs = await m.FilesetResolver.forVisionTasks(MP + "/wasm");
    VD.pl = await m.PoseLandmarker.createFromOptions(fs, {baseOptions: {modelAssetPath: MPM}, runningMode: "IMAGE", numPoses: 1});
    return VD.pl;
  })();
  VD.loading.catch(() => { VD.loading = null; });
  return VD.loading;
}
function vidOpen(){
  stopPlay();
  let box = $("aeVid");
  if (!box){
    box = el("div", "vid"); box.id = "aeVid";
    box.innerHTML = `<div class="vrow"><button class="btn pri" data-a="vfile">📂 בחירת סרטון</button><button class="btn sm" data-a="vclose">✕ סגירה</button><span class="st" id="aeVS"></span></div>
      <input type="file" id="aeVF" accept="video/*" style="display:none">
      <div class="vbox" id="aeVB" style="display:none"><video id="aeVV" playsinline muted></video><canvas id="aeVC"></canvas></div>
      <div id="aeVT" style="display:none"><input type="range" id="aeVR" min="0" max="1000" value="0">
        <div class="vrow"><button class="btn sm" data-a="vstep" data-v="-1">‹ פריים</button><button class="btn sm" data-a="vstep" data-v="1">פריים ›</button></div></div>
      <div class="vrow" id="aeVK"></div>`;
    $("aeHost").parentNode.appendChild(box);
    $("aeVF").addEventListener("change", e => { const f = e.target.files[0]; if (f) vidFile(f); e.target.value = ""; });
    $("aeVR").addEventListener("input", e => { const v = $("aeVV"); if (v.duration) v.currentTime = +e.target.value / 1000 * v.duration; });
    const v = $("aeVV");
    v.addEventListener("seeked", vidDetect);
    v.addEventListener("loadeddata", () => { $("aeVB").style.display = ""; $("aeVT").style.display = ""; v.currentTime = 0.01; });
  }
  box.style.display = ""; vidKeys();
  vidLoad().then(() => vidStatus()).catch(() => vidStatus("אין חיבור לזיהוי התנועה כרגע"));
  vidStatus();
}
function vidClose(){ const b = $("aeVid"); if (b) b.style.display = "none"; if (S.ed) show(S.t); }
function vidStatus(msg){ const s = $("aeVS"); if (!s) return;
  s.textContent = msg || (!VD.pl ? "טוען זיהוי תנועה…" : !VD.url ? "" : VD.res ? "✓ זוהה" : "לא זוהה אדם בפריים הזה"); }
function vidFile(f){
  if (VD.url) URL.revokeObjectURL(VD.url);
  VD.url = URL.createObjectURL(f); VD.res = null; VD.used = {};
  const v = $("aeVV"); v.src = VD.url; v.load(); vidKeys(); vidStatus();
}
function vidKeys(){
  const box = $("aeVK"); if (!box) return;
  box.innerHTML = !S.ed ? "" : S.ed.keys.map((k, i) => `<button class="btn sm${VD.used[i] ? " done" : ""}" data-a="vkey" data-i="${i}">${VD.used[i] ? "✓ " : ""}תנוחה ${i + 1} ← הפריים הזה</button>`).join("");
}
async function vidDetect(){
  const v = $("aeVV"), r = $("aeVR"); if (v.duration) r.value = Math.round(v.currentTime / v.duration * 1000);
  VD.res = null; vidDraw();
  try { await vidLoad(); } catch(err){ vidStatus("אין חיבור לזיהוי התנועה כרגע"); return; }
  const out = VD.pl.detect(v);
  VD.res = out && out.landmarks && out.landmarks[0] ? {lm: out.landmarks[0], w: out.worldLandmarks[0]} : null;
  vidDraw(); vidStatus();
}
const BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32],[7,8]];
function vidDraw(){
  const v = $("aeVV"), c = $("aeVC"), W = v.clientWidth, Hh = v.clientHeight; if (!W) return;
  c.width = W; c.height = Hh; const g = c.getContext("2d"); g.clearRect(0, 0, W, Hh);
  if (!VD.res) return; const P = VD.res.lm;
  g.lineWidth = 3;
  for (const [a, b] of BONES){ g.strokeStyle = (a % 2 && b % 2) ? "#4da3ff" : (!(a % 2) && !(b % 2)) ? "#ff9f43" : "#b69cff";
    g.beginPath(); g.moveTo(P[a].x * W, P[a].y * Hh); g.lineTo(P[b].x * W, P[b].y * Hh); g.stroke(); }
  g.fillStyle = "#fff"; for (const i of [0,11,12,13,14,15,16,23,24,25,26,27,28]){ g.beginPath(); g.arc(P[i].x * W, P[i].y * Hh, 4, 0, 7); g.fill(); }
}
// the video pose → target joint positions for key i
function vidPose(i, base){
  const W = VD.res.w, k = base[i];
  const P = n => [W[n].x, -W[n].y, -W[n].z];                       // y up
  const bodyL = S.sideOf.L === "שמאל";                              // key L = the body's left
  const id = {L: bodyL ? {sh: 11, el: 13, wr: 15, hp: 23, kn: 25, an: 27, ear: 7} : {sh: 12, el: 14, wr: 16, hp: 24, kn: 26, an: 28, ear: 8}};
  id.R = bodyL ? {sh: 12, el: 14, wr: 16, hp: 24, kn: 26, an: 28, ear: 8} : {sh: 11, el: 13, wr: 15, hp: 23, kn: 25, an: 27, ear: 7};
  const mid = (a, b) => mul(add(a, b), 0.5), hz = a => [a[0], 0, a[2]];
  // turn the video about the vertical so its left-right matches the key's
  const vLat = hz(add(sub(P(id.L.hp), P(id.R.hp)), sub(P(id.L.sh), P(id.R.sh))));
  const kLat = hz(add(sub(k.hpL || k.pelv, k.hpR || k.pelv), sub(k.shL, k.shR)));
  let yaw = 0; if (len(vLat) > 0.02 && len(kLat) > 0.5) yaw = Math.atan2(kLat[2], kLat[0]) - Math.atan2(vLat[2], vLat[0]);
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const R = a => [a[0] * cy - a[2] * sy, a[1], a[0] * sy + a[2] * cy];
  const Q = n => R(P(n));
  const dir = (a, b) => nrm(sub(Q(b), Q(a)));
  const out = {};
  const kHp = k.hpL && k.hpR ? mid(k.hpL, k.hpR) : k.pelv, vHp = mid(Q(id.L.hp), Q(id.R.hp));
  const kSh = mid(k.shL, k.shR), vSh = mid(Q(id.L.sh), Q(id.R.sh));
  const torso = nrm(sub(vSh, vHp));
  const hipC = kHp, latH = nrm(sub(Q(id.L.hp), Q(id.R.hp))), latS = nrm(sub(Q(id.L.sh), Q(id.R.sh)));
  out.pelv = add(hipC, mul(torso, dot(sub(k.pelv, kHp), nrm(sub(kSh, kHp)))));
  if (k.hpL){ const hw = len(sub(k.hpL, k.hpR)) / 2; out.hpL = add(hipC, mul(latH, hw)); out.hpR = add(hipC, mul(latH, -hw)); }
  const shC = add(hipC, mul(torso, len(sub(kSh, kHp)))), sw = len(sub(k.shL, k.shR)) / 2;
  out.shL = add(shC, mul(latS, sw)); out.shR = add(shC, mul(latS, -sw));
  const nk = sub(k.neck, kSh); out.neck = add(shC, mul(torso, Math.max(0, dot(nk, nrm(sub(kSh, kHp))))));
  const vHead = mid(Q(id.L.ear), Q(id.R.ear));
  out.head = add(out.neck, mul(nrm(sub(vHead, vSh)), len(sub(k.head, k.neck))));
  for (const s of ["L", "R"]){ const J = id[s];
    out["el" + s] = add(out["sh" + s], mul(dir(J.sh, J.el), len(sub(k["el" + s], k["sh" + s]))));
    out["wr" + s] = add(out["el" + s], mul(dir(J.el, J.wr), len(sub(k["wr" + s], k["el" + s]))));
    const hp0 = k["hp" + s] || k.pelv, hp1 = out["hp" + s] || out.pelv;
    out["kn" + s] = add(hp1, mul(dir(J.hp, J.kn), len(sub(k["kn" + s], hp0))));
    out["ft" + s] = add(out["kn" + s], mul(dir(J.kn, J.an), len(sub(k["ft" + s], k["kn" + s])))); }
  // standing: the feet stay where they were on the floor; otherwise the hips stay put
  if (Math.abs(nrm(sub(kSh, kHp))[1]) > 0.6){
    const kF = mid(k.ftL, k.ftR), oF = mid(out.ftL, out.ftR);
    const d = [kF[0] - oF[0], Math.min(k.ftL[1], k.ftR[1]) - Math.min(out.ftL[1], out.ftR[1]), kF[2] - oF[2]];
    for (const n in out) out[n] = add(out[n], d);
  }
  return out;
}
function vidToKey(i){
  if (!S.ed) return;
  if (!VD.res){ vidStatus("לא זוהה אדם בפריים הזה"); return; }
  const keep = copy(S.fix); S.ed.setFix({}); const base = copy(S.ed.keys); S.ed.setFix(keep);
  const tgt = vidPose(i, base);
  pushUndo(); S.fix.k = S.fix.k || {}; const d = S.fix.k[i] = S.fix.k[i] || {};
  for (const n in tgt){ const b = base[i][n]; if (!Array.isArray(b)) continue; d[n] = sub(tgt[n], b).map(x => Math.round(x * 10) / 10); }
  clean(); applyFix(); scanTimeline();
  const K = keyTimes().find(x => x.i === i); show(K ? (K.t0 + K.t1) / 2 : S.t); status(); renderCtl();
  VD.used[i] = true; vidKeys(); vidStatus("✓ תנוחה " + (i + 1) + " עודכנה");
}

// ---------------------------------------------------------------- saving
async function save(){
  if (!S.id || !dirty()) return;
  clean(); status("שומר…");
  const where = await animSave(S.id, S.fix);
  S.saved = JSON.stringify(S.fix);
  status(where === "cloud" ? "✓ נשמר בענן — האפליקציה כבר מציגה את התיקון" : "✓ נשמר במכשיר הזה", "ok");
  setTimeout(() => status(), 3500); renderList();
}
function exportAll(){
  const out = {}; for (const [id, f] of Object.entries(ANIMFIX)) if (f && (f.k || f.m)) out[id] = f;
  const blob = new Blob([JSON.stringify(out, null, 1)], {type: "application/json"}), a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "anim-fix.json"; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
window.AE_onCloud = () => renderListSoon();
on(window, "beforeunload", e => { if (S.id && dirty()){ e.preventDefault(); e.returnValue = ""; } });

// ---------------------------------------------------------------- start / leave
const canLeave = () => !S.id || !dirty() || confirm("יש שינויים שלא נשמרו. לצאת בלי לשמור?");
function leave(){ stopPlay(); S.ed = null; AC.abort(); root.remove(); st.remove(); if (window.AE_live === api) window.AE_live = null; }
const api = {canLeave, leave, state: S};
if (INL){ window.AE_live = api; TD.dbg.load().then(() => openEx(OPT.id)).catch(() => { $("aeHost").innerHTML = `<div class="tdmsg">אין חיבור לתלת־ממד כרגע</div>`; }); }
else TD.dbg.load().then(() => { buildList(); const first = new URLSearchParams(location.search).get("ex"); if (first && BYID[first]) openEx(first); })
  .catch(() => { $("aeList").innerHTML = `<div class="st" style="padding:14px">אין חיבור לתלת־ממד כרגע</div>`; });
window.AE = S;
return api;
};
if (ANIM) AE_boot();
