'use strict';
// ───────── 도구 ─────────
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random()*(b - a), ri = (a, b) => Math.floor(a + Math.random()*(b - a + 1)), pick = a => a[Math.floor(Math.random()*a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), chance = p => Math.random() < p, oneIn = n => Math.floor(Math.random()*n) === 0;
const fmt = n => { n = Math.floor(n); const a = Math.abs(n); if (a < 10000) return '' + n; if (a < 1e6) return (n/1e3).toFixed(2) + 'K'; if (a < 1e9) return (n/1e6).toFixed(2) + 'M'; if (a < 1e12) return (n/1e9).toFixed(2) + 'B'; return (n/1e12).toFixed(2) + 'T'; };
const fmtc = n => Math.floor(n).toLocaleString('en-US');
const roll = w => { let s = w.reduce((a, b) => a + b, 0), r = Math.random()*s; for (let i = 0; i < w.length; i++){ if (r < w[i]) return i; r -= w[i]; } return 0; };
const dcs = (k, s) => { const i = DC[k]; return '<i class="dc" style="width:' + s + 'px;height:' + s + 'px;background-size:' + 512*s/32 + 'px ' + 288*s/32 + 'px;background-position:' + -(i % 16)*s + 'px ' + -Math.floor(i/16)*s + 'px"></i>'; };
const ic = (i, l) => '<i class="ic' + (l ? ' l' : '') + '" style="--i:' + i + '"></i>';
const cico = k => ic(CUR[k].ic);
const W = 540; let FH = 830;
const day = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

// ───────── 저장 ─────────
let S;
function newUnit(cls, grade){ return {id:S.nid++, name:NAMES[(S.nid*7) % NAMES.length], cls, grade, lv:1, exp:0, clv:{}, lvBy:{}, bon:{hp:0, at:0, df:0, cr:0}, reinc:0, cond:10, on:false, sk:{}, eq:[], mac:{}, an:{k:0, K:0, dmg:0, heal:0, eth:0, best:0, cur:0, taken:0}}; }
function fresh(){ S = {v:VER, crystal:0, orb:0, gold:0, eth:0, nq:{q1:1, q2:1, q3:1, q4:1}, nc:{q1:0, q3:0, q4:0}, stage:0, wave:0, top:0, regV:{}, loop:0, units:[], nid:1, cards:{}, inv:[], iid:1,
    dq:{day:'', ids:[], p:{}, done:{}}, dbox:{n:1, day:day()}, speed:1, snd:true, mul:1, kills:0, ticket:false, coupon:{raid:[0, 0, 0, 0], mine:[0, 0]}, sub:[0, 0, 0, 0], mineLv:[0, 0], special:{day:'', n:0}, condT:Date.now()};
  for (let i = 1; i <= 25; i++) S.cards[i] = [0, 0, 0, 0, 0, 0]; S.cards[1][0] = 99; S.cards[2][0] = 99;
  for (const c of [1, 2]){ const u = newUnit(c, 0); u.on = true; u.clv[c] = 1; S.units.push(u); } return S; }
function load(){ try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === VER) return j; } catch(e){} return null; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
S = load() || fresh();
const ethMax = () => 100*S.nq.q1 + 400, towerMax = () => 1000*S.nq.q2 + 4000; // 달성 n번 → 100n+500 / 1000n+5000 (nq 는 다음 차례 번호)
const party = () => S.units.filter(u => u.on), cur = () => STAGES[S.stage];
function dq(id, n){ if (S.dq.day !== day()) dqRoll(); if (S.dq.ids.includes(id) || DQ_COUPON.some(c => c[0] === id)) S.dq.p[id] = (S.dq.p[id] || 0) + n; for (const c of DQ_COUPON) if (c[2] === id && S.dq.ids.includes(c[0])) S.dq.p[c[0]] = (S.dq.p[c[0]] || 0) + n; }
function dqRoll(){ const r = SR(day().split('-').reduce((a, b) => a*37 + +b, 7)), pool = DQ.map(d => d[0]); if (S.top >= STAGES.findIndex(s => s.r === 3)) DQ_COUPON.forEach(c => pool.push(c[0]));
  const ids = []; while (ids.length < 4 && pool.length){ ids.push(pool.splice(Math.floor(r()*pool.length), 1)[0]); } S.dq = {day:day(), ids, p:{}, done:{}};
  if (S.dbox.day !== day()){ S.dbox.n = Math.min(99, S.dbox.n + (S.ticket ? 2 : 1)); S.dbox.day = day(); } }
const tk = () => S.ticket ? 2 : 1;

// ───────── 능력치 (3장·10장) ─────────
const itemOf = id => S.inv.find(i => i.id === id), baseOf = it => ITEMS[it.b];
function eqSum(u){ const o = {main:0, at:0, df:[0, 0, 0, 0], misc:0, pas:[]}; for (const id of u.eq){ const it = itemOf(id); if (!it) continue; const s = it.s; o.main += s.main; o.at += s.at; s.df.forEach((v, i) => o.df[i] += v); o.misc += s.misc; if (baseOf(it).pas) o.pas.push(baseOf(it).pas); } return o; }
function ustats(u){ const c = CLS[u.cls], gm = GRADE_M[u.grade], L = u.lv, E = eqSum(u), P = new Set(E.pas);
  let hp = gm*c.hp + 28.75*L + u.bon.hp + E.main, at = gm*c.atk + 1.875*L + u.bon.at + E.at, df = c.def.map((d, i) => gm*d + .045*L + u.bon.df + E.df[i]), cr = gm*c.cr + u.bon.cr;
  if (P.has('p_atk10')) at *= 1.1; if (P.has('p_hp10')) hp *= 1.1; df = df.map((d, i) => P.has('p_df' + i) ? d*1.1 : d); hp *= COND_HP(u.cond);
  return {hp:Math.round(hp), at, df, cr, spd:c.spd + E.misc, ratio:c.ratio, t:c.at, rg:c.rg*RU, role:c.role, fixed:c.fixed, pas:P}; }
const canEq = (u, it) => { const b = baseOf(it); if (u.lv < it.s.req) return '레벨 ' + it.s.req + ' 필요'; if (b.ty === 'w' && b.wf !== CLS[u.cls].wf) return WF[CLS[u.cls].wf] + ' 계열만'; if (b.ty === 'ac' && ['shoe', 'shield', 'wing'].includes(b.acc) && u.eq.some(id => { const o = itemOf(id); return o && o !== it && baseOf(o).acc === b.acc; })) return b.acc === 'shoe' ? '신발은 하나만' : b.acc === 'shield' ? '방패는 하나만' : '날개는 하나만'; return ''; };
const ownerOf = id => S.units.find(u => u.eq.includes(id));
const capUsed = u => Object.keys(u.sk).filter(k => u.mac[k] && u.mac[k].on).reduce((a, k) => a + SK[k].cap, 0), capMax = u => 30 + u.reinc, eqCnt = u => Object.keys(u.sk).filter(k => u.mac[k] && u.mac[k].on).length;
const exclOK = (u, id) => !SK[id].ex || SK[id].ex.includes(u.cls);
// 레벨업: 성장 보너스를 쌓고 클래스 레벨 +1, 체력 전부 회복
function levelUp(u, byExp){ u.lv++; const c = CLS[u.cls], gm = GRADE_M[u.grade]; u.bon.hp = Math.min(2e7, u.bon.hp + gm*c.g.hp); u.bon.at = Math.min(3e6, u.bon.at + gm*c.g.at); u.bon.df = Math.min(3e6, u.bon.df + gm*c.g.df); u.bon.cr = Math.min(3e6, u.bon.cr + gm*c.g.cr);
  u.clv[u.cls] = (u.clv[u.cls] || 1) + 1; u.lvBy[u.cls] = (u.lvBy[u.cls] || 0) + 1; dq('lvup', 1); if (byExp) dq('lvexp', 1);
  const e = B && B.ents.find(x => x.u === u); if (e){ refreshEnt(e); if (!e.dead) e.hp = e.mhp; num(e.x, e.y - 50, '레벨 업!', '#7fe07a'); fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#9fe08a', r:24}); } }
function gainExp(u, v){ v *= tk(); const e = B && B.ents.find(x => x.u === u); if (e && has(e, 'expUp')) v *= 2; if (e && e.S.pas.has('p_exp')) v *= 1.5; u.exp += v; dq('exp', v); let n = 0; while (u.exp >= lvCost(u.lv + 1, CLS[u.cls].ratio) && n < 50){ u.exp -= lvCost(u.lv + 1, CLS[u.cls].ratio); levelUp(u, true); n++; } }
const fireOrb = u => Math.round(Object.keys(u.lvBy).reduce((a, k) => a + u.lvBy[k]*CLS[k].ratio*14.75, 0) + u.bon.hp/7.25 + u.bon.at*2.25 + u.bon.df*4*7.25 + u.bon.cr*225 + Object.keys(u.sk).reduce((a, k) => a + SK[k].orb/1525, 0));

// ───────── 그림 ─────────
const IMG = {}; const LIST = ['sword', 'mage', 'p_sword', 'p_mage', 'ground', 'ui_icons20', 'fx_slash', 'fx_boom', 'fx_spark', 'fx_zap', 'dc'];
function tinted(im, t){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); if (!t) return c; try { const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4){ if (!p[i + 3]) continue; const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]); if (mx < 40 || (p[i] > 150 && p[i] > p[i + 2] && mx - mn < 70)) continue; p[i] = Math.min(255, p[i]*t[0]); p[i + 1] = Math.min(255, p[i + 1]*t[1]); p[i + 2] = Math.min(255, p[i + 2]*t[2]); } x.putImageData(d, 0, 0); } catch(e){} return c; }
function whiten(im){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; }
const PORT = {}, MODEL = {};
function art(){ for (let k = 1; k <= 25; k++){ const c = CLS[k]; IMG['u_' + k] = tinted(IMG[c.img], c.tint); PORT[k] = tinted(IMG['p_' + c.img], c.tint).toDataURL();
    const f = document.createElement('canvas'); f.width = 128; f.height = 112; const fx2 = f.getContext('2d'); fx2.drawImage(IMG['u_' + k], 0, 0, 128, 112, 0, 0, 128, 112);
    let x0 = 128, y0 = 112, x1 = 0, y1 = 0; try { const d = fx2.getImageData(0, 0, 128, 112).data; for (let y = 0; y < 112; y++) for (let x = 0; x < 128; x++) if (d[(y*128 + x)*4 + 3] > 20){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } catch(e){ x0 = 0; y0 = 0; x1 = 127; y1 = 111; }
    const w = x1 - x0 + 3, h = y1 - y0 + 3, m = document.createElement('canvas'); m.width = w*3; m.height = h*3; const mx = m.getContext('2d'); mx.imageSmoothingEnabled = false; mx.drawImage(f, x0 - 1, y0 - 1, w, h, 0, 0, w*3, h*3); MODEL[k] = m.toDataURL(); }
  IMG.dc_w = whiten(IMG.dc); IMG.sword_w = whiten(IMG.sword); IMG.mage_w = whiten(IMG.mage);
  const g = IMG.ground, c = document.createElement('canvas'); c.width = g.width; c.height = g.height*2; const x = c.getContext('2d'); x.drawImage(g, 0, 0); x.translate(0, c.height); x.scale(1, -1); x.drawImage(g, 0, 0); IMG.ground2 = c; }
function loadImgs(cb){ let n = 0; LIST.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { IMG[k] = im; if (++n === LIST.length){ art(); cb(); } }; im.src = 's/' + k + '.png'; }); }
// ───────── 소리 ─────────
const SFX = {slash:['slash1', 'slash2', 'slash3', .3], hit:['hit1', 'hit2', 'hit3', .25], cast:['cast1', 'cast2', .3], boom:['boom1', 'boom2', .4], smash:['smash1', 'smash2', .35], die:['die1', 'die2', .2], coin:['coin1', 'coin2', 'coin3', .25], up:['up1', 'up2', .45], click:['click1', .35], crit:['crit1', .35], win:['win1', .5], roar:['roar1', 'roar2', .5]};
let AC = null; const BUF = {}, SLAST = {};
function loadSfx(){ const names = new Set(); for (const k in SFX) SFX[k].slice(0, -1).forEach(n => names.add(n)); names.forEach(n => fetch('a/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(d => BUF[n] = d).catch(() => {})); }
function snd(t){ if (!S.snd || !AC) return; const now = performance.now(); if (now - (SLAST[t] || 0) < 80) return; SLAST[t] = now; const d = SFX[t]; if (!d) return; const b = BUF[d[Math.floor(Math.random()*(d.length - 1))]]; if (!b) return;
  try { if (AC.state === 'suspended') AC.resume(); const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = b; s.playbackRate.value = .92 + Math.random()*.16; g.gain.value = d[d.length - 1]; s.connect(g); g.connect(AC.destination); s.start(); } catch(e){} }
// ───────── 전투 (2·6·7·8·11·12·15장) ─────────
const TW = {x:270, y:690};
let B = null, fx = [], paused = false, bandT = 0, eid = 1;
const has = (e, s) => e.bf && e.bf[s] > 0;
const IMMUNE = {root:'p_im_root', death:'p_im_death', charm:'p_im_charm', stun:'p_im_stun', poison:'p_im_poison', bleed:'p_im_bleed', fear:'p_im_fear', para:'p_im_para', undead:'p_im_undead', doom:'p_im_doom', plague:'p_im_plague'};
function addBuff(e, s, time){ if (!e || e.dead) return false; if (e.m && (e.m.giant || e.m.pas.includes('immune') || e.m.pas.includes('im_all'))) return false; if (e.S.pas.has(IMMUNE[s])) return false;
  if (!DEBUFF.includes(s) && e.S.pas.has('p_bufflong')) time *= 2; if (s === 'doom' && has(e, 'doom')) return true; e.bf[s] = Math.max(e.bf[s] || 0, time); return true; }
function clearDebuff(e){ for (const k of DEBUFF) delete e.bf[k]; }
function mkUnitEnt(u, i){ const s = ustats(u), a = (i/8)*Math.PI*2; return {id:eid++, side:0, kind:'unit', u, x:TW.x + Math.cos(a)*40, y:TW.y - 40 + Math.sin(a)*18, hp:s.hp, mhp:s.hp, S:s, st:'walk', t:Math.random(), aT:rnd(.2, .6), tg:null, dead:false, rt:0, bf:{}, gg:{}, skT:rnd(0, .3), shd:0, bul:0, flip:false, hitT:0, dps:[]}; }
function refreshEnt(e){ if (!e.u) return; const s = ustats(e.u), r = e.mhp ? e.hp/e.mhp : 1; e.S = s; e.mhp = s.hp; if (!e.dead) e.hp = Math.min(s.hp, Math.ceil(s.hp*r)); }
function mkMob(k, lv, x, y, o){ const m = MOB(k), hp = Math.round(m.hp + 4.25*lv); return Object.assign({id:eid++, side:1, kind:'mob', m, k, lv, x, y, hp, mhp:hp, S:{at:m.at ? m.at + .475*lv : 0, df:m.df.map(d => d ? d + .045*lv : 0), cr:0, spd:m.spd, ratio:m.ratio, t:m.t, rg:m.rg*RU, pas:new Set(m.pas.map(p => 'p_' + p))}, st:'walk', t:Math.random()*5, aT:rnd(.4, 1.2), tg:null, dead:false, fade:1, bf:{}, gg:{}, hitT:0, flip:Math.random() < .5, born:0, dmgBy:{}}, o || {}); }
function syncParty(){ if (!B) return; const P = party(); B.ents = B.ents.filter(e => e.kind !== 'unit' || P.includes(e.u)); P.forEach((u, i) => { if (!B.ents.some(x => x.u === u)) B.ents.push(mkUnitEnt(u, i)); else refreshEnt(B.ents.find(x => x.u === u)); }); }
function band(a, b, t){ $('bandT').textContent = a; $('bandS').textContent = b || ''; $('band').style.display = 'flex'; bandT = t || 1.6; }
function newField(mode){ const old = B ? B.ents.filter(e => e.kind === 'unit') : []; B = {mode, ents:[], proj:[], zones:[], corpses:[], chests:B && B.chests ? B.chests : [], tower:{hp:towerMax(), max:towerMax(), hitT:0}, t:0, phase:'fight', toQ:0, waveN:0, killed:0, spT:0, portals:[], gl:{}, shipT:rnd(60, 120), ship:null};
  party().forEach((u, i) => { const e = mkUnitEnt(u, i), o = old.find(x => x.u === u); if (o && o.dead){ e.dead = true; e.hp = 0; e.rt = o.rt; e.st = 'die'; e.t = 9; } B.ents.push(e); }); fx = []; }
function startStage(gi, keep){ S.stage = gi; if (!keep) S.wave = 0; newField('stage'); S.eth = Math.min(S.eth, ethMax()); startWave(); }
function waveData(){ const st = cur(), w = st.waves[S.wave], lp = st.endless ? S.loop : 0; return {lv:w.lv + 1200*lp, cnt:w.cnt, C:w.C + 1100*lp, mobs:w.mobs}; }
function startWave(){ const st = cur(), d = waveData(), k = 3 + (S.wave % 2), P = [];
  for (let i = 0; i < k; i++) P.push({x:70 + (i + .5)*400/k + rnd(-35, 35), y:rnd(110, FH*.45), a:0});
  const last = S.wave === st.waves.length - 1; Object.assign(B, {toQ:d.cnt, waveN:d.cnt + (last && st.boss ? 1 : 0), killed:0, spT:.6, portals:P, phase:'fight', d, bossDue:last && st.boss ? 1 : 0});
  band('Wave ' + (S.wave + 1) + ' Start', stageName(st) + (st.endless ? ' · ' + (S.loop + 1) + '바퀴' : '') + (B.bossDue ? ' · 보스 웨이브' : ''), 1.6); }
const alive = side => B.ents.filter(e => e.side === side && !e.dead && e.kind !== 'ore');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function nearest(e, L){ let b = null, bd = 1e18; for (const x of L){ const d = (x.x - e.x)**2 + (x.y - e.y)**2; if (d < bd){ bd = d; b = x; } } return b; }
function num(x, y, s, c, big){ if (fx.length > 260 && !big) return; fx.push({k:'num', x, y, s, c, t:0, big}); }
// 적 고르기 (매크로 대상 모드). 도발 중인 적이 먼저, 은신한 쪽은 빠진다
const TMODE = ['가까운 적', '먼 적', '체력 높은 적', '체력 낮은 적', '최대 체력 높은 적', '최대 체력 낮은 적', '무작위'];
function foesOf(e){ return B.ents.filter(x => !x.dead && x.side !== e.side && !has(x, 'stealth') && !has(x, 'freeze') && (B.mode === 'mine' ? true : x.kind !== 'ore')); }
function pickT(e, mode){ let L = foesOf(e); if (!L.length) return null; const tt = L.filter(x => has(x, 'taunt') || (x.S.pas && x.S.pas.has('p_taunt'))); if (tt.length && dist(e, nearest(e, tt)) < 220) return nearest(e, tt);
  const by = f => L.reduce((a, b) => f(a) <= f(b) ? a : b);
  switch (mode || 0){ case 1: return by(x => -dist(e, x)); case 2: return by(x => -x.hp); case 3: return by(x => x.hp); case 4: return by(x => -x.mhp); case 5: return by(x => x.mhp); case 6: return pick(L); default: return nearest(e, L); } }
// ── 피해 계산 (6장)
function calcDmg(src, tgt, base, o){ o = o || {}; const t = o.type !== undefined ? o.type : src.S.t;
  if (has(tgt, 'freeze')) return 0;
  let mul = 1; if (has(src, 'atkUp')) mul = 2; if (has(src, 'atkDn')) mul = .5; if (has(src, 'berserk')) mul += 2; if (has(src, 'mech')) mul += .5; if (has(src, 'stealth')) mul += .2; mul += o.bonus || 0; if (src.bul) mul += .4*src.bul;
  if (Math.random() < (src.S.cr || 0)/3000){ mul += 1.5; o.crit = 1; }
  let d = base*mul; if (src.S.pas.has('p_lowatk')){ const r = src.hp/src.mhp; d *= r <= .05 ? 2 : r <= .3 ? 1.5 : r <= .5 ? 1.1 : 1; }
  if (tgt.kind === 'ore') return o.skill ? Math.max(1, Math.round(d)) : 0;
  if ((t === 1 && tgt.S.pas.has('p_nomagic')) || (t === 2 && tgt.S.pas.has('p_noarrow')) || (t === 3 && tgt.S.pas.has('p_nocannon')) || (o.quake && tgt.S.pas.has('p_noquake'))) return 1;
  if (o.ign) return Math.max(1, Math.round(d));
  let dm = has(tgt, 'mech') ? 3 : 1; if (has(tgt, 'defUp')) dm += 1.5; if (has(tgt, 'defDn')) dm -= .5;
  const dd = Math.max(0, (tgt.S.df[t] || 0)*dm); let D = dd; const ra = Math.min(20, src.S.ratio || 1), rb = Math.min(20, tgt.S.ratio || 1); if (rb > ra) D += (rb - ra)*9 + 30;
  if (D > 300 && Math.random() < Math.min(600, D - 300)/3000) return 0;                                  // 막기
  const sp = tgt.S.spd || 0; if (sp >= 16 && Math.random() < Math.min(300, sp - 15)/1000) return 1;      // 회피
  if (tgt.S.pas.has('p_lowdodge')){ const r = tgt.hp/tgt.mhp; if (Math.random() < (r <= .05 ? .25 : r <= .3 ? .1 : r <= .5 ? .05 : 0)) return 0; }
  let red = Math.min(.95, .5*Math.log(Math.max(1, D))/10.82 + .01*dd + (has(tgt, 'taunt') ? .1 : 0)); if (o.skill && src.S.pas.has('p_pierce')) red = 0;
  d = d*(1 - red) - Math.max(0, D - 900); if (d < 1) return 0; if (has(tgt, 'defUp')) d = Math.max(1, d/2); return Math.round(d); }
function hit(src, tgt, base, o){ if (!tgt || tgt.dead) return 0; o = o || {}; let d = calcDmg(src, tgt, base, o); if (tgt.kind === 'ore'){ if (d > 0) mineHit(src, tgt); return d; }
  if (d > 0 && tgt.shd > 0){ const a = Math.min(tgt.shd, d); tgt.shd -= a; d -= a; if (!d){ num(tgt.x, tgt.y - 40, '흡수', '#9ad0ff'); return 0; } }
  tgt.hp -= d; tgt.hitT = .1; if (tgt.side === 1 && tgt.dmgBy){ if (o.glH) o.glH.forEach(h => tgt.dmgBy[h.u.id] = (tgt.dmgBy[h.u.id] || 0) + d/o.glH.length); else if (src.u) tgt.dmgBy[src.u.id] = (tgt.dmgBy[src.u.id] || 0) + d; } if (src.u){ src.u.an.dmg += d; src.dps.push([B.t, d]); dq('dmg', d); } if (tgt.u){ tgt.u.an.taken += d; dq('taken', d); }
  num(tgt.x + rnd(-6, 6), tgt.y - (tgt.m && tgt.m.giant ? 90 : 36), d ? fmt(d) : 'MISS', tgt.side === 0 ? '#ff6a5a' : o.crit ? '#ffd24a' : '#fff', o.crit); if (o.crit) snd('crit');
  if (src.S.pas.has('p_leech') && d) heal(src, src, Math.min(20000, d*.001)); if (src.m && src.m.pas.includes('leech') && d) src.hp = Math.min(src.mhp, src.hp + d*.2);
  if (d && (has(tgt, 'counter') || tgt.S.pas.has('p_counter')) && !o.reflect){ const r = (has(tgt, 'counter') ? .5 : 0) + (tgt.S.pas.has('p_counter') ? .1 : 0); src.hp -= Math.round(d*r); if (src.hp <= 0 && !src.dead) die(src, tgt); }
  if (tgt.hp <= 0){ if (has(tgt, 'reserve')){ tgt.hp = tgt.mhp; delete tgt.bf.reserve; num(tgt.x, tgt.y - 50, '부활!', '#7fd0ff'); } else die(tgt, src); }
  else if (tgt.kind === 'unit' && tgt.st !== 'atk' && tgt.st !== 'sk'){ tgt.st = 'hit'; tgt.t = 0; }
  if (has(tgt, 'escape') && tgt.hp < tgt.mhp*.3 && tgt.hp > 0){ tgt.x = TW.x + rnd(-40, 40); tgt.y = TW.y - 50; delete tgt.bf.escape; fx.push({k:'ring', x:tgt.x, y:tgt.y, t:0, c:'#7fd0ff', r:30}); }
  return d; }
function heal(src, e, v){ if (!e || e.dead || has(e, 'plague')) return; if (e.S.pas.has('p_heal2')) v *= 2; v = Math.round(Math.min(v, e.mhp - e.hp)); if (v <= 0) return; e.hp += v; if (src.u){ src.u.an.heal += v; dq('heal', v); } num(e.x, e.y - 40, '+' + fmt(v), '#7fe07a'); }
function die(e, src){ e.hp = 0; e.dead = true; e.st = 'die'; e.t = 0; if (e.side === 1 || e.charmed) return killMob(e, src); if (e.kind === 'unit'){ e.rt = RESPAWN; if (B.mode === 'stage' && cur().r >= 2) e.u.cond = Math.max(0, e.u.cond - 1); snd('die'); } else e.gone = true; }
function killMob(m, src){ if (m.charmed){ m.side = 1; m.charmed = 0; } if (m.kind === 'ore') return; B.killed++; S.kills++; S.nc.q1++; dq('kill', 1); if (m.m.und) dq('undead', 1); snd('die');
  B.corpses.push({x:m.x, y:m.y, t:0}); if (B.corpses.length > 60) B.corpses.shift();
  const C = B.d ? B.d.C : 100, killer = src && src.u ? src : null, gm = killer && killer.S.pas.has('p_gold') ? 1.5 : 1;
  const g = Math.max(1, Math.round(m.S.ratio*C*.6*rnd(.8, 1.2)*gm*tk())); S.gold += g; dq('goldget', g); num(m.x, m.y - 18, '+' + fmt(g), '#ffd24a'); for (let i = 0; i < 2; i++) fx.push({k:'coin', x:m.x, y:m.y - 6, vx:rnd(-40, 40), vy:rnd(-90, -50), t:0});
  const et = Math.max(1, Math.round(m.S.ratio*.45*rnd(.8, 1.2))); if (S.eth < ethMax()){ S.eth = Math.min(ethMax(), S.eth + et); dq('ethget', et); if (killer) killer.u.an.eth += et; }
  if (killer){ killer.u.an.k++; killer.u.an.K++; if (killer.S.pas.has('p_killheal')) heal(killer, killer, Math.min(20000, killer.mhp*.001)); }
  // 경험치: 전원 분배 + 피해 기여
  const P = party(), base = m.m.exp + m.S.ratio*m.lv/8, share = Math.max(1, base/10/Math.max(1, P.length)); P.forEach(u => gainExp(u, share));
  if (!m.boss) for (const id in m.dmgBy){ const u = S.units.find(x => x.id === +id); if (u) gainExp(u, base*Math.min(1, m.dmgBy[id]/m.mhp)*2); }
  if (m.m.pas.includes('explode')) for (const x of alive(0)) if (dist(x, m) < 60) hit(m, x, m.mhp*.5, {ign:1});
  // 보스·상자
  const V = (S.regV[cur().r] || 0);
  if (m.boss){ const n = m.m.giant ? 8 : 1; for (let i = 0; i < n; i++){ const gg = Math.round(120*C*rnd(.7, 1.5)*tk()), oo = Math.round(12*C*rnd(.7, 1.5)*tk()); S.gold += gg; S.orb += oo; dq('orbget', oo); num(m.x + rnd(-30, 30), m.y - 60 - i*10, '오브 +' + fmt(oo), '#ff9a4a', 1); }
    let cr = ri(50, 100); for (let i = 0; i < (m.m.giant ? 8 : 1); i++) if (chance(.5)) cr += ri(50, 100); cr *= tk(); S.crystal += cr; num(m.x, m.y - 80, '크리스탈 +' + cr, '#7fd0ff', 1);
    for (let i = 0; i < n; i++) dropChest(m.x + rnd(-30, 30), m.y + rnd(-10, 10), V + 1000, 1); snd('win'); }
  else { const p = (killer && killer.S.pas.has('p_chest') ? .02 : .01)*tk(); if (Math.random() < p) dropChest(m.x, m.y, V, 0); }
  if (B.mode === 'raid' && m.m.giant) raidWin(); }
function dropChest(x, y, V, boss){ if (B.chests.length >= FIELD_CHEST_MAX || B.chests.length + S.inv.length >= BAG_MAX) return; B.chests.push({x, y, t:0, V, boss}); }
// 떨어지는 아이템 (12.3절): 진행 단계마다 무기 3계열 + 투구 + 갑옷 + 장신구, 반복 지역은 무기 10계열 전부
function stageList(gi){ const st = STAGES[gi]; if (st.endless) return Object.keys(WF).map(f => 'w:' + f).concat(['ha', 'hb', 'ac']); const r = SR(gi*131 + 7), fams = []; const keys = Object.keys(WF_W);
  while (fams.length < 3){ let t = r()*keys.reduce((a, k) => a + WF_W[k], 0), f = keys[0]; for (const k of keys){ if (t < WF_W[k]){ f = k; break; } t -= WF_W[k]; } if (!fams.includes(f)) fams.push(f); } return fams.map(f => 'w:' + f).concat(['ha', 'hb', 'ac']); }
function makeItem(V, boss, any){ const L = any ? Object.keys(WF).map(f => 'w:' + f).concat(['ha', 'hb', 'ac']) : stageList(S.stage); let ty;
  for (let k = 0; k < 50; k++){ ty = pick(L); if (ty !== 'ac' || oneIn(boss ? 2 : 11)) break; }
  const [t, wf] = ty.split(':'), list = itemsOf(t, wf), lim = any || boss ? list.length : Math.min(list.length, Math.max(1, S.top + 1)), b = list[Math.floor(Math.random()*lim)];
  let g = b.ty === 'ac' ? 1 : rollGrade(V); return {id:S.iid++, b:b.id, g, s:gradeItem(b, g), nw:true}; }
function addItem(it){ if (S.inv.length >= BAG_MAX) return false; S.inv.push(it); dq('itemget', 1); if (baseOf(it).ty === 'ac') dq('accget', 1); return true; }
function openChest(c){ const C = B.d ? B.d.C : 100; S.nc.q3++; const r = Math.floor(Math.random()*101);
  if (r < 30){ const o = Math.max(4, Math.round(C*12*.7*rnd(.8, 1.2)*tk())); S.orb += o; dq('orbget', o); return '오브 +' + fmtc(o); }
  if (r < 33){ if (S.special.day !== day()) S.special = {day:day(), n:0}; if (S.special.n < 20){ S.special.n++; const cr = Math.max(2, Math.round(C*rnd(.7, 1.5)*tk())); S.crystal += cr; return '크리스탈 +' + cr; } }
  const it = makeItem(c.V, c.boss); if (addItem(it)) return null; const o = sellPrice(baseOf(it), it.s); S.orb += o; return '오브 +' + fmtc(o); }
// ── 스킬 (7장)
const isGlobal = id => !!SK[id].gl;
const skOrder = u => { u.ord = (u.ord || []).filter(k => u.sk[k]); for (const k in u.sk) if (!u.ord.includes(k)) u.ord.push(k); return u.ord; };
const CONDV = {1:[25, 50, 75], 2:[30, 50, 70], 3:[30, 50, 70], 6:[100, 300, 500, 1000], 7:[5, 10, 20, 30], 9:[30, 50, 70]};
const condV = m => { const L = CONDV[m.c || 0]; return L ? L[(m.v === undefined ? 1 : m.v) % L.length] : 0; };
function condOK(e, id){ const m = e.u.mac[id] || {}, c = m.c || 0, v = condV(m), A = B.ents.filter(x => x.side === 0 && !x.dead && x.kind === 'unit');
  switch (c){ case 1: return e.tg && e.tg.hp <= e.tg.mhp*v/100; case 2: { const h = A.reduce((a, x) => a + x.hp, 0), mh = A.reduce((a, x) => a + x.mhp, 0); return mh && h <= mh*v/100; } case 3: return e.hp <= e.mhp*v/100; case 4: return B.ents.some(x => x.kind === 'unit' && x.dead); case 5: return A.some(x => DEBUFF.some(k => has(x, k))); case 6: return S.eth >= v; case 7: return B.t - ((e.lc || {})[id] || -99) >= v; case 8: { const s = SK[id].s; return !s || !has(e, s); } case 9: return A.some(x => x.hp <= x.mhp*v/100); default: return true; } }
const DEF_COND = k => ({healweak:9, healall:2, purify:2, sacrifice:2, healself:3, escape:3, revive:4, cleanse:5, buff:8, self:8, shield:2, bullet:8, reserve:2})[k] || 0;
function castSkill(e, id){ const k = SK[id], mode = (e.u.mac[id] || {}).t || 0, tg = pickT(e, mode), at = e.S.at, A = () => B.ents.filter(x => x.side === e.side && !x.dead && x.kind !== 'ore');
  const near = (c, r) => foesOf(e).filter(x => Math.hypot(x.x - c.x, x.y - c.y) < r);
  const needT = ['single', 'nova', 'line', 'fan', 'charge', 'spin', 'leap', 'shell', 'carpet', 'vamp', 'doom', 'shuriken', 'status', 'purge', 'death', 'charm', 'pull'].includes(k.k);
  if (needT && (!tg || dist(e, tg) > Math.max(e.S.rg, (k.rg || 0)*RU, 120) + 40)) return false;
  if (k.k === 'zone' && !k.ally && !tg) return false;
  const fail = () => false;
  switch (k.k){
    case 'single': { const melee = e.S.role === 'm' && k.t === 0 && !k.rg; if (k.back){ e.x = tg.x + (tg.x > e.x ? 18 : -18); e.y = tg.y - 2; }
      const go = () => { hit(e, tg, melee ? at : at*k.m, {type:k.t, bonus:melee ? k.m - 1 : 0, skill:1}); if (k.kb && !tg.dead && !(tg.m && tg.m.giant)){ const a = Math.atan2(tg.y - e.y, tg.x - e.x); tg.x += Math.cos(a)*40; tg.y += Math.sin(a)*30; } };
      if (melee || k.back){ go(); sprFx('fx_slash', tg.x, tg.y - 18, 6, 128, 150, .22, .55, Math.floor(Math.random()*3)); } else shoot(e, tg, k.t === 2 ? 'arrow' : 'big', go); break; }
    case 'nova': { const go = () => { for (const x of near(tg, k.r*RU)){ hit(e, x, at*k.m, {type:k.t, skill:1}); if (k.freeze) addBuff(x, 'freeze', k.freeze); } ring(tg.x, tg.y, k.r*RU, k.freeze ? '#9ad8ff' : '#c890ff'); sprFx('fx_boom', tg.x, tg.y - 14, 12, 128, 128, .45, k.r*.5, 0); snd('boom'); }; e.S.role === 'm' ? go() : shoot(e, tg, 'big', go); break; }
    case 'line': { const a = Math.atan2(tg.y - e.y, tg.x - e.x), L = 320; for (const x of foesOf(e)){ const dx = x.x - e.x, dy = x.y - e.y, along = dx*Math.cos(a) + dy*Math.sin(a), off = Math.abs(-dx*Math.sin(a) + dy*Math.cos(a)); if (along > 0 && along < L && off < 26){ hit(e, x, at*k.m, {type:k.t, skill:1}); if (k.stun) addBuff(x, 'stun', k.stun); } }
      if (k.fire) for (let s = 60; s < L; s += 60) B.zones.push({x:e.x + Math.cos(a)*s, y:e.y + Math.sin(a)*s, r:32, t:6, z:'fire', side:e.side, src:e}); fx.push({k:'beam', x:e.x, y:e.y - 18, a, L, t:0, c:k.fire ? '#ff8a3a' : k.stun ? '#bfe8ff' : '#fff3a0'}); snd('cast'); break; }
    case 'fan': { const L = foesOf(e).filter(x => dist(e, x) < e.S.rg*1.4).sort((p, q) => dist(e, p) - dist(e, q)); if (!L.length) return fail(); for (let i = 0; i < k.cnt; i++){ const x = L[i % L.length]; shoot(e, x, 'arrow', () => hit(e, x, at*k.m, {type:2, skill:1})); } break; }
    case 'charge': { const a = Math.atan2(tg.y - e.y, tg.x - e.x), L = Math.min(260, dist(e, tg) + 40); for (const x of foesOf(e)){ const dx = x.x - e.x, dy = x.y - e.y, along = dx*Math.cos(a) + dy*Math.sin(a), off = Math.abs(-dx*Math.sin(a) + dy*Math.cos(a)); if (along > 0 && along < L && off < 24) hit(e, x, at, {type:0, bonus:k.m - 1, skill:1}); } e.x += Math.cos(a)*L*.9; e.y += Math.sin(a)*L*.9; fx.push({k:'beam', x:e.x, y:e.y - 18, a:a + Math.PI, L:L*.9, t:0, c:'#ffe0a0'}); snd('slash'); break; }
    case 'spin': { const n = ri(k.hits[0], k.hits[1]); for (let i = 0; i < n; i++) B.proj.push({x:e.x, y:e.y, sx:e.x, sy:e.y, tg:e, t:0, d:.12*(i + 1), kind:'none', fn:() => { for (const x of near(e, 64)) hit(e, x, at, {type:0, bonus:k.m - 1, skill:1}); sprFx('fx_slash', e.x, e.y - 18, 6, 128, 150, .14, .6, i % 3); }}); snd('slash'); break; }
    case 'leap': { e.x = tg.x + rnd(-10, 10); e.y = tg.y + 6; for (const x of near(tg, k.r*RU)) hit(e, x, at*k.m, {type:0, bonus:k.bonus, skill:1}); ring(tg.x, tg.y, k.r*RU, '#ffcf7a'); sprFx('fx_boom', tg.x, tg.y - 10, 12, 128, 128, .4, .8, 0); snd('smash'); break; }
    case 'shell': { shoot(e, tg, 'big', () => { for (const x of near(tg, k.r*RU)){ hit(e, x, at*k.m, {type:3, skill:1}); if (k.poison) addBuff(x, 'poison', k.poison); } if (k.fire) B.zones.push({x:tg.x, y:tg.y, r:k.r*RU, t:6, z:'fire', side:e.side, src:e}); if (k.poison) B.zones.push({x:tg.x, y:tg.y, r:k.r*RU, t:4, z:'poisonc', side:e.side, src:e}); sprFx('fx_boom', tg.x, tg.y - 12, 12, 128, 128, .45, .9, 0); snd('boom'); }); break; }
    case 'carpet': { const n = ri(k.hits[0], k.hits[1]); for (let v = 0; v < n; v++) B.proj.push({x:e.x, y:e.y, sx:e.x, sy:e.y, tg:e, t:0, d:.35*(v + 1), kind:'none', fn:() => { foesOf(e).sort((p, q) => dist(e, p) - dist(e, q)).slice(0, k.cnt).forEach(x => { hit(e, x, at*k.m, {type:3, skill:1}); sprFx('fx_boom', x.x, x.y - 10, 12, 128, 128, .35, .45, 0); }); snd('boom'); }}); break; }
    case 'corpse': { const L = B.corpses.filter(c => c.t < 12); if (!L.length) return fail(); L.forEach((c, i) => B.proj.push({x:c.x, y:c.y, sx:c.x, sy:c.y, tg:e, t:0, d:.08*(i + 1), kind:'none', fn:() => { for (const x of near(c, 56)) hit(e, x, at, {type:1, skill:1}); sprFx('fx_boom', c.x, c.y - 10, 12, 128, 128, .35, .5, 0); }})); B.corpses = B.corpses.filter(c => !L.includes(c)); snd('boom'); break; }
    case 'vamp': { let s = 0; near(e, 80).slice(0, k.cnt).forEach(x => s += hit(e, x, at*k.m, {type:0, skill:1})); if (!s) return fail(); heal(e, e, s/2); sprFx('fx_slash', e.x, e.y - 18, 6, 128, 150, .22, .7, 1); break; }
    case 'doom': { hit(e, tg, at, {type:0, skill:1}); if (!(tg.m && tg.m.giant)) addBuff(tg, 'doom', 10); fx.push({k:'ring', x:tg.x, y:tg.y, t:0, c:'#a040ff', r:26}); break; }
    case 'shuriken': { const n = ri(k.cnt[0], k.cnt[1]); for (let s = 0; s < 8; s++) B.proj.push({x:e.x, y:e.y, sx:e.x, sy:e.y, tg:e, t:0, d:.5*(s + 1), kind:'none', fn:() => { for (const x of near(e, 80).slice(0, n)) hit(e, x, at*k.m, {type:0, skill:1}); }}); fx.push({k:'orbit', e, n, t:0}); break; }
    case 'zone': { const c = k.ally ? e : tg; B.zones.push({x:c.x, y:c.y, r:k.r*RU, t:10, z:k.z, side:e.side, src:e}); break; }
    case 'status': { const go = () => { if (k.t === 2 || k.t === 0) hit(e, tg, at, {type:k.t, skill:1}); addBuff(tg, k.s, k.time); }; e.S.role === 'm' ? go() : shoot(e, tg, k.t === 2 ? 'arrow' : 'magic', go); break; }
    case 'purge': { const L = foesOf(e).filter(x => (x.m && x.m.und || has(x, 'undead')) && !(x.m && x.m.giant)); if (!L.length) return fail(); const x = nearest(e, L); hit(e, x, x.hp + x.mhp, {ign:1, skill:1}); ring(x.x, x.y, 30, '#fff3a0'); break; }
    case 'death': { near(tg, 90).slice(0, k.cnt).forEach(x => { const ok = !(x.m && x.m.giant) && !x.S.pas.has('p_im_death') && (e.S.pas.has('p_suredeath') || oneIn(3)); hit(e, x, ok ? x.mhp*1.5 : 1, {ign:1, skill:1}); num(x.x, x.y - 56, ok ? '즉사!' : '실패', ok ? '#ff4a4a' : '#aaa'); }); break; }
    case 'charm': { near(tg, 100).filter(x => x.kind === 'mob' && !x.m.giant && !x.charmed).slice(0, k.cnt).forEach(x => { if ((e.S.pas.has('p_surecharm') || oneIn(3)) && addBuff(x, 'charm', 20)){ x.side = 0; x.charmed = 1; x.tg = null; num(x.x, x.y - 56, '매혹!', '#ff8ad8'); } }); break; }
    case 'pull': { const x = pickT(e, 1); if (!x || x.m && x.m.giant) return fail(); x.x = e.x + (x.x > e.x ? 40 : -40); x.y = e.y; addBuff(x, 'root', 10); fx.push({k:'beam', x:e.x, y:e.y - 18, a:Math.atan2(x.y - e.y, x.x - e.x), L:40, t:0, c:'#c8c8c8'}); break; }
    case 'taunt': addBuff(e, 'taunt', 8); ring(e.x, e.y, k.r*RU, '#ff8a6a'); for (const x of near(e, k.r*RU)) x.tg = e; break;
    case 'healweak': { const L = A().filter(x => x.hp < x.mhp).sort((p, q) => p.hp/p.mhp - q.hp/q.mhp)[0]; if (!L) return fail(); heal(e, L, at); ring(L.x, L.y, 22, '#9fe08a'); break; }
    case 'healself': if (e.hp >= e.mhp) return fail(); heal(e, e, at); break;
    case 'sacrifice': { const c = Math.round(e.hp*.1); e.hp -= c; for (const x of A()) if (dist(x, e) < 150) heal(e, x, x.mhp*.1); ring(e.x, e.y, 150, '#9fe08a'); break; }
    case 'reserve': { const x = A().filter(x => x.kind === 'unit').sort((p, q) => p.hp/p.mhp - q.hp/q.mhp)[0]; if (!x) return fail(); heal(e, x, x.mhp*.05); addBuff(x, 'reserve', 10); break; }
    case 'cleanse': { const x = A().find(x => DEBUFF.some(d => has(x, d))); if (!x) return fail(); clearDebuff(x); ring(x.x, x.y, 22, '#fff'); break; }
    case 'revive': { const x = B.ents.find(x => x.kind === 'unit' && x.dead); if (!x) return fail(); reviveEnt(x, e.x + rnd(-20, 20), e.y + rnd(-10, 10)); break; }
    case 'healall': for (const x of A()){ heal(e, x, x.mhp*.2); addBuff(x, 'regen', 30); } ring(e.x, e.y, 200, '#9fe08a'); break;
    case 'purify': for (const x of A()){ heal(e, x, x.mhp*.5); clearDebuff(x); addBuff(x, 'expUp', 5); } ring(e.x, e.y, 220, '#fff'); break;
    case 'buff': for (const x of A()) if (dist(x, e) < k.r*RU*1.6){ addBuff(x, k.s, k.time); if (k.s === 'atkUp') delete x.bf.atkDn; ring(x.x, x.y, 18, k.s === 'atkUp' ? '#ff8a6a' : '#9ad0ff'); } break;
    case 'bullet': e.bul = Math.min(5, (e.bul || 0) + 1); addBuff(e, 'bullet', 25); num(e.x, e.y - 50, '탄환 ' + e.bul, '#ffd24a'); break;
    case 'self': addBuff(e, k.s, k.time); ring(e.x, e.y, 26, '#ffd86a'); break;
    case 'shield': { const L = k.all ? A() : [A().sort((p, q) => p.hp/p.mhp - q.hp/q.mhp)[0]]; L.forEach(x => { if (!x) return; x.shd = x.mhp*.5; x.shdT = k.time; ring(x.x, x.y, 24, '#9ad0ff'); }); break; }
    case 'escape': addBuff(e, 'escape', 30); break;
    case 'skeleton': { const n = B.ents.filter(x => x.sum === 'skel').length; if (n >= 24) return fail(); const L = B.corpses.filter(c => c.t < 20).slice(0, Math.ceil((24 - n)/2)); if (!L.length) return fail(); L.forEach(c => { for (let i = 0; i < 2; i++) B.ents.push(mkSummon('skel', e, c.x + rnd(-12, 12), c.y + rnd(-6, 6), .25, .2, 40)); }); B.corpses = B.corpses.filter(c => !L.includes(c)); break; }
    case 'machine': { if (B.ents.filter(x => x.sum === 'golem').length >= 12) return fail(); B.ents.push(mkSummon('golem', e, e.x + rnd(-20, 20), e.y + 10, .5, .5, 0)); break; }
    case 'clone': for (let i = 0; i < 8; i++) B.ents.push(mkSummon('clone', e, e.x + rnd(-40, 40), e.y + rnd(-20, 20), 1, 1, 20)); break;
    case 'autochest': { const c = B.chests.shift(); if (!c) return fail(); const r = openChest(c); num(c.x, c.y - 20, r || '아이템', '#ffd86a'); break; }
    case 'gather': { if (S.eth >= ethMax()) return fail(); const gv = e.S.pas.has('p_gather2') ? 4 : 2; S.eth = Math.min(ethMax(), S.eth + gv); e.u.an.eth += gv; dq('ethget', 2); break; }
  }
  e.st = 'sk'; e.t = 0; if (k.k !== 'gather' && k.k !== 'autochest') num(e.x, e.y - 56, k.n, '#c8a8ff'); snd('cast'); return true; }
function mkSummon(kind, owner, x, y, hpm, atm, life){ const s = owner.S, hp = Math.round(owner.mhp*hpm); return {id:eid++, side:owner.side, kind:'summon', sum:kind, owner, x, y, hp, mhp:hp, S:{at:s.at*atm, df:s.df.slice(), cr:s.cr, spd:s.spd, ratio:s.ratio, t:s.t, rg:kind === 'clone' ? s.rg : RU, role:kind === 'clone' ? s.role : 'm', pas:new Set()}, st:'walk', t:0, aT:.5, tg:null, dead:false, bf:{}, gg:{}, hitT:0, flip:false, life, dps:[], u:null, cls:owner.u ? owner.u.cls : 1}; }
function reviveEnt(x, px, py){ Object.assign(x, mkUnitEnt(x.u, 0), {x:px, y:py, dps:x.dps}); ring(px, py, 26, '#7fd0ff'); }
const ring = (x, y, r, c) => fx.push({k:'ring', x, y, t:0, c, r});
function sprFx(img, x, y, n, cw, ch, d, sc, row){ if (fx.length < 300) fx.push({k:'spr', img, x, y, n, cw, ch, d, sc, row, t:0}); }
function shoot(src, tg, kind, fn){ const d = dist(src, tg); B.proj.push({x:src.x, y:src.y - 22, sx:src.x, sy:src.y - 22, tg, t:0, d:Math.max(.1, d/460), kind, fn}); }
// 전역 스킬 (7.5절)
function glHolders(id){ return B.ents.filter(e => e.kind === 'unit' && !e.dead && e.u.sk[id] && e.u.mac[id] && e.u.mac[id].on); }
function glCast(id){ const k = SK[id], H = glHolders(id); if (!H.length || (B.gl[id] || 0) < 1 || S.eth < k.eth) return; S.eth -= k.eth; dq('ethuse', k.eth); dq('gluse', 1); B.gl[id] = 0; const src = H.reduce((a, b) => b.S.at > a.S.at ? b : a), base = src.S.at*(k.m || 0);
  band(k.n, '', 1); snd('boom'); flashT = .4; const M = () => B.ents.filter(x => x.side === 1 && !x.dead && x.kind !== 'ore');
  const share = d => { H.forEach(h => { h.u.an.dmg += d/H.length; }); };
  if (k.rev){ B.ents.filter(x => x.kind === 'unit' && x.dead).forEach(x => reviveEnt(x, x.x, x.y)); return; }
  const n = k.hits ? (Array.isArray(k.hits) ? ri(k.hits[0], k.hits[1]) : k.hits) : 1;
  for (let i = 0; i < n; i++) B.proj.push({x:0, y:0, sx:0, sy:0, tg:src, t:0, d:.25*(i + 1), kind:'none', fn:() => { let tot = 0; const L = M(); (k.hits && !k.quake && !k.fire ? L.slice(0, 12) : L).forEach(x => { tot += hit(src, x, base, {type:k.t || 0, ign:k.ign, skill:1, quake:k.quake, glH:H}); if (k.freeze) addBuff(x, 'freeze', 6); if (k.para && oneIn(3)) addBuff(x, 'para', k.para); if (k.root) addBuff(x, 'root', k.root); sprFx(k.fire ? 'fx_boom' : 'fx_zap', x.x, x.y - (k.fire ? 12 : 60), k.fire ? 12 : 10, k.fire ? 128 : 64, 128, .4, k.fire ? .5 : 1, 0); }); share(tot);
      if (k.fire) for (let j = 0; j < 6; j++) B.zones.push({x:rnd(60, 480), y:rnd(80, FH*.6), r:60, t:6, z:'fire', side:0, src}); shakeT = .3; }}); }
// 비공정 (15.2절)
function shipTap(){ const C = B.d ? B.d.C : 100, r = Math.floor(Math.random()*101); let s;
  if (r < 3){ const v = Math.max(2, Math.round(C*rnd(.7, 1.5)*tk())); S.crystal += v; s = '크리스탈 +' + v; }
  else if (r < 81){ const v = Math.max(4, Math.round(12*C*rnd(.7, 1.5)*tk())); S.orb += v; dq('orbget', v); s = '오브 +' + fmtc(v); }
  else { const v = Math.max(24, Math.round(120*C*rnd(.7, 1.5)*tk())); S.gold += v; dq('goldget', v); s = '골드 +' + fmt(v); }
  dq('ship', 1); num(B.ship.x, B.ship.y + 30, s, '#ffe9a0', 1); snd('coin'); B.ship = null; B.shipT = rnd(90, 150); }
// 채광 (15.3절)
function mineHit(src, o){ o.hp -= 1; o.hitT = .1; const C = 100 + S.top*6, crys = B.mine === 1, P = src.S.pas.has('p_mine') || has(src, 'mech'), rolls = 1 + (P && oneIn(crys ? 7 : 5) ? 1 : 0);
  for (let i = 0; i < rolls; i++){ if (crys){ if (Math.floor(Math.random()*17) < 10){ const v = ri(7, 12); S.eth = Math.min(ethMax(), S.eth + v); num(o.x, o.y - 30, '에테르 +' + v, '#ff8ad8'); } if (oneIn(15)){ const v = Math.round(C*rnd(.6, 2.5)*tk()); S.crystal += v; num(o.x, o.y - 46, '크리스탈 +' + v, '#7fd0ff', 1); } }
    else { if (Math.floor(Math.random()*13) < 6){ const v = ri(7, 12); S.eth = Math.min(ethMax(), S.eth + v); num(o.x, o.y - 30, '에테르 +' + v, '#ff8ad8'); } if (oneIn(11)){ const v = Math.round(C*rnd(.6, 6.5)*tk()); S.orb += v; dq('orbget', v); num(o.x, o.y - 46, '오브 +' + fmtc(v), '#ff9a4a', 1); } } }
  if (o.hp <= 0){ o.dead = true; o.gone = true; sprFx('fx_boom', o.x, o.y - 16, 12, 128, 128, .4, .6, 0); if (!B.ents.some(x => x.kind === 'ore' && !x.dead)){ S.mineLv[B.mine]++; endDungeon('광산을 모두 캤습니다 · 다음엔 광석이 늘어납니다'); } } }
// 던전 (15.1절)
function enterRaid(i){ if (S.coupon.raid[i] < 20) return toast('토벌 쿠폰 20장이 필요합니다'); S.coupon.raid[i] -= 20; shut(); closeP(); newField('raid'); B.raid = i; B.timer = 600; B.d = {C:500 + S.sub[i]*50, lv:S.sub[i]*10 + 1000};
  B.ents.push(mkMob('g' + i, B.d.lv, 270, 200, {boss:1})); B.toQ = 300; B.waveN = 301; B.spT = 1; B.portals = [{x:120, y:180, a:1}, {x:420, y:180, a:1}]; B.d.mobs = ['m24', 'm26', 'm30', 'm33']; band(MOB('g' + i).n + ' 토벌', '10분 안에 쓰러뜨리세요', 2); snd('roar'); }
function enterMine(i){ if (S.coupon.mine[i] < 20) return toast('광산 쿠폰 20장이 필요합니다'); S.coupon.mine[i] -= 20; shut(); closeP(); newField('mine'); B.mine = i; B.timer = 600; B.d = {C:100 + S.top*6, lv:1};
  const n = 12 + S.mineLv[i]*2; for (let j = 0; j < n; j++) B.ents.push({id:eid++, side:1, kind:'ore', x:rnd(60, 480), y:rnd(120, FH*.55), hp:40, mhp:40, S:{df:[0, 0, 0, 0], ratio:1, pas:new Set()}, bf:{}, dead:false, hitT:0, t:0, k:i ? 'ore1' : 'ore0'});
  band(i ? '크리스탈 광산' : '오브 광산', '스킬로만 광석을 캘 수 있습니다', 2); }
function raidWin(){ S.sub[B.raid]++; endDungeon('토벌 성공! 다음 토벌의 보스가 강해집니다'); }
function endDungeon(msg){ B.phase = 'dend'; B.pT = 2.5; band(msg, '', 2.5); snd('win'); }
// ───────── 진행 ─────────
let flashT = 0, shakeT = 0;
const ANIM = {idle:[0, 6, 6], walk:[1, 6, 10], atk:[2, 6, 12], sk:[3, 6, 10], hit:[4, 3, 10], die:[5, 3, 6]}, FR = {mage:{walk:8}};
function effSpd(e){ let s = e.S.spd || 4; if (e.S.pas.has('p_lowspd')){ const r = e.hp/e.mhp; s += r <= .05 ? 3 : r <= .3 ? 2 : r <= .5 ? 1 : 0; } if (has(e, 'spdUp')) s *= 1.65; if (has(e, 'slow')) s *= .6; return s; }
function spawnMob(){ const p = pick(B.portals), d = B.d, k = pick(d.mobs); B.ents.push(mkMob(k, d.lv, p.x + rnd(-12, 12), p.y + rnd(-6, 6))); p.a = 1; }
function statusTick(e, dt){ if (e.dead) return; for (const k in e.bf){ e.bf[k] -= dt; if (e.bf[k] <= 0){ delete e.bf[k]; if (k === 'charm' && e.charmed){ e.side = 1; e.charmed = 0; e.tg = null; } if (k === 'doom'){ hit(e, e, e.mhp*2, {ign:1}); } if (k === 'bullet') e.bul = 0; } }
  e.tick = (e.tick || 0) + dt; if (e.tick >= 1){ e.tick -= 1;
    if (has(e, 'poison')) e.hp -= Math.max(1, Math.round(e.hp*.05)); if (has(e, 'bleed')) e.hp -= Math.max(1, Math.round(e.mhp*.01)); if (has(e, 'regen')) heal(e, e, e.mhp*.01);
    if (has(e, 'freeze') && e.S.pas.has('p_icerest')) heal(e, e, e.mhp*.01);
    if (e.S.pas.has('p_regen')) heal(e, e, Math.min(20000, e.mhp*.00001)); if (e.S.pas.has('p_ether') && e.kind === 'unit'){ const v = ri(4, 32); S.eth = Math.min(ethMax(), S.eth + v); e.u.an.eth += v; }
    if (e.kind === 'unit' && dist(e, TW) < 150 && B.mode === 'stage') heal(e, e, e.mhp*.01);
    if (e.hp <= 0 && !e.dead) die(e, null); }
  if (e.shdT !== undefined){ e.shdT -= dt; if (e.shdT <= 0){ e.shd = 0; delete e.shdT; } } }
function step(dt){ if (!B) return; B.t += dt; bandT -= dt; if (bandT <= 0) $('band').style.display = 'none'; flashT -= dt; shakeT -= dt;
  // 컨디션: 10분마다 1씩
  while (Date.now() - S.condT >= 600000){ S.condT += 600000; S.units.forEach(u => u.cond = Math.min(10, u.cond + 1)); }
  if (B.timer !== undefined && B.phase === 'fight'){ B.timer -= dt; if (B.timer <= 0) endDungeon('시간이 끝났습니다'); }
  // 소환
  if (B.phase === 'fight' && B.toQ > 0){ B.spT -= dt; if (B.spT <= 0 && alive(1).length < 60){ spawnMob(); B.toQ--; B.spT = rnd(.12, .3);
      if (B.bossDue && B.toQ <= B.d.cnt/2){ B.bossDue = 0; const st = cur(), p = B.portals[0]; B.ents.push(mkMob(st.boss.k, st.boss.lv + (st.endless ? 1200*S.loop : 0), p.x, p.y, {boss:1})); band('보스 등장', MOB(st.boss.k).n + ' Lv.' + st.boss.lv, 1.4); snd('roar'); } } }
  for (const p of B.portals) p.a = B.toQ > 0 ? Math.min(1, p.a + dt*3) : Math.max(0, p.a - dt*.6);
  // 비공정
  if (B.mode === 'stage'){ if (!B.ship){ B.shipT -= dt; if (B.shipT <= 0) B.ship = {x:-60, y:rnd(120, 260), vx:42, t:0}; } else { B.ship.t += dt; B.ship.x += B.ship.vx*dt; if (B.ship.x > W + 70){ B.ship = null; B.shipT = rnd(90, 150); } } }
  // 전역 스킬 게이지
  const GL = new Set(); party().forEach(u => Object.keys(u.sk).forEach(k => { if (isGlobal(k) && u.mac[k] && u.mac[k].on) GL.add(k); }));
  GL.forEach(id => { const h = glHolders(id).length; if (h) B.gl[id] = Math.min(1, (B.gl[id] || 0) + dt/SK[id].cd*(1 + .25*Math.min(4, h - 1))); }); B.glSet = GL;
  const ms = B.ents.filter(e => e.side === 1 && !e.dead);
  for (const e of B.ents){ e.t += dt; e.hitT -= dt; statusTick(e, dt); }
  // 아군 (유닛·소환물·매혹된 적)
  for (const e of B.ents){ if (e.side !== 0 || e.kind === 'ore') continue;
    if (e.dead){ if (e.kind === 'unit'){ e.rt -= dt; if (e.rt <= 0 && B.phase === 'fight') reviveEnt(e, TW.x + rnd(-40, 40), TW.y - 40); } continue; }
    if (e.life){ e.life -= dt; if (e.life <= 0){ e.dead = true; e.gone = true; continue; } }
    if (e.kind === 'mob') { mobAI(e, dt); continue; }
    if (has(e, 'freeze') || has(e, 'para') || has(e, 'stun')) continue;
    if (e.st === 'hit' && e.t < .14) continue; if ((e.st === 'atk' || e.st === 'sk') && e.t < .3) continue;
    const spd = effSpd(e); e.aT -= dt; e.skT -= dt;
    if (!e.tg || e.tg.dead || e.tg.side === e.side || Math.random() < .02) e.tg = pickT(e, 0);
    // 스킬: 장착한 것만, 게이지가 차고 조건이 맞고 에테르가 있으면
    if (e.kind === 'unit'){ const u = e.u, rate = skRate(spd)*(e.S.pas.has('p_cdr') ? 1/.9 : 1); for (const id in u.sk){ const m = u.mac[id]; if (!m || !m.on || isGlobal(id) || !exclOK(u, id)) continue; e.gg[id] = Math.min(SK[id].cd, (e.gg[id] || 0) + dt*rate); }
      if (e.skT <= 0){ e.skT = .25; for (const id of skOrder(u)){ const m = u.mac[id], k = SK[id]; if (!m || !m.on || isGlobal(id) || !exclOK(u, id) || (e.gg[id] || 0) < k.cd) continue; const cost = Math.round(k.eth*(e.S.pas.has('p_ethsave') ? .8 : 1)); if (S.eth < cost || !condOK(e, id)) continue; if (castSkill(e, id)){ S.eth -= cost; e.gg[id] = 0; (e.lc = e.lc || {})[id] = B.t; dq('ethuse', cost); dq('skuse', 1); break; } } } }
    if (e.st === 'sk' && e.t < .3) continue;
    const t = e.tg;
    if (has(e, 'fear')){ e.x += (Math.random() - .5)*40*dt; continue; }
    if (!t){ const hx = TW.x + Math.cos(e.id*1.7)*80, hy = TW.y - 90 + Math.sin(e.id*1.3)*30, d = Math.hypot(hx - e.x, hy - e.y); if (d > 6 && !has(e, 'root')){ e.st = 'walk'; const v = moveSpd(spd); e.x += (hx - e.x)/d*v*dt; e.y += (hy - e.y)/d*v*dt; e.flip = hx < e.x; } else e.st = 'idle'; continue; }
    const d = dist(e, t), rg = e.S.rg + (t.m && t.m.giant ? 40 : 14); e.flip = t.x < e.x;
    if (d > rg){ if (!has(e, 'root')){ e.st = 'walk'; const v = moveSpd(spd); e.x += (t.x - e.x)/d*v*dt; e.y += (t.y - e.y)/d*v*dt; } }
    else if (e.aT <= 0){ e.aT = atkWait(spd, e.S.fixed)*rnd(.95, 1.05); basic(e, t); }
    else if (e.st !== 'idle') e.st = 'idle'; }
  // 적
  for (const m of ms) if (m.side === 1 && m.kind === 'mob') mobAI(m, dt);
  // 장판
  for (const z of B.zones){ z.t -= dt; z.k = (z.k || 0) + dt; if (z.k < 1) continue; z.k -= 1; const ally = ['heal', 'swift', 'exp'].includes(z.z);
    for (const x of B.ents){ if (x.dead || x.kind === 'ore' || Math.hypot(x.x - z.x, x.y - z.y) > z.r) continue; if (ally ? x.side !== z.side : x.side === z.side) continue;
      if (z.z === 'fire'){ if (x.S.pas.has('p_firedrink') || (x.m && x.m.pas.includes('firedrink'))) x.hp = Math.min(x.mhp, x.hp + x.mhp*.01); else hit(z.src, x, x.mhp*.01, {ign:1}); }
      if (z.z === 'pollute') hit(z.src, x, x.mhp*.01, {ign:1}); if (z.z === 'poisonc') addBuff(x, 'poison', 10);
      if (z.z === 'heal') heal(z.src, x, x.mhp*.01); if (z.z === 'swift') addBuff(x, 'spdUp', 1.2); if (z.z === 'exp') addBuff(x, 'expUp', 1.2); } }
  B.zones = B.zones.filter(z => z.t > 0); for (const c of B.corpses) c.t += dt;
  // 겹침 풀기
  const L = B.ents.filter(e => !e.dead && e.kind !== 'ore'); for (let i = 0; i < L.length; i++){ const a = L[i]; for (let j = i + 1; j < L.length; j++){ const b = L[j], dx = b.x - a.x, dy = b.y - a.y; if (dx > 20 || dx < -20) continue; const d2 = dx*dx + dy*dy, m = a.m && a.m.giant || b.m && b.m.giant ? 40 : 15; if (d2 < m*m){ const d = Math.sqrt(d2) || 1, p = (m - d)/2*.6; if (!(a.m && a.m.giant)){ a.x -= dx/d*p; a.y -= dy/d*p*.7; } if (!(b.m && b.m.giant)){ b.x += dx/d*p; b.y += dy/d*p*.7; } } } }
  for (const e of L){ e.x = clamp(e.x, 14, W - 14); e.y = clamp(e.y, 60, FH - 30); }
  // 투사체
  for (const p of B.proj){ p.t += dt; if (p.kind === 'none'){ if (p.t >= p.d){ p.dead = true; p.fn(); } continue; } const k = Math.min(1, p.t/p.d), tx = p.tg.x, ty = p.tg.y - 18; p.x = p.sx + (tx - p.sx)*k; p.y = p.sy + (ty - p.sy)*k - Math.sin(k*Math.PI)*(p.kind === 'arrow' ? 18 : 8); p.a = Math.atan2(ty - p.sy, tx - p.sx); if (k >= 1){ p.dead = true; if (!p.tg.dead || p.kind === 'big') p.fn(); fx.push({k:'hit', x:tx, y:ty, t:0, c:p.kind === 'magic' || p.kind === 'big' ? '#c890ff' : p.kind === 'holy' ? '#fff3a0' : '#ffe9c0'}); } }
  B.proj = B.proj.filter(p => !p.dead); for (const e of B.ents) if (e.side === 1 && e.dead && e.kind !== 'ore'){ e.fade -= dt*2.5; if (e.fade <= 0) e.gone = true; } B.ents = B.ents.filter(e => !e.gone);
  for (const f of fx){ f.t += dt; if (f.k === 'coin'){ f.vy += 260*dt; f.x += f.vx*dt; f.y += f.vy*dt; } } fx = fx.filter(f => f.t < (f.k === 'num' ? .8 : f.k === 'coin' ? .55 : f.k === 'ring' ? .45 : f.k === 'spr' ? f.d : f.k === 'orbit' ? 4 : f.k === 'beam' ? .35 : .25));
  for (const c of B.chests) c.t += dt; B.tower.hitT -= dt;
  for (const e of B.ents) if (e.kind === 'unit'){ e.dps = e.dps.filter(x => B.t - x[0] < 5); const v = e.dps.reduce((a, x) => a + x[1], 0)/5; e.u.an.cur = v; if (v > e.u.an.best) e.u.an.best = v; }
  if (S.eth > ethMax()) S.eth = ethMax();
  // 판정
  if (B.phase === 'fight'){
    if (B.tower.hp <= 0){ if (B.mode === 'stage'){ B.phase = 'fail'; B.pT = 2.2; band('게임 오버', '타워가 무너졌습니다 · 이번 웨이브를 처음부터', 2.2); snd('roar'); } else endDungeon('타워가 무너졌습니다'); return; }
    if (B.mode === 'stage' && B.toQ <= 0 && !B.bossDue && !alive(1).length){ const st = cur(); dq('wave', 1); S.regV[st.r] = (S.regV[st.r] || 0) + 1;
      if (S.wave < st.waves.length - 1){ S.wave++; startWave(); }
      else { B.phase = 'clear'; B.pT = 2.4; band('스테이지 클리어', '축하합니다! 다음 스테이지로 이동합니다', 2.4); snd('win'); if (st.gi >= S.top) S.top = st.gi + 1; } save(); }
    if (B.mode === 'raid' && B.toQ <= 0 && alive(1).filter(x => !x.m.giant).length === 0){ B.toQ = 60; } }
  else if (B.phase === 'fail' || B.phase === 'clear' || B.phase === 'dend'){ B.pT -= dt; if (B.pT <= 0){
    if (B.phase === 'fail'){ B.ents = B.ents.filter(e => e.kind === 'unit'); B.proj = []; B.zones = []; B.tower.hp = B.tower.max; B.ents.forEach((e, i) => reviveEnt(e, TW.x + rnd(-40, 40), TW.y - 40)); startWave(); }
    else if (B.phase === 'clear'){ const st = cur(); if (st.endless){ S.loop++; S.wave = 0; startStage(st.gi, 1); } else { S.units.forEach(u => u.an.k = 0); startStage(Math.min(STAGES.length - 1, st.gi + 1)); } save(); }
    else { startStage(S.stage, 1); } } } }
function mobAI(m, dt){ if (m.dead || has(m, 'freeze') || has(m, 'para') || has(m, 'stun')) return; m.born += dt; m.aT -= dt; m.atkT = (m.atkT || 0) - dt;
  // 몬스터 스킬
  if (m.m && m.m.sk && !m.charmed){ const k = MSK[m.m.sk]; m.gg.m = (m.gg.m || 0) + dt; if (m.gg.m >= k.cd){ const t = pickT(m, 0); if ((t && dist(m, t) < 200) || k.self){ m.gg.m = 0; if (k.s) addBuff(t, k.s, k.time); if (k.dmg) hit(m, t, m.S.at*k.dmg, {type:k.leech || k.s === 'stun' ? 0 : 1}); if (k.heal){ const a = B.ents.filter(x => x.side === 1 && !x.dead && dist(x, m) < 120).sort((p, q) => p.hp/p.mhp - q.hp/q.mhp)[0]; if (a) a.hp = Math.min(a.mhp, a.hp + a.mhp*k.heal); } if (k.aoe) for (const x of foesOf(m)) if (dist(x, m) < 90) hit(m, x, m.S.at*k.aoe); if (k.aoeS) for (const x of foesOf(m)) if (dist(x, m) < 100) addBuff(x, k.aoeS, k.time); if (k.self) addBuff(m, k.self, k.time); if (k.leech) m.hp = Math.min(m.mhp, m.hp + m.S.at*k.dmg); if (k.summon && B.d && B.d.mobs) for (let s = 0; s < k.summon; s++) B.ents.push(mkMob(B.d.mobs[0], B.d.lv, m.x + rnd(-20, 20), m.y + rnd(-10, 10))); num(m.x, m.y - 50, k.n, '#d08aff'); } } }
  if (has(m, 'fear')){ m.x += (m.x - TW.x > 0 ? 1 : -1)*30*dt; m.y -= 30*dt; m.st = 'walk'; return; }
  let t = null; const F = foesOf(m); if (m.tg && !m.tg.dead && m.tg.side !== m.side && dist(m, m.tg) < 220) t = m.tg; else { const n = nearest(m, F); if (n && (dist(m, n) < 130 || m.charmed)) t = n; m.tg = t; }
  const toTower = !t && m.side === 1, tx = t ? t.x : TW.x, ty = t ? t.y : TW.y - 14, d = Math.hypot(tx - m.x, ty - m.y), rg = toTower ? 54 : m.S.rg + (m.m && m.m.giant ? 40 : 14); m.flip = tx > m.x;
  if (d > rg){ if (!has(m, 'root')){ const sp = moveSpd(effSpd(m))*(m.m && m.m.giant ? .6 : .8)*dt; m.x += (tx - m.x)/d*sp; m.y += (ty - m.y)/d*sp; } m.st = 'walk'; }
  else { m.st = 'idle'; if (m.aT <= 0){ m.aT = atkWait(effSpd(m)); m.atkT = .25;
      if (toTower){ const dd = Math.round(m.S.at*(has(m, 'atkDn') ? .5 : 1)); B.tower.hp -= dd; B.tower.hitT = .12; num(TW.x + rnd(-24, 24), TW.y - 110, fmt(dd), '#ff6a5a'); }
      else if (m.S.rg > RU*1.5) shoot(m, t, m.S.t === 1 ? 'magic' : m.S.t === 3 ? 'big' : 'arrow', () => hit(m, t, m.S.at, {type:m.S.t}));
      else hit(m, t, m.S.at, {type:m.S.t}); } } }
function basic(e, t){ const role = e.S.role; e.st = 'atk'; e.t = 0; const at = e.S.at;
  if (has(e, 'berserk')){ for (const x of foesOf(e)) if (dist(x, e) < 70) hit(e, x, at); e.hp -= Math.max(1, Math.round(e.mhp*.001)); sprFx('fx_slash', e.x, e.y - 18, 6, 128, 150, .2, .6, 2); snd('slash'); return; }
  if (role === 'm'){ snd('slash'); hit(e, t, at); sprFx('fx_slash', t.x + (e.x < t.x ? -6 : 6), t.y - 18, 6, 128, 150, .2, .35, Math.floor(Math.random()*3)); }
  else shoot(e, t, role === 'r' ? (e.S.t === 3 ? 'big' : 'arrow') : role === 'h' ? 'holy' : 'magic', () => { hit(e, t, at); snd('hit'); }); }
// ───────── 그리기 ─────────
const cv = $('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
const SCU = .64;
function tile(k, x, y, s, white){ const i = DC[k]; g.drawImage(white ? IMG.dc_w : IMG.dc, (i % 16)*32, Math.floor(i/16)*32, 32, 32, x, y, s, s); }
function drawUnitSpr(cls, e, alpha){ const im = IMG['u_' + cls], img = CLS[cls].img, A = ANIM[e.st] || ANIM.idle, fr = (FR[img] || {})[e.st] || A[1]; let f = Math.floor(e.t*A[2]);
  f = e.st === 'idle' || e.st === 'walk' ? f % fr : Math.min(fr - 1, f); if (e.dead) f = Math.min(2, Math.floor(e.t*6));
  const row = e.dead ? 5 : A[0], w = 128*SCU, h = 112*SCU, X = Math.round(e.x), Y = Math.round(e.y);
  g.globalAlpha = (e.dead ? Math.max(0, 1 - e.t*.8) : 1)*(alpha || 1)*(has(e, 'stealth') ? .4 : 1); g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 11, 4, 0, 0, 7); g.fill();
  g.save(); g.translate(X, 0); if (e.flip) g.scale(-1, 1); g.drawImage(im, f*128, row*112, 128, 112, -w*.36, Y - h + 4, w, h);
  if (e.hitT > 0 && !e.dead){ g.globalAlpha = .5; g.drawImage(IMG[img + '_w'], f*128, row*112, 128, 112, -w*.36, Y - h + 4, w, h); } g.restore(); g.globalAlpha = 1; }
function bars(e, w, yo){ const X = Math.round(e.x), Y = Math.round(e.y) - yo, r = Math.max(0, e.hp/e.mhp); g.fillStyle = '#000a'; g.fillRect(X - w/2 - 1, Y, w + 2, 4); g.fillStyle = e.side ? '#ffd24a' : r > .5 ? '#5ab0ff' : r > .25 ? '#ffc84a' : '#ff5a4a'; g.fillRect(X - w/2, Y + 1, w*r, 2);
  if (e.shd > 0){ g.fillStyle = '#9ad0ff'; g.fillRect(X - w/2, Y - 2, w*Math.min(1, e.shd/e.mhp), 2); }
  let i = 0; for (const k in e.bf){ const c = DEBUFF.includes(k) ? '#ff5a8a' : '#7fe07a'; g.fillStyle = c; g.fillRect(X - w/2 + i*5, Y - 5, 4, 3); if (++i > 6) break; } }
function drawEnt(e){ const X = Math.round(e.x), Y = Math.round(e.y);
  if (e.kind === 'unit'){ if (e.shd > 0){ g.strokeStyle = '#9ad0ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y - 16, 18, 22, 0, 0, 7); g.stroke(); } if (has(e, 'mech')){ tile('mech', X - 26, Y - 54, 52); } drawUnitSpr(e.u.cls, e); if (!e.dead) bars(e, 24, 48); return; }
  if (e.kind === 'summon'){ if (e.sum === 'clone') drawUnitSpr(e.cls, e, .65); else { const s = e.sum === 'golem' ? 40 : 34; g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 11, 4, 0, 0, 7); g.fill(); tile(e.sum, X - s/2, Y - s + 4 - (e.st === 'walk' ? Math.abs(Math.sin(e.t*9))*2 : 0), s); } if (!e.dead) bars(e, 20, 44); return; }
  if (e.kind === 'ore'){ const s = 44; tile(e.k, X - s/2, Y - s + 6, s, e.hitT > 0); g.fillStyle = '#000a'; g.fillRect(X - 16, Y - s, 32, 4); g.fillStyle = '#7fd0ff'; g.fillRect(X - 15, Y - s + 1, 30*e.hp/e.mhp, 2); return; }
  const sc = e.m.giant ? 3.6 : e.boss ? 2.2 : 1.25, s = 32*sc*(e.dead ? .6 + .4*e.fade : 1), hop = e.st === 'walk' ? Math.abs(Math.sin(e.t*9))*3 : 0, lunge = e.atkT > 0 ? 5*Math.sin(e.atkT/.25*Math.PI) : 0, rise = Math.min(1, (e.born || 0)/.35 + (e.boss ? 1 : 0));
  g.globalAlpha = e.dead ? Math.max(0, e.fade) : rise; g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 13*sc/1.25, 4.5*sc/1.25, 0, 0, 7); g.fill();
  if (e.charmed){ g.strokeStyle = '#ff8ad8'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y, 15, 5, 0, 0, 7); g.stroke(); }
  g.save(); g.translate(X + (e.flip ? lunge : -lunge), 0); if (e.flip) g.scale(-1, 1); const dy = Y - s + 4 - hop + (1 - rise)*12; tile(e.k, -s/2, dy, s);
  if (e.hitT > 0){ g.globalAlpha = .6; tile(e.k, -s/2, dy, s, 1); } if (has(e, 'freeze')){ g.globalAlpha = .45; g.fillStyle = '#9ad8ff'; g.fillRect(-s/2, dy, s, s); } g.restore(); g.globalAlpha = 1;
  if (!e.dead && (e.hp < e.mhp || e.boss)) bars(e, e.m.giant ? 90 : e.boss ? 44 : 24, s + 2); }
function drawTower(){ const X = TW.x, Y = TW.y, hit = B.tower.hitT > 0, pu = .5 + .5*Math.sin(B.t*2.4), P = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X + p[0], Y + p[1]) : g.moveTo(X + p[0], Y + p[1])); g.closePath(); g.fill(); };
  g.fillStyle = '#000a'; g.beginPath(); g.ellipse(X, Y + 6, 50, 15, 0, 0, 7); g.fill();
  P('#3a3640', [[-44, 0], [44, 0], [36, -12], [-36, -12]]); P('#57525e', [[-36, -12], [36, -12], [36, -16], [-36, -16]]); P('#2c2932', [[-30, -16], [30, -16], [26, -40], [-26, -40]]); P('#4a4652', [[-26, -40], [26, -40], [26, -44], [-26, -44]]);
  for (const sx of [-22, 22]){ P('#6a2a34', [[sx - 4, -44], [sx + 4, -44], [sx + 2, -56], [sx - 2, -56]]); P('#ff6a6a', [[sx - 1, -56], [sx + 1, -56], [sx, -62]]); }
  g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(X, Y - 78, 4, X, Y - 78, 60); gl.addColorStop(0, 'rgba(255,60,80,' + (.35 + .2*pu) + ')'); gl.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = gl; g.fillRect(X - 60, Y - 140, 120, 120); g.globalCompositeOperation = 'source-over';
  const fy = -50 - 4*pu; P(hit ? '#fff' : '#7a0f22', [[0, fy - 68], [16, fy - 34], [10, fy], [-10, fy], [-16, fy - 34]]); P(hit ? '#fff' : '#c8203a', [[0, fy - 68], [16, fy - 34], [0, fy - 20], [-6, fy - 36]]); P(hit ? '#fff' : '#ff5a6a', [[0, fy - 68], [-6, fy - 36], [-16, fy - 34]]); P('#ffc8d0', [[-2, fy - 58], [2, fy - 58], [-4, fy - 40]]);
  const r = Math.max(0, B.tower.hp/B.tower.max), ty = Y - 132; g.fillStyle = '#000a'; g.fillRect(X - 40, ty, 80, 5); g.fillStyle = '#4fa8ff'; g.fillRect(X - 39, ty + 1, 78*r, 3); txt(fmt(Math.max(0, B.tower.hp)) + '/' + fmt(B.tower.max), X, ty - 4, 'bold italic 12px sans-serif', '#7fc8ff'); }
function drawShip(s){ const X = s.x, Y = s.y + Math.sin(s.t*2)*4; g.fillStyle = '#7a5a3a'; g.fillRect(X - 18, Y + 12, 36, 8); g.fillStyle = '#c8a060'; g.beginPath(); g.ellipse(X, Y, 34, 14, 0, 0, 7); g.fill(); g.fillStyle = '#e8c890'; g.beginPath(); g.ellipse(X - 6, Y - 4, 22, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#4a3a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(X - 14, Y + 10); g.lineTo(X - 10, Y + 12); g.moveTo(X + 14, Y + 10); g.lineTo(X + 10, Y + 12); g.stroke(); txt('Touch', X, Y - 18, 'bold 12px sans-serif', '#fff'); }
function render(){ g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; if (shakeT > 0) g.translate(Math.round(rnd(-3, 3)), Math.round(rnd(-3, 3)));
  for (let y = -40; y < FH; y += 1104) for (let x = 0; x < W; x += 552) g.drawImage(IMG.ground2, x, y, 552, 1104);
  g.fillStyle = B && B.mode === 'mine' ? '#10203055' : B && B.mode === 'raid' ? '#30101055' : '#0003'; g.fillRect(0, 0, W, FH);
  const vg = g.createRadialGradient(270, FH*.5, 160, 270, FH*.5, FH*.75); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#000b'); g.fillStyle = vg; g.fillRect(0, 0, W, FH);
  if (!B) return;
  for (const z of B.zones){ const c = {fire:'255,110,40', pollute:'140,200,60', poisonc:'120,220,80', heal:'120,240,140', swift:'120,200,255', exp:'255,220,100'}[z.z]; g.fillStyle = 'rgba(' + c + ',' + (.18 + .06*Math.sin(B.t*6)) + ')'; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r*.45, 0, 0, 7); g.fill(); }
  for (const p of B.portals) if (p.a > .02){ const k = 1 + .07*Math.sin(B.t*6 + p.x); g.globalAlpha = p.a*.9; g.fillStyle = '#1c0828'; g.beginPath(); g.ellipse(p.x, p.y, 28*k, 10*k, 0, 0, 7); g.fill(); g.strokeStyle = '#d060ff'; g.lineWidth = 3; g.stroke(); g.globalAlpha = p.a*.55; g.strokeStyle = '#ffc8ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(p.x, p.y, 17*k, 6*k, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  for (const c of B.chests) tile('chest', c.x - 14, c.y - 26 + Math.sin(c.t*3)*1.5, 28);
  if (B.mode !== 'mine') drawTower();
  const E = B.ents.slice().sort((a, b) => (b.dead - a.dead) || a.y - b.y); for (const e of E) drawEnt(e);
  for (const p of B.proj){ if (p.kind === 'none') continue; if (p.kind === 'arrow'){ g.strokeStyle = '#f4e6c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x - Math.cos(p.a)*9, p.y - Math.sin(p.a)*9); g.lineTo(p.x, p.y); g.stroke(); }
    else { const c = p.kind === 'holy' ? '#fff3a0' : p.kind === 'big' ? '#ff9a6a' : '#c890ff', r = p.kind === 'big' ? 6 : 4; g.globalCompositeOperation = 'lighter'; g.fillStyle = c; g.globalAlpha = .35; g.beginPath(); g.arc(p.x, p.y, r*2, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; } }
  for (const f of fx){ if (f.k === 'spr' && IMG[f.img]){ const i = Math.min(f.n - 1, Math.floor(f.t/f.d*f.n)), w = f.cw*f.sc, h = f.ch*f.sc; g.globalCompositeOperation = 'lighter'; g.drawImage(IMG[f.img], i*f.cw, f.row*f.ch, f.cw, f.ch, f.x - w/2, f.y - h/2, w, h); g.globalCompositeOperation = 'source-over'; }
    if (f.k === 'ring'){ const k = f.t/.45; g.globalAlpha = 1 - k; g.strokeStyle = f.c; g.lineWidth = 2; g.beginPath(); g.ellipse(f.x, f.y - 4, f.r*(.4 + .6*k), f.r*(.4 + .6*k)*.45, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (f.k === 'beam'){ g.globalAlpha = 1 - f.t/.35; g.strokeStyle = f.c; g.lineWidth = 10; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + Math.cos(f.a)*f.L, f.y + Math.sin(f.a)*f.L); g.stroke(); g.globalAlpha = 1; }
    if (f.k === 'orbit' && !f.e.dead){ for (let i = 0; i < f.n; i++){ const a = f.t*8 + i*Math.PI*2/f.n; g.fillStyle = '#e8e8f0'; g.fillRect(f.e.x + Math.cos(a)*50 - 3, f.e.y - 16 + Math.sin(a)*22 - 3, 6, 6); } }
    if (f.k === 'hit'){ const k = f.t/.25; g.globalAlpha = 1 - k; g.fillStyle = f.c; for (let i = 0; i < 5; i++){ const a = i*1.26 + f.x; g.fillRect(f.x + Math.cos(a)*k*12 - 1, f.y + Math.sin(a)*k*10 - 1, 3, 3); } g.globalAlpha = 1; }
    if (f.k === 'coin'){ g.globalAlpha = 1 - f.t/.55; g.fillStyle = '#ffd24a'; g.fillRect(f.x - 2, f.y - 2, 4, 4); g.globalAlpha = 1; } }
  if (B.ship) drawShip(B.ship);
  for (const f of fx) if (f.k === 'num'){ const k = f.t/.8; g.globalAlpha = k < .7 ? 1 : (1 - k)/.3; txt(f.s, f.x, f.y - k*22, (f.big ? 'bold italic 16px' : 'bold 12px') + ' sans-serif', f.c); g.globalAlpha = 1; }
  if (flashT > 0){ g.fillStyle = 'rgba(255,240,220,' + flashT*.6 + ')'; g.fillRect(0, 0, W, FH); } }
function txt(s, x, y, font, c){ g.font = font; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
cv.addEventListener('pointerdown', ev => { if (!B) return; const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left)/r.width*W, y = (ev.clientY - r.top)/r.height*FH; if (B.ship && Math.hypot(x - B.ship.x, y - B.ship.y) < 50) shipTap(); });

// ───────── 화면 위 정보 ─────────
function hud(){ $('cCry').textContent = fmtc(S.crystal); $('cOrb').textContent = fmt(S.orb); $('cGold').textContent = fmt(S.gold); if (!B) return;
  if (B.mode === 'stage'){ const st = cur(), d = B.d || {}; $('sName').textContent = stageName(st) + (st.endless ? ' ·' + (S.loop + 1) : ''); $('sWave').textContent = (S.wave + 1) + '/' + st.waves.length; $('sMob').textContent = Math.max(0, B.waveN - B.killed) + '/' + B.waveN; }
  else { $('sName').textContent = B.mode === 'raid' ? MOB('g' + B.raid).n + ' 토벌' : (B.mine ? '크리스탈 광산' : '오브 광산') + ' Lv.' + (S.mineLv[B.mine] + 1); $('sWave').textContent = '-'; $('sMob').textContent = B.mode === 'mine' ? B.ents.filter(x => x.kind === 'ore' && !x.dead).length + '광석' : alive(1).length + ''; }
  const dt = $('dtimer'); if (B.timer !== undefined){ dt.style.display = 'block'; dt.textContent = Math.floor(B.timer/60) + ':' + String(Math.floor(B.timer % 60)).padStart(2, '0'); } else dt.style.display = 'none';
  $('ethV').textContent = fmtc(S.eth) + ' / ' + fmtc(ethMax()); $('ethBar').style.width = S.eth/ethMax()*100 + '%';
  const P = party(); $('pCnt').textContent = P.length + '/' + PARTY_MAX;
  const pl = $('plist'), key = P.map(u => u.id + ':' + u.cls).join(); if (pl.dataset.k !== key){ pl.dataset.k = key; pl.innerHTML = P.map(u => '<div class="pr" data-u="' + u.id + '"><div class="pp"><img src="' + PORT[u.cls] + '" alt=""><div class="sk"></div><small></small></div><div class="hp"><span></span><u><i></i></u></div></div>').join(''); }
  for (const r of pl.children){ const u = S.units.find(x => x.id === +r.dataset.u), e = B.ents.find(x => x.u === u); if (!u || !e) continue; r.classList.toggle('dead', e.dead); r.querySelector('img').style.opacity = e.dead ? .25 : 1; r.querySelector('.sk').innerHTML = e.dead ? ic(15) : '';
    r.querySelector('small').textContent = e.dead ? Math.ceil(e.rt) + '초' : 'Lv' + u.lv; r.querySelector('.hp span').textContent = '♥ ' + fmt(e.hp) + '/' + fmt(e.mhp); r.querySelector('.hp i').style.width = e.hp/e.mhp*100 + '%'; }
  const gb = $('glbar'), G = [...(B.glSet || [])], gk = G.join(); if (gb.dataset.k !== gk){ gb.dataset.k = gk; gb.innerHTML = G.map(id => '<button data-g="' + id + '" onclick="glCast(\'' + id + '\')"><i></i><span>' + SK[id].n + '<br>' + SK[id].eth + '</span></button>').join(''); }
  for (const b of gb.children){ const v = B.gl[b.dataset.g] || 0; b.firstChild.style.height = v*100 + '%'; b.classList.toggle('rdy', v >= 1 && S.eth >= SK[b.dataset.g].eth); }
  $('bChest').style.display = B.chests.length ? 'flex' : 'none'; $('chN').textContent = B.chests.length; $('bSpd').textContent = 'x' + S.speed; $('bPause').classList.toggle('on', paused);
  badge('bdQuest', qReady()); badge('bdShop', S.dbox.n); badge('bdItem', S.inv.filter(i => i.nw).length); }
const badge = (id, n) => { const b = $(id); b.style.display = n ? 'block' : 'none'; b.textContent = n > 99 ? '99+' : n; };
function toast(s){ const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 1800); }
// ───────── 패널 ─────────
let PN = null, DU = 0, DT = 'inv', SEL = new Set(), selMode = false, CC = {i:1, g:0};
const COND = ['항상', '적 체력 ≤', '아군 전체 체력 ≤', '내 체력 ≤', '쓰러진 아군 있음', '디버프 걸린 아군', '에테르 ≥', '주기', '이 버프가 없을 때', '아군 하나라도 체력 ≤'];
const condTxt = m => { const c = m.c || 0, v = condV(m); return COND[c] + (CONDV[c] ? ' ' + v + (c === 6 ? '' : c === 7 ? '초' : '%') : ''); };
function openP(p){ PN = p; $('panel').style.display = 'flex'; document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('sel', b.dataset.p === p)); draw(); }
function closeP(){ if (PN === 'det'){ PN = 'unit'; return draw(); } PN = null; $('panel').style.display = 'none'; document.querySelectorAll('#nav button').forEach(b => b.classList.remove('sel')); selMode = false; SEL.clear(); }
window.closeP = closeP; $('pclose').onclick = () => { snd('click'); closeP(); };
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { snd('click'); if (PN === b.dataset.p) closeP(); else openP(b.dataset.p); });
function draw(){ const b = $('pbody'), sc = b.scrollTop; let h = ''; if (PN === 'unit') h = pUnit(); if (PN === 'det') h = pDet(); if (PN === 'item') h = pItem(); if (PN === 'quest') h = pQuest(); if (PN === 'shop') h = pShop(); b.innerHTML = h; b.scrollTop = sc; live(); }
// 골드 레벨업: 배수만큼(모자라면 살 수 있는 만큼)
function buyN(u){ let n = 0, c = 0, g = S.gold, L = u.lv; const r = CLS[u.cls].ratio; while (n < S.mul){ const k = lvCost(L + n + 1, r); if (g < k) break; g -= k; c += k; n++; } return n ? {n, c, ok:1} : {n:1, c:lvCost(L + 1, r), ok:0}; }
window.lvUp = id => { const u = S.units.find(x => x.id === id), b = buyN(u); if (!b.ok) return; S.gold -= b.c; for (let i = 0; i < b.n; i++) levelUp(u); snd('up'); save(); draw(); };
const ico14 = () => '<i class="ic" style="--i:14;width:18px;height:18px;background-size:324px 18px;background-position:-252px 0;margin-right:3px"></i>';
const stars = n => '<span style="color:#ffd24a;font-size:11px">' + '★'.repeat(n) + '</span>';
function pUnit(){ let h = '<div class="mulbar">' + [100, 10, 1].map(m => '<button class="' + (S.mul === m ? 'sel' : '') + '" onclick="S.mul=' + m + ';draw()">+' + m + '</button>').join('') + '</div>';
  S.units.forEach((u, i) => { const s = ustats(u), b = buyN(u), need = lvCost(u.lv + 1, CLS[u.cls].ratio);
    h += '<div class="urow"><div class="por"><img src="' + PORT[u.cls] + '" alt=""><b class="lv">Lv.' + u.lv + '</b><span class="nm">' + u.name + '</span></div><div class="mid"><div class="bt3">' +
      '<button class="bOn' + (u.on ? ' on' : '') + '" onclick="tog(' + u.id + ')">' + (u.on ? 'On' : 'Off') + '</button><button class="bDet" onclick="det(' + u.id + ')"><span style="font-size:13px;color:' + GRADE_C[u.grade] + '">' + GRADE_N[u.grade] + '</span> ' + CLS[u.cls].n + '</button>' +
      '<button class="bLv" data-lv="' + u.id + '" onclick="lvUp(' + u.id + ')"' + (b.ok ? '' : ' disabled') + '><b>' + ico14() + '-' + fmt(b.c) + '</b><small>레벨업 +' + b.n + '</small></button></div>' +
      '<div class="sub"><span>공격 ' + fmt(s.at) + '</span><span class="bar"><i style="width:100%"></i><span>♥ ' + fmt(s.hp) + '</span></span><span class="bar xp"><i style="width:' + Math.min(100, u.exp/need*100) + '%"></i><span>Exp. ' + fmt(u.exp) + '/' + fmt(need) + '</span></span></div></div>' +
      '<div class="ord"><button onclick="ord(' + i + ',-1)" aria-label="위로">▲</button><button onclick="ord(' + i + ',1)" aria-label="아래로">▼</button></div></div>'; });
  return h + '<button class="addu" onclick="hireOpen()">' + dcs('deck0', 32) + '새로운 유닛 추가 <span style="color:#888;font-size:13px">' + S.units.length + '/' + UNIT_MAX + '</span></button>'; }
window.tog = id => { const u = S.units.find(x => x.id === id); if (!u.on && party().length >= PARTY_MAX) return toast('출전은 ' + PARTY_MAX + '명까지입니다'); u.on = !u.on; snd('click'); syncParty(); save(); draw(); };
window.ord = (i, d) => { const j = i + d; if (j < 0 || j >= S.units.length) return; [S.units[i], S.units[j]] = [S.units[j], S.units[i]]; save(); draw(); };
window.det = id => { DU = id; PN = 'det'; snd('click'); draw(); };
window.detMove = d => { const i = S.units.findIndex(x => x.id === DU); DU = S.units[(i + d + S.units.length) % S.units.length].id; draw(); };
const SLOTN = ['무기', '투구', '갑옷', '장신구', '장신구', '장신구'];
function pDet(){ const u = S.units.find(x => x.id === DU); if (!u){ PN = 'unit'; return pUnit(); } const s = ustats(u), c = CLS[u.cls], e = B && B.ents.find(x => x.u === u), need = lvCost(u.lv + 1, c.ratio);
  let h = '<div class="dhead"><button class="ar" style="left:4px" onclick="detMove(-1)" aria-label="이전 유닛">‹</button><img class="pimg" src="' + PORT[u.cls] + '" alt=""><span class="gl">GRADE</span><b class="grade" style="color:' + GRADE_C[u.grade] + '">' + GRADE_N[u.grade] + '</b>' +
    '<img class="ped" src="' + MODEL[u.cls] + '" alt=""><span class="cl">Class Lv. ' + (u.clv[u.cls] || 1) + '</span><span class="cn">' + c.n + ' ' + stars(c.tier) + '</span><button class="ar" style="right:46px" onclick="detMove(1)" aria-label="다음 유닛">›</button><button class="x" onclick="closeP()" aria-label="닫기">✕</button>' +
    (u.reinc ? '<span style="position:absolute;left:8px;top:6px;color:#ffd24a;font-size:14px">★ ' + u.reinc + '</span>' : '') + '</div>';
  h += '<div class="dline"><b class="num">Lv. ' + u.lv + '</b><b>' + u.name + '</b><span style="color:#6ab8ff;font-size:12px">Exp.</span><span class="bar xp" style="height:16px"><i style="width:' + Math.min(100, u.exp/need*100) + '%"></i><span style="line-height:16px">' + fmt(u.exp) + '/' + fmt(need) + '</span></span></div>';
  const gm = GRADE_M[u.grade];
  h += '<div class="stg"><div><em>공격</em>' + fmt(s.at) + ' <span class="g">+' + (gm*c.g.at + 1.875).toFixed(2) + '</span></div><div><em>체력</em>' + fmt(e ? e.hp : s.hp) + '/' + fmt(s.hp) + '</div><div><em>속도</em>' + s.spd + '</div><div><em>치명</em>' + (s.cr/30).toFixed(2) + '%</div>' +
    s.df.map((d, i) => '<div><em>' + AT_N[i] + '방어</em>' + d.toFixed(1) + '</div>').join('') + '<div><em>비율</em>' + c.ratio + '</div><div><em>공격 유형</em>' + AT_N[c.at] + '</div><div><em>컨디션</em>' + u.cond + '/10</div><div><em>환생</em>' + u.reinc + '</div></div>';
  h += '<div class="eqs">' + SLOTN.map((n, i) => { const it = u.eq[i] && itemOf(u.eq[i]); return '<div class="slot" style="border-color:' + (it ? IG_C[it.g - 1] : '#3a3c44') + '" onclick="' + (it ? 'itemPop(' + it.id + ',' + u.id + ')' : '') + '">' + (it ? dcs(baseOf(it).ic, 48) : n) + '</div>'; }).join('') + '</div>';
  h += '<div class="tabs">' + [['inv', '인벤토리'], ['sk', '스킬'], ['cls', '클래스 변경'], ['an', '전투분석']].map(t => '<button class="' + (DT === t[0] ? 'sel' : '') + '" onclick="dtab(\'' + t[0] + '\')">' + t[1] + '</button>').join('') + '</div>';
  if (DT === 'inv'){ h += '<div class="grid">' + sortedInv().map(it => { const o = ownerOf(it.id); return '<div class="it' + (canEq(u, it) ? ' no' : '') + '" style="border-color:' + IG_C[it.g - 1] + '" onclick="itemPop(' + it.id + ',' + u.id + ')">' + dcs(baseOf(it).ic, 40) + (o ? '<span class="lk">' + (o === u ? '착용' : o.name) + '</span>' : '') + (it.nw ? '<span class="nw">N</span>' : '') + (it.g > 1 ? '<span class="nw" style="left:auto;right:2px;color:' + IG_C[it.g - 1] + '">' + it.g + '</span>' : '') + '</div>'; }).join('') + '</div>';
    h += '<div class="ibar"><span class="t">' + dcs('chest', 22) + S.inv.length + '/' + BAG_MAX + '</span><button class="btn" onclick="bestEq(' + u.id + ')">최강장착</button><button class="btn" onclick="draw()">정렬</button></div>'; }
  if (DT === 'sk'){ const learned = skOrder(u), teach = CLS_SK(u.cls).filter(id => !u.sk[id]);
    h += '<div class="skfoot">장착 <b>' + eqCnt(u) + '/' + EQ_MAX + '</b> · 용량 <b>' + capUsed(u) + '/' + capMax(u) + '</b><span style="flex:1"></span><span style="font-size:11px;color:#888">위에서부터 조건이 맞는 스킬을 씁니다</span></div>';
    h += learned.map(id => { const k = SK[id], m = u.mac[id] || {}, ok = exclOK(u, id); return '<div class="skr got" onclick="skPop(\'' + id + '\',' + u.id + ')"><div class="hex"><b>' + k.cap + '</b></div><img src="' + PORT[k.c] + '" alt=""><div class="sn">' + (u.sk[id] === 'c' ? '★ ' : '') + k.n + '<small class="e">' + (k.gl ? '전역 · ' : '') + '에테르 ' + k.eth + ' · ' + k.cd + '초' + (ok ? '' : ' · <span style="color:#ff6a5a">' + CLS[k.ex[0]].n + ' 전용</span>') + '</small>' +
      (k.gl ? '' : '<span style="display:flex;gap:4px;margin-top:3px"><button class="btn" style="height:24px;font-size:11px;padding:0 6px" onclick="event.stopPropagation();macT(\'' + id + '\',' + u.id + ')">' + TMODE[m.t || 0] + '</button><button class="btn" style="height:24px;font-size:11px;padding:0 6px" onclick="event.stopPropagation();macC(\'' + id + '\',' + u.id + ')">' + condTxt(m) + '</button>' + (CONDV[m.c || 0] ? '<button class="btn" style="height:24px;font-size:11px;padding:0 6px" onclick="event.stopPropagation();macV(\'' + id + '\',' + u.id + ')">구간</button>' : '') + '<button class="btn" style="height:24px;font-size:11px;padding:0 5px" onclick="event.stopPropagation();skMove(\'' + id + '\',' + u.id + ',-1)">▲</button><button class="btn" style="height:24px;font-size:11px;padding:0 5px" onclick="event.stopPropagation();skMove(\'' + id + '\',' + u.id + ',1)">▼</button></span>') + '</div>' +
      '<button class="bOn' + (m.on ? ' on' : '') + '" style="height:42px" onclick="event.stopPropagation();skOn(\'' + id + '\',' + u.id + ')">' + (m.on ? 'On' : 'Off') + '</button></div>'; }).join('');
    h += teach.map(id => { const k = SK[id], ok = (u.clv[u.cls] || 1) >= k.req; return '<div class="skr" onclick="skPop(\'' + id + '\',' + u.id + ')"><div class="hex"><b>' + k.req + '</b></div><img src="' + PORT[u.cls] + '" alt=""><div class="sn">' + k.n + '<small>클래스 레벨 ' + k.req + ' 필요 · 용량 ' + k.cap + '</small></div><button class="btn" ' + (ok ? '' : 'disabled') + ' onclick="event.stopPropagation();skPop(\'' + id + '\',' + u.id + ')">스킬 배우기</button></div>'; }).join('');
    h += '<div class="skr got"><div class="hex"><b>0</b></div><img src="' + PORT[u.cls] + '" alt=""><div class="sn">★ 기본공격<small class="e">' + AT_N[c.at] + ' · 공격 대기 ' + atkWait(c.spd, c.fixed).toFixed(2) + '초 · 사거리 ' + c.rg + '</small></div><button class="bOn on" style="height:42px">On</button></div>'; }
  if (DT === 'cls'){ h += carou() + cardRow() + '<div style="display:flex;gap:6px;margin-top:6px"><button class="btn" style="flex:1;height:54px;flex-direction:column;gap:0" onclick="cardUp()"><b>카드 승급</b><small style="font-size:11px">10장 + ' + cico('orb') + fmtc(CARD_UP[Math.min(4, CC.g)]) + '</small></button><button class="btn red" style="flex:1;height:54px;flex-direction:column;gap:0" onclick="chCls(' + u.id + ')"><b style="font-size:18px">' + cico('orb') + ' -' + fmtc(CLS[CC.i].hire) + '</b><small>클래스 변경</small></button></div><div class="note">레벨과 쌓인 성장 보너스는 그대로, 클래스와 카드 등급이 바뀝니다. 배운 스킬은 남습니다. 같은 클래스는 더 높은 등급 카드로만 바꿀 수 있습니다. 검병·궁수 C등급은 카드 없이 됩니다.</div>'; }
  if (DT === 'an'){ const a = u.an; h += [['이번 전투에서 처치', fmtc(a.k)], ['누적 처치', fmtc(a.K)], ['이번 전투 초당 피해', fmt(a.cur || 0)], ['최고 초당 피해', fmt(a.best)], ['누적 피해', fmt(a.dmg)], ['누적 회복량', fmt(a.heal)], ['받아낸 피해', fmt(a.taken)], ['에테르 수집량', fmt(a.eth)]].map(r => '<div class="anr">' + r[0] + '<b>' + r[1] + '</b></div>').join('') + '<div class="note">탱커·딜러·힐러 역할을 정할 때 참고하세요.</div>'; }
  const b = buyN(u);
  h += '<div class="dbot"><button onclick="reincAsk(' + u.id + ')"' + (u.lv >= 100 ? '' : ' disabled') + '>' + cico('crystal') + '<span><b style="color:#7fd0ff">+' + reincCry(u) + '</b><small>환생' + (u.lv >= 100 ? '' : ' (Lv.100부터)') + '</small></span></button><button onclick="fireAsk(' + u.id + ')">' + cico('orb') + '<span><b style="color:#ff9a4a">+' + fmtc(fireOrb(u)) + '</b><small>해고</small></span></button><button data-lv="' + u.id + '" onclick="lvUp(' + u.id + ')"' + (b.ok ? '' : ' disabled') + '>' + cico('gold') + '<span><b style="color:#ffb03a">-' + fmt(b.c) + '</b><small>레벨업 +' + b.n + '</small></span></button></div>';
  return h; }
window.dtab = t => { DT = t; if (t === 'cls'){ const u = S.units.find(x => x.id === DU); CC.i = u.cls; CC.g = Math.max(0, S.cards[u.cls].findIndex(n => n > 0)); } snd('click'); draw(); };
window.macT = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id]; m.t = ((m.t || 0) + 1) % TMODE.length; save(); draw(); };
window.macC = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id]; m.c = ((m.c || 0) + 1) % COND.length; m.v = 1; save(); draw(); };
window.macV = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id], L = CONDV[m.c || 0]; if (!L) return; m.v = (((m.v === undefined ? 1 : m.v) + 1) % L.length); save(); draw(); };
window.skMove = (id, uid, d) => { const u = S.units.find(x => x.id === uid), o = skOrder(u), i = o.indexOf(id), j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save(); draw(); };
window.skOn = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id]; if (!m.on){ if (eqCnt(u) >= EQ_MAX) return toast('스킬은 ' + EQ_MAX + '개까지 장착합니다'); if (capUsed(u) + SK[id].cap > capMax(u)) return toast('장착 용량이 모자랍니다 (' + capUsed(u) + '+' + SK[id].cap + ' > ' + capMax(u) + ')'); } m.on = !m.on; snd('click'); save(); draw(); };
// 클래스 고르기 (고용·클래스 변경 공통)
function carou(){ const k = CC.i, c = CLS[k], side = [-2, -1, 0, 1, 2].map(d => ((k - 1 + d + 50) % 25) + 1);
  let h = '<div class="carou"><button class="ar" style="left:2px" onclick="ccMove(-1)" aria-label="이전 직업">‹</button>' + side.map((x, j) => '<div class="c' + (j === 2 ? ' sel' : '') + '"><img src="' + MODEL[x] + '" alt=""><span>' + '★'.repeat(CLS[x].tier) + '</span></div>').join('') + '<button class="ar" style="right:2px" onclick="ccMove(1)" aria-label="다음 직업">›</button><span class="cn">' + k + '. ' + c.n + ' · ' + WF[c.wf] + ' · ' + AT_N[c.at] + ' · 비율 ' + c.ratio + '</span></div>';
  const gm = GRADE_M[CC.g]; h += '<div class="stg" style="margin-top:6px"><div><em>체력</em>' + fmt(gm*c.hp) + ' <span class="g">+' + (gm*c.g.hp).toFixed(1) + '</span></div><div><em>공격</em>' + fmt(gm*c.atk) + ' <span class="g">+' + (gm*c.g.at).toFixed(2) + '</span></div><div><em>속도</em>' + c.spd + '</div><div><em>사거리</em>' + c.rg + '</div>' +
    c.def.map((d, i) => '<div><em>' + AT_N[i] + '</em>' + (gm*d).toFixed(1) + '</div>').join('') + '</div><div class="note" style="padding:2px">가르치는 스킬: ' + (CLS_SK(k).map(id => SK[id].n + '(' + SK[id].req + ')').join(', ') || '없음') + '</div>'; return h; }
function cardRow(){ const k = CC.i; return '<div class="cards">' + GRADE_N.map((n, i) => '<button class="' + (CC.g === i ? 'sel' : '') + '" onclick="ccG(' + i + ')"><span class="cg" style="color:' + GRADE_C[i] + '">' + n + '</span><b>' + (CLS[k].free && i === 0 ? '∞' : S.cards[k][i]) + '</b></button>').join('') + '</div>'; }
const reDraw = () => PN === 'det' ? draw() : hireOpen();
window.ccMove = d => { CC.i = ((CC.i - 1 + d + 25) % 25) + 1; const f = S.cards[CC.i].findIndex(n => n > 0); CC.g = f < 0 ? 0 : f; snd('click'); reDraw(); };
window.ccG = i => { CC.g = i; reDraw(); };
const hasCard = (k, g) => (CLS[k].free && g === 0) || S.cards[k][g] > 0;
window.cardUp = () => { const k = CC.i, c = S.cards[k], cost = CARD_UP[CC.g]; if (CC.g >= 5) return toast('SSS는 더 올릴 수 없습니다'); if (c[CC.g] < 10) return toast('같은 등급 카드 10장이 필요합니다'); if (S.orb < cost) return toast('오브가 부족합니다'); c[CC.g] -= 10; c[CC.g + 1]++; S.orb -= cost; snd('up'); toast(CLS[k].n + ' ' + GRADE_N[CC.g + 1] + ' 카드 1장'); save(); reDraw(); };
window.chCls = id => { const u = S.units.find(x => x.id === id), k = CC.i, cost = CLS[k].hire; if (!hasCard(k, CC.g)) return toast(CLS[k].n + ' ' + GRADE_N[CC.g] + ' 카드가 없습니다'); if (k === u.cls && CC.g <= u.grade) return toast('같은 클래스는 더 높은 등급 카드로만 바꿀 수 있습니다'); if (S.orb < cost) return toast('오브가 부족합니다');
  pop('<h3>클래스 변경</h3><p style="text-align:center">' + u.name + ': ' + CLS[u.cls].n + ' ' + GRADE_N[u.grade] + ' → <b style="color:' + GRADE_C[CC.g] + '">' + CLS[k].n + ' ' + GRADE_N[CC.g] + '</b><br><span class="gray">레벨·성장 보너스·배운 스킬은 남습니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="chClsGo(' + id + ')"><b>' + cico('orb') + '-' + fmtc(cost) + '</b></button></div>'); };
window.chClsGo = id => { const u = S.units.find(x => x.id === id), k = CC.i; S.orb -= CLS[k].hire; if (!(CLS[k].free && CC.g === 0)) S.cards[k][CC.g]--; u.cls = k; u.grade = CC.g; u.clv[k] = u.clv[k] || 1; if (u.eq[0] && baseOf(itemOf(u.eq[0])).wf !== CLS[k].wf) u.eq[0] = 0; snd('win'); shut(); syncParty(); save(); toast(u.name + ' → ' + CLS[k].n); DT = 'sk'; draw(); };
window.hireOpen = () => { const k = CC.i; pop('<h3>새로운 유닛 추가</h3>' + carou() + cardRow() + '<div class="row"><button class="btn" onclick="cardUp()">카드 승급</button><button class="btn red" onclick="hire()"><b>' + cico('orb') + '-' + fmtc(CLS[k].hire) + '</b><small style="display:block;font-size:11px;font-style:normal">고용하기</small></button></div><p class="gray" style="margin-top:8px">카드 1장과 오브로 그 클래스 유닛을 고용합니다. 검병·궁수 C등급은 카드 없이 됩니다. 최대 ' + UNIT_MAX + '명.</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.hire = () => { const k = CC.i, cost = CLS[k].hire; if (S.units.length >= UNIT_MAX) return toast('최대 ' + UNIT_MAX + '명입니다'); if (!hasCard(k, CC.g)) return toast(CLS[k].n + ' ' + GRADE_N[CC.g] + ' 카드가 없습니다'); if (S.orb < cost) return toast('오브가 부족합니다');
  S.orb -= cost; if (!(CLS[k].free && CC.g === 0)) S.cards[k][CC.g]--; const u = newUnit(k, CC.g); u.clv[k] = 1; u.on = party().length < PARTY_MAX; S.units.push(u); syncParty(); snd('win'); save(); shut(); toast(CLS[k].n + ' ' + u.name + ' 합류' + (u.on ? ' · 바로 출전' : '')); if (PN) draw(); };
// 스킬 배우기·각인 (7.1절)
window.skPop = (id, uid) => { const u = S.units.find(x => x.id === uid), k = SK[id], got = u.sk[id], own = CLS_SK(u.cls).includes(id), ok = own && (u.clv[u.cls] || 1) >= k.req;
  pop('<h3>' + k.n + '</h3><p>' + k.d + '<br><span class="gray">' + k.grp + ' · 용량 ' + k.cap + ' · 에테르 ' + k.eth + ' · 쿨타임 ' + k.cd + '초 · ' + CLS[k.c].n + ' 클래스 레벨 ' + k.req + (k.ex ? ' · ' + k.ex.map(x => CLS[x].n).join('·') + ' 전용' : '') + '</span></p><p class="gray" style="margin-top:24px">오브로 배우면 바로 쓸 수 있지만 환생하면 사라집니다.<br>크리스탈로 배우면 유닛에 각인되어 환생해도, 클래스를 바꿔도 계속 씁니다.</p>' +
    (got === 'c' ? '<p style="text-align:center;color:#ffd24a">각인된 스킬입니다</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>' :
    '<div class="row"><button class="btn blue" onclick="learn(\'' + id + '\',' + uid + ',\'c\')"' + ((ok || got) && S.crystal >= k.cry ? '' : ' disabled') + '><b>' + cico('crystal') + '<span style="color:#7fd0ff">-' + fmtc(k.cry) + '</span></b><small style="display:block;font-size:12px;font-style:normal">유닛에 각인</small></button>' +
    (got ? '<button class="btn" disabled>배운 스킬</button>' : '<button class="btn red" onclick="learn(\'' + id + '\',' + uid + ',\'o\')"' + (ok && S.orb >= k.orb ? '' : ' disabled') + '><b>' + cico('orb') + '<span style="color:#ff9a4a">-' + fmtc(k.orb) + '</span></b><small style="display:block;font-size:12px;font-style:normal">스킬 배우기</small></button>') + '</div>' +
    (!ok && !got ? '<p class="gray" style="text-align:center;margin-top:8px">' + (own ? '클래스 레벨 ' + k.req + '부터 배울 수 있습니다 (지금 ' + (u.clv[u.cls] || 1) + ')' : CLS[k.c].n + ' 클래스일 때 배울 수 있습니다') + '</p>' : '')) + '<div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.learn = (id, uid, how) => { const u = S.units.find(x => x.id === uid), k = SK[id]; if (how === 'c'){ if (S.crystal < k.cry) return; S.crystal -= k.cry; } else { if (S.orb < k.orb) return; S.orb -= k.orb; }
  u.sk[id] = how; if (!u.mac[id]) u.mac[id] = {on:eqCnt(u) < EQ_MAX && capUsed(u) + k.cap <= capMax(u), t:0, c:DEF_COND(k.k)}; dq('learn', 1); snd('up'); save(); shut(); toast(k.n + (how === 'c' ? ' 각인' : ' 배움')); draw(); };
// 환생 (5장)·해고 (4.6절)
window.reincAsk = id => { const u = S.units.find(x => x.id === id); pop('<h3>환생</h3><p style="text-align:center">' + u.name + '이(가) 레벨 1로 돌아가고 크리스탈 <b style="color:#7fd0ff">' + reincCry(u) + '</b>개를 받습니다.<br><span class="gray">쌓인 성장 보너스는 남고, 클래스 레벨은 모두 초기화됩니다. 오브로 배운 스킬은 사라지고 각인한 스킬은 남습니다. 스킬 장착 용량 +1.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn blue" onclick="reinc(' + id + ')">환생</button></div>'); };
window.reinc = id => { const u = S.units.find(x => x.id === id); S.crystal += reincCry(u); u.reinc++; u.lv = 1; u.exp = 0; u.clv = {}; u.clv[u.cls] = 1; for (const k in u.sk) if (u.sk[k] === 'o'){ delete u.sk[k]; delete u.mac[k]; } dq('reinc', 1); snd('win'); shut(); const e = B && B.ents.find(x => x.u === u); if (e){ refreshEnt(e); e.hp = e.mhp; } save(); draw(); };
window.fireAsk = id => { const u = S.units.find(x => x.id === id); if (S.units.length <= 1) return toast('마지막 유닛은 해고할 수 없습니다'); pop('<h3>해고</h3><p style="text-align:center">' + u.name + ' (' + CLS[u.cls].n + ' Lv.' + u.lv + ')을(를) 해고하고 오브 <b style="color:#ff9a4a">' + fmtc(fireOrb(u)) + '</b>를 받습니다.<br><span class="gray">되돌릴 수 없습니다. 장비는 가방으로 돌아갑니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="fire(' + id + ')">해고</button></div>'); };
window.fire = id => { const u = S.units.find(x => x.id === id); S.orb += fireOrb(u); S.units = S.units.filter(x => x !== u); syncParty(); shut(); PN = 'unit'; save(); draw(); };
// 아이템 (10장)
function sortedInv(){ return S.inv.slice().sort((a, b) => (!!ownerOf(b.id) - !!ownerOf(a.id)) || b.g - a.g || baseOf(b).req - baseOf(a).req); }
const iScore = it => it.s.main + it.s.at*12 + it.s.df.reduce((a, v) => a + v, 0)*15 + it.s.misc*40;
const slotOf = (u, it) => { const t = baseOf(it).ty; if (t === 'w') return 0; if (t === 'ha') return 1; if (t === 'hb') return 2; for (let i = 3; i < 6; i++) if (!u.eq[i]) return i; return 3; };
const stTxt = it => { const s = it.s, b = baseOf(it), L = []; if (s.main) L.push('체력 +' + fmtc(s.main)); if (s.at) L.push('공격 +' + fmtc(s.at)); s.df.forEach((v, i) => { if (v) L.push(AT_N[i] + '방어 +' + v); }); if (s.misc) L.push('속도 +' + s.misc); if (b.pas) L.push('<span style="color:#ffd24a">' + PAS_N[b.pas] + '</span>'); return L.join(' · '); };
window.itemPop = (id, uid) => { const it = itemOf(id); if (!it) return; it.nw = false; const b = baseOf(it), u = uid && S.units.find(x => x.id === uid), o = ownerOf(id), why = u ? canEq(u, it) : '';
  pop('<h3 style="color:' + IG_C[it.g - 1] + '">' + b.n + (it.g > 1 ? ' +' + (it.g - 1) : '') + '</h3><div style="display:flex;justify-content:center">' + dcs(b.ic, 96) + '</div><p style="text-align:center">' + (b.ty === 'w' ? WF[b.wf] + ' 무기' : ITY[b.ty] + (b.acc ? ' (' + ({shoe:'신발', shield:'방패', wing:'날개', ring:'반지', amu:'목걸이'})[b.acc] + ')' : '')) + ' · 등급 ' + it.g + ' · 요구 레벨 ' + fmtc(it.s.req) + '<br><b>' + stTxt(it) + '</b>' + (o ? '<br><span class="gray">' + o.name + ' 착용 중</span>' : '') + (why ? '<br><span style="color:#ff6a5a">' + why + '</span>' : '') + '</p>' +
    '<div class="row">' + (u && !why && o !== u ? '<button class="btn blue" onclick="equip(' + uid + ',' + id + ')">장착</button>' : '') + (u && o === u ? '<button class="btn" onclick="unEq(' + uid + ',' + id + ')">해제</button>' : '') + (!o ? '<button class="btn red" onclick="sellOne(' + id + ')"><b>' + cico('orb') + '+' + fmtc(sellPrice(b, it.s)) + '</b></button>' : '') + '<button class="btn" onclick="shut()">닫기</button></div>'); };
window.equip = (uid, id) => { const u = S.units.find(x => x.id === uid), it = itemOf(id), o = ownerOf(id); if (o) o.eq = o.eq.map(x => x === id ? 0 : x); u.eq[slotOf(u, it)] = id; snd('up'); shut(); for (const x of [u, o]) if (x){ const e = B && B.ents.find(z => z.u === x); if (e) refreshEnt(e); } save(); draw(); };
window.unEq = (uid, id) => { const u = S.units.find(x => x.id === uid); u.eq = u.eq.map(x => x === id ? 0 : x); shut(); const e = B && B.ents.find(z => z.u === u); if (e) refreshEnt(e); save(); draw(); };
window.bestEq = uid => { const u = S.units.find(x => x.id === uid); for (const [slot, ty] of [[0, 'w'], [1, 'ha'], [2, 'hb']]){ const L = S.inv.filter(it => baseOf(it).ty === ty && !canEq(u, it) && (!ownerOf(it.id) || ownerOf(it.id) === u)); if (L.length) u.eq[slot] = L.reduce((a, c) => iScore(c) > iScore(a) ? c : a).id; } snd('up'); const e = B && B.ents.find(z => z.u === u); if (e) refreshEnt(e); save(); draw(); };
window.sellOne = id => { const it = itemOf(id); if (!it || ownerOf(id)) return; const v = sellPrice(baseOf(it), it.s); S.orb += v; dq('orbget', v); S.inv = S.inv.filter(x => x !== it); dq('sell', 1); snd('coin'); shut(); save(); draw(); };
function pItem(){ const L = sortedInv(), val = [...SEL].reduce((a, id) => { const it = itemOf(id); return a + (it ? sellPrice(baseOf(it), it.s) : 0); }, 0);
  let h = '<div class="ibar"><button class="btn' + (selMode ? ' blue' : '') + '" onclick="selMode=!selMode;SEL.clear();draw()">선택</button><button class="btn" onclick="selAll()">전체</button><button class="btn" onclick="draw()">정렬</button><span class="t" style="justify-content:flex-end">' + cico('orb') + '<b style="color:#ff9a4a">' + fmtc(val) + '</b></span><button class="btn red" onclick="sellSel()"' + (SEL.size ? '' : ' disabled') + '>아이템 매각</button></div>';
  h += '<div class="grid" style="min-height:600px">' + L.map(it => { const o = ownerOf(it.id); return '<div class="it' + (SEL.has(it.id) ? ' sel' : '') + '" style="border-color:' + IG_C[it.g - 1] + '" onclick="itClick(' + it.id + ')">' + dcs(baseOf(it).ic, 40) + (o ? '<span class="lk">' + o.name + '</span>' : '') + (it.nw ? '<span class="nw">N</span>' : '') + (it.g > 1 ? '<span class="nw" style="left:auto;right:2px;color:' + IG_C[it.g - 1] + '">' + it.g + '</span>' : '') + '</div>'; }).join('') + '</div>';
  return h + '<div class="note">' + S.inv.length + '/' + BAG_MAX + ' (필드 상자 포함 450개까지) · 숫자는 등급(1~10). 착용 중인 장비는 팔 수 없습니다.</div>'; }
window.selAll = () => { selMode = true; S.inv.forEach(it => { if (!ownerOf(it.id)) SEL.add(it.id); }); draw(); };
window.itClick = id => { if (selMode){ if (ownerOf(id)) return toast('착용 중인 장비입니다'); SEL.has(id) ? SEL.delete(id) : SEL.add(id); draw(); } else itemPop(id, 0); };
window.sellSel = () => { let v = 0, n = 0; for (const id of SEL){ const it = itemOf(id); if (!it || ownerOf(id)) continue; v += sellPrice(baseOf(it), it.s); n++; S.inv = S.inv.filter(x => x !== it); } S.orb += v; dq('orbget', v); dq('sell', n); SEL.clear(); selMode = false; snd('coin'); toast('아이템 ' + n + '개 매각 · 오브 +' + fmtc(v)); save(); draw(); };
// 퀘스트 (14장)
const regionDone = n => { const last = STAGES.filter(s => s.r === n - 1).pop(); return last && S.top > last.gi; };
const nqProg = q => q.id === 'q1' ? S.nc.q1 : q.id === 'q2' ? (regionDone(S.nq.q2) ? 1 : 0) : q.id === 'q3' ? S.nc.q3 : S.nc.q4;
const nqOK = q => nqProg(q) >= q.goal(S.nq[q.id]);
const dqDef = id => { const d = DQ.find(x => x[0] === id); if (d) return {id, n:d[1], goal:d[2], rw:d[3]}; const c = DQ_COUPON.find(x => x[0] === id); return {id, n:c[1], goal:c[3], rw:c[4]}; };
const dqOK = id => { const d = dqDef(id); return !S.dq.done[id] && (S.dq.p[id] || 0) >= d.goal; };
function qReady(){ if (S.dq.day !== day()) dqRoll(); return NQ.filter(nqOK).length + S.dq.ids.filter(dqOK).length; }
const rwTxt = r => r.gold ? '골드 +' + fmt(r.gold) : r.orb ? '오브 +' + fmtc(r.orb) : r.crystal ? '크리스탈 +' + r.crystal : r.coupon ? (r.coupon[0] === 'raid' ? '토벌' : '광산') + ' 쿠폰 +' + r.coupon[2] : '';
function pQuest(){ qReady(); let h = '<button class="btn qtop" onclick="claimAll()"' + (qReady() ? '' : ' disabled') + '>완료된 모든 퀘스트 보상 받기</button><div class="qsec">일반 퀘스트 · 계속 반복됩니다</div>';
  h += NQ.map(q => { const n = S.nq[q.id], g = q.goal(n), v = Math.min(nqProg(q), g), ok = nqOK(q); return '<div class="qr"><div class="qi">' + ic(16) + '</div><div class="qt"><b>Lv ' + n + '. ' + q.n + '</b>' + (typeof q.d === 'function' ? q.d(n) : q.d) + '<br><em>' + fmtc(v) + ' / ' + fmtc(g) + '</em></div><button class="btn' + (ok ? ' red' : '') + '" onclick="claimN(\'' + q.id + '\')"' + (ok ? '' : ' disabled') + '><b>' + q.rn(n) + '</b>보상 받기</button></div>'; }).join('');
  h += '<div class="qsec">일일 퀘스트 · 매일 4개, 하루 한 번</div>' + S.dq.ids.map(id => { const d = dqDef(id), v = Math.min(S.dq.p[id] || 0, d.goal), dn = S.dq.done[id], ok = dqOK(id); return '<div class="qr"' + (dn ? ' style="opacity:.45"' : '') + '><div class="qi">' + ic(2) + '</div><div class="qt"><b>' + d.n + '</b><em>' + fmtc(v) + ' / ' + fmtc(d.goal) + '</em></div><button class="btn' + (ok ? ' red' : '') + '" onclick="claimD(\'' + id + '\')"' + (ok ? '' : ' disabled') + '><b>' + rwTxt(d.rw) + '</b>' + (dn ? '완료' : '보상 받기') + '</button></div>'; }).join('');
  return h; }
function giveRw(r){ if (r.gold) S.gold += r.gold; if (r.orb) S.orb += r.orb; if (r.crystal) S.crystal += r.crystal; if (r.coupon) S.coupon[r.coupon[0]][r.coupon[1]] += r.coupon[2]; }
window.claimN = id => { const q = NQ.find(x => x.id === id); if (!nqOK(q)) return; const n = S.nq[id];
  if (id === 'q1') S.nc.q1 -= q.goal(n); if (id === 'q3'){ S.nc.q3 -= q.goal(n); S.crystal += Math.min(n, 27)*10 + 30; } if (id === 'q4'){ S.nc.q4 -= 5; S.crystal += 300; }
  S.nq[id]++; if (id === 'q2' && B){ B.tower.max = towerMax(); B.tower.hp = B.tower.max; } snd('win'); save(); draw(); };
window.claimD = id => { if (!dqOK(id)) return; S.dq.done[id] = 1; giveRw(dqDef(id).rw); snd('win'); save(); draw(); };
window.claimAll = () => { let n = 0; for (const q of NQ) while (nqOK(q) && n < 60){ claimN(q.id); n++; } for (const id of S.dq.ids) if (dqOK(id)){ S.dq.done[id] = 1; giveRw(dqDef(id).rw); n++; } if (n) toast('보상 ' + n + '개를 받았습니다'); save(); draw(); };
// 상점 (13·16장)
function pShop(){ let h = '<div class="shopbox">' + BOXT.map((b, i) => '<div class="box">' + dcs(b.ic, 72) + '<b>' + b.n + '</b><p>' + (i === 0 ? '보관 ' + S.dbox.n + '/99개<br>매일 1개' + (S.ticket ? '(+1)' : '') : '크리스탈 ' + b.cost) + '<br>카드 · 아이템 · 재화 6칸</p>' +
    [1, 10].map(n => '<button class="btn' + (canBox(i, n) ? ' red' : '') + '" style="margin-top:2px" onclick="openBox(' + i + ',' + n + ')"' + (canBox(i, n) ? '' : ' disabled') + '><b>' + (i === 0 ? '상자 ' + n + '개' : cico('crystal') + '-' + fmtc(b.cost*n)) + '</b>' + n + '개 열기</button>').join('') + '</div>').join('') + '</div>';
  h += '<div class="qsec">오브 → 골드 환전</div><div class="pack">' + [[1000, 20000], [100000, 2250000], [10000000, 245000000]].map((p, i) => '<div style="opacity:1;cursor:pointer" onclick="exch(' + i + ')">' + ic(14, 1) + '골드 +' + fmt(p[1]) + '<small>오브 ' + fmt(p[0]) + '</small></div>').join('') + '</div>';
  h += '<div class="qsec">포춘 티켓 (결제 상품 자리)</div><div class="note">줍는 골드·오브·크리스탈 2배, 경험치 2배, 2배속, 아이템 드랍 2배, 매일 상자 2개. 시험판이라 결제 없이 켜고 끌 수 있습니다.<br><button class="btn' + (S.ticket ? ' blue' : '') + '" onclick="S.ticket=!S.ticket;if(!S.ticket&&S.speed>1)S.speed=1;save();draw()">티켓 ' + (S.ticket ? '켜짐' : '꺼짐') + '</button> <button class="btn" onclick="S.crystal+=1000;save();draw()">시험용 크리스탈 +1000</button></div>';
  h += '<div class="qsec">던전 쿠폰</div><div class="note">토벌: ' + S.coupon.raid.map((n, i) => MOB('g' + i).n + ' ' + n).join(' · ') + '<br>광산: 오브 ' + S.coupon.mine[0] + ' · 크리스탈 ' + S.coupon.mine[1] + ' (입장마다 20장, 나가기 → 던전)</div>'; return h; }
const canBox = (i, n) => i === 0 ? S.dbox.n >= n : S.crystal >= BOXT[i].cost*n;
window.exch = i => { const p = [[1000, 20000], [100000, 2250000], [10000000, 245000000]][i]; if (S.orb < p[0]) return toast('오브가 부족합니다'); S.orb -= p[0]; S.gold += p[1]; snd('coin'); save(); draw(); };
function boxRoll(i){ const b = BOXT[i], R = []; let p = 1;
  while (R.length < 6){ if (!(R.length === 0 || chance(R.length === 1 ? 90/101 : 30/101))) break; const tier = roll(b.tierW) + 1, k = pick(TIER_CLS(tier)); let gr = roll(b.gradeW); if (i === 2 && gr < 2) gr = 2; if (CLS[k].free && gr === 0) gr = 1; R.push({t:'card', c:k, g:gr}); }
  let ni = 0; while (R.length < 6){ if (!(ni === 0 || chance(ni === 1 ? 50/101 : 5/101))) break; ni++; if (S.inv.length + R.filter(r => r.t === 'item').length >= BAG_MAX) continue; let it = makeItem(b.V, false, true); if (b.minG && baseOf(it).ty !== 'ac' && it.g < b.minG){ it.g = b.minG; it.s = gradeItem(baseOf(it), it.g); } R.push({t:'item', it}); }
  while (R.length < 6){ if (chance(2/3)) R.push({t:'gold', v:ri(b.gold[0], b.gold[1])}); else R.push({t:'orb', v:ri(b.orb[0], b.orb[1])}); } return R; }
let OB = null;
window.openBox = (i, n) => { if (!canBox(i, n)) return; if (i === 0) S.dbox.n -= n; else S.crystal -= BOXT[i].cost*n; S.nc.q4 += n; const R = []; for (let j = 0; j < n; j++) R.push(...boxRoll(i)); OB = {R, n:0, many:n > 1}; snd('click'); if (OB.many){ R.forEach(boxGet); OB.n = R.length; save(); } boxDraw(); };
function cardFace(r){ return '<div class="fc">' + (r.t === 'gold' ? ic(14, 1) + '<b style="color:#ffd24a">골드 +' + fmt(r.v) + '</b>' : r.t === 'orb' ? ic(12, 1) + '<b style="color:#ff9a4a">오브 +' + fmtc(r.v) + '</b>' : r.t === 'item' ? dcs(baseOf(r.it).ic, 64) + '<b style="color:' + IG_C[r.it.g - 1] + '">' + baseOf(r.it).n + '</b><span class="gray">등급 ' + r.it.g + ' · ' + (baseOf(r.it).ty === 'w' ? WF[baseOf(r.it).wf] : ITY[baseOf(r.it).ty]) + '</span>' : '<img src="' + MODEL[r.c] + '" alt=""><b style="color:' + GRADE_C[r.g] + '">' + CLS[r.c].n + ' ' + GRADE_N[r.g] + '</b><span style="color:#ffd24a;font-size:12px">' + '★'.repeat(CLS[r.c].tier) + ' 유닛 카드</span>') + '</div>'; }
function boxDraw(){ const {R, n, many} = OB; if (many){ const c = R.filter(r => r.t === 'card'), it = R.filter(r => r.t === 'item'), gsum = R.filter(r => r.t === 'gold').reduce((a, r) => a + r.v, 0), osum = R.filter(r => r.t === 'orb').reduce((a, r) => a + r.v, 0);
    return pop('<h3>상자 ' + R.length/6 + '개 결과</h3><p style="text-align:center">유닛 카드 ' + c.length + '장 · 아이템 ' + it.length + '개 · 골드 +' + fmt(gsum) + ' · 오브 +' + fmtc(osum) + '</p><div class="flip">' + c.concat(it).map(cardFace).join('').replace(/class="fc"/g, 'class="fc" style="width:104px;height:140px;font-size:11px"') + '</div><div class="row"><button class="btn" onclick="shut();draw()">닫기</button></div>'); }
  pop('<h3>' + (n < 6 ? '카드를 확인하세요' : '획득') + '</h3><div class="flip">' + R.map((r, i) => i >= n ? '<div class="fc back">RED SCARF<br>CARD</div>' : cardFace(r)).join('') + '</div><div class="row">' + (n < 6 ? '<button class="btn red" onclick="boxNext()">카드 확인 (' + n + '/6)</button><button class="btn" onclick="boxAll()">모두 확인</button>' : '<button class="btn" onclick="shut();draw()">닫기</button>') + '</div>'); }
function boxGet(r){ if (r.t === 'gold'){ S.gold += r.v; dq('goldget', r.v); } if (r.t === 'orb'){ S.orb += r.v; dq('orbget', r.v); } if (r.t === 'item'){ if (!addItem(r.it)) S.orb += sellPrice(baseOf(r.it), r.it.s); } if (r.t === 'card') S.cards[r.c][r.g]++; }
window.boxNext = () => { boxGet(OB.R[OB.n]); OB.n++; snd(OB.R[OB.n - 1].t === 'card' ? 'win' : 'coin'); if (OB.n >= 6) save(); boxDraw(); };
window.boxAll = () => { while (OB.n < 6){ boxGet(OB.R[OB.n]); OB.n++; } snd('win'); save(); boxDraw(); };
// 팝업·버튼
function pop(h){ const p = $('pop'); p.firstElementChild.innerHTML = h; p.style.display = 'flex'; }
window.shut = () => { $('pop').style.display = 'none'; };
$('pop').addEventListener('click', e => { if (e.target.id === 'pop' && !(OB && OB.n < 6 && !OB.many && $('pop').innerHTML.includes('boxNext'))) shut(); });
$('bPause').onclick = () => { paused = !paused; snd('click'); hud(); };
$('bSpd').onclick = () => { if (!S.ticket){ S.speed = 1; return toast('2배속은 포춘 티켓이 있어야 합니다 (상점에서 시험용으로 켜기)'); } S.speed = S.speed === 1 ? 2 : 1; save(); hud(); };
$('bSet').onclick = () => pop('<h3>설정</h3><div class="row"><button class="btn" onclick="S.snd=!S.snd;save();shut()">소리 ' + (S.snd ? '끄기' : '켜기') + '</button></div><div class="row"><button class="btn red" onclick="pop(\'<h3>처음부터 다시</h3><p style=&quot;text-align:center&quot;>저장된 진행이 모두 지워집니다.</p><div class=&quot;row&quot;><button class=&quot;btn&quot; onclick=&quot;shut()&quot;>취소</button><button class=&quot;btn red&quot; onclick=&quot;localStorage.removeItem(KEY);location.reload()&quot;>지우기</button></div>\')">처음부터 다시</button></div><p class="gray" style="margin-top:10px">유닛 그림은 우리 기본 그림에 색만 바꾼 임시 그림, 몬스터·장비·광석은 Dungeon Crawl Stone Soup 타일(CC0).</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>');
$('bLog').onclick = () => { const L = party().map(u => [u, u.an.cur || 0]).sort((a, b) => b[1] - a[1]); pop('<h3>전투 기록</h3>' + L.map(([u, v]) => '<div class="anr"><span>' + u.name + ' <span class="gray">' + CLS[u.cls].n + ' Lv.' + u.lv + '</span></span><b>초당 ' + fmt(v) + '</b></div>').join('') + '<p class="gray">누적 처치 ' + fmtc(S.kills) + ' · 최고 진행 ' + (S.top ? stageName(STAGES[Math.min(S.top, STAGES.length) - 1]) + ' 클리어' : '없음') + '</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
$('bArena').onclick = () => toast('아레나는 준비 중입니다');
// 나가기: 월드맵(지역·스테이지)과 던전
$('bExit').onclick = () => { if (B && B.mode !== 'stage') return pop('<h3>던전 나가기</h3><p style="text-align:center">지금 나가면 보상 없이 끝납니다.</p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="shut();startStage(S.stage,1)">나가기</button></div>');
  let h = '<h3>월드맵</h3><p class="gray" style="text-align:center">월드맵으로 나가면 지금 스테이지는 웨이브 1부터 다시 합니다</p>';
  REG.forEach((R, ri) => { const L = STAGES.filter(s => s.r === ri); if (L[0].gi > S.top) return; h += '<div class="qsec">' + (ri + 1) + '. ' + R[0] + '</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">' + L.map(s => '<button class="btn' + (s.gi === S.stage ? ' blue' : '') + '" style="height:36px;font-size:13px" onclick="goStage(' + s.gi + ')"' + (s.gi > S.top ? ' disabled' : '') + '>' + (ri + 1) + '-' + (s.s + 1) + (s.boss ? ' ☠' : '') + '</button>').join('') + '</div>'; });
  h += '<div class="qsec">던전</div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px">' + [0, 1, 2, 3].map(i => '<button class="btn" style="height:44px;font-size:12px;flex-direction:column;gap:0" onclick="enterRaid(' + i + ')"><b>' + MOB('g' + i).n + ' 토벌</b>쿠폰 ' + S.coupon.raid[i] + '/20 · 단계 ' + (S.sub[i] + 1) + '</button>').join('') + [0, 1].map(i => '<button class="btn" style="height:44px;font-size:12px;flex-direction:column;gap:0" onclick="enterMine(' + i + ')"><b>' + (i ? '크리스탈' : '오브') + ' 광산</b>쿠폰 ' + S.coupon.mine[i] + '/20 · Lv.' + (S.mineLv[i] + 1) + '</button>').join('') + '</div><p class="gray">쿠폰은 지역 3을 깬 뒤 일일 퀘스트에서 얻습니다.</p>';
  pop(h + '<div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.goStage = gi => { shut(); S.loop = 0; startStage(gi); save(); };
window.enterRaid = enterRaid; window.enterMine = enterMine; window.glCast = glCast;
$('bChest').onclick = () => { if (!B || !B.chests.length) return; let n = 0; const L = []; for (const c of B.chests){ const r = openChest(c); n++; if (r) L.push(r); } B.chests = []; snd('coin'); toast('상자 ' + n + '개 회수' + (L.length ? ' · ' + L.slice(0, 2).join(' · ') + (L.length > 2 ? ' 외' : '') : '')); save(); };

// ───────── 반복 ─────────
let last = 0, hudT = 0, saveT = 0, liveT = 0;
function live(){ document.querySelectorAll('[data-lv]').forEach(b => { const u = S.units.find(x => x.id === +b.dataset.lv); if (u) b.disabled = !buyN(u).ok; }); }
function frame(ts){ requestAnimationFrame(frame); const dt = Math.min(.05, (ts - last)/1000 || 0); last = ts;
  if (!paused) for (let i = 0; i < S.speed; i++) step(dt);
  render(); hudT -= dt; if (hudT <= 0){ hudT = .1; hud(); } liveT -= dt; if (liveT <= 0){ liveT = .5; if (PN) live(); if (PN === 'det' && DT === 'an') draw(); } saveT -= dt; if (saveT <= 0){ saveT = 5; save(); } }
function fit(){ let s = innerWidth/540, H = innerHeight/s; if (H < 860){ s = innerHeight/860; H = 860; } H = Math.min(1170, Math.floor(H)); const a = $('app');
  a.style.transform = 'scale(' + s + ')'; a.style.height = H + 'px'; a.style.left = (innerWidth - 540*s)/2 + 'px'; a.style.top = Math.max(0, (innerHeight - H*s)/2) + 'px';
  const fh = H - 66 - 64; if (fh !== FH){ FH = fh; $('field').style.height = FH + 'px'; cv.style.height = FH + 'px'; cv.height = FH*2; $('panel').style.height = (H - 36) + 'px'; g.imageSmoothingEnabled = false; } TW.y = FH - 140; }
addEventListener('resize', fit); fit();
document.addEventListener('pointerdown', () => { if (!AC){ try { AC = new (window.AudioContext || window.webkitAudioContext)(); loadSfx(); } catch(e){} } }, {once:true});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
loadImgs(() => { const i = DC.chest; $('bChest').firstElementChild.style.cssText = 'width:56px;height:56px;background-size:896px 504px;background-position:' + -(i % 16)*56 + 'px ' + -Math.floor(i/16)*56 + 'px'; if (S.dq.day !== day()) dqRoll(); startStage(S.stage, 1); hud(); requestAnimationFrame(frame); });
window.__dbg = {get S(){ return S; }, get B(){ return B; }, step, startStage, fresh:() => { fresh(); startStage(0); }};
