'use strict';
// ───────── 데이터 (전부 우리 수치. 스테이지·유물·용병은 표로 분리, 세이브에는 버전) ─────────
const VER = 7, KEY = 'redscarf-proto-v7';
const CW = 128, CH = 112, SC = .625, ATK_D = .34, SK_D = .44, MATK_D = .78;
const CLS = {
  sword: {n:'검병', img:'sword', ax:.36, hp:95, at:9, as:.62, range:14, spd:150, hg:.05, ag:.045, melee:1, sk:'guard'},
  mage:  {n:'견습 마법사', img:'mage', ax:.36, hp:52, at:13, as:.95, range:130, spd:120, hg:.045, ag:.05, sk:'burst'},
};
const SKL = {
  guard: {n:'방패 세우기', cd:8, d:'5초 동안 받는 피해 절반, 주변 적이 나를 노림'},
  burst: {n:'별빛 폭발', cd:5.5, d:'대상 주변 적 전부에게 공격력 220% 피해'},
};
const MON = {
  ghoul:  {n:'묘지 구울', img:'ghoul_l', ax:.5, hp:130, at:11, as:1.2, range:100, spd:140, sc:1.5, cw:256, ch:224, tall:138},
  warden: {n:'묘지기', img:'warden_l', ax:.5, hp:130*4, at:13, as:1.6, range:128, spd:140, sc:1.5, cw:256, ch:224, tall:198, boss:1},
};
const STAR = [0, 1, 1.3, 1.7];
const RATES = [[1, 70], [2, 25], [3, 5]];
const HIRE_COST = 100;
// 원정 곡선: 단계 n 에 대해 적 체력 ~ n^1.75, 보상 ~ n^1.2 (환생이 필요해지도록 벌어지는 형태)
const STG = { // n = (스테이지-1)*10 + 웨이브. 스테이지가 오를수록 체력은 1.8제곱, 보상은 1.2제곱으로 벌어진다
  hp: n => { const st = Math.ceil(n/10), w = (n - 1) % 10; return Math.pow(st, 1.8)*(1 + .25*w/st); },
  at: n => 1 + (n - 1)*.04, gold: n => { const st = Math.ceil(n/10), w = (n - 1) % 10; return 22*Math.pow(st, 1.2)*(1 + .1*w); },
  bossTime: 30,
};
const tapDmg = () => (Math.pow(S.tap, 1.3)*2 + 5)*(1 + rel(0)/100), tapCost = () => Math.round(Math.pow(S.tap*7, 1.45));
const lvCost = lv => Math.round(Math.pow(lv*6.5, 1.25));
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
// 전술: 스킬을 언제, 누구에게 쓸지. 위에서부터 조건이 맞는 첫 줄을 실행한다.
const TAC = {
  mage: {aoe:{n:'광역 우선', d:'적이 3명 이상이면 뭉친 곳에 별빛 폭발. 평소엔 약한 적부터 쏩니다.', m:[{i:'n3', t:'pack', a:'sk'}, {i:'always', t:'weak', a:'at'}]},
         boss:{n:'보스 집중', d:'보스가 나오면 스킬과 공격을 전부 보스에게 씁니다.', m:[{i:'boss', t:'boss', a:'sk'}, {i:'boss', t:'boss', a:'at'}, {i:'n3', t:'pack', a:'sk'}, {i:'always', t:'near', a:'at'}]},
         snipe:{n:'마무리', d:'스킬이 돌 때마다 체력이 가장 낮은 적에게 씁니다.', m:[{i:'always', t:'weak', a:'sk'}, {i:'always', t:'weak', a:'at'}]}},
  sword: {hold:{n:'버티기', d:'체력이 절반 아래로 떨어지면 방패를 세웁니다.', m:[{i:'hp50', t:'near', a:'sk'}, {i:'always', t:'near', a:'at'}]},
          wall:{n:'철벽', d:'스킬이 돌 때마다 방패를 세워 주변 적을 끌어당깁니다.', m:[{i:'always', t:'near', a:'sk'}, {i:'always', t:'near', a:'at'}]},
          duel:{n:'보스 맞상대', d:'보스가 나오면 보스만 노리고 방패로 버팁니다.', m:[{i:'boss', t:'boss', a:'sk'}, {i:'boss', t:'boss', a:'at'}, {i:'hp50', t:'near', a:'sk'}, {i:'always', t:'near', a:'at'}]}},
};
// 장비: 적이 떨어뜨린다. 무기는 직업 전용, 방어구·장신구는 공용. 강화는 실패·파괴 없음.
const EQK = {
  sword:{n:'검', s:'w', cls:'sword', ic:0, at:[12, 20, 32]}, staff:{n:'지팡이', s:'w', cls:'mage', ic:1, at:[12, 20, 32]},
  plate:{n:'갑옷', s:'a', ic:2, hp:[18, 30, 48]}, robe:{n:'로브', s:'a', ic:3, hp:[10, 16, 26], cdr:[4, 7, 11]},
  ring:{n:'반지', s:'x', ic:4, cr:[4, 7, 11]}, amulet:{n:'부적', s:'x', ic:5, at:[6, 10, 16], hp:[6, 10, 16]},
};
const RAR = [['낡은', '#b9adbb'], ['단단한', '#7fc0e8'], ['저주받은', '#dcaaff']], SLOT = {w:'무기', a:'방어구', x:'장신구'}, STN = {at:'공격', hp:'체력', cr:'치명타', cdr:'스킬 단축'};
const INV_MAX = 40, eqName = it => RAR[it.r][0] + ' ' + EQK[it.k].n + (it.p ? ' +' + it.p : '');
const eqVal = (it, st) => EQK[it.k][st] ? EQK[it.k][st][it.r]*(1 + it.p*.1) : 0;
const eqText = it => Object.keys(STN).filter(st => EQK[it.k][st]).map(st => STN[st] + ' +' + (Math.round(eqVal(it, st)*10)/10) + '%').join(' · ');
const eqScore = it => ['at', 'hp', 'cr', 'cdr'].reduce((a, st) => a + eqVal(it, st)*(st === 'cr' || st === 'cdr' ? 1.6 : 1), 0);
const upCost = it => Math.round(Math.pow((it.p + 1)*(5 + it.r*3), 1.75)) + 20, sellGold = it => 20*(it.r + 1)*(it.p + 1);
const TG = {near:'가까운 적', weak:'체력 낮은 적', far:'먼 적', pack:'뭉친 적'};
const IFS = {always:'항상', hp50:'내 체력 50% 이하', n3:'적 3명 이상', boss:'보스가 있을 때'};
const NAMES = ['라일라','에덴','모르간','세실','빈센트','이졸데','다미안','루시아','카인','오필리아','테오','헤이즐','녹스','베로니카','아셀','미레유'];

// ───────── 저장 ─────────
let S;
function fresh(){ const s = {v:VER, gold:0, gem:300, soul:0, step:1, best:0, auto:true, speed:1, snd:true, nid:1, units:[], relic:[0,0,0,0,0,0,0,0], rebirth:0, rate:0, t:Date.now(), mul:1, q:0, top:0, c:{lv:0, hire:0, fury:0, macro:0, relic:0, tap:0}, inv:[], iid:1, tap:1, qd:[]};
  addUnit(s, 'sword', 1, [2,1]); addUnit(s, 'mage', 1, [0,2]); return s; }
function addUnit(s, cls, star, pos){ const used = s.units.map(u => u.name), free = NAMES.filter(n => !used.includes(n));
  const u = {id:s.nid++, cls, star, lv:1, name:free[Math.floor(Math.random()*free.length)] || '용병', pos:pos || null,
    tac: cls === 'mage' ? 'snipe' : 'wall', eq:{}};
  s.units.push(u); return u; }
function load(){ try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === VER) return j; } catch(e){} return null; }
function save(){ try { S.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
const rel = i => S.relic[i]*RELIC[i].per;
const itemOf = id => S.inv.find(i => i.id === id), ownerOf = id => S.units.find(u => Object.values(u.eq).includes(id));
function stats(u){ const c = CLS[u.cls], L = u.lv - 1, m = STAR[u.star], b = {at:0, hp:0, cr:0, cdr:0};
  for (const k in u.eq){ const it = itemOf(u.eq[k]); if (it) for (const st in b) b[st] += eqVal(it, st); }
  return {hp:Math.round(c.hp*(1 + c.hg*L)*m*(1 + rel(1)/100)*(1 + b.hp/100)), at:c.at*(1 + c.ag*L)*m*(1 + rel(0)/100)*(1 + b.at/100), cr:5 + rel(6) + b.cr, cdr:Math.min(60, rel(4) + b.cdr)}; }
function dropItem(n, boss, sure){ if (!sure && !boss && Math.random() > .07) return null; const ks = Object.keys(EQK), k = ks[Math.floor(Math.random()*ks.length)], x = Math.random()*100 + (boss ? 30 : 0) + Math.min(15, n*.5), r = x > 96 ? 2 : x > 72 ? 1 : 0, it = {id:S.iid++, k, r, p:0};
  if (S.inv.length >= INV_MAX){ S.gold += sellGold(it); return null; } S.inv.push(it); return it; }
const fmt = n => n >= 1e6 ? (n/1e6).toFixed(2) + 'M' : n >= 1e4 ? (n/1e3).toFixed(1) + 'K' : '' + Math.floor(n);

// ───────── 그림·소리 ─────────
const IMG = {}; let loaded = 0; const LIST = ['mage','sword','ghoul_l','warden_l','ground','icons'];
function loadImgs(cb){ LIST.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { if (im.width){ IMG[k] = im; if (k !== 'ground' && k !== 'icons') IMG[k + '_w'] = whiten(im); } if (++loaded === LIST.length) cb(); }; im.src = 's/' + k + '.png'; }); }
function whiten(im){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; }
const ANIM = {idle:[0, 6, 6], walk:[1, 6, 9], atk:[2, 6, 11], sk:[3, 6, 9], hit:[4, 3, 10], die:[5, 3, 6]};
const FRAMES = {mage:{idle:6, walk:8, atk:6, sk:6, hit:6, die:6}};
let AC = null;
function snd(type){ if (!S.snd) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
  const P = {hit:['square', 150, 60, .08, .05], slash:['sawtooth', 500, 120, .09, .04], cast:['triangle', 500, 1200, .25, .05], boom:['sawtooth', 120, 30, .35, .09], coin:['square', 900, 1400, .07, .03], up:['triangle', 400, 900, .2, .06], die:['square', 200, 40, .25, .05], win:['triangle', 500, 1000, .5, .07], lose:['sawtooth', 300, 60, .7, .06]}[type];
  o.type = P[0]; o.frequency.setValueAtTime(P[1], t); o.frequency.exponentialRampToValueAtTime(P[2], t + P[3]); g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(.0001, t + P[3]); o.start(t); o.stop(t + P[3] + .02); } catch(e){} }

// ───────── 전투 ─────────
// u: 전진 방향(화면 오른쪽 위), v: 가로 방향. 아군은 뒤에서, 적은 앞에서 보인다.
const PX = (u, v) => u, PY = (u, v) => v;
const homeOf = p => ({u:16 + p[0]*58, v:p[1]*60});
let B = null, fx = [], shake = 0, flash = 0, hold = 0, fury = 0, furyT = 0, stop = 0, combo = 0, comboT = 0;
const rnd = (a, b) => a + Math.random()*(b - a);
function mk(side, o){ return Object.assign({side, st:'idle', t:rnd(0, 1), hitT:0, aT:rnd(.2, .8), cd:rnd(1.5, 3), guard:0, alive:true, gone:false, fade:1, done:false}, o); }
const RESPAWN = 3.5, POST = {u:270, v:268}, SPAWN = i => { const a = (15 + (i*67 + Math.random()*30) % 150)*Math.PI/180; return {u:270 + Math.cos(a)*(340 + (i % 3)*14), v:240 + Math.sin(a)*290}; };
const DEPLOY = () => Math.min(8, 3 + Math.floor(S.top/3)), power = u => { const s = stats(u); return s.hp*.2 + s.at*8; };
const squad = () => S.units.slice().sort((a, b) => power(b) - power(a) || a.id - b.id).slice(0, DEPLOY());
function ally(un, i){ const s = stats(un), c = CLS[un.cls], p = SPAWN(i); return mk(0, {un, c, img:c.img, ax:c.ax, mhp:s.hp, hp:s.hp, at:s.at, u:p.u, v:p.v, lane:p.v, rt:0}); }
function startStep(n){ // 몬스터는 제자리에 서고, 용병은 계속 나와서 싸운다
  const sq = squad(), old = B ? B.ents.filter(e => e.side === 0 && sq.includes(e.un)) : [];
  B = {n, ents:old, proj:[], phase:'fight', t:0, boss:n % 10 === 0, limit:0, kills:0, gap:0};
  sq.forEach((un, i) => { if (!old.some(e => e.un === un)) B.ents.push(ally(un, i)); });
  const m = MON[B.boss ? 'warden' : 'ghoul'], two = !B.boss && (n*7 + 3) % 10 < 4, hp = Math.round(m.hp*STG.hp(n)*(two ? .6 : 1));
  for (const o of two ? [[-98, -14], [98, 14]] : [[0, 0]]) B.ents.push(mk(1, {c:m, img:m.img, ax:m.ax, mhp:hp, hp, at:m.at*STG.at(n)*(two ? .7 : 1), u:POST.u + o[0], v:POST.v + o[1] - 330, hu:POST.u + o[0], hv:POST.v + o[1], boss:m.boss}));
  if (waveOf(n) === 1) log('스테이지 ' + stageOf(n) + ' 시작!'); if (B.boss) log('보스전이 시작되었습니다!', 1);
  if (B.boss){ B.limit = STG.bossTime + rel(3); say('보스 등장!', '제한시간 안에 적을 물리치세요'); shake = .4; }
  hud(); }
const foes = e => B.ents.filter(x => x.alive && x.side !== e.side);
const dist = (a, b) => Math.hypot(a.u - b.u, (a.v - b.v));
function pickTarget(e, mode){ const L = foes(e); if (!L.length) return null;
  if (e.side === 1){ const g = L.filter(x => x.guard > 0 && dist(e, x) < 170); if (g.length) return g[0]; }
  const by = f => L.reduce((a, b) => f(a) <= f(b) ? a : b);
  if (mode === 'boss') return L.find(x => x.boss) || by(x => dist(e, x));
  if (e.side === 1) return by(x => Math.hypot(e.u - x.u, ((e.lane === undefined ? e.v : e.lane) - x.v)*1.8));
  if (mode === 'weak') return by(x => x.hp/x.mhp + dist(e, x)*.0005);
  if (mode === 'far') return by(x => -dist(e, x));
  if (mode === 'pack') return by(x => -L.filter(y => dist(x, y) < 75).length + dist(e, x)*.001);
  return by(x => dist(e, x)); }
function condOK(e, i){ const L = foes(e); return i === 'always' || (i === 'hp50' && e.hp <= e.mhp*.5) || (i === 'n3' && L.length >= 3) || (i === 'boss' && L.some(x => x.boss)); }
function decide(e){ // 매크로: 위에서부터 조건이 맞고 쓸 수 있는 첫 줄
  if (e.side === 1) return {t:pickTarget(e, 'near'), a:'at'};
  for (const r of TAC[e.un.cls][e.un.tac].m){ if (!condOK(e, r.i)) continue; if (r.a === 'sk' && e.cd > 0) continue; const t = pickTarget(e, r.t); if (t) return {t, a:r.a}; }
  return {t:pickTarget(e, 'near'), a:'at'}; }
const covered = un => false && !!un && !!un.pos && S.units.some(o => o !== un && o.pos && o.pos[1] === un.pos[1] && o.pos[0] > un.pos[0] && (!B || B.ents.some(e => e.un === o && e.alive)));
function setSt(e, st){ if (e.st !== st){ e.st = st; e.t = 0; } }
function hurt(src, t, mult){ if (!t.alive) return; let d = src.at*mult*rnd(.9, 1.1)*(src.side === 0 && furyT > 0 ? 1.3 : 1), crit = src.side === 0 && (src.un ? Math.random()*100 < stats(src.un).cr : Math.random() < .08); if (crit) d *= 1.8; if (t.guard > 0) d *= .5; if (t.side === 0 && covered(t.un)) d *= .7; d = Math.max(1, Math.round(d));
  t.hp -= d; t.hitT = .18; if (crit){ shake = Math.max(shake, .12); stop = Math.max(stop, .03); } fx.push({k:'num', u:t.u + (t.side ? rnd(-30, 30) : 0), v:t.v, h:t.side ? t.c.tall*.75 + rnd(-20, 20) : 34, t:0, s:crit ? d + '!' : '' + d, c:src.tap ? '#ffb86a' : t.side ? (crit ? '#ffd87a' : '#f4ece0') : '#e0666f'}); fx.push({k:'spark', u:t.u + (t.side ? rnd(-20, 20) : 0), v:t.v, h:t.side ? t.c.tall*.4 + rnd(-25, 25) : 14, t:0});
  if (t.hp <= 0){ t.hp = 0; t.alive = false; t.rt = RESPAWN; setSt(t, 'die'); snd('die');
    if (t.side === 1){ B.kills++; const it = dropItem(B.n, t.boss); if (it){ log('[획득] ' + eqName(it), 1); fx.push({k:'num', u:t.u, v:t.v, t:-.15, s:eqName(it), c:RAR[it.r][1]}); snd('coin'); } fury = Math.min(100, fury + (t.boss ? 50 : 14)); combo++; comboT = 2.2; stop = Math.max(stop, t.boss ? .25 : .035); fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#f4e6c8', r:30}); const g = STG.gold(B.n)*(t.boss ? 12 : 1)*(1 + rel(2)/100); gain(g); for (let i = 0; i < (t.boss ? 10 : 3); i++) fx.push({k:'coin', u:t.u, v:t.v, t:-i*.05, dx:rnd(-30, 30), dy:rnd(-50, -20)}); if (t.boss){ shake = .6; flash = .5; } } }
  else if (t.side === 0 && t.st !== 'atk' && t.st !== 'sk') setSt(t, 'hit'); }
let rateAcc = 0, rateT = 0;
function gain(g){ S.gold += g; rateAcc += g; }
function step(dt){
  if (!B) return; B.t += dt;
  rateT += dt; if (rateT > 10){ S.rate = S.rate*.7 + rateAcc/rateT*.3; rateAcc = rateT = 0; }
  furyT = Math.max(0, furyT - dt); if (hold > 0) hold -= dt; comboT -= dt; if (comboT <= 0) combo = 0;
  for (const e of B.ents){ e.t += dt; e.hitT = Math.max(0, e.hitT - dt); e.guard = Math.max(0, e.guard - dt); if (e.cd > 0) e.cd -= dt*(e.side === 0 && furyT > 0 ? 3 : 1);
    if (!e.alive){ if (e.t > (e.side ? 1.5 : .45)) e.fade = Math.max(0, e.fade - dt*(e.side ? 1.6 : 3));
      if (e.side === 1){ if (e.fade <= 0) e.gone = true; }
      else { e.rt -= dt; if (e.rt <= 0){ const p = SPAWN(Math.max(0, squad().indexOf(e.un))), s = stats(e.un); e.alive = true; e.mhp = e.hp = s.hp; e.at = s.at; e.u = p.u; e.v = p.v; e.fade = 1; e.guard = 0; setSt(e, 'walk'); } }
      continue; }
    if (e.st === 'hit'){ if (e.t > .16) setSt(e, 'idle'); else continue; }
    if (e.st === 'atk' || e.st === 'sk'){ const dur = e.side ? MATK_D : e.st === 'sk' ? SK_D : ATK_D, at = dur*(e.side ? .62 : .5);
      if (!e.done && e.t >= at){ e.done = true; act(e); }
      if (e.t >= dur){ setSt(e, 'idle'); e.aT = Math.max(.02, e.c.as - dur)*rnd(.9, 1.1); } continue; }
    if (e.side === 1){ // 몬스터: 자리까지 걸어와서 그 자리에서 싸운다
      const du = e.hu - e.u, dv = e.hv - e.v, hd = Math.hypot(du, dv); if (hd > 4){ setSt(e, 'walk'); const s = Math.min(hd, 260*dt); e.u += du/hd*s; e.v += dv/hd*s; continue; }
      e.aT -= dt; const t = pickTarget(e, 'near'); if (t && dist(e, t) <= e.c.range && e.aT <= 0){ e.tg = t; e.done = false; setSt(e, 'atk'); } else if (e.st !== 'idle') setSt(e, 'idle'); continue; }
    e.aT -= dt*(furyT > 0 ? 2 : 1); const dc = decide(e), t = dc.t;
    if (!t || B.phase !== 'fight'){ const cu = POST.u - e.u, cv2 = POST.v + 40 - e.v, cd = Math.hypot(cu, cv2); if (cd > 190){ setSt(e, 'walk'); e.flip = cu < 0; e.u += cu/cd*e.c.spd*dt; e.v += cv2/cd*e.c.spd*dt; } else setSt(e, 'idle'); continue; }
    e.flip = t.u < e.u; const d = dist(e, t), rg = e.c.range + (t.boss ? 74 : 50);
    if (d <= rg && Math.hypot(t.u - t.hu, t.v - t.hv) < 60){ if (e.aT <= 0){ e.tg = t; e.done = false; if (dc.a === 'sk'){ setSt(e, 'sk'); e.cd = SKL[e.c.sk].cd*(1 - stats(e.un).cdr/100); fx.push({k:'num', u:e.u, v:e.v, t:-.05, s:SKL[e.c.sk].n, c:'#cdb6ff'}); } else setSt(e, 'atk'); } else if (e.st === 'walk') setSt(e, 'idle'); }
    else if (d <= rg){ setSt(e, 'idle'); }
    else { setSt(e, 'walk'); const s = e.c.spd*dt, du = t.u - e.u, dv = t.v - e.v, d2 = Math.hypot(du, dv) || 1; e.u += du/d2*s; e.v += dv/d2*s; } }
  // 겹침 풀기
  const L = B.ents.filter(e => e.alive); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){ const a = L[i], b = L[j], du = b.u - a.u, dv = b.v - a.v, d = Math.hypot(du, dv) || 1, m = a.side !== b.side ? ((a.boss || b.boss) ? 70 : 46) : 12; if (d < m){ const p = (m - d)/2*.8; if (a.side === 0){ a.u -= du/d*p; a.v -= dv/d*p; } if (b.side === 0){ b.u += du/d*p; b.v += dv/d*p; } } }
  
  for (const p of B.proj){ p.t += dt; const k = Math.min(1, p.t/p.d); p.u = p.su + (p.tg.u - p.su)*k; p.v = p.sv + (p.tg.v - p.sv)*k; p.h = 20 + ((p.tg.c.tall || 60)*.45 - 20)*k; if (k >= 1){ p.dead = true; p.fn(); } }
  B.proj = B.proj.filter(p => !p.dead); B.ents = B.ents.filter(e => !e.gone);
  for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < (f.k === 'num' ? .8 : f.k === 'coin' ? .7 : f.k === 'ring' ? .5 : f.k === 'slash' ? .22 : f.k === 'tap' ? .32 : f.k === 'claw' ? .34 : .25));
  shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);
  if (B.phase === 'fight'){
    if (B.boss){ B.limit -= dt; if (B.limit <= 0) return lose('시간 초과'); }
    if (!B.ents.some(e => e.side === 1 && e.alive)) win(); }
  else { B.gap -= dt; if (B.gap <= 0) startStep(B.next); } }
function act(e){ const t = e.tg; if (!t) return;
  if (e.st === 'sk'){ const k = e.c.sk;
    if (k === 'guard'){ e.guard = 5; fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#c9d6ff', r:20}); snd('cast'); }
    if (k === 'burst'){ snd('cast'); B.proj.push({su:e.u, sv:e.v, u:e.u, v:e.v, h:20, tg:t, t:0, d:.2, big:1, fn(){ snd('boom'); shake = Math.max(shake, .18); fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#cdb6ff', r:78}); for (const x of foes(e)) if (dist(x, t) < 80) hurt(e, x, 2.2); }}); }
    return; }
  if (e.c.melee || e.side === 1){ snd(e.side ? 'boom' : 'slash'); if (e.side === 0) fx.push({k:'slash', u:t.u, v:t.v, t:0}); else { fx.push({k:'claw', u:t.u, v:t.v, t:0, big:e.boss, a:Math.atan2(t.v - e.v, t.u - e.u)}); fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#d8c8b0', r:e.boss ? 60 : 34}); shake = Math.max(shake, e.boss ? .35 : .16); stop = Math.max(stop, e.boss ? .07 : .04); } if (e.boss){ shake = .25; fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#e0c9a0', r:46}); for (const x of foes(e)) if (dist(x, t) < 34) hurt(e, x, 1); } else if (t.alive && dist(e, t) < e.c.range + 40) hurt(e, t, 1); }
  else { snd('cast'); B.proj.push({su:e.u, sv:e.v, u:e.u, v:e.v, h:20, tg:t, t:0, d:Math.max(.1, dist(e, t)/700), fn(){ snd('hit'); hurt(e, t, 1); }}); } }
function win(){ const n = B.n, first = n > S.best, firstEver = n > S.top; if (first) S.best = n; if (firstEver){ S.top = n; S.gem += B.boss ? 100 : 10; log('[보상] 혼정 +' + (B.boss ? 100 : 10)); if (n % 2 === 0 || B.boss){ const it = dropItem(n, B.boss, true); if (it) log('[획득] ' + eqName(it), 1); } }
  if (B.boss){ say('보스 격파', firstEver ? '혼정 +100 · 유물 메뉴에서 환생할 수 있습니다' : ''); snd('win'); } else if (first) snd('coin');
  B.phase = 'gap'; B.gap = B.boss ? 1.8 : .7; B.keep = true; B.next = (S.auto && hold <= 0) ? n + 1 : n; S.step = B.next; save(); hud(); }
function lose(why){ say(why, '잠시 물러나 힘을 기른 뒤 다시 도전합니다'); snd('lose'); hold = 15; B.ents.forEach(e => { if (e.side === 1) e.gone = true; }); B.phase = 'gap'; B.gap = 1.2; B.next = Math.max(1, B.n - 1); S.step = B.next; save(); hud(); }
let msgT = 0; function say(a, b){ const m = document.getElementById('msg'); m.innerHTML = a + (b ? '<small>' + b + '</small>' : ''); m.style.opacity = 1; msgT = 1.8; }

// ───────── 그리기 ─────────
const cv = document.getElementById('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
function drawEnt(e){ const im = IMG[e.img]; const X = Math.round(PX(e.u, e.v)), Y = Math.round(PY(e.u, e.v)), sc = e.c.sc || SC;
  g.globalAlpha = .38*e.fade; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(X, Y + 1, e.boss ? 84 : e.side ? 46 : 8, e.boss ? 30 : e.side ? 17 : 3.5, 0, 0, 7); g.fill(); g.globalAlpha = e.fade;
  if (!im){ g.fillStyle = e.side ? '#7a5a4a' : '#6a4a7a'; g.fillRect(X - 12, Y - 60, 24, 60); g.globalAlpha = 1; return; }
  const A = ANIM[e.st], nf = (FRAMES[e.img] && FRAMES[e.img][e.st]) || A[1]; let f = Math.floor(e.t*A[2]);
  if (e.st === 'idle' || e.st === 'walk') f %= nf; else if (e.st === 'atk' || e.st === 'sk'){ const p = Math.min(1, e.t/(e.side ? MATK_D : e.st === 'sk' ? SK_D : ATK_D)); f = Math.min(nf - 1, Math.floor((e.side ? (p < .5 ? p*.66 : .33 + (p - .5)*1.34) : p)*nf)); } else f = Math.min(nf - 1, f);
  let row = e.st === 'hit' && nf === 6 ? 4 : A[0], lx = 0, ly = 0, pop = 1;
  if (e.side === 1 && e.st === 'die'){ const k = Math.floor(e.t/.14); if (k < 3){ row = 4; f = k; } else { row = 5; f = Math.min(2, Math.floor((e.t - .42)/.2)); } }
  if ((e.st === 'atk' || e.st === 'sk') && e.tg){ const p = Math.min(1, e.t/(e.side ? MATK_D : ATK_D)), w = e.side ? (p < .5 ? -p*.5 : Math.sin(Math.min(1, (p - .5)/.5)*Math.PI)) : Math.sin(p*Math.PI), L = e.side ? (e.boss ? 34 : 24) : 5, a = Math.atan2(e.tg.v - e.v, e.tg.u - e.u); lx = Math.cos(a)*L*w*(e.flip ? -1 : 1); ly = Math.sin(a)*L*w; if (e.side) pop = 1 + .07*Math.max(0, w); }
  const cw = e.c.cw || CW, ch = e.c.ch || CH, s2 = sc*pop, dx = X + lx - cw*e.ax*s2, dy = Y + ly - (ch - 4)*s2;
  if (e.flip){ g.save(); g.translate(X, 0); g.scale(-1, 1); g.translate(-X, 0); }
  g.drawImage(im, f*cw, row*ch, cw, ch, dx, dy, cw*s2, ch*s2); if (e.hitT > (e.side ? .1 : .12) && e.alive){ g.globalAlpha = e.side ? .38 : .45; g.drawImage(IMG[e.img + '_w'], f*cw, row*ch, cw, ch, dx, dy, cw*s2, ch*s2); g.globalAlpha = e.fade; }
  if (e.flip) g.restore();
  if (e.guard > 0){ g.globalAlpha = .5 + .2*Math.sin(B.t*10); g.strokeStyle = '#c9d6ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(X, Y - 1, 10, 4.5, 0, 0, 7); g.stroke(); }
  if (e.side === 0 && e.alive && furyT > 0){ g.globalAlpha = .55 + .25*Math.sin(B.t*14); g.strokeStyle = '#ffcf7a'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y, 9, 4, 0, 0, 7); g.stroke(); }
  g.globalAlpha = 1;
  if (e.alive && e.side === 0 && e.hp < e.mhp){ const w = 14, top = Y - (e.img === 'mage' ? 45 : 39); g.fillStyle = '#0b080e'; g.fillRect(X - w/2 - 1, top - 1, w + 2, 5); g.fillStyle = e.side ? '#b8404a' : '#86b56c'; g.fillRect(X - w/2, top, w*e.hp/e.mhp, 3); } }
function render(){ g.setTransform(2, 0, 0, 2, 0, 0); const sx = shake > 0 ? Math.round(rnd(-3, 3)*Math.min(1, shake*4)) : 0, sy = shake > 0 ? Math.round(rnd(-3, 3)*Math.min(1, shake*4)) : 0; g.translate(sx, sy);
  if (IMG.ground) g.drawImage(IMG.ground, -6, -58, 552, 552); else { const gr = g.createLinearGradient(0, 0, 0, 540); gr.addColorStop(0, '#15101c'); gr.addColorStop(1, '#2a2233'); g.fillStyle = gr; g.fillRect(-6, -6, 552, 552); }
  if (!B) return;
  if (tab === 'form'){ g.globalAlpha = .5; for (let x = 0; x < 3; x++) for (let y = 0; y < 4; y++){ const h = homeOf([x, y]); g.strokeStyle = '#c2a363'; g.lineWidth = 1; g.beginPath(); const q = (du, dv) => [PX(h.u + du, h.v + dv), PY(h.u + du, h.v + dv)]; let p = q(-26, -26); g.moveTo(p[0], p[1]); for (const d of [[26, -26], [26, 26], [-26, 26], [-26, -26]]){ p = q(d[0], d[1]); g.lineTo(p[0], p[1]); } g.stroke(); } g.globalAlpha = 1; }
  const L = B.ents.slice().sort((a, b) => (a.alive - b.alive) || (PY(a.u, a.v) - PY(b.u, b.v))); for (const e of L) drawEnt(e);
  g.globalCompositeOperation = 'lighter';
  for (const p of B.proj){ const X = PX(p.u, p.v), Y = PY(p.u, p.v) - p.h; for (let i = 0; i < 4; i++){ g.globalAlpha = .9 - i*.2; g.fillStyle = p.big ? '#b79cff' : '#9fb4ff'; const r = (p.big ? 7 : 4) - i; g.fillRect(Math.round(X - i*5 - r/2), Math.round(Y + i*3 - r/2), r, r); } g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(Math.round(X - 1), Math.round(Y - 1), 3, 3); }
  for (const f of fx){ const X = PX(f.u, f.v), Y = PY(f.u, f.v);
    if (f.k === 'spark'){ const k = f.t/.25; g.globalAlpha = 1 - k; g.fillStyle = '#ffe9c0'; for (let i = 0; i < 6; i++){ const a = i*1.05 + f.u; g.fillRect(Math.round(X + Math.cos(a)*k*20), Math.round(Y - (f.h || 34) + Math.sin(a)*k*16), 3, 3); } }
    if (f.k === 'tap'){ const k = f.t/.32, r = 10 + k*16; g.globalAlpha = 1 - k; g.fillStyle = '#fff6e0'; g.beginPath(); for (let i = 0; i < 16; i++){ const a = f.a + i*Math.PI/8, rr = i % 2 ? r*.45 : r; g.lineTo(f.x + Math.cos(a)*rr, f.y + Math.sin(a)*rr*.8); } g.fill(); g.strokeStyle = '#ffe2b0'; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, r + 12, f.a, f.a + 4.2); g.stroke(); }
    if (f.k === 'ring'){ const k = f.t/.5; g.globalAlpha = (1 - k)*.9; g.strokeStyle = f.c; g.lineWidth = 3*(1 - k) + 1; g.beginPath(); g.ellipse(X, Y - 4, f.r*k*.95 + 4, (f.r*k*.95 + 4)*.5, 0, 0, 7); g.stroke(); g.globalAlpha = (1 - k)*.25; g.fillStyle = f.c; g.fill(); }
    if (f.k === 'claw'){ const k = f.t/.34, R0 = f.big ? 74 : 48; g.globalAlpha = (1 - k)*(1 - k); for (let i = -1; i <= 1; i++){ g.strokeStyle = i ? '#ffb89a' : '#fff4e6'; g.lineWidth = (f.big ? 9 : 6)*(1 - k) + 1; g.beginPath(); g.arc(X - Math.cos(f.a)*R0*.55, Y - 10 - Math.sin(f.a)*R0*.55 + i*(f.big ? 13 : 9), R0, f.a - .95 + k*.5, f.a + .95 - k*.3); g.stroke(); } }
    if (f.k === 'slash'){ const k = f.t/.22; g.globalAlpha = 1 - k; g.strokeStyle = '#f4ece0'; g.lineWidth = 3; g.beginPath(); g.arc(X - 6, Y - (f.h || 30), f.h ? 34 : 22, -1.2 + k*1.5, .3 + k*1.5); g.stroke(); } }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const f of fx){ const X = PX(f.u, f.v), Y = PY(f.u, f.v);
    if (f.k === 'coin' && f.t > 0){ const k = f.t/.7, x = X + f.dx*k, y = Y - 20 + f.dy*k + 160*k*k - 60*k; g.globalAlpha = 1 - k*k; if (IMG.icons) g.drawImage(IMG.icons, 0, 0, 32, 32, Math.round(x - 8), Math.round(y - 8), 16, 16); else { g.fillStyle = '#e0c06a'; g.fillRect(x - 3, y - 3, 6, 6); } }
    if (f.k === 'num'){ const k = f.t/.8; g.globalAlpha = 1 - k*k; const big = f.s.endsWith('!'); g.font = (big ? 22 : 15) + 'px Galmuri11, monospace'; g.textAlign = 'center'; g.fillStyle = '#0b080e'; g.fillText(f.s, X + 1, Y - (f.h || 50) - k*26 + 1); g.fillStyle = f.c; g.fillText(f.s, X, Y - (f.h || 50) - k*26); } }
  if (combo >= 3){ g.globalAlpha = Math.min(1, comboT); g.textAlign = 'right'; g.font = '26px Galmuri11, monospace'; g.fillStyle = '#0b080e'; g.fillText(combo + ' 연속', 470, 92); g.fillStyle = '#e8d49a'; g.fillText(combo + ' 연속', 468, 90); }
  g.globalAlpha = 1; if (flash > 0){ g.fillStyle = 'rgba(255,240,220,' + flash*.6 + ')'; g.fillRect(-6, -6, 552, 552); } }

// ───────── 화면 ─────────
const $ = id => document.getElementById(id); let tab = 'unit';
const por = cls => '<i class="po" style="background-image:url(s/p_' + CLS[cls].img + '.png)"></i>';
const stars = n => '<span class="star' + (n === 3 ? ' s3' : '') + '">' + '★'.repeat(n) + '</span>';
const placed = () => squad();
const CUR = {gold:['금화', 0], gem:['혼정', 1], soul:['혼석', 2]};
const ico = (k, l) => '<i class="ic' + (l ? ' l' : '') + '" style="background-position:' + (-(l ? 32 : 16)*CUR[k][1]) + 'px 0"></i>';
const stageOf = n => Math.ceil(n/10), waveOf = n => (n - 1) % 10 + 1;
// 기록 줄: 전투 화면 왼쪽 아래에 최근 일을 쌓는다
const LOG = []; function log(t, hi){ LOG.push([t, hi]); if (LOG.length > 5) LOG.shift(); $('log').innerHTML = LOG.map((l, i) => '<div class="' + (l[1] || i === LOG.length - 1 ? 'hi' : '') + '">' + l[0] + '</div>').join(''); }
// 임무
const Q = [
  {t:'전투 화면을 20번 눌러 공격하기', n:20, v:() => S.c.tap, r:['gold', 150]},
  {t:'용병을 3번 강화하기', n:3, v:() => S.c.lv, r:['gem', 50]},
  {t:'새 용병 고용하기', n:1, v:() => S.c.hire, r:['gem', 50]},
  {t:'용병 4명 모으기', n:4, v:() => S.units.length, r:['gem', 50]},
  {t:'스테이지 1 보스 쓰러뜨리기', n:10, v:() => S.top, r:['gem', 100]},
  {t:'장비 장착하기', n:1, v:() => S.units.reduce((a, u) => a + Object.keys(u.eq).length, 0), r:['gem', 50]},
  {t:'장비 강화하기', n:1, v:() => S.inv.reduce((a, it) => a + it.p, 0), r:['gem', 50]},
  {t:'총공격 써 보기', n:1, v:() => S.c.fury, r:['gold', 400]},
  {t:'스테이지 2 보스 쓰러뜨리기', n:20, v:() => S.top, r:['gem', 200]},
  {t:'환생하기', n:1, v:() => S.rebirth, r:['soul', 3]},
  {t:'유물 3번 강화하기', n:3, v:() => S.c.relic, r:['gem', 100]},
  {t:'스테이지 3 보스 쓰러뜨리기', n:30, v:() => S.top, r:['gem', 300]},
];
const qReady = () => Q.filter((q, i) => !S.qd[i] && q.v() >= q.n).length;
window.claim = i => { const q = Q[i]; if (!q || S.qd[i] || q.v() < q.n) return; S.qd[i] = 1; S[q.r[0]] += q.r[1]; snd('coin'); log('[임무 완료] ' + q.t + ' · ' + CUR[q.r[0]][0] + ' +' + q.r[1], 1); save(); ui(); };
window.claimAll = () => { Q.forEach((q, i) => { if (!S.qd[i] && q.v() >= q.n){ S.qd[i] = 1; S[q.r[0]] += q.r[1]; } }); snd('coin'); save(); ui(); };
window.go = t => { if (t){ tab = t; ui(); } };

function hud(){ if (!B) return; const st = stageOf(B.n), mx = stageOf(Math.max(S.top + 1, B.n));
  $('stages').innerHTML = '<i class="md sm' + (st > 1 ? '' : ' off') + '" onclick="gotoStage(' + (st - 1) + ')">' + (st > 1 ? st - 1 : '') + '</i><b>‹</b><i class="md">' + st + '</i><b>›</b><i class="md sm' + (st < mx ? '' : ' off') + '" onclick="gotoStage(' + (st + 1) + ')">' + (st + 1) + '</i>';
  $('wave').innerHTML = '<span>' + (B.boss ? '보스' : '웨이브') + '</span> ' + waveOf(B.n) + ' / 10'; }
window.gotoStage = st => { const mx = stageOf(S.top + 1); if (st < 1 || st > mx) return; hold = 0; B.ents.forEach(e => { if (e.side === 1) e.gone = true; }); B.ents = B.ents.filter(e => !e.gone); S.step = (st - 1)*10 + 1; startStep(S.step); save(); };
function buy(u){ const want = S.mul || 9999; let n = 0, cost = 0, g = S.gold; while (n < want){ const c = lvCost(u.lv + n); if (g < c) break; g -= c; cost += c; n++; } return n ? {n, cost, ok:true} : {n:1, cost:lvCost(u.lv), ok:false}; }
function rows(){ // 용병 줄의 움직이는 값(버튼, 체력, 재출전)만 갱신
  document.querySelectorAll('[data-up]').forEach(b => { const u = S.units.find(x => x.id === +b.dataset.up); if (!u) return; const r = buy(u); b.disabled = !r.ok; b.className = 'bt up' + (r.ok ? ' g' : ''); const k = r.n + ':' + r.cost; if (b.dataset.k !== k){ b.dataset.k = k; b.innerHTML = ico('gold') + ' ' + fmt(r.cost) + '<small>강화 +' + r.n + '</small>'; } });
  document.querySelectorAll('[data-st]').forEach(d => { const e = B && B.ents.find(e => e.un && e.un.id === +d.dataset.st); let t, w, c = '';
    if (!e){ t = '대기 (출전 자리 없음)'; w = 0; } else if (e.alive){ t = '출전 중'; w = e.hp/e.mhp*100; c = e.hp < e.mhp*.35 ? '#d0525c' : ''; } else { t = '재출전 ' + Math.max(0, e.rt).toFixed(1) + '초'; w = (1 - e.rt/RESPAWN)*100; c = '#8f6fb8'; }
    d.firstChild.textContent = t; d.lastChild.firstChild.style.width = w + '%'; d.lastChild.firstChild.style.background = c; });
  const a = $('upAll'); if (a) a.disabled = !squad().some(u => S.gold >= lvCost(u.lv)); }
function tick(){ $('gold').textContent = fmt(S.gold); $('gem').textContent = fmt(S.gem); $('soul').textContent = fmt(S.soul);
  const L = B && B.phase === 'fight' ? B.ents.filter(e => e.side === 1 && e.alive) : [], pl = $('plates'), key = L.map(e => e.c.n).join();
  if (pl.dataset.k !== key){ pl.dataset.k = key; pl.innerHTML = L.map(e => '<div class="plt"><i class="ic" style="background-position:-176px 0"></i><span>' + e.c.n + '</span><em></em><u><b></b></u></div>').join(''); }
  L.forEach((e, i) => { const d = pl.children[i]; if (!d) return; d.children[2].textContent = 'hp ' + fmt(e.hp); d.children[3].firstChild.style.width = e.hp/e.mhp*100 + '%'; });
  const tm = $('timer'); if (B && B.boss && B.phase === 'fight'){ tm.style.display = 'block'; tm.textContent = Math.max(0, B.limit).toFixed(1) + '초'; } else tm.style.display = 'none';
  $('bAuto').textContent = S.auto ? '전진' : '반복'; $('bAuto').classList.toggle('on', S.auto); $('bSpd').textContent = '×' + S.speed; $('bSnd').classList.toggle('on', S.snd);
  const rt = $('retry'); if (hold > 0 && S.auto){ rt.style.display = 'flex'; rt.lastChild.textContent = '바로 재도전 ' + Math.ceil(hold); } else rt.style.display = 'none';
  const fb = $('bFury'); fb.firstElementChild.style.width = (furyT > 0 ? furyT/6*100 : fury) + '%'; fb.className = 'chip' + (fury >= 100 ? ' rdy' : furyT > 0 ? ' act' : ''); fb.lastChild.textContent = furyT > 0 ? '총공격 중' : fury >= 100 ? '총공격 준비!' : '총공격 ' + Math.floor(fury) + '%';
  if (squad().map(u => u.id).join() !== sqKey){ sqKey = squad().map(u => u.id).join(); reform(); if (tab === 'unit') return ui(); }
  rows();
  const dots = {unit:0, gear:S.inv.some(it => !ownerOf(it.id) && squad().some(u => canUse(u, it) && !u.eq[EQK[it.k].s])) ? '!' : 0, quest:qReady(), relic:S.relic.some((l, i) => S.soul >= l + 1 && !(RELIC[i].max && l >= RELIC[i].max)) ? '!' : 0, hire:S.gem >= HIRE_COST && S.units.length < 8 ? '!' : 0};
  document.querySelectorAll('#nav button').forEach(b => { const v = dots[b.dataset.t], d = b.querySelector('.bdg'); if (v && !d) b.insertAdjacentHTML('afterbegin', '<i class="bdg">' + v + '</i>'); else if (v && d) d.textContent = v; else if (!v && d) d.remove(); });
  document.querySelectorAll('[data-cost]').forEach(b => b.disabled = S[b.dataset.cur || 'gold'] < +b.dataset.cost); }
let sqKey = '';
const eqi = (it, big) => '<span class="eq' + (big ? ' lg' : '') + '" style="border-color:' + (it ? RAR[it.r][1] : '#4a3a52') + '">' + (it ? '<i class="ic l" style="background-image:url(s/eq.png);background-position:' + (-EQK[it.k].ic*32) + 'px 0"></i>' + (it.p ? '<b>+' + it.p + '</b>' : '') : '<em>+</em>') + '</span>';
const canUse = (u, it) => !EQK[it.k].cls || EQK[it.k].cls === u.cls;
const dps = () => squad().reduce((a, u) => a + stats(u).at/CLS[u.cls].as, 0);
function ui(){ hud(); const b = $('body'); document.querySelectorAll('#nav button').forEach(x => x.classList.toggle('on', x.dataset.t === tab)); let h = '';
  if (tab === 'unit'){ const sq = squad(), seg = '<div class="seg">' + [[1, '+1'], [10, '+10'], [0, '최대']].map(m => '<button class="bt' + (S.mul === m[0] ? ' on' : '') + '" onclick="setMul(' + m[0] + ')">' + m[1] + '</button>').join('') + '</div>';
    h += '<div class="urow tap"><div class="sl pf"><i class="ic l" style="background-image:url(s/eq.png);left:9px;top:9px;position:absolute;transform:scale(1.4)"></i><b class="lv">Lv.' + S.tap + '</b></div><div class="mid"><div class="nm">단장의 일격</div><div class="stl">터치 피해 <em>' + fmt(tapDmg()) + '</em> · 용병단 초당 <em>' + fmt(dps()) + '</em></div><div class="row3">' + seg + '<button class="bt g" id="upAll" onclick="upAll()">전체 강화</button></div></div><button class="bt up" data-cost="' + tapCost() + '" onclick="tapUp()">' + ico('gold') + ' ' + fmt(tapCost()) + '<small>강화</small></button></div>';
    for (const u of S.units.slice().sort((a, b) => sq.includes(b) - sq.includes(a) || power(b) - power(a))){ const s = stats(u);
      h += '<div class="urow' + (sq.includes(u) ? '' : ' out') + '"><div class="sl pf" onclick="detail(' + u.id + ')">' + por(u.cls) + '<b class="lv">Lv.' + u.lv + '</b><i class="inf">i</i></div><div class="mid"><div class="nm">' + u.name + ' ' + stars(u.star) + ' <span>' + CLS[u.cls].n + '</span></div><div class="eqm">' + ['w', 'a', 'x'].map(sl => '<span onclick="picker(' + u.id + ',\'' + sl + '\')">' + eqi(itemOf(u.eq[sl])) + '</span>').join('') + '<div class="stt" data-st="' + u.id + '"><span></span><u><b></b></u></div></div><div class="stl">공격 <em>' + fmt(s.at) + '</em> · 체력 <em>' + fmt(s.hp) + '</em> · 재출전 ' + RESPAWN + '초</div></div><button class="bt up" data-up="' + u.id + '"></button></div>'; }
    h += '<div class="note">강한 순서로 ' + DEPLOY() + '명이 자동 출전합니다. 스테이지를 넘을수록 최대 8명까지 늘어납니다.</div>'; }
  if (tab === 'gear'){ const L = S.inv.slice().sort((a, b) => !!ownerOf(b.id) - !!ownerOf(a.id) || b.r - a.r || eqScore(b) - eqScore(a));
    h += '<div class="bar"><span class="t">장비 ' + S.inv.length + '/' + INV_MAX + '</span><button class="bt" onclick="sellAll()">낡은 것 분해</button><button class="bt g" onclick="autoEquip()">자동 장착</button></div>';
    h += L.length ? '<div id="inv">' + L.map(it => { const o = ownerOf(it.id); return '<div class="iv" onclick="item(' + it.id + ')">' + eqi(it) + (o ? '<u>' + o.name + '</u>' : '') + '</div>'; }).join('') + '</div>' : '<div class="note">아직 장비가 없습니다. 몬스터를 쓰러뜨리면 가끔 떨어지고, 보스는 반드시 줍니다.</div>';
    h += '<div class="note">장비를 누르면 강화·분해할 수 있습니다. 끼우는 것은 용병 줄의 장비 칸이나 자동 장착으로 합니다.<br><span style="color:' + RAR[0][1] + '">낡은</span> · <span style="color:' + RAR[1][1] + '">단단한</span> · <span style="color:' + RAR[2][1] + '">저주받은</span> 순으로 좋습니다.</div>'; }
  if (tab === 'quest'){ h += '<div class="bar"><span class="t">임무</span><button class="bt g" ' + (qReady() ? '' : 'disabled') + ' onclick="claimAll()">모두 받기</button></div>';
    Q.map((q, i) => [q, i]).sort((a, b) => (S.qd[a[1]] || 0) - (S.qd[b[1]] || 0) || (b[0].v() >= b[0].n) - (a[0].v() >= a[0].n)).forEach(([q, i]) => { const v = Math.min(q.n, q.v()), ok = v >= q.n, dn = S.qd[i];
      h += '<div class="card' + (dn ? ' out' : '') + '" style="cursor:default"><div class="inf"><b style="font-size:14px">' + q.t + '</b><br><span>' + v + ' / ' + q.n + '</span> <span class="rw">' + ico(q.r[0]) + ' ' + q.r[1] + '</span><u class="pgb"><b style="width:' + v/q.n*100 + '%"></b></u></div>' + (dn ? '<span style="color:var(--dim);font-size:13px">완료</span>' : '<button class="bt ' + (ok ? 'g' : '') + '" ' + (ok ? '' : 'disabled') + ' onclick="claim(' + i + ')">받기</button>') + '</div>'; }); }
  if (tab === 'relic'){ const can = S.best >= 10, get = soulGain();
    h += '<div class="card" style="cursor:default">' + ico('soul', 1) + '<div class="inf"><b>환생</b><br><span>' + (can ? '금화·레벨·진행을 되돌리고 혼석 <em>' + get + '</em>개를 얻습니다. 용병·장비·유물은 남습니다.' : '스테이지 1 보스를 쓰러뜨리면 열립니다.') + '</span></div><button class="bt r" ' + (can ? '' : 'disabled') + ' onclick="askRebirth()">환생</button></div><div id="rel">';
    RELIC.forEach((r, i) => { const lv = S.relic[i], mx = r.max && lv >= r.max, c = lv + 1; h += '<div class="rl"><i class="ic l" style="background-position:' + (-(i + 3)*32) + 'px 0"></i><div class="tx"><b>' + r.n + '</b> <em>Lv.' + lv + '</em><br><span>' + r.d + ' +' + lv*r.per + r.u + '</span></div>' + (mx ? '<span>최대</span>' : '<button class="bt" data-cur="soul" data-cost="' + c + '" onclick="relUp(' + i + ')">' + ico('soul') + ' ' + c + '</button>') + '</div>'; });
    h += '</div><div class="note">환생 ' + S.rebirth + '회 · 이번 생 최고 ' + stageOf(Math.max(1, S.best)) + '-' + waveOf(Math.max(1, S.best)) + ' · 역대 최고 ' + stageOf(Math.max(1, S.top)) + '-' + waveOf(Math.max(1, S.top)) + '</div>'; }
  if (tab === 'hire'){ h += '<div class="bar"><span class="t">고용 — 보유 ' + S.units.length + '/8</span></div><div class="card" style="cursor:default">' + ico('gem', 1) + '<div class="inf"><b>떠돌이 용병 모집</b><br><span>검병 또는 견습 마법사가 합류합니다.</span></div><button class="bt g up" data-cur="gem" data-cost="' + HIRE_COST + '" onclick="hire()"' + (S.units.length >= 8 ? ' disabled' : '') + '>' + ico('gem') + ' ' + HIRE_COST + '<small>고용</small></button></div><table class="rt"><tr><td>★ (능력 100%)</td><td>70%</td></tr><tr><td>★★ (능력 130%)</td><td>25%</td></tr><tr><td>★★★ (능력 170%)</td><td>5%</td></tr><tr><td>직업</td><td>검병 50% · 마법사 50%</td></tr></table><div class="note">혼정은 새 웨이브를 처음 넘을 때 10개, 보스를 처음 잡을 때 100개, 임무 보상으로 얻습니다. 시험판이라 결제는 없습니다.</div>'; }
  b.innerHTML = h; tick(); }
window.setMul = m => { S.mul = m; save(); ui(); };
function lvN(u, n){ let k = 0; for (let i = 0; i < n; i++){ const c = lvCost(u.lv); if (S.gold < c) break; S.gold -= c; u.lv++; k++; } if (k){ S.c.lv += k; refresh(u); } return k; }
window.lvUp = id => { const u = S.units.find(x => x.id === id); if (u && lvN(u, S.mul || 9999)){ snd('up'); save(); ui(); return true; } };
window.upAll = () => { let k = 0; for (let i = 0; i < 2000; i++){ const u = squad().sort((a, b) => a.lv - b.lv)[0]; if (!u || !lvN(u, 1)) break; k++; } if (k){ snd('up'); save(); ui(); } };
window.tapUp = () => { let k = 0; for (let i = 0; i < (S.mul || 9999); i++){ const c = tapCost(); if (S.gold < c) break; S.gold -= c; S.tap++; k++; } if (k){ snd('up'); save(); ui(); } };
function refresh(u){ if (!B) return; const e = B.ents.find(e => e.un === u); if (e && e.alive){ const s = stats(u), r = e.hp/e.mhp; e.mhp = s.hp; e.hp = Math.round(s.hp*r); e.at = s.at; if (!fx.some(f => f.k === 'ring' && f.u === e.u && f.t < .1)) fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#e8d49a', r:20}); } }
let holdT = null, holdI = null; const stopHold = () => { clearTimeout(holdT); clearInterval(holdI); };
$('body').addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-up]'); if (!b || b.disabled) return; const id = +b.dataset.up; lvUp(id); stopHold(); holdT = setTimeout(() => { holdI = setInterval(() => { if (!lvUp(id)) stopHold(); }, 80); }, 350); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(e => addEventListener(e, stopHold));
// 용병 상세
window.detail = id => { const u = S.units.find(x => x.id === id); if (!u) return; const c = CLS[u.cls], s = stats(u), k = SKL[c.sk];
  pop('<h3>' + u.name + ' ' + stars(u.star) + '</h3><div style="display:flex;gap:10px;align-items:center;text-align:left"><div class="sl" style="width:104px;height:104px">' + por(u.cls) + '</div><div class="st" style="flex:1;margin:0"><div><span>직업</span><b>' + c.n + '</b></div><div><span>레벨</span><b>' + u.lv + '</b></div><div><span>체력</span><b>' + s.hp + '</b></div><div><span>공격</span><b>' + s.at.toFixed(1) + '</b></div><div><span>치명타</span><b>' + s.cr.toFixed(0) + '%</b></div><div><span>공격 간격</span><b>' + c.as + '초</b></div></div></div><div class="dv"></div>'
    + '<div class="eqrow">' + ['w', 'a', 'x'].map(sl => { const it = itemOf(u.eq[sl]); return '<div class="eqs" onclick="picker(' + id + ',\'' + sl + '\')">' + eqi(it, 1) + '<small>' + (it ? '<span style="color:' + RAR[it.r][1] + '">' + eqName(it) + '</span>' : SLOT[sl] + ' 없음') + '</small></div>'; }).join('') + '</div><div class="dv"></div>'
    + '<p style="text-align:left;margin:4px 0"><span style="color:var(--gold)">스킬 · ' + k.n + '</span> <span style="color:var(--dim)">재사용 ' + (k.cd*(1 - s.cdr/100)).toFixed(1) + '초</span><br><span style="font-size:13px;color:var(--dim)">' + k.d + '</span></p>'
    + '<div class="row2"><button class="bt g" onclick="shut()">닫기</button></div>'); };
// 장비
function equip(u, it){ const o = ownerOf(it.id); if (o){ for (const k in o.eq) if (o.eq[k] === it.id) delete o.eq[k]; refresh(o); } u.eq[EQK[it.k].s] = it.id; refresh(u); }
window.picker = (uid, sl) => { const u = S.units.find(x => x.id === uid), cur = itemOf(u.eq[sl]), L = S.inv.filter(it => EQK[it.k].s === sl && canUse(u, it) && it !== cur).sort((a, b) => eqScore(b) - eqScore(a));
  const row = (it, btn) => { const o = ownerOf(it.id); return '<div class="card" style="cursor:default;text-align:left">' + eqi(it) + '<div class="inf"><b style="font-size:14px;color:' + RAR[it.r][1] + '">' + eqName(it) + '</b><br><span>' + eqText(it) + (o && o !== u ? ' · ' + o.name + ' 착용 중' : '') + '</span></div>' + btn + '</div>'; };
  pop('<h3>' + u.name + ' · ' + SLOT[sl] + '</h3>' + (cur ? row(cur, '<button class="bt" onclick="unequip(' + uid + ',\'' + sl + '\')">해제</button>') + '<div class="dv"></div>' : '') + '<div style="max-height:420px;overflow-y:auto">' + (L.length ? L.map(it => row(it, '<button class="bt g" onclick="doEquip(' + uid + ',' + it.id + ')">장착</button>')).join('') : '<p style="color:var(--dim)">바꿔 낄 ' + SLOT[sl] + '가 없습니다.<br>몬스터를 쓰러뜨리면 가끔 떨어집니다.</p>') + '</div><div class="row2"><button class="bt g" onclick="shut()">닫기</button></div>'); };
window.doEquip = (uid, iid) => { const u = S.units.find(x => x.id === uid); equip(u, itemOf(iid)); snd('up'); save(); shut(); ui(); };
window.unequip = (uid, sl) => { const u = S.units.find(x => x.id === uid); delete u.eq[sl]; refresh(u); save(); shut(); ui(); };
window.autoEquip = () => { S.units.forEach(u => u.eq = {}); const sq = squad(), pw = u => sq.includes(u)*1e6 + u.lv*STAR[u.star]; for (const u of S.units.slice().sort((a, b) => pw(b) - pw(a))) for (const sl of ['w', 'a', 'x']){ const c = S.inv.filter(it => EQK[it.k].s === sl && canUse(u, it) && !ownerOf(it.id)).sort((a, b) => eqScore(b) - eqScore(a))[0]; if (c) u.eq[sl] = c.id; } S.units.forEach(refresh); snd('up'); save(); ui(); };
window.item = iid => { const it = itemOf(iid); if (!it) return shut(); const o = ownerOf(iid), c = upCost(it);
  pop('<h3 style="color:' + RAR[it.r][1] + '">' + eqName(it) + '</h3>' + eqi(it, 1) + '<p>' + SLOT[EQK[it.k].s] + (EQK[it.k].cls ? ' · ' + CLS[EQK[it.k].cls].n + ' 전용' : '') + '<br><span style="color:var(--gold)">' + eqText(it) + '</span><br><span style="color:var(--dim)">' + (o ? o.name + ' 착용 중' : '가방에 있음') + ' · 강화는 실패하지 않습니다</span></p><div class="row2">' + (it.p < 10 ? '<button class="bt g" ' + (S.gold >= c ? '' : 'disabled') + ' onclick="enh(' + iid + ')">강화 ' + ico('gold') + fmt(c) + '</button>' : '<span style="color:var(--gold)">최대 강화</span>') + (o ? '' : '<button class="bt r" onclick="sell(' + iid + ')">분해 ' + ico('gold') + sellGold(it) + '</button>') + '<button class="bt" onclick="shut()">닫기</button></div>'); };
window.enh = iid => { const it = itemOf(iid), c = upCost(it); if (S.gold < c || it.p >= 10) return; S.gold -= c; it.p++; snd('up'); const o = ownerOf(iid); if (o) refresh(o); save(); ui(); item(iid); };
window.sell = iid => { const it = itemOf(iid); if (!it || ownerOf(iid)) return; S.gold += sellGold(it); S.inv = S.inv.filter(x => x !== it); snd('coin'); save(); shut(); ui(); };
window.sellAll = () => { let g = 0; S.inv = S.inv.filter(it => { if (it.r === 0 && !it.p && !ownerOf(it.id)){ g += sellGold(it); return false; } return true; }); if (g){ S.gold += g; snd('coin'); log('[분해] 금화 +' + g); save(); ui(); } };
function reform(){ if (B){ const sq = squad(); B.ents.forEach(e => { if (e.side === 0 && !sq.includes(e.un)) e.gone = true; }); B.ents = B.ents.filter(e => !e.gone); sq.forEach((un, i) => { if (!B.ents.some(e => e.un === un)) B.ents.push(ally(un, i)); }); } }
// 유물·환생·고용
window.relUp = i => { const c = S.relic[i] + 1; if (S.soul < c) return; S.soul -= c; S.relic[i]++; S.c.relic++; snd('up'); S.units.forEach(refresh); save(); ui(); };
const soulGain = () => Math.floor((3 + Math.floor(S.best/5)*2)*(1 + rel(7)/100));
function pop(h){ const p = $('pop'); p.firstElementChild.innerHTML = h; p.style.display = 'flex'; } window.shut = () => $('pop').style.display = 'none';
$('pop').addEventListener('click', e => { if (e.target.id === 'pop') shut(); });
window.askRebirth = () => pop('<h3>환생</h3><p>혼석 <b style="color:var(--gold)">' + soulGain() + '</b>개를 얻고<br>금화·용병 레벨·일격 레벨·진행이 처음으로 돌아갑니다.<br><span style="color:var(--dim)">용병·성급·장비·유물·혼정은 그대로입니다.</span></p><div class="row2"><button class="bt r" onclick="rebirth()">환생한다</button><button class="bt" onclick="shut()">취소</button></div>');
window.rebirth = () => { S.soul += soulGain(); S.rebirth++; S.gold = 0; S.best = 0; S.tap = 1; S.units.forEach(u => u.lv = 1); S.step = 1 + rel(5); S.auto = true; hold = 0; shut(); flash = 1; snd('win'); B = null; startStep(S.step); tab = 'relic'; save(); ui(); say('환생', '유물을 강화해 더 깊이 내려가세요'); };
window.hire = () => { if (S.gem < HIRE_COST || S.units.length >= 8) return; S.gem -= HIRE_COST; S.c.hire++; let r = Math.random()*100, star = 1; for (const [s, p] of RATES){ if (r < p){ star = s; break; } r -= p; }
  const cls = Math.random() < .5 ? 'sword' : 'mage', u = addUnit(S, cls, star, null); snd(star === 3 ? 'win' : 'up'); save(); reform(); ui(); log('[합류] ' + u.name + ' ' + '★'.repeat(star) + ' ' + CLS[cls].n, 1);
  pop('<h3>용병 합류</h3><div style="display:flex;justify-content:center;align-items:flex-end;gap:6px;margin:6px 0"><div class="sl" style="width:176px;height:176px">' + por(cls) + '</div><div style="width:96px;height:150px;position:relative"><i class="sp" style="background-image:url(s/' + CLS[cls].img + '.png);left:-14px;top:22px;transform:scale(1.5);transform-origin:46px 108px"></i></div></div><p>' + stars(star) + '<br><span style="font-size:18px">' + u.name + '</span><br><span style="color:var(--dim)">' + CLS[cls].n + ' · 능력 ' + Math.round(STAR[star]*100) + '% · ' + (squad().includes(u) ? '바로 출전합니다' : '출전 자리가 차서 대기합니다') + '</span></p><div class="row2">' + (S.gem >= HIRE_COST && S.units.length < 8 ? '<button class="bt" onclick="hire()">한 번 더 ' + HIRE_COST + '</button>' : '') + '<button class="bt g" onclick="shut()">확인</button></div>'); };
// 터치 공격: 누른 자리에 타격 자국이 남고, 가까운 몬스터가 맞는다
const cvEl = $('cv');
function tapHit(ev){ if (!B || B.phase !== 'fight') return; const r = cvEl.getBoundingClientRect(), x = ev && ev.clientX !== undefined ? (ev.clientX - r.left)/r.width*540 : 270 + rnd(-40, 40), y = ev && ev.clientY !== undefined ? (ev.clientY - r.top)/r.height*444 : 230 + rnd(-40, 40);
  const L = B.ents.filter(e => e.side === 1 && e.alive && Math.hypot(e.u - e.hu, e.v - e.hv) < 60); fx.push({k:'tap', x, y, t:0, a:rnd(0, 6)}); if (!L.length) return;
  const m = L.reduce((a, b) => Math.hypot(PX(a.u, a.v) - x, PY(a.u, a.v) - a.c.tall*.4 - y) <= Math.hypot(PX(b.u, b.v) - x, PY(b.u, b.v) - b.c.tall*.4 - y) ? a : b);
  S.c.tap++; fury = Math.min(100, fury + .6); hurt({at:tapDmg(), side:0, tap:1}, m, 1); snd('hit'); }
cvEl.addEventListener('pointerdown', tapHit);
window.furyGo = () => { if (fury < 100 || !B || B.phase !== 'fight') return; fury = 0; furyT = 6; S.c.fury++; flash = .35; shake = .3; snd('win'); say('총공격', ''); log('총공격! 6초 동안 공격이 빨라집니다', 1); for (const e of B.ents) if (e.side === 0 && e.alive){ e.cd = 0; e.aT = 0; fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#ffcf7a', r:26}); } };
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { tab = b.dataset.t; ui(); });
$('bAuto').onclick = () => { S.auto = !S.auto; if (B && B.phase === 'gap') B.next = S.auto && hold <= 0 ? B.n + 1 : B.n; save(); tick(); };
$('bSpd').onclick = () => { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 3 : 1; save(); tick(); };
$('bSnd').onclick = () => { S.snd = !S.snd; save(); tick(); };
$('bFury').onclick = () => furyGo();
$('retry').onclick = () => { hold = 0; if (B && B.phase === 'fight' && !B.boss){ B.ents.forEach(e => { if (e.side === 1) e.gone = true; }); B.phase = 'gap'; B.gap = .25; B.next = B.n + 1; S.step = B.next; } tick(); };
function fit(){ const s = Math.min(innerWidth/540, innerHeight/960); $('stage').style.transform = 'scale(' + s + ')'; } addEventListener('resize', fit);

// ───────── 시작 ─────────
let last = 0, uiT = 0;
function frame(ts){ const dt = Math.min(.05, (ts - last)/1000 || 0); last = ts; if (stop > 0) stop -= dt; else for (let i = 0; i < S.speed; i++) step(dt); render();
  if (msgT > 0){ msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; } uiT += dt; if (uiT > .2){ uiT = 0; tick(); } requestAnimationFrame(frame); }
function boot(){ S = load() || fresh(); fit(); const away = Math.min(8*3600, (Date.now() - S.t)/1000), off = Math.floor(away*S.rate*.5);
  startStep(S.step); ui(); requestAnimationFrame(frame); setInterval(save, 5000);
  if (away > 60 && off > 0){ S.gold += off; pop('<h3>자리 비운 동안</h3><p>' + Math.floor(away/60) + '분 동안 용병단이 싸웠습니다.</p><p>' + ico('gold') + ' <b style="color:var(--gold)">+' + fmt(off) + '</b></p><div class="row2"><button class="bt g" onclick="shut()">받기</button></div>'); } }
window.__dbg = { get S(){ return S; }, get B(){ return B; }, get fury(){ return fury; }, get hold(){ return hold; }, step, startStep, reset(){ try { localStorage.removeItem(KEY); } catch(e){} S = fresh(); B = null; hold = 0; fury = 0; startStep(1); ui(); } };
loadImgs(boot);
