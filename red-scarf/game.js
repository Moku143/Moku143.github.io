'use strict';
// ───────── 기본 도구 ─────────
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random()*(b - a), pick = a => a[Math.floor(Math.random()*a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => { n = Math.floor(n); const a = Math.abs(n); if (a < 1000) return '' + n; if (a < 1e6) return (n/1e3).toFixed(2) + 'K'; if (a < 1e9) return (n/1e6).toFixed(2) + 'M'; return (n/1e9).toFixed(2) + 'B'; };
const fmtc = n => Math.floor(n).toLocaleString('en-US');
const roll = w => { let s = w.reduce((a, b) => a + b, 0), r = Math.random()*s; for (let i = 0; i < w.length; i++){ if (r < w[i]) return i; r -= w[i]; } return 0; };
const dcs = (k, s) => { const i = DC[k]; return '<i class="dc" style="width:' + s + 'px;height:' + s + 'px;background-size:' + 512*s/32 + 'px ' + 192*s/32 + 'px;background-position:' + -(i % 16)*s + 'px ' + -Math.floor(i/16)*s + 'px"></i>'; };
const ic = (i, l) => '<i class="ic' + (l ? ' l' : '') + '" style="--i:' + i + '"></i>';
const cico = k => ic(CUR[k].ic);
const W = 540; let FH = 830;

// ───────── 저장 ─────────
let S;
function newUnit(cls, grade){ return {id:S.nid++, name:NAMES[(S.nid*7) % NAMES.length], cls, grade, lv:1, exp:0, clv:1, cexp:0, reinc:0, on:false, sk:{}, skOn:{}, eq:[0, 0, 0, 0, 0, 0], an:{k:0, K:0, dmg:0, heal:0, eth:0, best:0}}; }
function fresh(){ S = {v:VER, crystal:0, orb:0, gold:0, eth:0, ethMax:500, towerMax:TOWER0, stage:1, wave:1, best:1, units:[], nid:1, cards:{}, inv:[], iid:1, ql:{}, qc:{kill:0, stage:0, chest:0, open:0}, dq:{day:'', p:{}, done:{}}, boxT:0, speed:1, snd:true, mul:1, kills:0};
  CLS_ORDER.forEach(c => S.cards[c] = [0, 0, 0, 0, 0, 0]); S.cards.soldier[0] = 20; S.cards.mage[0] = 3;
  for (const c of ['soldier', 'soldier', 'mage', 'mage']){ const u = newUnit(c, 0); u.on = true; S.units.push(u); }
  QUEST.forEach(q => S.ql[q.id] = 1); return S; }
function load(){ try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === VER) return j; } catch(e){} return null; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
S = load() || fresh();
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function dqCheck(){ if (S.dq.day !== today()){ S.dq = {day:today(), p:{}, done:{}}; } }
const dqAdd = (id, n) => { dqCheck(); S.dq.p[id] = (S.dq.p[id] || 0) + n; };

// ───────── 능력치 ─────────
const itemById = id => S.inv.find(i => i.id === id);
function eqStats(u){ const o = {at:0, hp:0, df:0, cr:0, sp:0}; for (const id of u.eq){ if (!id) continue; const it = itemById(id); if (!it) continue; for (const k in it.st) o[k] += it.st[k]; } return o; }
function stats(u){ const c = CLS[u.cls], gm = GRADE[u.grade].m, L = u.lv - 1, rb = 1 + u.reinc*.1, e = eqStats(u);
  return {hp:Math.round((c.hp + c.g.hp*L*gm)*rb + e.hp), at:(c.at + c.g.at*L*gm)*rb + e.at, df:c.df + Math.floor(L*.06) + e.df, cr:c.cr + e.cr, as:c.as, sp:c.sp + e.sp, rg:c.rg}; }
const usable = (u, it) => it.slot !== 0 || it.wt === CLS[u.cls].wt;
const ownerOf = id => S.units.find(u => u.eq.includes(id));
const party = () => S.units.filter(u => u.on);

// ───────── 그림 ─────────
const IMG = {}; const LIST = ['sword', 'mage', 'p_sword', 'p_mage', 'ground', 'ui_icons20', 'fx_slash', 'fx_boom', 'fx_spark', 'fx_zap', 'dc', 'icons'];
function tinted(im, t){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); if (!t) return c; try { const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4){ if (!p[i + 3]) continue; const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]); if (mx < 40 || (p[i] > 150 && p[i] > p[i + 2] && mx - mn < 70)) continue; p[i] = Math.min(255, p[i]*t[0]); p[i + 1] = Math.min(255, p[i + 1]*t[1]); p[i + 2] = Math.min(255, p[i + 2]*t[2]); } x.putImageData(d, 0, 0); } catch(e){} return c; }
function whiten(im){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; }
const PORT = {}, MODEL = {};
function art(){ for (const k of CLS_ORDER){ const c = CLS[k]; IMG['u_' + k] = tinted(IMG[c.img], c.tint); const p = tinted(IMG['p_' + c.img], c.tint); PORT[k] = p.toDataURL();
    const f = document.createElement('canvas'); f.width = 128; f.height = 112; const fx2 = f.getContext('2d'); fx2.drawImage(IMG['u_' + k], 0, 0, 128, 112, 0, 0, 128, 112); // 그림이 있는 곳만 잘라 두 배로
    let x0 = 128, y0 = 112, x1 = 0, y1 = 0; try { const d = fx2.getImageData(0, 0, 128, 112).data; for (let y = 0; y < 112; y++) for (let x = 0; x < 128; x++) if (d[(y*128 + x)*4 + 3] > 20){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } catch(e){ x0 = 0; y0 = 0; x1 = 127; y1 = 111; }
    const w = x1 - x0 + 3, h = y1 - y0 + 3, m = document.createElement('canvas'); m.width = w*3; m.height = h*3; const mx = m.getContext('2d'); mx.imageSmoothingEnabled = false; mx.drawImage(f, x0 - 1, y0 - 1, w, h, 0, 0, w*3, h*3); MODEL[k] = m.toDataURL(); }
  IMG.dc_w = whiten(IMG.dc); IMG.sword_w = whiten(IMG.sword); IMG.mage_w = whiten(IMG.mage);
  const g = IMG.ground, c = document.createElement('canvas'); c.width = g.width; c.height = g.height*2; const x = c.getContext('2d'); x.drawImage(g, 0, 0); x.translate(0, c.height); x.scale(1, -1); x.drawImage(g, 0, 0); IMG.ground2 = c; }
function loadImgs(cb){ let n = 0; LIST.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { IMG[k] = im; if (++n === LIST.length){ art(); cb(); } }; im.src = 's/' + k + '.png'; }); }

// ───────── 소리 ─────────
const SFX = {slash:['slash1', 'slash2', 'slash3', .35], hit:['hit1', 'hit2', 'hit3', .3], cast:['cast1', 'cast2', .35], boom:['boom1', 'boom2', .45], smash:['smash1', 'smash2', .4], die:['die1', 'die2', .25], coin:['coin1', 'coin2', 'coin3', .25], up:['up1', 'up2', .5], click:['click1', .35], crit:['crit1', .4], win:['win1', .5], roar:['roar1', 'roar2', .5]};
let AC = null; const BUF = {}, SLAST = {};
function loadSfx(){ const names = new Set(); for (const k in SFX) SFX[k].slice(0, -1).forEach(n => names.add(n)); names.forEach(n => fetch('a/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); return new Promise((ok, no) => AC.decodeAudioData(b, ok, no)); }).then(d => BUF[n] = d).catch(() => {})); }
function snd(t){ if (!S.snd || !AC) return; const now = performance.now(); if (now - (SLAST[t] || 0) < 70) return; SLAST[t] = now; const d = SFX[t]; if (!d) return; const b = BUF[d[Math.floor(Math.random()*(d.length - 1))]]; if (!b) return;
  try { if (AC.state === 'suspended') AC.resume(); const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = .92 + Math.random()*.16; g.gain.value = d[d.length - 1]; s.connect(g); g.connect(AC.destination); s.start(); } catch(e){} }

// ───────── 전투 ─────────
const TW = {x:270, y:680}; // 봉인석 자리
let B = null, fx = [], paused = false, bandT = 0;
const ANIM = {idle:[0, 6, 6], walk:[1, 6, 10], atk:[2, 6, 12], sk:[3, 6, 10], hit:[4, 3, 10], die:[5, 3, 6]}, FR = {mage:{walk:8}};
function mkUnit(u, i){ const s = stats(u), a = (i/8)*Math.PI*2; return {side:0, u, x:TW.x + Math.cos(a)*34, y:TW.y - 30 + Math.sin(a)*16, hp:s.hp, mhp:s.hp, s, st:'walk', t:Math.random(), aT:rnd(.2, .6), tg:null, dead:false, rt:0, cds:{}, skT:rnd(0, .3), shield:0, shv:0, buf:0, flip:false, hitT:0, fade:1, dps:[]}; }
function startStage(keepUnits){ const st = S.stage; B = {ents:[], proj:[], chests:B ? B.chests : [], tower:{hp:S.towerMax, max:S.towerMax}, t:0, phase:'fight', toQ:0, waveN:0, killed:0, spT:0, portals:[], area:AREA[(st - 1) % AREA.length]};
  party().forEach((u, i) => B.ents.push(mkUnit(u, i))); S.eth = 0; fx = []; startWave(); }
function startWave(){ const st = S.stage, w = S.wave, n = MOBN(st, w), k = 3 + (w % 2), P = [];
  for (let i = 0; i < k; i++) P.push({x:70 + (i + .5)*400/k + rnd(-35, 35), y:rnd(90, 360), a:0});
  Object.assign(B, {toQ:n, waveN:n, killed:0, spT:.8, portals:P, phase:'fight', L:MLV(st, w)}); band('Wave ' + w + ' Start', B.area.n + ' ' + st + '-' + w, 1.6); }
function band(a, b, t){ $('bandT').textContent = a; $('bandS').textContent = b || ''; $('band').style.display = 'flex'; bandT = t || 1.6; }
function syncParty(){ if (!B) return; const P = party(); B.ents = B.ents.filter(e => e.side === 1 || P.includes(e.u)); P.forEach((u, i) => { const e = B.ents.find(x => x.u === u); if (!e) B.ents.push(mkUnit(u, i)); else { const s = stats(u), r = e.hp/e.mhp; e.s = s; e.mhp = s.hp; if (!e.dead) e.hp = Math.min(e.mhp, Math.round(s.hp*r)); } }); }
function spawnMob(){ const p = pick(B.portals), L = B.L, k = pick(B.area.mob), lap = Math.floor((S.stage - 1)/AREA.length), m = 1 + lap*1.5;
  B.ents.push({side:1, k, x:p.x + rnd(-12, 12), y:p.y + rnd(-6, 6), hp:MHP(L)*m, mhp:MHP(L)*m, at:MAT(L)*m, gold:MGOLD(L), exp:MEXP(L), sp:rnd(26, 38), aT:rnd(.4, 1.2), tg:null, st:'walk', t:Math.random()*5, dead:false, fade:1, slow:0, stun:0, taunt:null, tauntT:0, dot:0, dotT:0, dotSrc:null, hitT:0, flip:Math.random() < .5, born:0}); p.a = 1; }
const alive = side => B.ents.filter(e => e.side === side && !e.dead);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function nearest(e, L){ let b = null, bd = 1e9; for (const x of L){ const d = (x.x - e.x)**2 + (x.y - e.y)**2; if (d < bd){ bd = d; b = x; } } return b; }
function num(x, y, s, c, big){ fx.push({k:'num', x, y, s, c, t:0, big}); }
function hurtMob(src, m, mul){ if (m.dead) return 0; let d = src.s.at*mul*rnd(.9, 1.1)*(src.buf > 0 ? 1.3 : 1), crit = Math.random()*100 < src.s.cr; if (crit) d *= 1.8; d = Math.max(1, Math.round(d)); m.hp -= d; m.hitT = .1; src.u.an.dmg += d; src.dps.push([B.t, d]);
  num(m.x + rnd(-6, 6), m.y - 34, '' + d, crit ? '#ffd24a' : '#fff', crit); if (crit) snd('crit');
  if (m.hp <= 0) killMob(m, src); return d; }
function killMob(m, src){ m.dead = true; m.hp = 0; m.st = 'die'; m.t = 0; B.killed++; S.kills++; S.qc.kill++; dqAdd('dkill', 1); snd('die');
  const g = m.gold; S.gold += g; num(m.x, m.y - 20, '+' + g, '#ffd24a'); for (let i = 0; i < 3; i++) fx.push({k:'coin', x:m.x, y:m.y - 6, vx:rnd(-40, 40), vy:rnd(-90, -50), t:0});
  if (S.eth < S.ethMax){ S.eth++; if (src) src.u.an.eth++; }
  if (src){ src.u.an.k++; src.u.an.K++; }
  const P = alive(0); for (const e of P){ const u = e.u; u.exp += m.exp/Math.max(1, P.length)*1.6; u.cexp += 1; while (u.cexp >= CNEED(u.clv)){ u.cexp -= CNEED(u.clv); u.clv++; num(e.x, e.y - 48, 'Class Lv.' + u.clv, '#7fd0ff'); } while (u.exp >= NEED(u.lv)){ u.exp -= NEED(u.lv); u.lv++; num(e.x, e.y - 48, '레벨 업!', '#7fe07a'); fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#9fe08a', r:22}); refreshEnt(e); } }
  if (Math.random() < CHEST_P && B.chests.length < 30) B.chests.push({x:m.x, y:m.y, t:0}); }
function hurtUnit(m, e, mul){ if (e.dead) return; let d = m.at*mul*rnd(.85, 1.15) - e.s.df; if (e.shield > 0) d *= 1 - e.shv/100; d = Math.max(1, Math.round(d)); e.hp -= d; e.hitT = .12; num(e.x + rnd(-5, 5), e.y - 40, '' + d, '#ff6a5a');
  if (e.hp <= 0){ e.hp = 0; e.dead = true; e.st = 'die'; e.t = 0; e.rt = RESPAWN(e.u); snd('die'); } else if (e.st !== 'atk' && e.st !== 'sk'){ e.st = 'hit'; e.t = 0; } }
function healUnit(src, e, v){ if (e.dead) return; v = Math.round(Math.min(v, e.mhp - e.hp)); if (v <= 0) return; e.hp += v; src.u.an.heal += v; dqAdd('dheal', v); num(e.x, e.y - 40, '+' + v, '#7fe07a'); }
function refreshEnt(e){ const s = stats(e.u), r = e.hp/e.mhp; e.s = s; e.mhp = s.hp; if (!e.dead) e.hp = Math.min(s.hp, Math.ceil(s.hp*r) + 1); }
function shoot(e, tg, kind, fn){ const d = dist(e, tg); B.proj.push({x:e.x, y:e.y - 22, sx:e.x, sy:e.y - 22, tg, t:0, d:Math.max(.12, d/420), kind, fn}); }
function castSkill(e, id){ const k = SK[id], ms = alive(1), tg = e.tg && !e.tg.dead ? e.tg : nearest(e, ms);
  const need = k.k === 'heal' ? alive(0).some(x => x.hp < x.mhp*.75) : k.k === 'healall' ? alive(0).some(x => x.hp < x.mhp*.6) : k.k === 'revive' ? B.ents.some(x => x.side === 0 && x.dead) : k.k === 'shield' || k.k === 'buff' || k.k === 'gather' ? ms.length > 0 : !!tg && dist(e, tg) < Math.max(e.s.rg + 40, 90);
  if (!need) return false; S.eth -= k.eth; e.cds[id] = k.cd; e.st = 'sk'; e.t = 0; num(e.x, e.y - 56, k.n, '#c8a8ff'); snd('cast');
  const x = tg ? tg.x : e.x, y = tg ? tg.y : e.y;
  if (k.k === 'strike'){ if (CLS[e.u.cls].role === 'm'){ if (tg) { e.x = tg.x + (e.x < tg.x ? -16 : 16); e.y = tg.y + 2; const d = hurtMob(e, tg, k.m); if (k.leech) healUnit(e, e, d*k.leech); sprFx('fx_slash', tg.x, tg.y - 18, 6, 128, 150, .22, .55, Math.floor(Math.random()*3)); } } else shoot(e, tg, 'big', () => { hurtMob(e, tg, k.m); sprFx('fx_boom', tg.x, tg.y - 14, 12, 128, 128, .4, .6, 0); }); }
  if (k.k === 'aoe'){ const go = () => { for (const m of alive(1)) if (Math.hypot(m.x - x, m.y - y) < k.r){ hurtMob(e, m, k.m); if (k.slow) m.slow = k.slow; if (k.stun) m.stun = k.stun; } fx.push({k:'ring', x, y, t:0, c:'#ffcf7a', r:k.r}); sprFx('fx_boom', x, y - 16, 12, 128, 128, .5, k.r/70, 0); snd('boom'); }; if (CLS[e.u.cls].role === 'm') go(); else shoot(e, tg, 'big', go); }
  if (k.k === 'multi'){ ms.sort((a, b) => dist(e, a) - dist(e, b)).slice(0, k.n).forEach(m => shoot(e, m, 'arrow', () => hurtMob(e, m, k.m))); }
  if (k.k === 'dot'){ const L = k.r ? alive(1).filter(m => Math.hypot(m.x - x, m.y - y) < k.r) : [tg]; L.forEach(m => { m.dot = k.t; m.dotT = 0; m.dotM = k.m; m.dotSrc = e; }); fx.push({k:'ring', x, y, t:0, c:'#9ae06a', r:k.r || 20}); }
  if (k.k === 'shield'){ e.shield = k.t; e.shv = k.v; fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#9ad0ff', r:24}); }
  if (k.k === 'taunt'){ for (const m of alive(1)) if (dist(m, e) < k.r){ m.taunt = e; m.tauntT = k.t; } fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#ff8a6a', r:k.r}); }
  if (k.k === 'heal'){ const L = alive(0).sort((a, b) => a.hp/a.mhp - b.hp/b.mhp)[0]; if (L){ healUnit(e, L, e.s.at*k.m); fx.push({k:'ring', x:L.x, y:L.y, t:0, c:'#9fe08a', r:26}); } }
  if (k.k === 'healall'){ for (const a of alive(0)) healUnit(e, a, e.s.at*k.m); fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#9fe08a', r:120}); }
  if (k.k === 'buff'){ for (const a of alive(0)){ a.buf = k.t; fx.push({k:'ring', x:a.x, y:a.y, t:0, c:'#ffd86a', r:20}); } }
  if (k.k === 'gather'){ S.eth = Math.min(S.ethMax, S.eth + k.v); e.u.an.eth += k.v; }
  if (k.k === 'revive'){ const d = B.ents.find(x => x.side === 0 && x.dead); if (d) d.rt = 0; }
  return true; }
function sprFx(img, x, y, n, cw, ch, d, sc, row){ fx.push({k:'spr', img, x, y, n, cw, ch, d, sc, row, t:0}); }
function basic(e){ const t = e.tg, role = CLS[e.u.cls].role; e.st = 'atk'; e.t = 0;
  if (role === 'm'){ snd('slash'); hurtMob(e, t, 1); sprFx('fx_slash', t.x + (e.x < t.x ? -6 : 6), t.y - 18, 6, 128, 150, .2, .35, Math.floor(Math.random()*3)); }
  else shoot(e, t, role === 'r' ? 'arrow' : role === 'h' ? 'holy' : 'magic', () => { hurtMob(e, t, 1); snd('hit'); }); }
function step(dt){ if (!B) return; B.t += dt; bandT -= dt; if (bandT <= 0) $('band').style.display = 'none';
  const ms = alive(1), us = alive(0);
  // 소환
  if (B.phase === 'fight' && B.toQ > 0){ B.spT -= dt; if (B.spT <= 0 && ms.length < 46){ spawnMob(); B.toQ--; B.spT = rnd(.18, .4); } }
  for (const p of B.portals) p.a = B.toQ > 0 ? Math.min(1, p.a + dt*3) : Math.max(0, p.a - dt*.6);
  // 유닛
  for (const e of B.ents){ if (e.side) continue; e.t += dt; e.hitT -= dt; e.shield -= dt; e.buf -= dt; for (const k in e.cds) e.cds[k] -= dt;
    if (e.dead){ e.rt -= dt; if (e.rt <= 0 && B.phase === 'fight'){ Object.assign(e, mkUnit(e.u, B.ents.indexOf(e)), {dps:e.dps}); fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#7fd0ff', r:24}); } continue; }
    if (e.st === 'hit' && e.t < .14) continue;
    if ((e.st === 'atk' || e.st === 'sk') && e.t < .32) continue;
    e.aT -= dt*(e.buf > 0 ? 1.15 : 1); e.skT -= dt;
    if (!e.tg || e.tg.dead || Math.random() < .03) e.tg = nearest(e, ms);
    if (e.skT <= 0){ e.skT = .3; const L = Object.keys(e.u.sk).filter(id => e.u.skOn[id] && (e.cds[id] || 0) <= 0 && S.eth >= SK[id].eth); for (const id of L) if (castSkill(e, id)) break; }
    if (e.st === 'sk' && e.t < .32) continue;
    const t = e.tg;
    if (!t){ const hx = TW.x + Math.cos(e.u.id*1.7)*70, hy = TW.y - 80 + Math.sin(e.u.id*1.3)*30, d = Math.hypot(hx - e.x, hy - e.y); if (d > 6){ e.st = 'walk'; e.x += (hx - e.x)/d*e.s.sp*dt; e.y += (hy - e.y)/d*e.s.sp*dt; e.flip = hx < e.x; } else e.st = 'idle'; continue; }
    const d = dist(e, t), rg = e.s.rg + 14; e.flip = t.x < e.x;
    if (d > rg){ e.st = 'walk'; e.x += (t.x - e.x)/d*e.s.sp*dt; e.y += (t.y - e.y)/d*e.s.sp*dt; }
    else if (e.aT <= 0){ e.aT = e.s.as*rnd(.92, 1.08); basic(e); }
    else if (e.st === 'walk' || e.st === 'atk' || e.st === 'sk' || e.st === 'hit') e.st = 'idle'; }
  // 몬스터
  for (const m of B.ents){ if (!m.side) continue; m.t += dt; m.hitT -= dt; m.born += dt; if (m.dead){ m.fade -= dt*2.5; continue; }
    if (m.dot > 0){ m.dot -= dt; m.dotT += dt; if (m.dotT >= 1){ m.dotT -= 1; if (m.dotSrc) hurtMob(m.dotSrc, m, m.dotM); if (m.dead) continue; } }
    if (m.stun > 0){ m.stun -= dt; continue; } m.slow -= dt; m.tauntT -= dt; m.aT -= dt;
    let t = null; if (m.taunt && m.tauntT > 0 && !m.taunt.dead) t = m.taunt; else { const n = nearest(m, us); if (n && dist(m, n) < 120) t = n; }
    const tx = t ? t.x : TW.x, ty = t ? t.y : TW.y - 14, d = Math.hypot(tx - m.x, ty - m.y), rg = t ? 22 : 48; m.flip = tx > m.x;
    if (d > rg){ const sp = m.sp*(m.slow > 0 ? .5 : 1)*dt; m.x += (tx - m.x)/d*sp; m.y += (ty - m.y)/d*sp; m.st = 'walk'; }
    else { m.st = 'idle'; if (m.aT <= 0){ m.aT = 1.3*rnd(.9, 1.1); m.atkT = .25; if (t) hurtUnit(m, t, 1); else { B.tower.hp -= Math.round(m.at); B.tower.hitT = .12; num(TW.x + rnd(-24, 24), TW.y - 100, '' + Math.round(m.at), '#ff6a5a'); } snd('hit'); } }
    m.atkT -= dt; }
  // 겹침 풀기
  const L = B.ents.filter(e => !e.dead); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){ const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx*dx + dy*dy, m = a.side === b.side ? 16 : 18; if (d2 < m*m){ const d = Math.sqrt(d2) || 1, p = (m - d)/2*.6; a.x -= dx/d*p; a.y -= dy/d*p*.7; b.x += dx/d*p; b.y += dy/d*p*.7; } }
  for (const e of L){ e.x = clamp(e.x, 16, W - 16); e.y = clamp(e.y, 50, FH - 40); }
  // 투사체
  for (const p of B.proj){ p.t += dt; const k = Math.min(1, p.t/p.d), tx = p.tg.x, ty = p.tg.y - 18; p.x = p.sx + (tx - p.sx)*k; p.y = p.sy + (ty - p.sy)*k - Math.sin(k*Math.PI)*(p.kind === 'arrow' ? 18 : 8); p.a = Math.atan2(ty - p.sy, tx - p.sx); if (k >= 1){ p.dead = true; if (!p.tg.dead || p.kind === 'big') p.fn(); fx.push({k:'hit', x:tx, y:ty, t:0, c:p.kind === 'magic' || p.kind === 'big' ? '#c890ff' : p.kind === 'holy' ? '#fff3a0' : '#ffe9c0'}); } }
  B.proj = B.proj.filter(p => !p.dead); B.ents = B.ents.filter(e => !(e.side && e.dead && e.fade <= 0));
  for (const f of fx){ f.t += dt; if (f.k === 'coin'){ f.vy += 260*dt; f.x += f.vx*dt; f.y += f.vy*dt; } } fx = fx.filter(f => f.t < (f.k === 'num' ? .8 : f.k === 'coin' ? .55 : f.k === 'ring' ? .45 : f.k === 'spr' ? f.d : .25));
  for (const c of B.chests) c.t += dt; B.tower.hitT -= dt;
  // 전투분석: 초당 피해
  for (const e of B.ents) if (!e.side){ e.dps = e.dps.filter(x => B.t - x[0] < 5); const v = e.dps.reduce((a, x) => a + x[1], 0)/5; e.u.an.cur = v; if (v > e.u.an.best) e.u.an.best = v; }
  // 판정
  if (B.phase === 'fight'){
    if (B.tower.hp <= 0){ B.phase = 'fail'; B.pT = 2.2; band('봉인석이 무너졌습니다', '이번 웨이브를 처음부터 다시 합니다', 2.2); snd('roar'); return; }
    if (B.toQ <= 0 && B.killed >= B.waveN && !alive(1).length){ S.orb += WAVE_ORB(S.stage); num(270, 300, '오브 +' + WAVE_ORB(S.stage), '#ff9a4a', 1);
      if (S.wave < WAVES){ S.wave++; startWave(); save(); }
      else { B.phase = 'clear'; B.pT = 2.4; band('스테이지 클리어', '축하합니다! 다음 스테이지로 이동합니다', 2.4); snd('win'); if (S.stage >= S.best){ S.best = S.stage + 1; S.qc.stage++; } } } }
  else { B.pT -= dt; if (B.pT <= 0){ if (B.phase === 'fail'){ B.ents = B.ents.filter(e => !e.side); B.proj = []; B.tower.hp = B.tower.max; B.ents.forEach((e, i) => Object.assign(e, mkUnit(e.u, i), {dps:e.dps})); startWave(); }
    else { S.stage++; S.wave = 1; S.units.forEach(u => u.an.k = 0); startStage(); save(); } } } }

// ───────── 그리기 ─────────
const cv = $('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
const SCU = .64;
function drawUnit(e){ const im = IMG['u_' + e.u.cls], A = ANIM[e.st] || ANIM.idle, fr = (FR[CLS[e.u.cls].img] || {})[e.st] || A[1]; let f = Math.floor(e.t*A[2]);
  f = e.st === 'idle' || e.st === 'walk' ? f % fr : Math.min(fr - 1, f); if (e.dead){ f = Math.min(2, Math.floor(e.t*6)); }
  const row = e.dead ? 5 : A[0], w = 128*SCU, h = 112*SCU, X = Math.round(e.x), Y = Math.round(e.y);
  g.globalAlpha = e.dead ? Math.max(0, 1 - e.t*.8) : 1; g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 11, 4, 0, 0, 7); g.fill();
  if (e.shield > 0){ g.strokeStyle = '#9ad0ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y - 16, 18, 22, 0, 0, 7); g.stroke(); }
  g.save(); g.translate(X, 0); if (e.flip) g.scale(-1, 1); g.drawImage(im, f*128, row*112, 128, 112, -w*.36, Y - h + 4, w, h);
  if (e.hitT > 0 && !e.dead){ g.globalAlpha = .5; g.drawImage(IMG[CLS[e.u.cls].img + '_w'], f*128, row*112, 128, 112, -w*.36, Y - h + 4, w, h); } g.restore(); g.globalAlpha = 1;
  if (!e.dead){ const r = e.hp/e.mhp; g.fillStyle = '#000a'; g.fillRect(X - 13, Y - 46, 26, 4); g.fillStyle = r > .5 ? '#5ab0ff' : r > .25 ? '#ffc84a' : '#ff5a4a'; g.fillRect(X - 12, Y - 45, 24*r, 2); } }
function drawMob(m){ const i = DC[m.k], sx = (i % 16)*32, sy = Math.floor(i/16)*32, sc = m.dead ? 1.25*(.6 + .4*m.fade) : 1.25, s = 32*sc, X = Math.round(m.x), Y = Math.round(m.y);
  const hop = m.st === 'walk' ? Math.abs(Math.sin(m.t*9))*3 : 0, lunge = m.atkT > 0 ? 5*Math.sin(m.atkT/.25*Math.PI) : 0, rise = Math.min(1, m.born/.35);
  g.globalAlpha = m.dead ? Math.max(0, m.fade) : rise; g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 13, 4.5, 0, 0, 7); g.fill();
  g.save(); g.translate(X + (m.flip ? lunge : -lunge), 0); if (m.flip) g.scale(-1, 1); const dy = Y - s + 4 - hop + (1 - rise)*12;
  g.drawImage(IMG.dc, sx, sy, 32, 32, -s/2, dy, s, s); if (m.hitT > 0){ g.globalAlpha = .6; g.drawImage(IMG.dc_w, sx, sy, 32, 32, -s/2, dy, s, s); } g.restore(); g.globalAlpha = 1;
  if (!m.dead && m.hp < m.mhp){ g.fillStyle = '#000a'; g.fillRect(X - 12, Y - s - 3, 24, 3); g.fillStyle = '#ffd24a'; g.fillRect(X - 12, Y - s - 3, 24*m.hp/m.mhp, 3); }
  if (m.stun > 0){ g.fillStyle = '#ffe9a0'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('★', X, Y - s - 6); } }
function render(){ g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false;
  for (let y = -40; y < FH; y += 1104) for (let x = 0; x < W; x += 552) g.drawImage(IMG.ground2, x, y, 552, 1104);
  g.fillStyle = '#0003'; g.fillRect(0, 0, W, FH); // 살짝 어둡게
  const vg = g.createRadialGradient(270, FH*.5, 160, 270, FH*.5, FH*.75); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#000b'); g.fillStyle = vg; g.fillRect(0, 0, W, FH);
  if (!B) return;
  for (const p of B.portals) if (p.a > .02){ const k = 1 + .07*Math.sin(B.t*6 + p.x); g.globalAlpha = p.a*.9; g.fillStyle = '#1c0828'; g.beginPath(); g.ellipse(p.x, p.y, 28*k, 10*k, 0, 0, 7); g.fill(); g.strokeStyle = '#d060ff'; g.lineWidth = 3; g.stroke(); g.globalAlpha = p.a*.55; g.strokeStyle = '#ffc8ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(p.x, p.y, 17*k, 6*k, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  // 상자
  for (const c of B.chests){ const i = DC.chest, b = Math.sin(c.t*3)*1.5; g.drawImage(IMG.dc, (i % 16)*32, Math.floor(i/16)*32, 32, 32, c.x - 14, c.y - 26 + b, 28, 28); }
  // 봉인석
  drawTower();
  const E = B.ents.slice().sort((a, b) => (b.dead - a.dead) || a.y - b.y); for (const e of E) e.side ? drawMob(e) : drawUnit(e);
  // 투사체
  for (const p of B.proj){ if (p.kind === 'arrow'){ g.strokeStyle = '#f4e6c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x - Math.cos(p.a)*9, p.y - Math.sin(p.a)*9); g.lineTo(p.x, p.y); g.stroke(); }
    else { const c = p.kind === 'holy' ? '#fff3a0' : p.kind === 'big' ? '#ff9a6a' : '#c890ff', r = p.kind === 'big' ? 7 : 4; g.globalCompositeOperation = 'lighter'; g.fillStyle = c; g.globalAlpha = .35; g.beginPath(); g.arc(p.x, p.y, r*2, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; } }
  // 효과
  for (const f of fx){ if (f.k === 'spr' && IMG[f.img]){ const i = Math.min(f.n - 1, Math.floor(f.t/f.d*f.n)), w = f.cw*f.sc, h = f.ch*f.sc; g.globalCompositeOperation = 'lighter'; g.drawImage(IMG[f.img], i*f.cw, f.row*f.ch, f.cw, f.ch, f.x - w/2, f.y - h/2, w, h); g.globalCompositeOperation = 'source-over'; }
    if (f.k === 'ring'){ const k = f.t/.45; g.globalAlpha = 1 - k; g.strokeStyle = f.c; g.lineWidth = 2; g.beginPath(); g.ellipse(f.x, f.y - 4, f.r*(.4 + .6*k), f.r*(.4 + .6*k)*.45, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (f.k === 'hit'){ const k = f.t/.25; g.globalAlpha = 1 - k; g.fillStyle = f.c; for (let i = 0; i < 5; i++){ const a = i*1.26 + f.x; g.fillRect(f.x + Math.cos(a)*k*12 - 1, f.y + Math.sin(a)*k*10 - 1, 3, 3); } g.globalAlpha = 1; }
    if (f.k === 'coin'){ g.globalAlpha = 1 - f.t/.55; g.fillStyle = '#ffd24a'; g.fillRect(f.x - 2, f.y - 2, 4, 4); g.fillStyle = '#a8701a'; g.fillRect(f.x - 2, f.y + 1, 4, 1); g.globalAlpha = 1; } }
  for (const f of fx) if (f.k === 'num'){ const k = f.t/.8; g.globalAlpha = k < .7 ? 1 : (1 - k)/.3; txt(f.s, f.x, f.y - k*22, (f.big ? 'bold italic 17px' : 'bold 13px') + ' sans-serif', f.c); g.globalAlpha = 1; } }
function drawTower(){ const X = TW.x, Y = TW.y, hit = B.tower.hitT > 0, pu = .5 + .5*Math.sin(B.t*2.4);
  g.fillStyle = '#000a'; g.beginPath(); g.ellipse(X, Y + 6, 50, 15, 0, 0, 7); g.fill();
  // 받침: 계단 두 층
  const P = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X + p[0], Y + p[1]) : g.moveTo(X + p[0], Y + p[1])); g.closePath(); g.fill(); };
  P('#3a3640', [[-44, 0], [44, 0], [36, -12], [-36, -12]]); P('#57525e', [[-36, -12], [36, -12], [36, -16], [-36, -16]]);
  P('#2c2932', [[-30, -16], [30, -16], [26, -40], [-26, -40]]); P('#4a4652', [[-26, -40], [26, -40], [26, -44], [-26, -44]]);
  for (const sx of [-22, 22]){ P('#6a2a34', [[sx - 4, -44], [sx + 4, -44], [sx + 2, -56], [sx - 2, -56]]); P('#ff6a6a', [[sx - 1, -56], [sx + 1, -56], [sx, -62]]); }
  // 빛
  g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(X, Y - 78, 4, X, Y - 78, 60); gl.addColorStop(0, 'rgba(255,60,80,' + (.35 + .2*pu) + ')'); gl.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = gl; g.fillRect(X - 60, Y - 140, 120, 120); g.globalCompositeOperation = 'source-over';
  // 수정
  const fy = -50 - 4*pu; P(hit ? '#fff' : '#7a0f22', [[0, fy - 68], [16, fy - 34], [10, fy], [-10, fy], [-16, fy - 34]]);
  P(hit ? '#fff' : '#c8203a', [[0, fy - 68], [16, fy - 34], [0, fy - 20], [-6, fy - 36]]); P(hit ? '#fff' : '#ff5a6a', [[0, fy - 68], [-6, fy - 36], [-16, fy - 34]]); P('#ffc8d0', [[-2, fy - 58], [2, fy - 58], [-4, fy - 40]]);
  const r = Math.max(0, B.tower.hp/B.tower.max), ty = Y - 132; g.fillStyle = '#000a'; g.fillRect(X - 40, ty, 80, 5); g.fillStyle = '#4fa8ff'; g.fillRect(X - 39, ty + 1, 78*r, 3);
  txt(fmt(Math.max(0, B.tower.hp)) + '/' + fmt(B.tower.max), X, ty - 4, 'bold italic 12px sans-serif', '#7fc8ff'); }
function txt(s, x, y, font, c){ g.font = font; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }

// ───────── 화면 위 정보 ─────────
function hud(){ $('cCry').textContent = fmtc(S.crystal); $('cOrb').textContent = fmt(S.orb); $('cGold').textContent = fmt(S.gold);
  if (!B) return; $('sName').textContent = B.area.n + ' ' + S.stage + '-' + S.wave; $('sWave').textContent = S.wave + '/' + WAVES; $('sMob').textContent = Math.max(0, B.waveN - B.killed) + '/' + B.waveN;
  $('ethV').textContent = Math.floor(S.eth) + ' / ' + S.ethMax; $('ethBar').style.width = S.eth/S.ethMax*100 + '%';
  const P = party(); $('pCnt').textContent = P.length + '/' + PARTY_MAX;
  const pl = $('plist'), key = P.map(u => u.id + u.cls).join(); if (pl.dataset.k !== key){ pl.dataset.k = key; pl.innerHTML = P.map(u => '<div class="pr" data-u="' + u.id + '"><div class="pp"><img src="' + PORT[u.cls] + '" alt=""><div class="sk"></div><small></small></div><div class="hp"><span></span><u><i></i></u></div></div>').join(''); }
  for (const r of pl.children){ const u = S.units.find(x => x.id === +r.dataset.u), e = B.ents.find(x => x.u === u); if (!u || !e) continue; r.classList.toggle('dead', e.dead); const img = r.querySelector('img'), sk = r.querySelector('.sk');
    img.style.opacity = e.dead ? .25 : 1; sk.innerHTML = e.dead ? ic(15) : ''; r.querySelector('small').textContent = e.dead ? Math.ceil(e.rt) + '초' : 'Lv' + u.lv; r.querySelector('.hp span').textContent = '♥ ' + fmt(e.hp) + '/' + fmt(e.mhp); r.querySelector('.hp i').style.width = e.hp/e.mhp*100 + '%'; }
  const ch = $('bChest'); ch.style.display = B.chests.length ? 'flex' : 'none'; $('chN').textContent = B.chests.length; $('bSpd').textContent = 'x' + S.speed; $('bPause').classList.toggle('on', paused);
  const qn = qReady(); badge('bdQuest', qn); badge('bdShop', Date.now() >= S.boxT ? 1 : 0); badge('bdItem', S.inv.filter(i => i.nw).length); }
const badge = (id, n) => { const b = $(id); b.style.display = n ? 'block' : 'none'; b.textContent = n; };
function toast(s){ const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 1600); }

// ───────── 패널 ─────────
let PN = null, DU = 0, DT = 'inv', SEL = new Set(), selMode = false, CC = {i:0, g:0};
function openP(p){ PN = p; $('panel').style.display = 'flex'; document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('sel', b.dataset.p === p)); draw(); }
function closeP(){ if (PN === 'det'){ PN = 'unit'; return draw(); } PN = null; $('panel').style.display = 'none'; document.querySelectorAll('#nav button').forEach(b => b.classList.remove('sel')); selMode = false; SEL.clear(); }
$('pclose').onclick = () => { snd('click'); closeP(); };
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { snd('click'); if (PN === b.dataset.p) closeP(); else openP(b.dataset.p); });
function draw(){ const b = $('pbody'), sc = b.scrollTop; let h = '';
  if (PN === 'unit') h = pUnit(); if (PN === 'det') h = pDet(); if (PN === 'item') h = pItem(); if (PN === 'quest') h = pQuest(); if (PN === 'shop') h = pShop();
  b.innerHTML = h; b.scrollTop = sc; live(); }
function lvCost(u, n){ let c = NEED(u.lv) - u.exp, lv = u.lv; for (let i = 1; i < n; i++){ lv++; c += NEED(lv); } return Math.ceil(c); }
const mulN = () => S.mul;
function pUnit(){ let h = '<div class="mulbar">' + [100, 10, 1].map(m => '<button class="' + (S.mul === m ? 'sel' : '') + '" onclick="setMul(' + m + ')">+' + m + '</button>').join('') + '</div>';
  S.units.forEach((u, i) => { const s = stats(u), c = lvCost(u, mulN());
    h += '<div class="urow"><div class="por"><img src="' + PORT[u.cls] + '" alt=""><b class="lv">Lv.' + u.lv + '</b><span class="nm">' + u.name + '</span></div><div class="mid"><div class="bt3">' +
      '<button class="bOn' + (u.on ? ' on' : '') + '" onclick="tog(' + u.id + ')">' + (u.on ? 'On' : 'Off') + '</button><button class="bDet" onclick="det(' + u.id + ')">자세히</button>' +
      '<button class="bLv" data-lv="' + u.id + '" onclick="lvUp(' + u.id + ')"' + (S.gold < c ? ' disabled' : '') + '><b>' + ico14() + '-' + fmt(c) + '</b><small>레벨업' + (S.mul > 1 ? ' +' + S.mul : '') + '</small></button></div>' +
      '<div class="sub"><span>공격 ' + fmt(s.at) + '</span><span class="bar"><i style="width:100%"></i><span>♥ ' + fmt(s.hp) + '</span></span><span class="bar xp"><i style="width:' + u.exp/NEED(u.lv)*100 + '%"></i><span>Exp. ' + fmt(u.exp) + '/' + fmt(NEED(u.lv)) + '</span></span></div></div>' +
      '<div class="ord"><button onclick="ord(' + i + ',-1)" aria-label="위로">▲</button><button onclick="ord(' + i + ',1)" aria-label="아래로">▼</button></div></div>'; });
  return h + '<button class="addu" onclick="hireOpen()">' + dcs('deck0', 32) + '새로운 유닛 추가</button>'; }
const ico14 = () => '<i class="ic" style="--i:14;width:18px;height:18px;background-size:324px 18px;background-position:-252px 0;margin-right:3px"></i>';
window.setMul = m => { S.mul = m; draw(); };
window.tog = id => { const u = S.units.find(x => x.id === id); if (!u.on && party().length >= PARTY_MAX) return toast('출전은 ' + PARTY_MAX + '명까지입니다'); u.on = !u.on; snd('click'); syncParty(); save(); draw(); };
window.ord = (i, d) => { const j = i + d; if (j < 0 || j >= S.units.length) return; [S.units[i], S.units[j]] = [S.units[j], S.units[i]]; save(); draw(); };
window.lvUp = id => { const u = S.units.find(x => x.id === id), c = lvCost(u, S.mul); if (S.gold < c) return; S.gold -= c; u.lv += S.mul; u.exp = 0; snd('up'); const e = B && B.ents.find(x => x.u === u); if (e){ refreshEnt(e); fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#9fe08a', r:22}); } save(); draw(); };
window.det = id => { DU = id; PN = 'det'; snd('click'); draw(); };
function pDet(){ const u = S.units.find(x => x.id === DU); if (!u){ PN = 'unit'; return pUnit(); } const s = stats(u), c = CLS[u.cls], gr = GRADE[u.grade], e = B && B.ents.find(x => x.u === u);
  let h = '<div class="dhead"><button class="ar" style="left:4px" onclick="detMove(-1)" aria-label="이전 유닛">‹</button><img class="pimg" src="' + PORT[u.cls] + '" alt=""><span class="gl">GRADE</span><b class="grade" style="color:' + gr.c + '">' + gr.n + '</b>' +
    '<img class="ped" src="' + MODEL[u.cls] + '" style="image-rendering:pixelated" alt=""><span class="cl">Class Lv. ' + u.clv + '</span><span class="cn">' + c.n + '</span><button class="ar" style="right:46px" onclick="detMove(1)" aria-label="다음 유닛">›</button><button class="x" onclick="closeP()" aria-label="닫기">✕</button>' +
    (u.reinc ? '<span style="position:absolute;left:8px;top:6px;color:#ffd24a;font-size:14px">★ ' + u.reinc + '</span>' : '') + '</div>';
  h += '<div class="dline"><b class="num">Lv. ' + u.lv + '</b><b>' + u.name + '</b><span style="color:#6ab8ff;font-size:12px">Exp.</span><span class="bar xp" style="height:16px"><i style="width:' + u.exp/NEED(u.lv)*100 + '%"></i><span style="line-height:16px">' + fmt(u.exp) + '/' + fmt(NEED(u.lv)) + '</span></span></div>';
  h += '<div class="stg"><div><em>공격</em>' + fmt(s.at) + '</div><div><em>체력</em>' + fmt(e ? e.hp : s.hp) + '/' + fmt(s.hp) + '</div><div><em>방어</em>' + s.df + '</div><div><em>이동</em>' + s.sp + '</div>' +
    '<div><em>치명</em>' + s.cr + '%</div><div><em>공속</em>' + s.as.toFixed(2) + '</div><div><em>클래스</em>' + u.cexp + '/' + CNEED(u.clv) + '</div><div><em>환생</em>' + u.reinc + '</div></div>';
  h += '<div class="eqs">' + SLOT.map((sl, i) => { const it = u.eq[i] && itemById(u.eq[i]); return '<div class="slot" style="border-color:' + (it ? IG[it.g].c : '#3a3c44') + '" onclick="unEq(' + u.id + ',' + i + ')">' + (it ? dcs(it.ic, 48) : sl.n) + '</div>'; }).join('') + '</div>';
  h += '<div class="tabs">' + [['inv', '인벤토리'], ['sk', '스킬'], ['cls', '클래스 변경'], ['an', '전투분석']].map(t => '<button class="' + (DT === t[0] ? 'sel' : '') + '" onclick="dtab(\'' + t[0] + '\')">' + t[1] + '</button>').join('') + '</div>';
  if (DT === 'inv'){ const L = sortedInv(); h += '<div class="grid">' + L.map(it => { const o = ownerOf(it.id); return '<div class="it' + (usable(u, it) ? '' : ' no') + '" style="border-color:' + IG[it.g].c + '" onclick="itemPop(' + it.id + ',' + u.id + ')">' + dcs(it.ic, 40) + (o ? '<span class="lk">' + (o === u ? '착용' : o.name) + '</span>' : '') + (it.nw ? '<span class="nw">N</span>' : '') + '</div>'; }).join('') + '</div>';
    h += '<div class="ibar"><span class="t">' + dcs('chest', 22) + S.inv.length + '/' + INV_MAX + '</span><button class="btn" onclick="bestEq(' + u.id + ')">최강장착</button><button class="btn" onclick="sortInv()">정렬</button></div>'; }
  if (DT === 'sk'){ const ids = Array.from(new Set(c.sk.concat(Object.keys(u.sk)))), on = Object.keys(u.sk).filter(k => u.skOn[k]).length;
    h += ids.map(id => { const k = SK[id], got = u.sk[id], own = c.sk.includes(id), ok = own && u.clv >= k.req;
      return '<div class="skr' + (got ? ' got' : '') + '" onclick="skPop(\'' + id + '\',' + u.id + ')"><div class="hex"><b>' + k.req + '</b></div><img src="' + PORT[Object.keys(CLS).find(x => CLS[x].sk.includes(id))] + '" alt=""><div class="sn">' + (got === 'c' ? '★ ' : '') + k.n + (got ? '<small class="e">에테르 ' + k.eth + ' · 재사용 ' + k.cd + '초' + (got === 'c' ? ' · 각인됨' : '') + '</small>' : '<small>' + (own ? '클래스 레벨 ' + k.req + ' 필요' : '다른 클래스 스킬') + '</small>') + '</div>' +
        (got ? '<button class="bOn' + (u.skOn[id] ? ' on' : '') + '" style="height:42px" onclick="event.stopPropagation();skTog(\'' + id + '\',' + u.id + ')">' + (u.skOn[id] ? 'On' : 'Off') + '</button>' : '<button class="btn" ' + (ok ? '' : 'disabled') + ' onclick="event.stopPropagation();skPop(\'' + id + '\',' + u.id + ')">스킬 배우기</button>') + '</div>'; }).join('');
    h += '<div class="skr got"><div class="hex"><b>0</b></div><img src="' + PORT[u.cls] + '" alt=""><div class="sn">★ 기본공격<small class="e">에테르 0 · 재사용 ' + s.as.toFixed(2) + '초</small></div><button class="bOn on" style="height:42px">On</button></div>';
    h += '<div class="skfoot">켜 둔 스킬 <b>' + on + '/' + SK_SLOT + '</b><span style="flex:1"></span><span class="gray" style="font-size:12px;color:#888">스킬은 에테르를 써서 저절로 나갑니다</span></div>'; }
  if (DT === 'cls'){ h += carou(u.cls) + cardRow() + '<div class="row" style="display:flex;gap:6px;margin-top:6px"><button class="btn" style="flex:1;height:54px" onclick="cardUp()">카드 업그레이드</button><button class="btn red" style="flex:1;height:54px;flex-direction:column;gap:0" onclick="chCls(' + u.id + ')"><b style="font-size:18px">' + cico('orb') + ' -' + fmtc(HIRE[CLS[CLS_ORDER[CC.i]].star]) + '</b><small>클래스 변경</small></button></div><div class="note">클래스를 바꾸면 클래스 레벨은 1로 돌아가지만 배운 스킬은 그대로 남습니다. 고른 등급의 카드 1장을 씁니다.</div>'; }
  if (DT === 'an'){ const a = u.an; h += [['이번 스테이지에서 처치', fmtc(a.k)], ['누적 처치', fmtc(a.K)], ['지금 초당 피해', fmt(a.cur || 0)], ['최고 초당 피해', fmt(a.best)], ['누적 피해', fmt(a.dmg)], ['누적 회복량', fmt(a.heal)], ['에테르 수집량', fmt(a.eth)]].map(r => '<div class="anr">' + r[0] + '<b>' + r[1] + '</b></div>').join('') + '<div class="note">탱커·딜러·치유 역할을 정할 때 참고하세요.</div>'; }
  const lc = lvCost(u, S.mul);
  h += '<div class="dbot"><button onclick="reincAsk(' + u.id + ')"' + (u.lv >= REINC_LV ? '' : ' disabled') + '>' + cico('crystal') + '<span><b style="color:#7fd0ff">+' + reincCry(u) + '</b><small>환생' + (u.lv >= REINC_LV ? '' : ' (Lv.' + REINC_LV + '부터)') + '</small></span></button><button onclick="fireAsk(' + u.id + ')">' + cico('orb') + '<span><b style="color:#ff9a4a">+' + fmtc(fireOrb(u)) + '</b><small>해고</small></span></button><button data-lv="' + u.id + '" onclick="lvUp(' + u.id + ')"' + (S.gold < lc ? ' disabled' : '') + '>' + cico('gold') + '<span><b style="color:#ffb03a">-' + fmt(lc) + '</b><small>레벨업</small></span></button></div>';
  return h; }
window.dtab = t => { DT = t; if (t === 'cls'){ const u = S.units.find(x => x.id === DU); CC.i = CLS_ORDER.indexOf(u.cls); CC.g = Math.max(0, S.cards[u.cls].findIndex(n => n > 0)); } snd('click'); draw(); };
window.detMove = d => { const i = S.units.findIndex(x => x.id === DU); DU = S.units[(i + d + S.units.length) % S.units.length].id; draw(); };
// 클래스 고르기 (고용·클래스 변경 공통)
function carou(){ const k = CLS_ORDER[CC.i], c = CLS[k], n = CLS_ORDER.length, side = [-2, -1, 0, 1, 2].map(d => CLS_ORDER[(CC.i + d + n*2) % n]);
  let h = '<div class="carou"><button class="ar" style="left:2px" onclick="ccMove(-1)" aria-label="이전 직업">‹</button>' + side.map((x, j) => '<div class="c' + (j === 2 ? ' sel' : '') + '"><img src="' + MODEL[x] + '" alt=""><span>' + '★'.repeat(CLS[x].star) + '</span></div>').join('') + '<button class="ar" style="right:2px" onclick="ccMove(1)" aria-label="다음 직업">›</button><span class="cn">Class Lv. 1 ' + c.n + '</span></div>';
  const gm = GRADE[CC.g].m; h += '<div class="stg" style="margin-top:6px"><div><em>공격</em>' + c.at + ' <span class="g">+' + (c.g.at*gm).toFixed(2) + '</span></div><div><em>체력</em>' + c.hp + ' <span class="g">+' + (c.g.hp*gm).toFixed(1) + '</span></div><div><em>방어</em>' + c.df + '</div><div><em>이동</em>' + c.sp + '</div><div><em>치명</em>' + c.cr + '%</div><div><em>사거리</em>' + c.rg + '</div><div><em>공속</em>' + c.as + '</div><div><em>무기</em>' + ({m:'근접', r:'활', s:'지팡이'})[c.wt] + '</div></div>'; return h; }
function cardRow(){ const k = CLS_ORDER[CC.i]; return '<div class="cards">' + GRADE.map((gr, i) => '<button class="' + (CC.g === i ? 'sel' : '') + '" onclick="ccG(' + i + ')"><span class="cg" style="color:' + gr.c + '">' + gr.n + '</span><b>' + S.cards[k][i] + '</b></button>').join('') + '</div>'; }
window.ccMove = d => { CC.i = (CC.i + d + CLS_ORDER.length) % CLS_ORDER.length; const k = CLS_ORDER[CC.i], f = S.cards[k].findIndex(n => n > 0); CC.g = f < 0 ? 0 : f; snd('click'); PN === 'det' ? draw() : hireOpen(); };
window.ccG = i => { CC.g = i; PN === 'det' ? draw() : hireOpen(); };
window.cardUp = () => { const k = CLS_ORDER[CC.i], c = S.cards[k]; if (CC.g >= 5 || c[CC.g] < 3) return toast('같은 등급 카드 3장으로 한 등급 위 카드 1장을 만듭니다'); c[CC.g] -= 3; c[CC.g + 1]++; snd('up'); toast(CLS[k].n + ' ' + GRADE[CC.g + 1].n + ' 카드 1장을 만들었습니다'); save(); PN === 'det' ? draw() : hireOpen(); };
window.chCls = id => { const u = S.units.find(x => x.id === id), k = CLS_ORDER[CC.i], cost = HIRE[CLS[k].star]; if (S.cards[k][CC.g] < 1) return toast(CLS[k].n + ' ' + GRADE[CC.g].n + ' 카드가 없습니다'); if (S.orb < cost) return toast('오브가 부족합니다');
  pop('<h3>클래스 변경</h3><p style="text-align:center">' + u.name + '의 클래스를 <b>' + CLS[u.cls].n + '</b>에서 <b style="color:' + GRADE[CC.g].c + '">' + CLS[k].n + ' (' + GRADE[CC.g].n + ')</b>로 바꿀까요?<br><span class="gray">고른 등급의 카드 1장을 씁니다. 배운 스킬은 남습니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="chClsGo(' + id + ')"><b>' + cico('orb') + '-' + fmtc(cost) + '</b></button></div>'); };
window.chClsGo = id => { const u = S.units.find(x => x.id === id), k = CLS_ORDER[CC.i], cost = HIRE[CLS[k].star]; S.orb -= cost; S.cards[k][CC.g]--; u.cls = k; u.grade = CC.g; u.clv = 1; u.cexp = 0; u.eq = u.eq.map((id, i) => i === 0 && id && itemById(id) && itemById(id).wt !== CLS[k].wt ? 0 : id); snd('win'); shut(); syncParty(); const e = B && B.ents.find(x => x.u === u); if (e) refreshEnt(e); save(); toast(u.name + ' → ' + CLS[k].n); DT = 'sk'; draw(); };
// 고용
window.hireOpen = () => { const k = CLS_ORDER[CC.i], cost = HIRE[CLS[k].star];
  pop('<h3>새로운 유닛 추가</h3>' + carou() + cardRow() + '<div class="row"><button class="btn" onclick="cardUp()">카드 업그레이드</button><button class="btn red" onclick="hire()"><b>' + cico('orb') + '-' + fmtc(cost) + '</b><small style="display:block;font-size:11px;font-style:normal">고용하기</small></button></div><p class="gray" style="margin-top:8px">유닛 카드는 상점의 전리품 상자에서 나옵니다. 카드 1장과 오브로 그 직업 유닛을 고용합니다.</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.hire = () => { const k = CLS_ORDER[CC.i], cost = HIRE[CLS[k].star]; if (S.cards[k][CC.g] < 1) return toast(CLS[k].n + ' ' + GRADE[CC.g].n + ' 카드가 없습니다'); if (S.orb < cost) return toast('오브가 부족합니다');
  S.orb -= cost; S.cards[k][CC.g]--; const u = newUnit(k, CC.g); u.on = party().length < PARTY_MAX; S.units.push(u); syncParty(); snd('win'); save(); shut(); toast(CLS[k].n + ' ' + u.name + ' 합류' + (u.on ? ' · 바로 출전' : '')); if (PN) draw(); };
// 스킬
window.skPop = (id, uid) => { const u = S.units.find(x => x.id === uid), k = SK[id], got = u.sk[id], own = CLS[u.cls].sk.includes(id), ok = own && u.clv >= k.req;
  pop('<h3>' + k.n + '</h3><p>' + k.d + '<br><span class="gray">에테르 ' + k.eth + ' · 재사용 ' + k.cd + '초 · 클래스 레벨 ' + k.req + ' 필요</span></p><p class="gray" style="margin-top:30px">오브로 배우면 바로 쓸 수 있지만 환생하면 사라집니다.<br>크리스탈로 배우면 유닛에 각인되어 환생해도, 클래스를 바꿔도 계속 씁니다.</p>' +
    (got === 'c' ? '<p style="text-align:center;color:#ffd24a">각인된 스킬입니다</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>' :
    '<div class="row"><button class="btn blue" onclick="learn(\'' + id + '\',' + uid + ',\'c\')"' + ((ok || got) && S.crystal >= skCry(id) ? '' : ' disabled') + '><b>' + cico('crystal') + '<span style="color:#7fd0ff">-' + skCry(id) + '</span></b><small style="display:block;font-size:12px;font-style:normal">유닛에 각인</small></button>' +
    (got ? '<button class="btn" disabled>배운 스킬</button>' : '<button class="btn red" onclick="learn(\'' + id + '\',' + uid + ',\'o\')"' + (ok && S.orb >= skOrb(id) ? '' : ' disabled') + '><b>' + cico('orb') + '<span style="color:#ff9a4a">-' + skOrb(id) + '</span></b><small style="display:block;font-size:12px;font-style:normal">스킬 배우기</small></button>') + '</div>' +
    (!ok && !got ? '<p class="gray" style="text-align:center;margin-top:8px">' + (own ? '클래스 레벨 ' + k.req + '부터 배울 수 있습니다' : '이 클래스에서는 배울 수 없습니다') + '</p>' : '')) ); };
window.learn = (id, uid, how) => { const u = S.units.find(x => x.id === uid); if (how === 'c'){ if (S.crystal < skCry(id)) return; S.crystal -= skCry(id); } else { if (S.orb < skOrb(id)) return; S.orb -= skOrb(id); }
  u.sk[id] = how; if (u.skOn[id] === undefined) u.skOn[id] = Object.keys(u.sk).filter(k => u.skOn[k]).length < SK_SLOT; dqAdd('dlearn', 1); snd('up'); save(); shut(); toast(SK[id].n + (how === 'c' ? ' 각인' : ' 배움')); draw(); };
window.skTog = (id, uid) => { const u = S.units.find(x => x.id === uid); if (!u.skOn[id] && Object.keys(u.sk).filter(k => u.skOn[k]).length >= SK_SLOT) return toast('스킬은 ' + SK_SLOT + '개까지 켤 수 있습니다'); u.skOn[id] = !u.skOn[id]; snd('click'); save(); draw(); };
// 환생·해고
window.reincAsk = id => { const u = S.units.find(x => x.id === id); pop('<h3>환생</h3><p style="text-align:center">' + u.name + '이(가) 레벨 1로 돌아가고 크리스탈 <b style="color:#7fd0ff">' + reincCry(u) + '</b>개를 얻습니다.<br><span class="gray">환생할 때마다 기본 능력치 +10%. 오브로 배운 스킬은 사라지고 각인한 스킬은 남습니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn blue" onclick="reinc(' + id + ')">환생</button></div>'); };
window.reinc = id => { const u = S.units.find(x => x.id === id); S.crystal += reincCry(u); u.reinc++; u.lv = 1; u.exp = 0; for (const k in u.sk) if (u.sk[k] === 'o'){ delete u.sk[k]; delete u.skOn[k]; } snd('win'); shut(); const e = B && B.ents.find(x => x.u === u); if (e) refreshEnt(e); save(); draw(); };
window.fireAsk = id => { const u = S.units.find(x => x.id === id); if (S.units.length <= 1) return toast('마지막 유닛은 해고할 수 없습니다'); pop('<h3>해고</h3><p style="text-align:center">' + u.name + ' (' + CLS[u.cls].n + ' Lv.' + u.lv + ')을(를) 해고하고 오브 <b style="color:#ff9a4a">' + fmtc(fireOrb(u)) + '</b>를 받습니다.<br><span class="gray">한 번 해고한 유닛은 되돌릴 수 없습니다. 장비는 가방으로 돌아갑니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="fire(' + id + ')">해고</button></div>'); };
window.fire = id => { const u = S.units.find(x => x.id === id); S.orb += fireOrb(u); S.units = S.units.filter(x => x !== u); syncParty(); shut(); PN = 'unit'; save(); draw(); };
// 아이템
function sortedInv(){ return S.inv.slice().sort((a, b) => (!!ownerOf(b.id) - !!ownerOf(a.id)) || b.g - a.g || b.lv - a.lv || a.slot - b.slot); }
window.sortInv = () => { S.inv = sortedInv(); snd('click'); draw(); };
const iScore = it => { const s = it.st; return (s.at || 0)*12 + (s.hp || 0) + (s.df || 0)*15 + (s.cr || 0)*10 + (s.sp || 0)*4; };
const iSell = it => Math.round((3 + it.lv*1.5)*IG[it.g].m);
function mkItem(lv, g){ const slot = Math.floor(Math.random()*6), sk = SLOT[slot].k, tier = clamp(Math.floor((lv - 1)/2) + (g >= 3 ? 1 : 0), 0, 5), wt = slot === 0 ? pick(['m', 'm', 's', 'r']) : null, key = slot === 0 ? 'w_' + wt : sk, st = {}, b = ISTAT[sk], m = IG[g].m*(1 + .45*(lv - 1));
  for (const k in b) st[k] = k === 'cr' || k === 'sp' || k === 'df' ? Math.max(1, Math.round(b[k]*(1 + .25*(lv - 1))*Math.sqrt(IG[g].m))) : Math.round(b[k]*m*rnd(.9, 1.1));
  return {id:S.iid++, slot, wt, g, lv, ic:key + tier, n:INAME[key][tier], st, nw:true}; }
const stTxt = st => Object.keys(st).map(k => ({at:'공격', hp:'체력', df:'방어', cr:'치명', sp:'이동'})[k] + ' +' + st[k] + (k === 'cr' ? '%' : '')).join(' · ');
window.itemPop = (id, uid) => { const it = itemById(id); if (!it) return; it.nw = false; const u = uid && S.units.find(x => x.id === uid), o = ownerOf(id), cur = u && u.eq[it.slot] && itemById(u.eq[it.slot]);
  pop('<h3 style="color:' + IG[it.g].c + '">' + it.n + '</h3><div style="display:flex;justify-content:center">' + dcs(it.ic, 96) + '</div><p style="text-align:center">' + IG[it.g].n + ' · ' + SLOT[it.slot].n + ' · Lv.' + it.lv + (it.slot === 0 ? ' · ' + ({m:'근접 유닛', r:'궁수', s:'마법·치유 유닛'})[it.wt] + ' 전용' : ' · 모든 유닛') + '<br><b>' + stTxt(it.st) + '</b>' + (cur && cur !== it ? '<br><span class="gray">지금 착용: ' + cur.n + ' (' + stTxt(cur.st) + ')</span>' : '') + (o ? '<br><span class="gray">' + o.name + ' 착용 중</span>' : '') + '</p>' +
    '<div class="row">' + (u && usable(u, it) && o !== u ? '<button class="btn blue" onclick="equip(' + uid + ',' + id + ')">장착</button>' : '') + (u && o === u ? '<button class="btn" onclick="unEq(' + uid + ',' + it.slot + ');shut()">해제</button>' : '') + (!o ? '<button class="btn red" onclick="sellOne(' + id + ')"><b>' + cico('orb') + '+' + iSell(it) + '</b></button>' : '') + '<button class="btn" onclick="shut()">닫기</button></div>'); };
window.equip = (uid, id) => { const u = S.units.find(x => x.id === uid), it = itemById(id), o = ownerOf(id); if (o) o.eq[it.slot] = 0; u.eq[it.slot] = id; snd('up'); shut(); for (const x of [u, o]) if (x){ const e = B && B.ents.find(z => z.u === x); if (e) refreshEnt(e); } save(); draw(); };
window.unEq = (uid, slot) => { const u = S.units.find(x => x.id === uid); if (!u.eq[slot]) return; u.eq[slot] = 0; const e = B && B.ents.find(z => z.u === u); if (e) refreshEnt(e); save(); draw(); };
window.bestEq = uid => { const u = S.units.find(x => x.id === uid); for (let s = 0; s < 6; s++){ const L = S.inv.filter(it => it.slot === s && usable(u, it) && (!ownerOf(it.id) || ownerOf(it.id) === u)); if (!L.length) continue; const b = L.reduce((a, c) => iScore(c) > iScore(a) ? c : a); u.eq[s] = b.id; } snd('up'); const e = B && B.ents.find(z => z.u === u); if (e) refreshEnt(e); save(); draw(); };
window.sellOne = id => { const it = itemById(id); if (!it || ownerOf(id)) return; S.orb += iSell(it); S.inv = S.inv.filter(x => x !== it); dqAdd('dsell', 1); snd('coin'); shut(); save(); draw(); };
function pItem(){ const L = sortedInv(), val = [...SEL].reduce((a, id) => { const it = itemById(id); return a + (it ? iSell(it) : 0); }, 0);
  let h = '<div class="ibar"><button class="btn' + (selMode ? ' blue' : '') + '" onclick="selTog()">선택</button><button class="btn" onclick="selAll()">전체</button><button class="btn" onclick="sortInv()">정렬</button><span class="t" style="justify-content:flex-end">' + cico('orb') + '<b style="color:#ff9a4a">' + val + '</b></span><button class="btn red" onclick="sellSel()"' + (SEL.size ? '' : ' disabled') + '>아이템 매각</button></div>';
  h += '<div class="grid" style="min-height:600px">' + L.map(it => { const o = ownerOf(it.id); return '<div class="it' + (SEL.has(it.id) ? ' sel' : '') + '" style="border-color:' + IG[it.g].c + '" onclick="itClick(' + it.id + ')">' + dcs(it.ic, 40) + (o ? '<span class="lk">' + o.name + '</span>' : '') + (it.nw ? '<span class="nw">N</span>' : '') + '</div>'; }).join('') + '</div>';
  return h + '<div class="note">' + S.inv.length + '/' + INV_MAX + ' · 선택을 누르고 여러 개를 골라 한꺼번에 팔 수 있습니다. 착용 중인 장비는 팔 수 없습니다.</div>'; }
window.selTog = () => { selMode = !selMode; SEL.clear(); draw(); };
window.selAll = () => { selMode = true; S.inv.forEach(it => { if (!ownerOf(it.id)) SEL.add(it.id); }); draw(); };
window.itClick = id => { if (selMode){ if (ownerOf(id)) return toast('착용 중인 장비입니다'); SEL.has(id) ? SEL.delete(id) : SEL.add(id); draw(); } else itemPop(id, 0); };
window.sellSel = () => { let v = 0, n = 0; for (const id of SEL){ const it = itemById(id); if (!it || ownerOf(id)) continue; v += iSell(it); n++; S.inv = S.inv.filter(x => x !== it); } S.orb += v; dqAdd('dsell', n); SEL.clear(); selMode = false; snd('coin'); toast('아이템 ' + n + '개 매각 · 오브 +' + v); save(); draw(); };
// 임무
const qGoal = q => q.goal(S.ql[q.id]), qOk = q => S.qc[q.id] >= qGoal(q);
function qReady(){ dqCheck(); return QUEST.filter(qOk).length + DAILY.filter(d => !S.dq.done[d.id] && (S.dq.p[d.id] || 0) >= d.goal).length; }
function pQuest(){ dqCheck(); let h = '<button class="btn qtop" onclick="claimAll()"' + (qReady() ? '' : ' disabled') + '>완료된 모든 퀘스트 보상 받기</button><div class="qsec">단계 임무 · 보상이 영구 강화로 쌓입니다</div>';
  h += QUEST.map(q => { const v = Math.min(S.qc[q.id], qGoal(q)), ok = qOk(q); return '<div class="qr"><div class="qi">' + ic(16) + '</div><div class="qt"><b>Lv ' + S.ql[q.id] + '. ' + q.n + '</b>' + q.d + '<br><em>' + fmtc(v) + ' / ' + fmtc(qGoal(q)) + '</em></div><button class="btn' + (ok ? ' red' : '') + '" onclick="claimQ(\'' + q.id + '\')"' + (ok ? '' : ' disabled') + '><b>' + q.rn + '</b>보상 받기</button></div>'; }).join('');
  h += '<div class="qsec">일일 임무 · 하루에 한 번, 자정에 새로 바뀝니다</div>' + DAILY.map(d => { const v = Math.min(S.dq.p[d.id] || 0, d.goal), dn = S.dq.done[d.id], ok = !dn && v >= d.goal; return '<div class="qr"' + (dn ? ' style="opacity:.45"' : '') + '><div class="qi">' + ic(2) + '</div><div class="qt"><b>' + d.n + '</b>' + d.d + '<br><em>' + fmtc(v) + ' / ' + fmtc(d.goal) + '</em></div><button class="btn' + (ok ? ' red' : '') + '" onclick="claimD(\'' + d.id + '\')"' + (ok ? '' : ' disabled') + '><b>' + cico('crystal') + '+' + d.rw.crystal + '</b>' + (dn ? '완료' : '보상 받기') + '</button></div>'; }).join('');
  return h; }
function giveRw(r){ if (r.eth) S.ethMax += r.eth; if (r.tower){ S.towerMax += r.tower; if (B){ B.tower.max += r.tower; B.tower.hp += r.tower; } } if (r.crystal) S.crystal += r.crystal; }
window.claimQ = id => { const q = QUEST.find(x => x.id === id); if (!qOk(q)) return; giveRw(q.rw(S.ql[id])); S.qc[id] -= qGoal(q); S.ql[id]++; snd('win'); save(); draw(); };
window.claimD = id => { const d = DAILY.find(x => x.id === id); if (S.dq.done[id] || (S.dq.p[id] || 0) < d.goal) return; S.dq.done[id] = 1; giveRw(d.rw); snd('win'); save(); draw(); };
window.claimAll = () => { let n = 0; for (const q of QUEST) while (qOk(q) && n < 50){ giveRw(q.rw(S.ql[q.id])); S.qc[q.id] -= qGoal(q); S.ql[q.id]++; n++; } for (const d of DAILY) if (!S.dq.done[d.id] && (S.dq.p[d.id] || 0) >= d.goal){ S.dq.done[d.id] = 1; giveRw(d.rw); n++; } if (n){ snd('win'); toast('보상 ' + n + '개를 받았습니다'); } save(); draw(); };
// 상점
function pShop(){ const left = Math.max(0, S.boxT - Date.now()), hh = Math.floor(left/3.6e6), mm = Math.floor(left % 3.6e6/6e4), ss = Math.floor(left % 6e4/1e3);
  let h = '<div class="shopbox">' + BOX.map((b, i) => '<div class="box">' + dcs(b.ic, 72) + '<b>' + b.n + '</b><p>' + b.d + '</p>' + (b.free ? '<button class="btn' + (left ? '' : ' red') + '" onclick="openBox(' + i + ')"' + (left ? ' disabled' : '') + '><b>' + (left ? hh + ':' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0') : '무료') + '</b>상자 열기</button>' : '<button class="btn" onclick="openBox(' + i + ')"' + (S.crystal >= b.cost ? '' : ' disabled') + '><b style="color:#7fd0ff">' + cico('crystal') + '-' + b.cost + '</b>상자 열기</button>') + '</div>').join('') + '</div>';
  h += '<div class="qsec">크리스탈 · 오브 · 골드 묶음</div><div class="pack"><div>' + ic(13, 1) + '크리스탈 +1,000<small>시험판 · 결제 없음</small></div><div>' + ic(13, 1) + '크리스탈 +12,500<small>시험판 · 결제 없음</small></div><div>' + ic(13, 1) + '크리스탈 +145,000<small>시험판 · 결제 없음</small></div></div><div class="pack"><div>' + ic(12, 1) + '오브 묶음<small>준비 중</small></div><div>' + ic(14, 1) + '골드 묶음<small>준비 중</small></div><div>' + ic(4, 1) + '2배속 티켓<small>준비 중</small></div></div>';
  h += '<div class="note">상자를 열면 카드 6장이 나옵니다. 유닛 카드가 나오면 유니트 → 새로운 유닛 추가에서 오브로 고용하거나, 유닛 자세히 → 클래스 변경에 씁니다.<br>시험용으로 <button class="btn" style="height:28px;font-size:12px" onclick="cheat()">크리스탈 +1000</button></div>'; return h; }
window.cheat = () => { S.crystal += 1000; save(); draw(); };
let OB = null;
window.openBox = i => { const b = BOX[i]; if (b.free){ if (Date.now() < S.boxT) return; S.boxT = Date.now() + b.free*1000; } else { if (S.crystal < b.cost) return; S.crystal -= b.cost; }
  S.qc.open++; const st = S.best, R = [];
  for (let k = 0; k < 6; k++){ const t = k === 0 ? 'card' : pick(['gold', 'orb', 'item', 'item', 'card', 'gold']);
    if (t === 'gold') R.push({t, v:Math.round(MGOLD(MLV(st, 5))*rnd(40, 90)*(i + 1))}); else if (t === 'orb') R.push({t, v:Math.round(rnd(20, 60)*(1 + st*.3)*(i + 1))});
    else if (t === 'item') R.push({t, it:mkItem(Math.max(1, st), roll(b.ig))});
    else { const star = roll(b.star) + 1, L = CLS_ORDER.filter(c => CLS[c].star === star); R.push({t, c:pick(L), g:roll(b.grade)}); } }
  OB = {R, n:0}; snd('click'); boxDraw(); };
function boxDraw(){ const {R, n} = OB; pop('<h3>' + (n < 6 ? '카드를 확인하세요' : '획득') + '</h3><div class="flip">' + R.map((r, i) => i >= n ? '<div class="fc back">RED SCARF<br>CARD</div>' : '<div class="fc">' + (r.t === 'gold' ? ic(14, 1) + '<b style="color:#ffd24a">골드 +' + fmt(r.v) + '</b>' : r.t === 'orb' ? ic(12, 1) + '<b style="color:#ff9a4a">오브 +' + fmtc(r.v) + '</b>' : r.t === 'item' ? dcs(r.it.ic, 64) + '<b style="color:' + IG[r.it.g].c + '">' + r.it.n + '</b><span class="gray">' + IG[r.it.g].n + ' ' + SLOT[r.it.slot].n + '</span>' : '<img src="' + MODEL[r.c] + '" alt=""><b style="color:' + GRADE[r.g].c + '">' + CLS[r.c].n + ' ' + GRADE[r.g].n + '</b><span style="color:#ffd24a;font-size:12px">' + '★'.repeat(CLS[r.c].star) + ' 유닛 카드</span>') + '</div>').join('') + '</div>' +
  '<div class="row">' + (n < 6 ? '<button class="btn red" onclick="boxNext()">카드 확인 (' + n + '/6)</button><button class="btn" onclick="boxAll()">모두 확인</button>' : '<button class="btn" onclick="shut();draw()">닫기</button>') + '</div>'); }
function boxGet(r){ if (r.t === 'gold') S.gold += r.v; if (r.t === 'orb') S.orb += r.v; if (r.t === 'item'){ if (S.inv.length < INV_MAX) S.inv.push(r.it); else S.orb += iSell(r.it); } if (r.t === 'card') S.cards[r.c][r.g]++; }
window.boxNext = () => { boxGet(OB.R[OB.n]); OB.n++; snd(OB.R[OB.n - 1].t === 'card' ? 'win' : 'coin'); if (OB.n >= 6) save(); boxDraw(); };
window.boxAll = () => { while (OB.n < 6){ boxGet(OB.R[OB.n]); OB.n++; } snd('win'); save(); boxDraw(); };
// 팝업
function pop(h){ const p = $('pop'); p.firstElementChild.innerHTML = h; p.style.display = 'flex'; }
window.shut = () => { $('pop').style.display = 'none'; };
$('pop').addEventListener('click', e => { if (e.target.id === 'pop' && !(OB && OB.n < 6 && $('pop').innerHTML.includes('boxNext'))) shut(); });
window.closeP = closeP;
// 오른쪽 버튼들
$('bPause').onclick = () => { paused = !paused; snd('click'); hud(); };
$('bSpd').onclick = () => { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 3 : 1; save(); hud(); };
$('bSet').onclick = () => pop('<h3>설정</h3><div class="row"><button class="btn" onclick="S.snd=!S.snd;save();shut()">소리 ' + (S.snd ? '끄기' : '켜기') + '</button></div><div class="row"><button class="btn red" onclick="if(confirmReset())0">처음부터 다시</button></div><p class="gray" style="margin-top:10px">그림: 유닛은 우리 기본 그림에 색만 바꾼 임시 그림, 몬스터·장비·봉인석은 Dungeon Crawl Stone Soup 타일(CC0).</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>');
window.confirmReset = () => { pop('<h3>처음부터 다시</h3><p style="text-align:center">저장된 진행이 모두 지워집니다.</p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="localStorage.removeItem(KEY);location.reload()">지우기</button></div>'); };
$('bLog').onclick = () => { const L = party().map(u => [u, u.an.cur || 0]).sort((a, b) => b[1] - a[1]); pop('<h3>전투 기록</h3>' + L.map(([u, v]) => '<div class="anr"><span>' + u.name + ' <span class="gray">' + CLS[u.cls].n + ' Lv.' + u.lv + '</span></span><b>초당 ' + fmt(v) + '</b></div>').join('') + '<p class="gray">스테이지 ' + S.stage + ' · 최고 ' + Math.max(1, S.best - 1) + ' 클리어 · 누적 처치 ' + fmtc(S.kills) + '</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
$('bArena').onclick = () => toast('아레나는 준비 중입니다');
$('bExit').onclick = () => { const mx = S.best; let h = '<h3>스테이지 선택</h3><p class="gray" style="text-align:center">깬 스테이지로 돌아가 사냥할 수 있습니다</p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">'; for (let s = 1; s <= mx; s++) h += '<button class="btn' + (s === S.stage ? ' blue' : '') + '" onclick="goStage(' + s + ')">' + AREA[(s - 1) % AREA.length].n.split(' ')[1] + ' ' + s + '</button>'; pop(h + '</div><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.goStage = s => { S.stage = s; S.wave = 1; shut(); B.chests = B.chests || []; startStage(); save(); };
$('bChest').onclick = () => { if (!B || !B.chests.length) return; let n = 0, o = 0; for (const c of B.chests){ const it = mkItem(S.stage, roll([62, 28, 8, 2, 0])); if (S.inv.length < INV_MAX){ S.inv.push(it); n++; } else o += iSell(it); S.qc.chest++; } S.orb += o; B.chests = []; snd('coin'); toast('아이템 ' + n + '개 획득' + (o ? ' · 가방이 가득 차 오브 +' + o : '')); save(); };

// ───────── 반복 ─────────
let last = 0, acc = 0, hudT = 0, saveT = 0, liveT = 0;
function live(){ document.querySelectorAll('[data-lv]').forEach(b => { const u = S.units.find(x => x.id === +b.dataset.lv); if (u) b.disabled = S.gold < lvCost(u, S.mul); }); }
function frame(ts){ requestAnimationFrame(frame); const dt = Math.min(.05, (ts - last)/1000 || 0); last = ts;
  if (!paused) for (let i = 0; i < S.speed; i++) step(dt);
  render(); hudT -= dt; if (hudT <= 0){ hudT = .1; hud(); } liveT -= dt; if (liveT <= 0){ liveT = .5; if (PN) live(); if (PN === 'shop' || (PN === 'det' && DT === 'an')) draw(); } saveT -= dt; if (saveT <= 0){ saveT = 5; save(); } }
function fit(){ // 가로를 꽉 채우고, 세로는 화면 비율만큼 늘린다(최소 860, 최대 1170)
  let s = innerWidth/540, H = innerHeight/s; if (H < 860){ s = innerHeight/860; H = 860; } H = Math.min(1170, Math.floor(H)); const a = $('app');
  a.style.transform = 'scale(' + s + ')'; a.style.height = H + 'px'; a.style.left = (innerWidth - 540*s)/2 + 'px'; a.style.top = Math.max(0, (innerHeight - H*s)/2) + 'px';
  const fh = H - 66 - 64; if (fh !== FH){ FH = fh; $('field').style.height = FH + 'px'; cv.style.height = FH + 'px'; cv.height = FH*2; $('panel').style.height = (H - 36) + 'px'; g.imageSmoothingEnabled = false; } TW.y = FH - 140; }
addEventListener('resize', fit); fit();
document.addEventListener('pointerdown', () => { if (!AC){ AC = new (window.AudioContext || window.webkitAudioContext)(); loadSfx(); } }, {once:true});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
loadImgs(() => { const i = DC.chest; $('bChest').firstElementChild.style.backgroundPosition = -(i % 16)*56 + 'px ' + -Math.floor(i/16)*56 + 'px'; dqCheck(); startStage(); hud(); requestAnimationFrame(frame); });
window.__dbg = {get S(){ return S; }, get B(){ return B; }, step, startStage, fresh:() => { fresh(); startStage(); }};
