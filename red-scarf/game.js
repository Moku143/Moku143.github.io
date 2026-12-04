'use strict';
// ───────── 데이터 (전부 우리 수치. 스테이지·유물·용병은 표로 분리, 세이브에는 버전) ─────────
const VER = 1, KEY = 'redscarf-proto-v1';
const CW = 128, CH = 112, SC = 1.5;
const CLS = {
  sword: {n:'검병', img:'sword', ax:.36, hp:95, at:9, as:1.0, range:34, spd:70, hg:.10, ag:.07, melee:1, sk:'guard'},
  mage:  {n:'견습 마법사', img:'mage', ax:.36, hp:52, at:13, as:1.5, range:230, spd:55, hg:.08, ag:.09, sk:'burst'},
};
const SKL = {
  guard: {n:'방패 세우기', cd:11, d:'5초 동안 받는 피해 절반, 주변 적이 나를 노림'},
  burst: {n:'별빛 폭발', cd:8, d:'대상 주변 적 전부에게 공격력 220% 피해'},
};
const MON = {
  ghoul:  {n:'묘지 구울', img:'ghoul', ax:.5, hp:34, at:4.5, as:1.5, range:32, spd:46, sc:1},
  warden: {n:'묘지기', img:'warden', ax:.5, hp:34*7, at:8, as:2.2, range:50, spd:30, sc:1, boss:1},
};
const STAR = [0, 1, 1.3, 1.7];
const RATES = [[1, 70], [2, 25], [3, 5]];
const HIRE_COST = 100;
// 원정 곡선: 단계 n 에 대해 적 체력 ~ n^1.75, 보상 ~ n^1.2 (환생이 필요해지도록 벌어지는 형태)
const STG = {
  hp: n => Math.pow(1 + (n - 1)*.25, 1.6), at: n => 1 + (n - 1)*.10, gold: n => 8*Math.pow(1 + (n - 1)*.3, 1.2),
  count: n => n % 10 === 0 ? 2 : Math.min(6, 2 + Math.floor((n - 1)/3)),
  bossTime: 30,
};
const lvCost = lv => Math.round(9*Math.pow(lv, 1.35));
const RELIC = [
  {n:'녹슨 종', d:'모든 용병 공격력', per:10, u:'%'},
  {n:'까마귀 깃', d:'모든 용병 체력', per:10, u:'%'},
  {n:'검은 동전', d:'금화 획득', per:15, u:'%'},
  {n:'모래시계', d:'보스 제한시간', per:3, u:'초'},
  {n:'붉은 실', d:'스킬 재사용 단축', per:4, u:'%', max:10},
  {n:'달빛 등불', d:'환생 후 시작 단계', per:1, u:'단계', max:8},
  {n:'은못', d:'치명타 확률', per:3, u:'%', max:15},
  {n:'묘지기 열쇠', d:'혼석 획득', per:10, u:'%'},
];
const TG = {near:'가까운 적', weak:'체력 낮은 적', far:'먼 적', pack:'뭉친 적'};
const IFS = {always:'항상', hp50:'내 체력 50% 이하', n3:'적 3명 이상', boss:'보스가 있을 때'};
const NAMES = ['라일라','에덴','모르간','세실','빈센트','이졸데','다미안','루시아','카인','오필리아','테오','헤이즐','녹스','베로니카','아셀','미레유'];

// ───────── 저장 ─────────
let S;
function fresh(){ const s = {v:VER, gold:0, gem:300, soul:0, step:1, best:0, auto:true, speed:1, snd:true, nid:1, units:[], relic:[0,0,0,0,0,0,0,0], rebirth:0, rate:0, t:Date.now()};
  addUnit(s, 'sword', 1, [2,1]); addUnit(s, 'mage', 1, [0,2]); return s; }
function addUnit(s, cls, star, pos){ const used = s.units.map(u => u.name), free = NAMES.filter(n => !used.includes(n));
  const u = {id:s.nid++, cls, star, lv:1, name:free[Math.floor(Math.random()*free.length)] || '용병', pos:pos || null,
    macro: cls === 'mage' ? [{i:'n3', t:'pack', a:'sk'}, {i:'always', t:'weak', a:'at'}] : [{i:'hp50', t:'near', a:'sk'}, {i:'always', t:'near', a:'at'}]};
  s.units.push(u); return u; }
function load(){ try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === VER) return j; } catch(e){} return null; }
function save(){ try { S.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
const rel = i => S.relic[i]*RELIC[i].per;
function stats(u){ const c = CLS[u.cls], L = u.lv - 1, m = STAR[u.star];
  return {hp:Math.round(c.hp*(1 + c.hg*L)*m*(1 + rel(1)/100)), at:c.at*(1 + c.ag*L)*m*(1 + rel(0)/100)}; }
const fmt = n => n >= 1e6 ? (n/1e6).toFixed(2) + 'M' : n >= 1e4 ? (n/1e3).toFixed(1) + 'K' : '' + Math.floor(n);

// ───────── 그림·소리 ─────────
const IMG = {}; let loaded = 0; const LIST = ['mage','sword','ghoul','warden','bg','icons'];
function loadImgs(cb){ LIST.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { if (im.width){ IMG[k] = im; if (k !== 'bg' && k !== 'icons') IMG[k + '_w'] = whiten(im); } if (++loaded === LIST.length) cb(); }; im.src = 's/' + k + (k === 'bg' ? '.png' : '.png'); }); }
function whiten(im){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; }
const ANIM = {idle:[0, 6, 6], walk:[1, 6, 9], atk:[2, 6, 11], sk:[3, 6, 9], hit:[4, 3, 10], die:[5, 3, 6]};
const FRAMES = {mage:{idle:6, walk:8, atk:6, sk:6, hit:6, die:6}};
let AC = null;
function snd(type){ if (!S.snd) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
  const P = {hit:['square', 150, 60, .08, .05], slash:['sawtooth', 500, 120, .09, .04], cast:['triangle', 500, 1200, .25, .05], boom:['sawtooth', 120, 30, .35, .09], coin:['square', 900, 1400, .07, .03], up:['triangle', 400, 900, .2, .06], die:['square', 200, 40, .25, .05], win:['triangle', 500, 1000, .5, .07], lose:['sawtooth', 300, 60, .7, .06]}[type];
  o.type = P[0]; o.frequency.setValueAtTime(P[1], t); o.frequency.exponentialRampToValueAtTime(P[2], t + P[3]); g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(.0001, t + P[3]); o.start(t); o.stop(t + P[3] + .02); } catch(e){} }

// ───────── 전투 ─────────
// u: 전진 방향(화면 오른쪽 위), v: 가로 방향. 아군은 뒤에서, 적은 앞에서 보인다.
const PX = (u, v) => 40 + u*.80 + v*.70, PY = (u, v) => 398 - u*.50 + v*.42;
const homeOf = p => ({u:16 + p[0]*58, v:p[1]*60});
let B = null, fx = [], shake = 0, flash = 0;
const rnd = (a, b) => a + Math.random()*(b - a);
function mk(side, o){ return Object.assign({side, st:'idle', t:rnd(0, 1), hitT:0, aT:rnd(.2, .8), cd:rnd(1.5, 3), guard:0, alive:true, gone:false, fade:1, done:false}, o); }
function startStep(n, keep){
  const prev = keep && B ? B.ents.filter(e => e.side === 0) : null;
  B = {n, ents:[], proj:[], phase:'fight', t:0, boss:n % 10 === 0, limit:0, kills:0, gap:0};
  for (const un of S.units){ if (!un.pos) continue; const s = stats(un), c = CLS[un.cls], h = homeOf(un.pos), old = prev && prev.find(e => e.un === un);
    const e = mk(0, {un, c, img:c.img, ax:c.ax, mhp:s.hp, hp:old && old.alive ? Math.min(s.hp, old.hp + (s.hp - old.hp)*.5) : s.hp, at:s.at, hu:h.u, hv:h.v, u:old ? old.u : h.u - 160, v:old ? old.v : h.v});
    B.ents.push(e); }
  const cnt = STG.count(n), hm = STG.hp(n), am = STG.at(n);
  const add = (id, i, k) => { const m = MON[id]; B.ents.push(mk(1, {c:m, img:m.img, ax:m.ax, mhp:Math.round(m.hp*hm), hp:Math.round(m.hp*hm), at:m.at*am, u:400 + rnd(0, 50) + i*14, v:k, boss:m.boss})); };
  if (B.boss){ add('warden', 0, 95); add('ghoul', 2, 20); add('ghoul', 2, 170); B.limit = STG.bossTime + rel(3); say('보스 등장', '제한시간 안에 쓰러뜨리세요'); shake = .4; }
  else for (let i = 0; i < cnt; i++) add('ghoul', i, (i*67 + n*31) % 190);
  hud(); }
const foes = e => B.ents.filter(x => x.alive && x.side !== e.side);
const dist = (a, b) => Math.hypot(a.u - b.u, (a.v - b.v));
function pickTarget(e, mode){ const L = foes(e); if (!L.length) return null;
  if (e.side === 1){ const g = L.filter(x => x.guard > 0 && dist(e, x) < 170); if (g.length) return g[0]; }
  const by = f => L.reduce((a, b) => f(a) <= f(b) ? a : b);
  if (mode === 'weak') return by(x => x.hp/x.mhp + dist(e, x)*.0005);
  if (mode === 'far') return by(x => -dist(e, x));
  if (mode === 'pack') return by(x => -L.filter(y => dist(x, y) < 75).length + dist(e, x)*.001);
  return by(x => dist(e, x)); }
function condOK(e, i){ const L = foes(e); return i === 'always' || (i === 'hp50' && e.hp <= e.mhp*.5) || (i === 'n3' && L.length >= 3) || (i === 'boss' && L.some(x => x.boss)); }
function decide(e){ // 매크로: 위에서부터 조건이 맞고 쓸 수 있는 첫 줄
  if (e.side === 1) return {t:pickTarget(e, 'near'), a:'at'};
  for (const r of e.un.macro){ if (!condOK(e, r.i)) continue; if (r.a === 'sk' && e.cd > 0) continue; const t = pickTarget(e, r.t); if (t) return {t, a:r.a}; }
  return {t:pickTarget(e, 'near'), a:'at'}; }
function setSt(e, st){ if (e.st !== st){ e.st = st; e.t = 0; } }
function hurt(src, t, mult){ if (!t.alive) return; let d = src.at*mult*rnd(.9, 1.1), crit = src.side === 0 && Math.random()*100 < 5 + rel(6); if (crit) d *= 1.8; if (t.guard > 0) d *= .5; d = Math.max(1, Math.round(d));
  t.hp -= d; t.hitT = .18; fx.push({k:'num', u:t.u, v:t.v, y:0, t:0, s:crit ? d + '!' : '' + d, c:t.side ? (crit ? '#ffd87a' : '#f4ece0') : '#e0666f'}); fx.push({k:'spark', u:t.u, v:t.v, t:0});
  if (t.hp <= 0){ t.hp = 0; t.alive = false; setSt(t, 'die'); snd('die');
    if (t.side === 1){ B.kills++; const g = STG.gold(B.n)*(t.boss ? 12 : 1)*(1 + rel(2)/100); gain(g); for (let i = 0; i < (t.boss ? 10 : 3); i++) fx.push({k:'coin', u:t.u, v:t.v, t:-i*.05, dx:rnd(-30, 30), dy:rnd(-50, -20)}); if (t.boss){ shake = .6; flash = .5; } } }
  else if (t.st !== 'atk' && t.st !== 'sk' && !t.boss) setSt(t, 'hit'); }
let rateAcc = 0, rateT = 0;
function gain(g){ S.gold += g; rateAcc += g; }
function step(dt){
  if (!B) return; B.t += dt;
  rateT += dt; if (rateT > 10){ S.rate = S.rate*.7 + rateAcc/rateT*.3; rateAcc = rateT = 0; }
  for (const e of B.ents){ e.t += dt; e.hitT = Math.max(0, e.hitT - dt); e.guard = Math.max(0, e.guard - dt); if (e.cd > 0) e.cd -= dt;
    if (!e.alive){ if (e.side === 1 && e.t > 1.1){ e.fade -= dt*1.6; if (e.fade <= 0) e.gone = true; } continue; }
    if (e.st === 'hit'){ if (e.t > .3) setSt(e, 'idle'); else continue; }
    if (e.st === 'atk' || e.st === 'sk'){ const dur = e.st === 'sk' ? .66 : .55, at = e.st === 'sk' ? .36 : .27;
      if (!e.done && e.t >= at){ e.done = true; act(e); }
      if (e.t >= dur){ setSt(e, 'idle'); e.aT = (e.c.as - dur)*rnd(.9, 1.1); } continue; }
    if (B.phase !== 'fight'){ // 자리로 돌아가기
      const du = e.hu - e.u, dv = e.hv - e.v, d = Math.hypot(du, dv); if (e.side === 0 && d > 3){ setSt(e, 'walk'); const s = Math.min(d, 90*dt); e.u += du/d*s; e.v += dv/d*s; } else setSt(e, 'idle'); continue; }
    e.aT -= dt; const dc = decide(e), t = dc.t; if (!t){ setSt(e, 'idle'); continue; }
    const d = dist(e, t), rg = e.c.range + (t.boss ? 14 : 0);
    if (d <= rg){ if (e.aT <= 0){ e.tg = t; e.done = false; if (dc.a === 'sk'){ setSt(e, 'sk'); e.cd = SKL[e.c.sk].cd*(1 - rel(4)/100); } else setSt(e, 'atk'); } else if (e.st === 'walk') setSt(e, 'idle'); }
    else { setSt(e, 'walk'); const s = e.c.spd*dt; e.u += (t.u - e.u)/d*s; e.v += (t.v - e.v)/d*s; } }
  // 겹침 풀기
  const L = B.ents.filter(e => e.alive); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){ const a = L[i], b = L[j], du = b.u - a.u, dv = b.v - a.v, d = Math.hypot(du, dv) || 1, m = (a.boss || b.boss) ? 44 : 33; if (d < m){ const p = (m - d)/2*.5; if (!a.boss){ a.u -= du/d*p; a.v -= dv/d*p; } if (!b.boss){ b.u += du/d*p; b.v += dv/d*p; } } }
  for (const e of L){ e.v = Math.max(-10, Math.min(200, e.v)); }
  for (const p of B.proj){ p.t += dt; const k = Math.min(1, p.t/p.d); p.u = p.su + (p.tg.u - p.su)*k; p.v = p.sv + (p.tg.v - p.sv)*k; if (k >= 1){ p.dead = true; p.fn(); } }
  B.proj = B.proj.filter(p => !p.dead); B.ents = B.ents.filter(e => !e.gone);
  for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < (f.k === 'num' ? .8 : f.k === 'coin' ? .7 : f.k === 'ring' ? .5 : f.k === 'slash' ? .22 : .25));
  shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);
  if (B.phase === 'fight'){
    if (B.boss){ B.limit -= dt; if (B.limit <= 0) return lose('시간 초과'); }
    if (!B.ents.some(e => e.side === 1 && e.alive)) win();
    else if (!B.ents.some(e => e.side === 0 && e.alive)) lose('전멸'); }
  else { B.gap -= dt; if (B.gap <= 0) startStep(B.next, B.keep); } }
function act(e){ const t = e.tg; if (!t) return;
  if (e.st === 'sk'){ const k = e.c.sk;
    if (k === 'guard'){ e.guard = 5; fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#c9d6ff', r:34}); snd('cast'); }
    if (k === 'burst'){ snd('cast'); B.proj.push({su:e.u + 14, sv:e.v, u:e.u, v:e.v, h:44, tg:t, t:0, d:.32, big:1, fn(){ snd('boom'); shake = Math.max(shake, .18); fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#cdb6ff', r:78}); for (const x of foes(e)) if (dist(x, t) < 80) hurt(e, x, 2.2); }}); }
    return; }
  if (e.c.melee || e.side === 1){ snd(e.side ? 'hit' : 'slash'); if (e.side === 0) fx.push({k:'slash', u:t.u, v:t.v, t:0}); if (e.boss){ shake = .25; fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#e0c9a0', r:46}); for (const x of foes(e)) if (dist(x, t) < 46) hurt(e, x, 1); } else if (t.alive && dist(e, t) < e.c.range + 40) hurt(e, t, 1); }
  else { snd('cast'); B.proj.push({su:e.u + 14, sv:e.v, u:e.u, v:e.v, h:44, tg:t, t:0, d:Math.max(.15, dist(e, t)/420), fn(){ snd('hit'); hurt(e, t, 1); }}); } }
function win(){ const n = B.n, first = n > S.best; if (first){ S.best = n; S.gem += B.boss ? 100 : 10; }
  if (B.boss){ say('보스 격파', first ? '혼정 +100 · 이제 환생할 수 있습니다' : ''); snd('win'); } else if (first) snd('coin');
  B.phase = 'gap'; B.gap = B.boss ? 2.2 : .9; B.keep = true; B.next = S.auto ? n + 1 : n; S.step = B.next; save(); ui(); }
function lose(why){ say(why, B.boss ? '강화한 뒤 [보스 도전]으로 다시 도전하세요' : '한 단계 물러나 다시 싸웁니다'); snd('lose'); S.auto = false; B.phase = 'gap'; B.gap = 2; B.keep = false; B.next = Math.max(1, B.n - 1); S.step = B.next; save(); ui(); }
let msgT = 0; function say(a, b){ const m = document.getElementById('msg'); m.innerHTML = a + (b ? '<small>' + b + '</small>' : ''); m.style.opacity = 1; msgT = 1.8; }

// ───────── 그리기 ─────────
const cv = document.getElementById('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
function drawEnt(e){ const im = IMG[e.img]; const X = Math.round(PX(e.u, e.v)), Y = Math.round(PY(e.u, e.v)), sc = SC*(e.c.sc || 1);
  g.globalAlpha = .38*e.fade; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(X, Y + 1, e.boss ? 38 : 17, e.boss ? 13 : 6, 0, 0, 7); g.fill(); g.globalAlpha = e.fade;
  if (!im){ g.fillStyle = e.side ? '#7a5a4a' : '#6a4a7a'; g.fillRect(X - 12, Y - 60, 24, 60); g.globalAlpha = 1; return; }
  const A = ANIM[e.st], nf = (FRAMES[e.img] && FRAMES[e.img][e.st]) || A[1]; let f = Math.floor(e.t*A[2]);
  if (e.st === 'idle' || e.st === 'walk') f %= nf; else if (e.st === 'atk' || e.st === 'sk') f = Math.min(nf - 1, Math.floor(e.t/(e.st === 'sk' ? .66 : .55)*nf)); else f = Math.min(nf - 1, f);
  const row = e.st === 'hit' && nf === 6 ? 4 : A[0], dx = X - CW*e.ax*sc, dy = Y - (CH - 4)*sc;
  g.drawImage(e.hitT > .1 ? IMG[e.img + '_w'] : im, f*CW, row*CH, CW, CH, dx, dy, CW*sc, CH*sc);
  if (e.guard > 0){ g.globalAlpha = .5 + .2*Math.sin(B.t*10); g.strokeStyle = '#c9d6ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(X, Y - 2, 24, 9, 0, 0, 7); g.stroke(); }
  g.globalAlpha = 1;
  if (e.alive && (e.hp < e.mhp || e.boss) && !e.boss){ const w = 30, top = Y - (e.side ? 70 : e.img === 'mage' ? 100 : 86); g.fillStyle = '#0b080e'; g.fillRect(X - w/2 - 1, top - 1, w + 2, 5); g.fillStyle = e.side ? '#b8404a' : '#86b56c'; g.fillRect(X - w/2, top, w*e.hp/e.mhp, 3); } }
function render(){ g.setTransform(2, 0, 0, 2, 0, 0); const sx = shake > 0 ? Math.round(rnd(-3, 3)*Math.min(1, shake*4)) : 0, sy = shake > 0 ? Math.round(rnd(-3, 3)*Math.min(1, shake*4)) : 0; g.translate(sx, sy);
  if (IMG.bg) g.drawImage(IMG.bg, -6, -6, 552, 552); else { const gr = g.createLinearGradient(0, 0, 0, 540); gr.addColorStop(0, '#15101c'); gr.addColorStop(1, '#2a2233'); g.fillStyle = gr; g.fillRect(-6, -6, 552, 552); }
  if (!B) return;
  if (tab === 'form'){ g.globalAlpha = .5; for (let x = 0; x < 3; x++) for (let y = 0; y < 4; y++){ const h = homeOf([x, y]); g.strokeStyle = '#c2a363'; g.lineWidth = 1; g.beginPath(); const q = (du, dv) => [PX(h.u + du, h.v + dv), PY(h.u + du, h.v + dv)]; let p = q(-26, -26); g.moveTo(p[0], p[1]); for (const d of [[26, -26], [26, 26], [-26, 26], [-26, -26]]){ p = q(d[0], d[1]); g.lineTo(p[0], p[1]); } g.stroke(); } g.globalAlpha = 1; }
  const L = B.ents.slice().sort((a, b) => (a.alive - b.alive) || (PY(a.u, a.v) - PY(b.u, b.v))); for (const e of L) drawEnt(e);
  g.globalCompositeOperation = 'lighter';
  for (const p of B.proj){ const X = PX(p.u, p.v), Y = PY(p.u, p.v) - p.h; for (let i = 0; i < 4; i++){ g.globalAlpha = .9 - i*.2; g.fillStyle = p.big ? '#b79cff' : '#9fb4ff'; const r = (p.big ? 7 : 4) - i; g.fillRect(Math.round(X - i*5 - r/2), Math.round(Y + i*3 - r/2), r, r); } g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(Math.round(X - 1), Math.round(Y - 1), 3, 3); }
  for (const f of fx){ const X = PX(f.u, f.v), Y = PY(f.u, f.v);
    if (f.k === 'spark'){ const k = f.t/.25; g.globalAlpha = 1 - k; g.fillStyle = '#ffe9c0'; for (let i = 0; i < 6; i++){ const a = i*1.05 + f.u; g.fillRect(Math.round(X + Math.cos(a)*k*20), Math.round(Y - 34 + Math.sin(a)*k*16), 3, 3); } }
    if (f.k === 'ring'){ const k = f.t/.5; g.globalAlpha = (1 - k)*.9; g.strokeStyle = f.c; g.lineWidth = 3*(1 - k) + 1; g.beginPath(); g.ellipse(X, Y - 4, f.r*k*.95 + 4, (f.r*k*.95 + 4)*.5, 0, 0, 7); g.stroke(); g.globalAlpha = (1 - k)*.25; g.fillStyle = f.c; g.fill(); }
    if (f.k === 'slash'){ const k = f.t/.22; g.globalAlpha = 1 - k; g.strokeStyle = '#f4ece0'; g.lineWidth = 3; g.beginPath(); g.arc(X - 6, Y - 30, 22, -1.2 + k*1.5, .3 + k*1.5); g.stroke(); } }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const f of fx){ const X = PX(f.u, f.v), Y = PY(f.u, f.v);
    if (f.k === 'coin' && f.t > 0){ const k = f.t/.7, x = X + f.dx*k, y = Y - 20 + f.dy*k + 160*k*k - 60*k; g.globalAlpha = 1 - k*k; if (IMG.icons) g.drawImage(IMG.icons, 0, 0, 32, 32, Math.round(x - 8), Math.round(y - 8), 16, 16); else { g.fillStyle = '#e0c06a'; g.fillRect(x - 3, y - 3, 6, 6); } }
    if (f.k === 'num'){ const k = f.t/.8; g.globalAlpha = 1 - k*k; g.font = '15px Galmuri11, monospace'; g.textAlign = 'center'; g.fillStyle = '#0b080e'; g.fillText(f.s, X + 1, Y - 62 - k*26 + 1); g.fillStyle = f.c; g.fillText(f.s, X, Y - 62 - k*26); } }
  g.globalAlpha = 1; if (flash > 0){ g.fillStyle = 'rgba(255,240,220,' + flash*.6 + ')'; g.fillRect(-6, -6, 552, 552); } }

// ───────── 화면 ─────────
const $ = id => document.getElementById(id); let tab = 'unit', pickU = null, macroU = null;
function face(cls){ return '<div class="face"><i style="background-image:url(s/' + CLS[cls].img + '.png);top:' + (cls === 'mage' ? -30 : -46) + 'px"></i></div>'; }
const stars = n => '<span class="star' + (n === 3 ? ' s3' : '') + '">' + '★'.repeat(n) + '</span>';
function hud(){ if (!B) return; const n = B.n, ch = Math.floor((n - 1)/10) + 1, lv = (n - 1) % 10 + 1; $('stg').textContent = (ch > 1 ? '심층 ' + (ch - 1) + ' · ' : '') + '1-' + lv;
  let h = ''; for (let i = 1; i <= 10; i++) h += '<i class="' + (i < lv ? 'd' : i === lv ? 'c' : '') + (i === 10 ? ' b' : '') + '"></i>'; $('pips').innerHTML = h; }
function tick(){ $('gold').textContent = fmt(S.gold); $('gem').textContent = fmt(S.gem); $('soul').textContent = fmt(S.soul);
  const bb = $('boss'); if (B && B.boss && B.phase === 'fight'){ const b = B.ents.find(e => e.boss); bb.style.display = 'block'; bb.firstChild.style.width = (b ? b.hp/b.mhp*100 : 0) + '%'; bb.firstChild.style.right = 'auto'; bb.lastChild.textContent = '묘지기 · 남은 시간 ' + Math.max(0, B.limit).toFixed(1) + '초'; } else bb.style.display = 'none';
  $('bAuto').className = 'b' + (S.auto ? ' on' : ''); $('bSpd').textContent = '×' + S.speed; $('bSnd').className = 'b' + (S.snd ? ' on' : '');
  $('bBoss').style.display = !S.auto && B && !(B.boss && B.phase === 'fight') ? '' : 'none'; $('bBoss').textContent = B && (B.n % 10 === 9 || B.n % 10 === 0) ? '보스 도전' : '다시 전진';
  document.querySelectorAll('[data-cost]').forEach(b => b.disabled = S[b.dataset.cur || 'gold'] < +b.dataset.cost); }
function ui(){ hud(); const b = $('body'); document.querySelectorAll('#tabs button').forEach(x => x.className = x.dataset.t === tab ? 'on' : ''); let h = '';
  if (tab === 'unit'){ h += '<div class="h">용병 강화 — 금화로 레벨을 올립니다</div>';
    for (const u of S.units){ const s = stats(u), c = lvCost(u.lv); let c10 = 0; for (let i = 0; i < 10; i++) c10 += lvCost(u.lv + i);
      h += '<div class="row">' + face(u.cls) + '<div class="inf"><b>' + u.name + '</b> ' + stars(u.star) + (u.pos ? '' : ' <span>(대기)</span>') + '<br><span>' + CLS[u.cls].n + '</span> <em>Lv.' + u.lv + '</em><br><span>체력 ' + s.hp + ' · 공격 ' + s.at.toFixed(1) + '</span></div><div class="col"><button class="b" data-cost="' + c + '" onclick="lvUp(' + u.id + ',1)">강화 ' + fmt(c) + '</button><button class="b" data-cost="' + c10 + '" onclick="lvUp(' + u.id + ',10)">×10 ' + fmt(c10) + '</button></div></div>'; } }
  if (tab === 'form'){ h += '<div class="h">편성 — 용병을 고르고 칸을 누르세요 (최대 5명)</div><div id="formwrap"><div><div id="grid">';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++){ const u = S.units.find(u => u.pos && u.pos[0] === x && u.pos[1] === y); h += '<div class="' + (u ? 'has' : '') + (u && pickU === u.id ? ' pick' : '') + '" onclick="cell(' + x + ',' + y + ')">' + (u ? '<i style="background-image:url(s/' + CLS[u.cls].img + '.png);top:' + (u.cls === 'mage' ? -40 : -50) + 'px"></i><u>' + u.name + '</u>' : '') + '</div>'; }
    h += '</div><div class="note" style="text-align:center">← 후열 · 전열 →</div></div><div id="bench">'; for (const u of S.units) h += '<span class="chip' + (pickU === u.id ? ' on' : '') + (u.pos ? '' : ' out') + '" onclick="pick(' + u.id + ')">' + u.name + ' ' + '★'.repeat(u.star) + '<br><small>' + CLS[u.cls].n + '</small></span>';
    h += '<div class="note">전열의 검병이 적을 붙잡고, 후열의 마법사가 뒤에서 쏩니다. 배치는 바로 적용됩니다.</div>' + (pickU ? '<button class="b" onclick="bench()">대기로 빼기</button>' : '') + '</div></div>'; }
  if (tab === 'macro'){ const on = S.units.filter(u => u.pos); if (!macroU || !on.find(u => u.id === macroU)) macroU = on[0] && on[0].id; const u = S.units.find(x => x.id === macroU);
    h += '<div class="h">전투 매크로 — 위에서부터 조건이 맞는 첫 줄을 실행합니다</div><div>'; for (const x of on) h += '<span class="chip' + (x.id === macroU ? ' on' : '') + '" onclick="macroU=' + x.id + ';ui()">' + x.name + '</span>'; h += '</div>';
    if (u){ const k = SKL[CLS[u.cls].sk]; u.macro.forEach((r, i) => { const sel = (key, obj) => '<select onchange="setM(' + i + ',\'' + key + '\',this.value)">' + Object.keys(obj).map(v => '<option value="' + v + '"' + (r[key] === v ? ' selected' : '') + '>' + obj[v] + '</option>').join('') + '</select>';
        h += '<div class="rule"><b>' + (i + 1) + '</b>' + sel('i', IFS) + sel('t', TG) + sel('a', {at:'기본 공격', sk:k.n}) + '</div>'; });
      h += '<div class="note"><span style="color:var(--gold)">' + k.n + '</span> (재사용 ' + (k.cd*(1 - rel(4)/100)).toFixed(1) + '초) — ' + k.d + '</div><div class="note">예) 마법사 1번 줄을 "보스가 있을 때 · 체력 낮은 적 · 별빛 폭발"로 바꾸면 보스전에서 구울부터 정리합니다.</div>'; } }
  if (tab === 'relic'){ const can = S.best >= 10, get = soulGain(); h += '<div class="h">유물 — 환생으로 얻은 혼석으로 영구 강화</div><div id="rel">';
    RELIC.forEach((r, i) => { const lv = S.relic[i], mx = r.max && lv >= r.max, c = lv + 1; h += '<div class="rl"><i class="ic" style="background-position:' + (-(i + 3)*32) + 'px 0"></i><b>' + r.n + '</b> <em>Lv.' + lv + '</em><br><span>' + r.d + ' +' + lv*r.per + r.u + '</span>' + (mx ? '' : '<button class="b" data-cur="soul" data-cost="' + c + '" onclick="relUp(' + i + ')">혼석 ' + c + '</button>') + '</div>'; });
    h += '</div><div class="row" style="margin-top:8px"><div class="inf"><b>환생</b><br><span>' + (can ? '금화·용병 레벨·진행 단계를 처음으로 되돌리고 혼석 <em>' + get + '</em>개를 얻습니다. 용병·성급·유물·혼정은 유지됩니다.' : '보스(1-10)를 처음 쓰러뜨리면 열립니다.') + '</span></div><button class="b red" ' + (can ? '' : 'disabled') + ' onclick="askRebirth()">환생</button></div><div class="note">환생 횟수 ' + S.rebirth + ' · 최고 도달 ' + S.best + '단계</div>'; }
  if (tab === 'hire'){ h += '<div class="h">고용 — 혼정으로 용병을 뽑습니다 (보유 ' + S.units.length + '/8)</div><div class="row"><div class="inf"><b>떠돌이 용병 모집</b><br><span>검병 또는 견습 마법사가 무작위 성급으로 합류합니다.</span></div><button class="b on" data-cur="gem" data-cost="' + HIRE_COST + '" onclick="hire()"' + (S.units.length >= 8 ? ' disabled' : '') + '>고용 ' + HIRE_COST + '</button></div><div class="h" style="margin-top:10px">확률</div><table class="rt"><tr><td>★ (능력 100%)</td><td>70%</td></tr><tr><td>★★ (능력 130%)</td><td>25%</td></tr><tr><td>★★★ (능력 170%)</td><td>5%</td></tr><tr><td>직업</td><td>검병 50% · 마법사 50%</td></tr></table><div class="note">혼정은 단계를 처음 넘을 때 10개, 보스를 처음 잡을 때 100개를 얻습니다. 시험판이라 결제는 없습니다.</div>'; }
  b.innerHTML = h; tick(); }
window.lvUp = (id, n) => { const u = S.units.find(x => x.id === id); let ok = false; for (let i = 0; i < n; i++){ const c = lvCost(u.lv); if (S.gold < c) break; S.gold -= c; u.lv++; ok = true; } if (ok){ snd('up'); refresh(u); save(); ui(); } };
function refresh(u){ if (!B) return; const e = B.ents.find(e => e.un === u); if (e && e.alive){ const s = stats(u), r = e.hp/e.mhp; e.mhp = s.hp; e.hp = Math.round(s.hp*r); e.at = s.at; fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#e8d49a', r:30}); } }
window.pick = id => { pickU = pickU === id ? null : id; ui(); };
window.cell = (x, y) => { const there = S.units.find(u => u.pos && u.pos[0] === x && u.pos[1] === y); if (!pickU){ if (there){ pickU = there.id; ui(); } return; }
  const u = S.units.find(v => v.id === pickU); if (there && there !== u) there.pos = u.pos; else if (!u.pos && S.units.filter(v => v.pos).length >= 5){ say('', '편성은 5명까지입니다'); return; } u.pos = [x, y]; pickU = null; reform(); };
window.bench = () => { const u = S.units.find(v => v.id === pickU); if (u && S.units.filter(v => v.pos).length > 1) u.pos = null; pickU = null; reform(); };
function reform(){ save(); if (B){ for (const un of S.units){ let e = B.ents.find(e => e.un === un); if (!un.pos){ if (e) e.gone = true; continue; } const h = homeOf(un.pos); if (e){ e.hu = h.u; e.hv = h.v; } else { const s = stats(un), c = CLS[un.cls]; B.ents.push(mk(0, {un, c, img:c.img, ax:c.ax, mhp:s.hp, hp:s.hp, at:s.at, hu:h.u, hv:h.v, u:h.u - 160, v:h.v})); } } B.ents = B.ents.filter(e => !e.gone); } ui(); }
window.setM = (i, k, v) => { S.units.find(u => u.id === macroU).macro[i][k] = v; save(); };
window.relUp = i => { const c = S.relic[i] + 1; if (S.soul < c) return; S.soul -= c; S.relic[i]++; snd('up'); S.units.forEach(refresh); save(); ui(); };
const soulGain = () => Math.floor((3 + Math.floor(S.best/5)*2)*(1 + rel(7)/100));
function pop(h){ const p = $('pop'); p.firstElementChild.innerHTML = h; p.style.display = 'flex'; } window.shut = () => $('pop').style.display = 'none';
window.askRebirth = () => pop('<h3>환생</h3><p>혼석 <b style="color:var(--gold)">' + soulGain() + '</b>개를 얻고<br>금화·용병 레벨·진행 단계가 처음으로 돌아갑니다.</p><p><button class="b red" onclick="rebirth()">환생한다</button> <button class="b" onclick="shut()">취소</button></p>');
window.rebirth = () => { S.soul += soulGain(); S.rebirth++; S.gold = 0; S.best = 0; S.units.forEach(u => u.lv = 1); S.step = 1 + rel(5); S.auto = true; shut(); flash = 1; snd('win'); B = null; startStep(S.step); tab = 'relic'; save(); ui(); say('환생', '유물을 강화해 더 깊이 내려가세요'); };
window.hire = () => { if (S.gem < HIRE_COST || S.units.length >= 8) return; S.gem -= HIRE_COST; let r = Math.random()*100, star = 1; for (const [s, p] of RATES){ if (r < p){ star = s; break; } r -= p; }
  const cls = Math.random() < .5 ? 'sword' : 'mage', u = addUnit(S, cls, star, null); snd(star === 3 ? 'win' : 'up'); save(); ui();
  pop('<h3>용병 합류</h3><div class="big" style="background:url(s/' + CLS[cls].img + '.png) 0 0"></div><p>' + stars(star) + '<br><b style="font-weight:normal;font-size:18px">' + u.name + '</b><br><span style="color:var(--dim)">' + CLS[cls].n + ' · 능력 ' + Math.round(STAR[star]*100) + '%</span></p><p><button class="b on" onclick="shut();tab=\'form\';pickU=' + u.id + ';ui()">편성하러 가기</button> <button class="b" onclick="shut()">닫기</button></p>'); };
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { tab = b.dataset.t; pickU = null; ui(); });
$('bAuto').onclick = () => { S.auto = !S.auto; if (B && B.phase === 'gap') B.next = S.auto ? B.n + 1 : B.n; save(); tick(); };
$('bSpd').onclick = () => { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 3 : 1; save(); tick(); };
$('bSnd').onclick = () => { S.snd = !S.snd; save(); tick(); };
$('bBoss').onclick = () => { S.auto = true; if (B && B.phase === 'gap' && B.keep) B.next = B.n + 1; else if (B && B.phase === 'fight' && !B.boss){ B.phase = 'gap'; B.gap = .3; B.keep = true; B.next = B.n + 1; S.step = B.next; } tick(); };
function fit(){ const s = Math.min(innerWidth/540, innerHeight/960); $('stage').style.transform = 'scale(' + s + ')'; } addEventListener('resize', fit);

// ───────── 시작 ─────────
let last = 0, uiT = 0;
function frame(ts){ const dt = Math.min(.05, (ts - last)/1000 || 0); last = ts; for (let i = 0; i < S.speed; i++) step(dt); render();
  if (msgT > 0){ msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; } uiT += dt; if (uiT > .2){ uiT = 0; tick(); } requestAnimationFrame(frame); }
function boot(){ S = load() || fresh(); fit(); const away = Math.min(8*3600, (Date.now() - S.t)/1000), off = Math.floor(away*S.rate*.5);
  startStep(S.step); ui(); requestAnimationFrame(frame); setInterval(save, 5000);
  if (away > 60 && off > 0){ S.gold += off; pop('<h3>자리 비운 동안</h3><p>' + Math.floor(away/60) + '분 동안 용병단이 싸웠습니다.</p><p>금화 <b style="color:var(--gold)">+' + fmt(off) + '</b></p><p><button class="b on" onclick="shut()">받기</button></p>'); } }
window.__dbg = { get S(){ return S; }, get B(){ return B; }, step, startStep, reset(){ try { localStorage.removeItem(KEY); } catch(e){} S = fresh(); B = null; startStep(1); ui(); } };
loadImgs(boot);
