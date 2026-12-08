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
function newUnit(cls, grade){ return {id:S.nid++, name:NAMES[(S.nid*7) % NAMES.length], cls, grade, lv:1, exp:0, clv:{}, lvBy:{}, bon:{hp:0, at:[0, 0, 0, 0], df:[0, 0, 0, 0], cr:0}, reinc:0, tr:[], on:false, sk:{}, eq:[], mac:{}, an:{k:0, K:0, dmg:0, heal:0, eth:0, best:0, cur:0, taken:0}}; }
function fresh(){ S = {v:VER, crystal:0, orb:0, gold:0, eth:0, nq:{q1:1, q2:1, q3:1, q4:1}, nc:{q1:0, q3:0, q4:0}, stage:0, wave:0, top:0, regV:{}, loop:0, units:[], nid:1, cards:{}, inv:[], iid:1,
    dq:{day:'', ids:[], p:{}, done:{}, wk:0}, dbox:{n:1, day:day()}, speed:1, snd:true, mul:1, kills:0, ticket:false, raidTier:0, presets:{}, autoPre:true, bed:0, soul:0, board:{c:[], t:0, pity:0}, pmax:PARTY_START, curPre:'', dun:{raid:{n:2, t:Date.now()}, mine:{n:2, t:Date.now()}}, condT:Date.now()};
  for (let i = 1; i <= 25; i++) S.cards[i] = [0, 0, 0, 0, 0, 0]; S.cards[1][0] = 99; S.cards[2][0] = 99;
  for (const c of [1, 2]){ const u = newUnit(c, 0); u.on = true; u.clv[c] = 1; S.units.push(u); } return S; }
function load(){ try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === VER) return j; } catch(e){} return null; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
S = load() || fresh(); if (!S.presets){ S.presets = {}; S.autoPre = true; S.curPre = ''; } if (S.raidTier === undefined) S.raidTier = 0; if (S.soul === undefined){ S.soul = 0; S.board = {c:[], t:0, pity:0}; } S.units.forEach(u => u.tr = u.tr || []);
const MJ = u => MANA_JOB[u ? u.cls : 1] || [MANA_MAX, 5, 3], manaMax = u => MJ(u)[0] + 20*(S.nq.q1 - 1), towerMax = () => 1000*S.nq.q2 + 4000; // 달성 n번 → 100n+500 / 1000n+5000 (nq 는 다음 차례 번호)
const canPay = c => S.soul + S.crystal >= c, payMix = c => { const a = Math.min(S.soul, c); S.soul -= a; S.crystal -= c - a; };
const payTxt = c => c <= S.soul ? cico('soul') + '-' + fmtc(c) : S.soul <= 0 ? cico('crystal') + '-' + fmtc(c) : cico('soul') + '-' + fmtc(S.soul) + ' ' + cico('crystal') + '-' + fmtc(c - S.soul);
const party = () => S.units.filter(u => u.on), cur = () => STAGES[S.stage];
const regDone = () => { let c = 0; for (let r = 0; r < REG.length; r++){ const L = STAGES.filter(s => s.r === r), last = L[L.length - 1]; if (last && S.top > last.gi) c++; } return c; };
const partyMax = () => Math.min(PARTY_MAX, PARTY_START + regDone()), unitMax = () => Math.min(UNIT_MAX, UNIT_START + (S.bed || 0)), bedCost = () => 50 + 25*(S.bed || 0);
const mobF = r => Math.max(1, Math.min(PARTY_MAX, PARTY_START + r)/8);   // 지역 r에서 예상되는 출전 칸 수 ÷ 8
if (S.bed === undefined){ S.bed = Math.max(0, S.units.length - UNIT_START); S.pmax = partyMax(); }
party().slice(partyMax()).forEach(u => u.on = false);
function dq(id, n){ if (S.dq.day !== day()) dqRoll(); if (S.dq.ids.includes(id)) S.dq.p[id] = (S.dq.p[id] || 0) + n; }
const dayN = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(new Date(y, m - 1, d).getTime()/86400000); };
// 하루가 바뀌면: 일일 퀘스트 4개 + 요일 던전 퀘스트, 무료 상자 (지난 날 수만큼, 후원 중이면 2개씩, 최대 99)
function dqRoll(){ const r = SR(day().split('-').reduce((a, b) => a*37 + +b, 7)), pool = DQ.map(d => d[0]), ids = [];
  while (ids.length < 4 && pool.length) ids.push(pool.splice(Math.floor(r()*pool.length), 1)[0]);
  const w = DQ_WEEK.find(x => x[0] === new Date().getDay()); S.dq = {day:day(), ids, p:{}, done:{}, wk:0};
  if (S.dbox.day !== day()){ const n = Math.max(1, dayN(day()) - dayN(S.dbox.day)); S.dbox.n = Math.min(99, S.dbox.n + n*(S.ticket ? 2 : 1)); S.dbox.day = day(); } }
const tk = () => S.ticket ? 2 : 1;

// ───────── 능력치 (3장·10장) ─────────
const itemOf = id => S.inv.find(i => i.id === id), baseOf = it => ITEMS[it.b];
function eqSum(u){ const o = {hp:0, at:0, df:[0, 0, 0, 0], cr:0, spd:0, pas:[]}; for (const id of u.eq){ const it = itemOf(id); if (!it) continue; const s = it.s; o.hp += s.hp; o.at += s.at; s.df.forEach((v, i) => o.df[i] += v); o.cr += s.cr; o.spd += s.spd; if (baseOf(it).pas) o.pas.push(baseOf(it).pas); } return o; }
// 계약서 배율은 기본 능력치에만. 공통 성장(체력 28.75, 공격 1.875, 방어 0.045)은 기본값이 0보다 클 때만. 공격 성장 누적은 지금 직업 공격 유형 칸만
const TRAIT = id => TRAITS.find(t => t.id === id);
function traitSum(u){ const o = {at:0, hp:0, cr:0, spd:0, gg:0, eth:0, b0:0, b1:0, b2:0, exp:0}; for (const t of u.tr || []) o[t.id] += TRAIT(t.id).v[t.r]; return o; }
const trTxt = t => { const T = TRAIT(t.id); return T.n + ' +' + T.v[t.r] + T.u; };
function ustats(u){ const c = CLS[u.cls], gm = GRADE_M[u.grade], L = u.lv, E = eqSum(u), P = new Set(E.pas);
  let hp = gm*c.hp + 28.75*L + u.bon.hp + E.hp, at = (c.atk > 0 ? gm*c.atk + 1.875*L : 0) + u.bon.at[c.at] + E.at, df = c.def.map((d, i) => Math.floor(gm*d + (d > 0 ? .045*L : 0)) + u.bon.df[i] + E.df[i]), cr = c.cr + u.bon.cr + E.cr;
  const T = traitSum(u); at *= 1 + T.at/100; hp *= 1 + T.hp/100; cr += T.cr*30;
  if (P.has('p_atk10')) at *= 1.1; if (P.has('p_hp10')) hp *= 1.1; df = df.map((d, i) => P.has('p_df' + i) ? d*1.1 : d);
  return {hp:Math.round(hp), at, df, cr, spd:c.spd + E.spd + T.spd, ratio:c.ratio, t:c.at, rg:c.rg*RU, role:c.role, fixed:c.fixed, pas:P, tr:T}; }
const canEq = (u, it) => { const b = baseOf(it); if (u.lv < it.s.req) return '레벨 ' + it.s.req + ' 필요'; if (b.ty === 'w' && b.wf !== CLS[u.cls].wf) return WF[CLS[u.cls].wf] + ' 계열만'; if (b.ty === 'ac' && b.acc !== 'com' && u.eq.some(id => { const o = itemOf(id); return o && o !== it && baseOf(o).acc === b.acc; })) return ACCN[b.acc] + '은(는) 하나만'; return ''; };
const ownerOf = id => S.units.find(u => u.eq.includes(id));
const capUsed = u => Object.keys(u.sk).filter(k => u.mac[k] && u.mac[k].on).reduce((a, k) => a + SK[k].cap, 0), capMax = u => 30 + u.reinc, eqCnt = u => Object.keys(u.sk).filter(k => u.mac[k] && u.mac[k].on).length;
const exclOK = (u, id) => !SK[id].ex || SK[id].ex.includes(u.cls);
// 스킬 트리 (우리 방식): 갈래 3개, 단(1~5단)은 그 스킬을 가르치는 직업의 티어. n단은 같은 갈래의 아래 단 스킬을 TREE_GATE[n-1]개 배워야 열림
const TREE = [['공격', ['단일', '범위']], ['술법', ['상태', '전술']], ['지원', ['회복', '강화', '소환', '편의']]], TREE_GATE = [0, 1, 3, 5, 7];
const tierOf = id => CLS[SK[id].c].tier, tabOf = id => TREE.findIndex(t => t[1].includes(SK[id].grp));
const tabHave = (u, tb, below) => Object.keys(u.sk).filter(id => tabOf(id) === tb && tierOf(id) < below).length;
const gateOK = (u, id) => tabHave(u, tabOf(id), tierOf(id)) >= TREE_GATE[tierOf(id) - 1];
const skIco = (id, z) => { const n = +id.slice(1) - 1; return '<i class="ski" style="width:' + z + 'px;height:' + z + 'px;background-size:' + 10*z + 'px ' + 7*z + 'px;background-position:-' + (n % 10)*z + 'px -' + Math.floor(n/10)*z + 'px"></i>'; };
// 레벨업: 그 직업의 성장치를 누적(계약서 배율 없음, 상한 체력 2천만·그 밖 3백만), 직업 레벨 +1, 체력 전부 회복
function levelUp(u, byExp){ u.lv++; const g = CLS[u.cls].g; u.bon.hp = Math.min(2e7, u.bon.hp + g.hp); for (let i = 0; i < 4; i++){ u.bon.at[i] = Math.min(3e6, u.bon.at[i] + g.at[i]); u.bon.df[i] = Math.min(3e6, u.bon.df[i] + g.df[i]); } u.bon.cr = Math.min(3e6, u.bon.cr + g.cr);
  u.clv[u.cls] = (u.clv[u.cls] || 1) + 1; u.lvBy[u.cls] = (u.lvBy[u.cls] || 0) + 1; dq('lvup', 1); if (byExp) dq('lvexp', 1);
  const e = B && B.ents.find(x => x.u === u && x.kind === 'unit'); if (e){ refreshEnt(e); if (!e.dead) e.hp = e.mhp; num(e.x, e.y - 50, '레벨 업!', '#7fe07a'); fx.push({k:'ring', x:e.x, y:e.y, t:0, c:'#9fe08a', r:24}); } }
// 경험치 배율: (1 + 0.5[P29] + 0.5[경험치 상승]) × 2[용병단 후원]
function gainExp(u, v){ const e = B && B.ents.find(x => x.u === u && x.kind === 'unit'), P = e ? e.S.pas : new Set(eqSum(u).pas); v *= (1 + (P.has('p_exp') ? .5 : 0) + (e && has(e, 'expUp') ? .5 : 0) + traitSum(u).exp/100)*tk(); u.exp += v; dq('exp', v);
  let n = 0; while (u.exp >= lvCost(u.lv + 1, CLS[u.cls].ratio) && n < 50){ u.exp -= lvCost(u.lv + 1, CLS[u.cls].ratio); levelUp(u, true); n++; } }
const sum4 = a => a.reduce((x, y) => x + y, 0);
const fireOrb = u => Math.round(Object.keys(u.lvBy).reduce((a, k) => a + u.lvBy[k]*CLS[k].ratio*14.75, 0) + u.bon.hp/7.25 + sum4(u.bon.at)*2.25 + sum4(u.bon.df)*7.25 + u.bon.cr*225 + Object.keys(u.sk).reduce((a, k) => a + SK[k].orb/1525, 0));

// ───────── 그림 ─────────
const IMG = {}; const UIMG = [...new Set(CLS.slice(1).map(c => c.img))]; const LIST = [...UIMG, ...UIMG.map(k => 'p_' + k), 'ground', 'ui_icons20', 'fx_slash', 'fx_boom', 'fx_spark', 'fx_zap', 'dc'];
function tinted(im, t){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); if (!t) return c; try { const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4){ if (!p[i + 3]) continue; const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]); if (mx < 40 || (p[i] > 150 && p[i] > p[i + 2] && mx - mn < 70)) continue; p[i] = Math.min(255, p[i]*t[0]); p[i + 1] = Math.min(255, p[i + 1]*t[1]); p[i + 2] = Math.min(255, p[i + 2]*t[2]); } x.putImageData(d, 0, 0); } catch(e){} return c; }
function whiten(im){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; }
const PORT = {}, MODEL = {};
function art(){ for (let k = 1; k <= 25; k++){ const c = CLS[k]; IMG['u_' + k] = tinted(IMG[c.img], c.tint); PORT[k] = tinted(IMG['p_' + c.img], c.tint).toDataURL();
    const f = document.createElement('canvas'); f.width = 128; f.height = 112; const fx2 = f.getContext('2d'); fx2.drawImage(IMG['u_' + k], 0, 0, 128, 112, 0, 0, 128, 112);
    let x0 = 128, y0 = 112, x1 = 0, y1 = 0; try { const d = fx2.getImageData(0, 0, 128, 112).data; for (let y = 0; y < 112; y++) for (let x = 0; x < 128; x++) if (d[(y*128 + x)*4 + 3] > 20){ x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } } catch(e){ x0 = 0; y0 = 0; x1 = 127; y1 = 111; }
    const w = x1 - x0 + 3, h = y1 - y0 + 3, m = document.createElement('canvas'); m.width = w*3; m.height = h*3; const mx = m.getContext('2d'); mx.imageSmoothingEnabled = false; mx.drawImage(f, x0 - 1, y0 - 1, w, h, 0, 0, w*3, h*3); MODEL[k] = m.toDataURL(); }
  IMG.dc_w = whiten(IMG.dc); UIMG.forEach(k => IMG[k + '_w'] = whiten(IMG[k]));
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
const PX = v => v*SCL;                 // 원작 거리 → 우리 픽셀
let B = null, fx = [], paused = false, bandT = 0, eid = 1;
const has = (e, s) => e.bf && e.bf[s] > 0;
const IMMUNE = {death:'p_im_death', charm:'p_im_charm', root:'p_im_root', stun:'p_im_stun', poison:'p_im_poison', bleed:'p_im_bleed', fear:'p_im_fear', para:'p_im_para', undead:'p_im_undead', doom:'p_im_doom', plague:'p_im_plague'};
const isBoss = e => !!(e.boss || (e.m && e.m.giant));
// 같은 상태는 남은 시간과 새 시간 중 긴 쪽. 거대 보스는 아무것도 안 걸림. 공격 상승·감소는 서로 지움. P26은 받는 버프 2배
function addBuff(e, s, time){ if (!e || e.dead || e.kind === 'ore') return false; if (e.m && e.m.giant) return false; if (e.S.pas.has(IMMUNE[s])) return false;
  if (!DEBUFF.includes(s) && e.S.pas.has('p_bufflong')) time *= 2; if (s === 'doom' && has(e, 'doom')) return true;
  if (s === 'atkUp') delete e.bf.atkDn; if (s === 'atkDn') delete e.bf.atkUp; e.bf[s] = Math.max(e.bf[s] || 0, time); return true; }
function clearDebuff(e){ for (const k of DEBUFF) delete e.bf[k]; }
function mkUnitEnt(u, i){ const s = ustats(u), a = (i/PARTY_MAX)*Math.PI*2; return {id:eid++, side:0, kind:'unit', u, x:TW.x + Math.cos(a)*40, y:TW.y - 40 + Math.sin(a)*18, hp:s.hp, mhp:s.hp, S:s, st:'walk', t:Math.random(), aT:rnd(.2, .6), tg:null, dead:false, rt:0, bf:{}, gg:{}, lastAct:-9, shd:0, bul:0, flip:false, hitT:0, dps:[], mp:manaMax(u)*MANA_START, mmp:manaMax(u)}; }
function refreshEnt(e){ if (!e.u || e.kind !== 'unit') return; const s = ustats(e.u), r = e.mhp ? e.hp/e.mhp : 1; if (e.sealed) s.pas = new Set(); e.S = s; e.mhp = s.hp; if (!e.dead) e.hp = Math.min(s.hp, Math.ceil(s.hp*r)); }
// 몬스터: 체력 = 기본 + 4.25L, 공격 = 기본 + 0.475L(기본 0이면 0), 방어 = int(기본 + 0.045L)(기본 0이면 0)
function mkMob(k, lv, x, y, o){ const m = MOB(k), hp = Math.round(m.hp + 4.25*lv); return Object.assign({id:eid++, side:1, kind:'mob', m, k, lv, x, y, hp, mhp:hp, S:{at:m.at > 0 ? m.at + .475*lv : 0, df:m.df.map(d => d > 0 ? Math.floor(d + .045*lv) : 0), cr:m.cr, spd:m.spd, ratio:m.ratio, t:m.t, rg:m.rg*RU, role:m.rg >= 2 ? 'r' : 'm', pas:new Set(m.pas)}, st:'walk', t:Math.random()*5, aT:rnd(.4, 1.2), tg:null, dead:false, fade:1, bf:{}, gg:{}, lastAct:-9, hitT:0, flip:Math.random() < .5, born:0}, o || {}); }
function syncParty(){ if (!B) return; const P = party(); B.ents = B.ents.filter(e => e.kind !== 'unit' || P.includes(e.u)); P.forEach((u, i) => { const e = B.ents.find(x => x.u === u && x.kind === 'unit'); if (!e) B.ents.push(mkUnitEnt(u, i)); else refreshEnt(e); }); }
function band(a, b, t){ $('bandT').textContent = a; $('bandS').textContent = b || ''; $('band').style.display = 'flex'; bandT = t || 1.6; }
function newField(mode){ const old = B && B.mode === 'stage' && mode === 'stage' ? B.ents.filter(e => e.kind === 'unit') : [];  /* 던전에 들어가고 나올 때는 모두 다시 일어남 */ B = {mode, ents:[], proj:[], zones:[], corpses:[], vapors:[], chests:B && B.chests ? B.chests : [], coins:B && B.coins ? B.coins : [], tower:{hp:towerMax(), max:towerMax(), hitT:0}, t:0, phase:'fight', cnt:0, spawned:0, killed:0, spT:1, portals:[], gl:{}, ship:null, glShip:null, d:null};
  party().forEach((u, i) => { const e = mkUnitEnt(u, i), o = old.find(x => x.u === u); if (o && o.dead){ e.dead = true; e.hp = 0; e.rt = o.rt; e.st = 'die'; e.t = 9; } B.ents.push(e); }); fx = []; }
function startStage(gi, keep){ S.stage = gi; if (!keep) S.wave = 0; newField('stage'); startWave(); }
function waveData(){ const st = cur(), w = st.waves[S.wave], lp = st.endless ? S.loop : 0; return {lv:w.lv + 1200*lp, cnt:Math.round(w.cnt*mobF(st.r)), C:w.C + 1100*lp, mobs:w.mobs}; }
// 나오는 자리: 원작 (625±150, 1,400±250), 타워 (625, 300) → 타워 위쪽 1,100±250
function setPortals(){ const P = []; for (let i = 0; i < 3; i++) P.push({x:W/2 + (i - 1)*PX(150), y:Math.max(70, TW.y - PX(1100) + rnd(-PX(120), PX(60))), a:0}); B.portals = P; }
function startWave(){ const st = cur(), d = waveData(), last = S.wave === st.waves.length - 1;
  Object.assign(B, {d, f:mobF(st.r), cnt:d.cnt, spawned:0, killed:0, spT:1, phase:'fight', bossDue:last && st.boss && !st.endless ? 1 : 0}); setPortals();
  autoPre(B.bossDue ? 'boss' : 'hunt');
  for (let i = 0; i < Math.round(5*(B.f || 1)); i++) spawnOne();                                                       // 전투 시작: 5마리 바로
  if (B.mode === 'stage' && !B.ship && oneIn(51)) B.ship = {x:-60, y:rnd(110, 220), vx:18, t:0, n:ri(8, 15)};   // 수송선 1/51
  band('Wave ' + (S.wave + 1) + ' Start', stageName(st) + (st.endless ? ' · ' + (S.loop + 1) + '바퀴' : '') + (B.bossDue ? ' · 보스 웨이브' : ''), 1.6); }
// 적 생성 (11.6절): 1초마다 살아 있는 적 5 미만 → 10마리, 20 미만 → 1~4마리. 남은 생성 수가 10 이하가 되면 그 차례는 보스 1마리만
function spawnOne(){ if (!B.d || B.spawned >= B.cnt) return 0; const p = pick(B.portals);
  if (B.bossDue && B.cnt - B.spawned <= 10){ B.bossDue = 0; B.spawned++; const st = cur(), [k, lv] = st.boss; const bm = mkMob(k, lv, p.x, p.y, {boss:1, native:1}); bm.mhp = bm.hp = Math.round(bm.hp*(B.f || 1)); B.ents.push(bm); band('보스 등장', MOB(k).n + ' Lv.' + fmtc(lv), 1.4); snd('roar'); return 2; }
  B.ents.push(mkMob(pick(B.d.mobs), B.d.lv, p.x + rnd(-PX(150), PX(150))/3, p.y + rnd(-10, 10), {native:1})); B.spawned++; p.a = 1; return 1; }
function spawnTick(){ const f = B.f || 1, a = alive(1).length, n = a < 5*f ? Math.round(10*f) : a < 20*f ? ri(1, 4) : 0; for (let i = 0; i < n; i++) if (spawnOne() !== 1) break; }
const alive = side => B.ents.filter(e => e.side === side && !e.dead && e.kind !== 'ore');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function nearest(e, L){ let b = null, bd = 1e18; for (const x of L){ const d = (x.x - e.x)**2 + (x.y - e.y)**2; if (d < bd){ bd = d; b = x; } } return b; }
function num(x, y, s, c, big){ if (fx.length > 260 && !big) return; fx.push({k:'num', x, y, s, c, t:0, big}); }
// 적 고르기 (매크로 대상 모드). 도발 중인 적이 먼저, 은신한 쪽은 빠진다
const TMODE = ['가까운 적', '먼 적', '체력 높은 적', '체력 낮은 적', '최대 체력 높은 적', '최대 체력 낮은 적', '무작위'];
const isTaunt = x => has(x, 'taunt') || (x.S.pas && x.S.pas.has('p_taunt'));
function foesOf(e){ return B.ents.filter(x => !x.dead && x.side !== e.side && !has(x, 'stealth') && (B.mode === 'mine' ? true : x.kind !== 'ore')); }
function alliesOf(e){ return B.ents.filter(x => !x.dead && x.side === e.side && x.kind !== 'ore'); }
function pickT(e, mode){ let L = foesOf(e); if (!L.length) return null; const tt = L.filter(isTaunt); if (tt.length) return nearest(e, tt);
  const by = f => L.reduce((a, b) => f(a) <= f(b) ? a : b);
  switch (mode || 0){ case 1: return by(x => -dist(e, x)); case 2: return by(x => -x.hp); case 3: return by(x => x.hp); case 4: return by(x => -x.mhp); case 5: return by(x => x.mhp); case 6: return pick(L); default: return nearest(e, L); } }
// ── 피해 계산 (6장). 순서: 맞는 쪽 패시브 → 굴림 0.7~1.3 → 배수 → 치명 → 저체력 피격 → 방어값·비율 보정 → 막기 → 회피 → 감소율 → 고정 차감 → 방어 상승 절반
function calcDmg(src, tgt, base, o){ o = o || {}; const t = o.type !== undefined && o.type >= 0 ? o.type : src.S.t, tp = tgt.S.pas;
  if (has(tgt, 'freeze')) return 0;                                                        // 빙결 중에는 피격도 안 됨
  if (o.ign) return Math.max(1, Math.round(o.noRoll ? base : base*rnd(.7, 1.3)));          // 방어 무시(전술·지속 피해)
  if ((t === 1 && tp.has('p_nomagic')) || (t === 2 && tp.has('p_noarrow')) || (t === 3 && tp.has('p_nocannon')) || (o.quake && tp.has('p_noquake'))) return 1;
  if (tp.has('p_lowdodge')){ const r = tgt.hp/tgt.mhp; if (Math.random() < (r <= .05 ? .25 : r <= .3 ? .1 : r <= .5 ? .05 : 0)) return 0; }
  const d0 = o.noRoll ? base : Math.max(1, base*rnd(.7, 1.3)); o.roll = d0;
  let mul = 1; if (has(src, 'atkUp')) mul = 2; if (has(src, 'atkDn')) mul = .5; if (has(src, 'berserk')) mul += 2; if (has(src, 'mech')) mul += .5; if (has(src, 'stealth')) mul += .2; mul += o.bonus || 0; if (src.bul) mul += .4*src.bul;
  if (Math.random() < (src.S.cr || 0)/3000){ mul += 1.5; o.crit = 1; }
  let d = d0*mul; if (tp.has('p_lowtaken')){ const r = tgt.hp/tgt.mhp; d *= r <= .05 ? 2 : r <= .3 ? 1.5 : r <= .5 ? 1.1 : 1; }
  let dm = has(tgt, 'mech') ? 3 : 1; if (has(tgt, 'defUp')) dm += 1.5; if (has(tgt, 'defDn')) dm -= .5;
  const dd = Math.max(0, (tgt.S.df[t] || 0)*dm); let D = dd; const ra = Math.min(20, src.S.ratio || 1), rb = Math.min(20, tgt.S.ratio || 1); if (rb > ra) D += (rb - ra)*9 + 30;
  if (D > 300 && Math.random() < Math.min(600, D - 300)/3000) return 0;                                  // 막기
  const sp = effSpd(tgt); if (sp >= 16 && Math.random() < Math.min(300, sp - 15)/1000) return 1;          // 회피
  let red = Math.min(.95, .5*Math.log(Math.max(1, D))/10.82 + .01*dd + (isTaunt(tgt) ? .1 : 0)); if (o.skill && src.S.pas.has('p_pierce')) red = 0;
  d = d*(1 - red) - Math.max(0, D - 900); if (d < 1) return 0; if (has(tgt, 'defUp')) d = Math.max(1, d/2); return Math.round(d); }
function hit(src, tgt, base, o){ if (!tgt || tgt.dead) return 0; o = Object.assign({}, o); let d = calcDmg(src, tgt, base, o); if (tgt.kind === 'ore'){ mineHit(src, tgt, d); return d; }
  if (d > 0 && tgt.shd > 0){ const a = Math.min(tgt.shd, d); tgt.shd -= a; d -= a; if (!d){ num(tgt.x, tgt.y - 40, '흡수', '#9ad0ff'); return 0; } }
  tgt.hp -= d; tgt.hitT = .1; if (!o.dot && src.u && src.kind === 'unit'){ src.u.an.dmg += d; src.dps.push([B.t, d]); dq('dmg', d); } if (tgt.u && tgt.kind === 'unit'){ tgt.u.an.taken += d; dq('taken', d); }
  if (!o.dot) num(tgt.x + rnd(-6, 6), tgt.y - (tgt.m && tgt.m.giant ? 90 : 36), d ? fmt(d) : 'MISS', tgt.side === 0 ? '#ff6a5a' : o.crit ? '#ffd24a' : '#fff', o.crit); if (o.crit) snd('crit');
  if (tgt.m && tgt.m.giant && !tgt.elite && B.mode !== 'stage') giantDrop(tgt);
  if (d && !o.dot && src.S && src.S.pas.has('p_leech') && !src.dead) heal(src, src, Math.min(20000, d*.001), 1);
  // 반격(버프·P01 같은 처리, 겹치지 않음): 45 거리 안 일반 공격의 굴림값 50%를 방어 적용 피해로
  if (o.basic && !o.reflect && (has(tgt, 'counter') || tgt.S.pas.has('p_counter')) && !src.dead && dist(src, tgt) <= PX(45) + 16) hit(tgt, src, (o.roll || base)*.5, {reflect:1, noRoll:1, type:tgt.S.t});
  if (tgt.hp <= 0){ if (has(tgt, 'reserve')){ tgt.hp = tgt.mhp; delete tgt.bf.reserve; num(tgt.x, tgt.y - 50, '부활!', '#7fd0ff'); } else die(tgt, src); }
  else if (tgt.kind === 'unit' && tgt.st !== 'atk' && tgt.st !== 'sk'){ tgt.st = 'hit'; tgt.t = 0; }
  if (has(tgt, 'escape') && tgt.hp < tgt.mhp*.3 && tgt.hp > 0){ tgt.x = TW.x + rnd(-40, 40); tgt.y = TW.y - 50; delete tgt.bf.escape; fx.push({k:'ring', x:tgt.x, y:tgt.y, t:0, c:'#7fd0ff', r:30}); }
  return d; }
// 거대 보스 체력 구간 상자: 처음 맞을 때, 80·60·40% 밑 (던전에서만)
function giantDrop(m){ m.gd = m.gd || 0; const r = m.hp/m.mhp; while (m.gd < 4 && (m.gd === 0 || r < [1, .8, .6, .4][m.gd])){ m.gd++; dropChest(m.x + rnd(-40, 40), m.y + rnd(-10, 20), (S.regV[cur().r] || 0) + 1000, 1); } }
// 회복: 역병이면 못 받음, P25 2배, 회복을 받으면 빙결이 풀림
function heal(src, e, v, passive){ if (!e || e.dead || has(e, 'plague')) return; if (e.S.pas.has('p_heal2')) v *= 2; if (!passive) delete e.bf.freeze; v = Math.round(Math.min(v, e.mhp - e.hp)); if (v <= 0) return; e.hp += v; if (src && src.u && src.kind === 'unit'){ src.u.an.heal += v; dq('heal', v); } num(e.x, e.y - 40, '+' + fmt(v), '#7fe07a'); }
function die(e, src){ e.hp = 0; e.dead = true; e.st = 'die'; e.t = 0;
  if (e.kind === 'unit'){ if (e.charmed){ e.side = 0; e.charmed = 0; delete e.bf.charm; } e.sealed = 0; e.rt = RESPAWN; snd('die'); return; }
  if (e.kind === 'mob') return killMob(e, src); e.gone = true; }
const killerOf = src => src && src.kind === 'unit' ? src : src && src.owner && src.owner.kind === 'unit' ? src.owner : null;
function killMob(m, src){ const wasFoe = m.side === 1 || m.charmed; if (m.charmed){ m.side = 1; m.charmed = 0; } if (m.side === 0 && !wasFoe){ m.gone = true; return; }   // 아군 해골 등
  if (m.native) B.killed++; S.kills++; S.nc.q1++; dq('kill', 1); if (m.m.und) dq('undead', 1); snd('die');
  B.corpses.push({x:m.x, y:m.y, t:0, k:m.k, lv:m.lv}); if (B.corpses.length > 60) B.corpses.shift();
  const C = B.d ? B.d.C : 0, killer = killerOf(src), gm = killer && killer.S.pas.has('p_gold') ? 1.5 : 1;
  const g = Math.round(m.S.ratio*C*rnd(.6, 1.5)*gm*tk()); if (g > 0) dropCoin(m.x, m.y, g);
  // 마나 결정: 비율 × 0.45~1.25 (첫 굴림이 1 미만이면 1, 아니면 새로 굴림)의 3배(버림)
  const e1 = m.S.ratio*rnd(.45, 1.25), et = e1 < 1 ? 1 : m.S.ratio*rnd(.45, 1.25);
  if (B.vapors.length < 30 && Math.floor(3*et) > 0) B.vapors.push({x:m.x, y:m.y, v:Math.floor(3*et), t:0});
  if (killer){ killer.u.an.k++; killer.u.an.K++; if (killer.S.pas.has('p_killheal')) heal(killer, killer, Math.min(20000, m.mhp*.001), 1); }
  // 경험치: (기준 + 비율×레벨÷8) ÷ 10 ÷ 필드에 살아 있는 아군 수 → 출전 중 살아 있는 유닛 각자 (소환물 제외)
  const A = B.ents.filter(x => x.kind === 'unit' && !x.dead && x.side === 0), base = m.m.exp + m.S.ratio*m.lv/8, share = Math.max(1, base/10/Math.max(1, A.length)); A.forEach(x => gainExp(x.u, share));
  if (m.S.pas.has('p_explode')) for (const x of B.ents) if (!x.dead && x.side !== 1 && x.kind !== 'ore' && dist(x, m) < PX(90)) hit(m, x, m.S.at, {basic:1});
  const V = (S.regV[cur().r] || 0);
  if (isBoss(m)){ const n = m.elite ? 5 : m.m.giant ? 8 : 1; for (let i = 0; i < n; i++){ const gg = Math.round(120*C*rnd(.7, 1.5)*tk()), oo = Math.max(4, Math.round(12*C*rnd(.7, 1.5)))*tk(); dropCoin(m.x + rnd(-30, 30), m.y + rnd(-10, 20), gg, 1); S.orb += oo; dq('orbget', oo); num(m.x + rnd(-30, 30), m.y - 60 - i*10, '마석 +' + fmt(oo), '#ff9a4a', 1); }
    let cr = ri(50, 100); for (let i = 0; i < (m.elite ? 3 : n); i++) if (chance(.5)) cr += ri(50, 100); cr *= tk(); S.crystal += cr; num(m.x, m.y - 80, '보석 +' + cr, '#7fd0ff', 1);
    for (let i = 0; i < (m.elite ? 3 : n); i++) dropChest(m.x + rnd(-30, 30), m.y + rnd(-10, 10), V + 1000, 1); snd('win'); }
  else if (Math.floor(Math.random()*1001) < (killer && killer.S.pas.has('p_chest') ? 20 : 10)) dropChest(m.x, m.y, V, 0);   // 1001분의 10 (P32면 20)
  if (B.mode === 'raid' && m.elite) dungeonWin(); }
// ── 바닥 전리품 (우리 방식): 골드는 동전 더미로 떨어지고, 누르거나 문질러서 줍거나 짐꾼이 줍는다
const COIN_MAX = 60, PICK_R = 30;
function dropCoin(x, y, v, big){ pickCoin({x, y, v, big}); }   // 처치하는 순간 골드가 들어오고, 동전이 튀어 올랐다가 위쪽 골드 칸으로 날아감
let GT = {x:376, y:-48}, gpT = 0;
function goldTarget(){ try { const ic = $('cGold').previousElementSibling.getBoundingClientRect(), r = cv.getBoundingClientRect(); if (r.width) GT = {x:(ic.left + ic.width/2 - r.left)/r.width*W, y:(ic.top + ic.height/2 - r.top)/r.height*FH}; } catch(e){} }
function gpulse(){ const now = performance.now(); if (now - gpT < 80) return; gpT = now; snd('coin'); const el = $('cGold'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
// 골드는 처치 순간 들어오고, 동전이 튀어 바닥에 튕긴 뒤 사라지면서 그 자리에 +골드 숫자
function pickCoin(c){ S.gold += c.v; dq('goldget', c.v); const n = c.big ? 6 : c.v > 500 ? 3 : 2;
  if (fx.length >= 240){ num(c.x, c.y - 16, '+' + fmt(c.v), '#ffd24a'); return; }
  for (let i = 0; i < n; i++) fx.push({k:'coin', x:c.x, y:c.y - 8, vx:rnd(-70, 70), vy:rnd(-260, -180), gy:c.y + rnd(2, 12), t:0, T:.62 + rnd(0, .08), ph:rnd(0, 6), v:i === 0 ? c.v : 0}); }
function pickChest(c){ const r = openChest(c); num(c.x, c.y - 24, r || '아이템 획득', '#ffd86a', 1); snd('coin'); }
function collectAt(x, y){ let n = 0; B.coins = B.coins.filter(c => { if (Math.hypot(c.x - x, c.y - y) < PICK_R){ pickCoin(c); n++; return false; } return true; });
  B.chests = B.chests.filter(c => { if (Math.hypot(c.x - x, c.y - y - 10) < PICK_R){ pickChest(c); n++; return false; } return true; }); return n; }
// 짐꾼: 가장 가까운 동전·상자로 걸어가서 줍는다. 속도 = 50 × (1 + 0.15 × (레벨 − 1)) px/초 (우리가 정함)
function dropChest(x, y, V, boss){ if (B.chests.length >= FIELD_CHEST_MAX || B.chests.length + S.inv.length >= BAG_MAX) return; B.chests.push({x, y, t:0, V, boss}); }
// 떨어지는 아이템 (12.3절): 스테이지의 무기 3계열 + 투구 + 갑옷 + 장신구(일반 1/11, 보스 1/2로만 인정), 번호는 1~min(클리어 스테이지 수, 개수)
function makeItem(V, boss, any){ const st = STAGES[S.stage], L = (any ? Object.keys(WF) : st.fam).map(f => 'w:' + f).concat(['ha', 'hb', 'ac']); let ty;
  for (let k = 0; k < 200; k++){ ty = pick(L); if (ty !== 'ac' || oneIn(boss ? 2 : 11)) break; }
  const list = FAM[ty], lim = Math.min(list.length, any ? 300 : Math.max(1, S.top + (boss ? 1000 : 0))), b = list[Math.floor(Math.random()*lim)];
  const g = b.ty === 'ac' ? 1 : rollGrade(V), r = rollBase(b); return {id:S.iid++, b:b.id, g, r, s:gradeItem(b, r, g), nw:true}; }
function addItem(it){ if (S.inv.length >= BAG_MAX) return false; S.inv.push(it); dq('itemget', 1); if (baseOf(it).ty === 'ac') dq('accget', 1); return true; }
// 필드 상자 (12.1절): 51~100 골드, 21~50 마석, 3~20 아이템, 0~2 토벌·채광 후원(반반, 20장까지, 꽉 차면 아이템)
function openChest(c){ const C = B.d ? B.d.C : 0; S.nc.q3++; const r = ri(0, 100);
  if (r >= 51){ const v = Math.max(24, Math.round(120*C*rnd(.7, 1.5)))*tk(); S.gold += v; dq('goldget', v); return '골드 +' + fmt(v); }
  if (r >= 21){ const v = Math.max(4, Math.round(12*C*rnd(.7, 1.5)))*tk(); S.orb += v; dq('orbget', v); return '마석 +' + fmtc(v); }
  const it = makeItem(c.V, c.boss); if (addItem(it)) return null; const o = sellPrice(baseOf(it), it.s); S.orb += o; return '마석 +' + fmtc(o); }
// ── 스킬 (7장)
const isGlobal = id => !!SK[id].gl;
const skOrder = u => { u.ord = (u.ord || []).filter(k => u.sk[k]); for (const k in u.sk) if (!u.ord.includes(k)) u.ord.push(k); return u.ord; };
const CONDV = {1:[25, 50, 75], 2:[30, 50, 70], 3:[30, 50, 70], 6:[50, 100, 200, 300], 7:[5, 10, 20, 30], 9:[30, 50, 70]};
const condV = m => { const L = CONDV[m.c || 0]; return L ? L[(m.v === undefined ? 1 : m.v) % L.length] : 0; };
function condOK(e, id){ const m = e.u.mac[id] || {}, c = m.c || 0, v = condV(m), A = B.ents.filter(x => x.side === 0 && !x.dead && x.kind === 'unit');
  switch (c){ case 1: return e.tg && e.tg.hp <= e.tg.mhp*v/100; case 2: { const h = A.reduce((a, x) => a + x.hp, 0), mh = A.reduce((a, x) => a + x.mhp, 0); return mh && h <= mh*v/100; } case 3: return e.hp <= e.mhp*v/100; case 4: return B.ents.some(x => x.kind === 'unit' && x.dead); case 5: return A.some(x => DEBUFF.some(k => has(x, k))); case 6: return (e.mp || 0) >= v; case 7: return B.t - ((e.lc || {})[id] || -99) >= v; case 8: { const s = SK[id].s; return !s || !has(e, s); } case 9: return A.some(x => x.hp <= x.mhp*v/100); default: return true; } }
const DEF_COND = k => ({healweak:9, healall:2, purify:2, sacrifice:2, healself:3, escape:3, revive:4, cleanse:5, buff:8, self:8, shield:2, bullet:8, reserve:2})[k] || 0;
const NOVA_R = PX(160), ZONE_R = PX(120), FIRE_R = PX(45);
const fireZone = (x, y, tt, side, src) => { const t = ri(tt[0], tt[1]), z = B.zones.find(z => z.z === 'fire' && Math.hypot(z.x - x, z.y - y) < 4); if (z){ z.t = t; return; } B.zones.push({x, y, r:FIRE_R, t, z:'fire', side, src}); };
function castSkill(e, id){ const k = SK[id] || MSK[id], mode = e.u && e.kind === 'unit' ? (e.u.mac[id] || {}).t || 0 : 0, tg = e.kind === 'unit' ? pickT(e, mode) : (e.tg && !e.tg.dead ? e.tg : pickT(e, 0)), at = e.S.at*(e.S.tr && SK[id] ? 1 + (e.S.tr['b' + tabOf(id)] || 0)/100 : 1), tt = k.t >= 0 ? k.t : e.S.t;
  const A = () => alliesOf(e), near = (c, r) => foesOf(e).filter(x => Math.hypot(x.x - c.x, x.y - c.y) < r).sort((p, q) => dist(c, p) - dist(c, q));
  const melee = e.S.role === 'm' && !k.rg, sk = {type:tt, skill:1};
  const needT = ['single', 'nova', 'line', 'fan', 'charge', 'spin', 'leap', 'shell', 'carpet', 'vamp', 'doom', 'shuriken', 'status', 'aoestatus', 'death', 'charm', 'mdebuff', 'mcharm', 'mseal'].includes(k.k);
  if (needT && (!tg || dist(e, tg) > Math.max(e.S.rg + 24, (k.rg || 0)*RU, 90) + 20)) return false;
  if (k.k === 'zone' && !k.ally && !tg) return false;
  const fail = () => false;
  switch (k.k){
    case 'single': { if (k.back){ e.x = tg.x + (tg.x > e.x ? 14 : -14); e.y = tg.y - 2; }
      const go = () => { hit(e, tg, melee || k.back ? at : at*k.m, Object.assign({bonus:melee || k.back ? k.m - 1 : 0}, sk)); if (k.fire) fireZone(tg.x, tg.y, k.fire, e.side, e); if (k.kb && !tg.dead && !isBoss(tg)){ const a = Math.atan2(tg.y - e.y, tg.x - e.x); tg.x += Math.cos(a)*30; tg.y += Math.sin(a)*22; } };
      if (melee || k.back){ go(); sprFx('fx_slash', tg.x, tg.y - 18, 6, 128, 150, .22, .55, Math.floor(Math.random()*3)); } else shoot(e, tg, tt === 2 ? 'arrow' : 'big', go); break; }
    case 'nova': { const go = () => { near(tg, NOVA_R).slice(0, k.cnt || 10).forEach(x => { hit(e, x, at*k.m, sk); if (k.freeze) addBuff(x, 'freeze', k.freeze); }); ring(tg.x, tg.y, NOVA_R, k.freeze ? '#9ad8ff' : '#c890ff'); sprFx(k.freeze ? 'fx_boom' : 'fx_zap', tg.x, tg.y - 14, 12, k.freeze ? 128 : 64, 128, .45, .9, 0); snd('boom'); }; melee ? go() : shoot(e, tg, 'magic', go); break; }
    case 'line': { const a = Math.atan2(tg.y - e.y, tg.x - e.x), L = 300; for (const x of foesOf(e)){ const dx = x.x - e.x, dy = x.y - e.y, along = dx*Math.cos(a) + dy*Math.sin(a), off = Math.abs(-dx*Math.sin(a) + dy*Math.cos(a)); if (along > 0 && along < L && off < 22){ hit(e, x, at*k.m, sk); if (k.stun) addBuff(x, 'stun', k.stun); } }
      if (k.fire) for (let s = 40; s < L; s += 40) fireZone(e.x + Math.cos(a)*s, e.y + Math.sin(a)*s, k.fire, e.side, e); fx.push({k:'beam', x:e.x, y:e.y - 18, a, L, t:0, c:k.fire ? '#ff8a3a' : k.stun ? '#bfe8ff' : '#fff3a0'}); snd('cast'); break; }
    case 'fan': { const L = foesOf(e).filter(x => dist(e, x) < e.S.rg*1.6 + 40).sort((p, q) => dist(e, p) - dist(e, q)); if (!L.length) return fail(); for (let i = 0; i < k.cnt; i++){ const x = L[i % L.length]; shoot(e, x, 'arrow', () => hit(e, x, at*k.m, sk)); } break; }
    case 'charge': { const a = Math.atan2(tg.y - e.y, tg.x - e.x), L = Math.min(k.rg*RU, dist(e, tg) + 30); for (const x of foesOf(e)){ const dx = x.x - e.x, dy = x.y - e.y, along = dx*Math.cos(a) + dy*Math.sin(a), off = Math.abs(-dx*Math.sin(a) + dy*Math.cos(a)); if (along > 0 && along < L && off < 20) hit(e, x, at, Object.assign({bonus:k.m - 1}, sk)); } e.x += Math.cos(a)*L*.9; e.y += Math.sin(a)*L*.9; fx.push({k:'beam', x:e.x, y:e.y - 18, a:a + Math.PI, L:L*.9, t:0, c:'#ffe0a0'}); snd('slash'); break; }
    case 'spin': { const n = ri(k.hits[0], k.hits[1]); for (let i = 0; i < n; i++) B.proj.push({x:e.x, y:e.y, sx:e.x, sy:e.y, tg:e, t:0, d:.12*(i + 1), kind:'none', fn:() => { if (e.dead) return; for (const x of near(e, 50)) hit(e, x, at, Object.assign({bonus:k.m - 1}, sk)); sprFx('fx_slash', e.x, e.y - 18, 6, 128, 150, .14, .6, i % 3); }}); snd('slash'); break; }
    case 'leap': { e.x = tg.x + rnd(-8, 8); e.y = tg.y + 6; const R = k.r*RU*1.5; for (const x of near(tg, R)) hit(e, x, at, Object.assign({bonus:k.m - 1}, sk)); ring(tg.x, tg.y, R, '#ffcf7a'); sprFx('fx_boom', tg.x, tg.y - 10, 12, 128, 128, .4, .8, 0); snd('smash'); break; }
    case 'shell': { shoot(e, tg, 'big', () => { const R = PX(120); for (const x of near(tg, R)){ hit(e, x, at*k.m, sk); if (k.poison) addBuff(x, 'poison', k.poison); } if (k.fire) fireZone(tg.x, tg.y, k.fire, e.side, e); if (k.poison) B.zones.push({x:tg.x, y:tg.y, r:R, t:3, z:'poisonc', side:e.side, src:e}); sprFx('fx_boom', tg.x, tg.y - 12, 12, 128, 128, .45, .9, 0); snd('boom'); }); break; }
    case 'carpet': { const n = ri(k.hits[0], k.hits[1]); for (let v = 0; v < n; v++) B.proj.push({x:e.x, y:e.y, sx:e.x, sy:e.y, tg:e, t:0, d:.35*(v + 1), kind:'none', fn:() => { near(e, 400).slice(0, k.cnt).forEach(x => { hit(e, x, at*k.m, sk); sprFx('fx_boom', x.x, x.y - 10, 12, 128, 128, .35, .45, 0); }); snd('boom'); }}); break; }
    case 'corpse': { const L = B.corpses.filter(c => dist(c, e) < 260).slice(0, 10); if (!L.length) return fail(); L.forEach((c, i) => B.proj.push({x:c.x, y:c.y, sx:c.x, sy:c.y, tg:e, t:0, d:.08*(i + 1), kind:'none', fn:() => { for (const x of near(c, PX(120))) hit(e, x, at, sk); sprFx('fx_boom', c.x, c.y - 10, 12, 128, 128, .35, .5, 0); }})); B.corpses = B.corpses.filter(c => !L.includes(c)); snd('boom'); break; }
    case 'vamp': { let s = 0; near(e, 70).slice(0, k.cnt).forEach(x => s += hit(e, x, at*k.m, sk)); if (!s) return fail(); heal(e, e, s/2); sprFx('fx_slash', e.x, e.y - 18, 6, 128, 150, .22, .7, 1); break; }
    case 'doom': { near(tg, NOVA_R).slice(0, k.cnt).forEach(x => { hit(e, x, at, sk); if (!isBoss(x)) addBuff(x, 'doom', 10); }); fx.push({k:'ring', x:tg.x, y:tg.y, t:0, c:'#a040ff', r:NOVA_R}); break; }
    case 'shuriken': { const n = ri(k.cnt[0], k.cnt[1]); for (let s = 0; s < 8; s++) B.proj.push({x:e.x, y:e.y, sx:e.x, sy:e.y, tg:e, t:0, d:.5*(s + 1), kind:'none', fn:() => { if (e.dead) return; for (const x of near(e, 60).slice(0, n)) hit(e, x, at*k.m, sk); }}); fx.push({k:'orbit', e, n, t:0}); break; }
    case 'zone': { const c = k.ally ? e : tg; B.zones.push({x:c.x, y:c.y, r:ZONE_R, t:10, z:k.z, side:e.side, src:e}); break; }
    case 'status': { const go = () => { if (k.hitm) hit(e, tg, at*k.hitm, sk); addBuff(tg, k.s, k.time); }; melee || k.t === -2 ? go() : shoot(e, tg, tt === 2 ? 'arrow' : 'magic', go); break; }
    case 'aoestatus': for (const x of near(e, PX(240))) addBuff(x, k.s, k.time); ring(e.x, e.y, PX(240), '#c060ff'); break;
    case 'purge': { const L = foesOf(e).filter(x => (x.m && x.m.und || has(x, 'undead')) && !(x.m && x.m.giant)).sort((p, q) => dist(e, p) - dist(e, q)).slice(0, k.cnt); if (!L.length) return fail(); L.forEach(x => { hit(e, x, x.hp + x.mhp, {ign:1, noRoll:1, skill:1}); ring(x.x, x.y, 20, '#fff3a0'); }); break; }
    case 'death': { [tg].forEach(x => { const ok = !isBoss(x) && !x.S.pas.has('p_im_death') && (e.S.pas.has('p_suredeath') || oneIn(3)); hit(e, x, ok ? x.mhp*1.5 : 1, {ign:1, noRoll:1, skill:1}); num(x.x, x.y - 56, ok ? '즉사!' : '실패', ok ? '#ff4a4a' : '#aaa'); }); break; }
    case 'charm': { near(tg, NOVA_R).filter(x => !isBoss(x) && !x.charmed && x.kind === 'mob').slice(0, k.cnt).forEach(x => { if ((e.S.pas.has('p_surecharm') || oneIn(3)) && addBuff(x, 'charm', 20)){ x.side = e.side; x.charmed = 1; x.tg = null; num(x.x, x.y - 56, '매혹!', '#ff8ad8'); } }); break; }
    case 'pull': { const x = pickT(e, 1); if (!x || isBoss(x) || dist(e, x) > k.rg*RU) return fail(); x.x = e.x + (x.x > e.x ? 24 : -24); x.y = e.y; addBuff(x, 'root', 5); fx.push({k:'beam', x:e.x, y:e.y - 18, a:Math.atan2(x.y - e.y, x.x - e.x), L:24, t:0, c:'#c8c8c8'}); break; }
    case 'taunt': addBuff(e, 'taunt', k.time); ring(e.x, e.y, PX(300), '#ff8a6a'); for (const x of near(e, PX(300))) x.tg = e; break;
    case 'healweak': { const L = A().filter(x => x.hp < x.mhp).sort((p, q) => p.hp/p.mhp - q.hp/q.mhp)[0]; if (!L) return fail(); heal(e, L, at*rnd(.8, 1.4)); ring(L.x, L.y, 22, '#9fe08a'); break; }
    case 'healself': if (e.hp >= e.mhp) return fail(); heal(e, e, at*rnd(.8, 1.4)); break;
    case 'sacrifice': { const c = Math.round(e.hp*.1); e.hp -= c; for (const x of A()) if (dist(x, e) < PX(300)) heal(e, x, x.mhp*.1); ring(e.x, e.y, PX(300), '#9fe08a'); break; }
    case 'reserve': { const x = A().filter(x => x.kind === 'unit').sort((p, q) => p.hp/p.mhp - q.hp/q.mhp)[0]; if (!x) return fail(); heal(e, x, x.mhp*.05); addBuff(x, 'reserve', 10); break; }
    case 'cleanse': { const L = A().filter(x => DEBUFF.some(d => has(x, d))).slice(0, k.cnt || 5); if (!L.length) return fail(); L.forEach(x => { clearDebuff(x); ring(x.x, x.y, 22, '#fff'); }); break; }
    case 'revive': { const x = B.ents.find(x => x.kind === 'unit' && x.dead && x.side === e.side); if (!x) return fail(); reviveEnt(x, e.x + rnd(-20, 20), e.y + rnd(-10, 10)); break; }
    case 'healall': for (const x of A()){ heal(e, x, x.mhp*.2); addBuff(x, 'regen', 30); } ring(e.x, e.y, 200, '#9fe08a'); break;
    case 'purify': for (const x of A()){ heal(e, x, x.mhp*.5); clearDebuff(x); addBuff(x, 'expUp', 5); } ring(e.x, e.y, 220, '#fff'); break;
    case 'buff': for (const x of A()) if (dist(x, e) < PX(300)){ addBuff(x, k.s, k.time); ring(x.x, x.y, 18, k.s === 'atkUp' ? '#ff8a6a' : '#9ad0ff'); } break;
    case 'bullet': e.bul = Math.min(5, (e.bul || 0) + 1); e.bf.bullet = 25; num(e.x, e.y - 50, '탄환 ' + e.bul, '#ffd24a'); break;
    case 'self': addBuff(e, k.s, k.time); ring(e.x, e.y, 26, '#ffd86a'); break;
    case 'shield': { const L = k.all ? A() : [A().sort((p, q) => p.hp/p.mhp - q.hp/q.mhp)[0]]; L.forEach(x => { if (!x) return; x.shd = x.mhp*.5; x.shdT = k.time; ring(x.x, x.y, 24, '#9ad0ff'); }); break; }
    case 'escape': addBuff(e, 'escape', 30); break;
    case 'skeleton': { const n = B.ents.filter(x => x.sum === 'skel' && !x.dead && x.side === e.side).length; if (n > 24) return fail(); const c = B.corpses.find(c => c.t < 10); if (!c) return fail(); for (let i = 0; i < 2; i++) B.ents.push(mkMob('m06', e.u ? e.u.lv : e.lv, c.x + rnd(-10, 10), c.y + rnd(-6, 6), {side:e.side, sum:'skel', owner:e})); B.corpses = B.corpses.filter(x => x !== c); break; }
    case 'machine': { if (B.ents.filter(x => x.sum === 'golem' && !x.dead).length > 12) return fail(); B.ents.push(mkMachine(e)); break; }
    case 'clone': if (e.kind === 'mob'){ for (let i = 0; i < 8; i++) B.ents.push(mkMob(e.k, e.lv, e.x + rnd(-40, 40), e.y + rnd(-20, 20), {side:e.side, life:20})); } else for (let i = 0; i < 8; i++) B.ents.push(mkSummon('clone', e, e.x + rnd(-40, 40), e.y + rnd(-20, 20), 20)); break;
    case 'autochest': { const c = B.chests.shift(); if (!c) return fail(); const r = openChest(c); num(c.x, c.y - 20, r || '아이템', '#ffd86a'); break; }
    case 'gather': { const L = B.vapors.filter(v => dist(v, e) < PX(135)); if (!L.length) return fail(); let v = L.reduce((a, x) => a + x.v, 0)*(e.S.pas.has('p_gather2') ? 2 : 1); B.vapors = B.vapors.filter(x => !L.includes(x));
      for (const x of alliesOf(e)) if (x.kind === 'unit' && !x.dead && dist(x, e) < PX(200)) x.mp = Math.min(x.mmp || MANA_MAX, (x.mp || 0) + v); e.u.an.eth += v; num(e.x, e.y - 50, '마나 +' + v, '#b9a0ff'); ring(e.x, e.y, PX(200), '#b9a0ff'); break; }
    // 몬스터 전용
    case 'mdebuff': if (oneIn(k.p)) addBuff(tg, k.s, k.time); break;
    case 'mcharm': if (!isBoss(tg) && !tg.S.pas.has('p_im_charm') && oneIn(3) && addBuff(tg, 'charm', k.time)){ tg.side = e.side; tg.charmed = 1; tg.tg = null; num(tg.x, tg.y - 56, '매혹!', '#ff8ad8'); } break;
    case 'mraise': { const c = B.corpses.find(c => c.t < 10); if (!c) return fail(); B.ents.push(mkMob(MOBID(k.mob).k, e.lv, c.x, c.y, {side:e.side})); B.corpses = B.corpses.filter(x => x !== c); break; }
    case 'mpara': for (const x of foesOf(e)) if (!(x.shd > 0) && !has(x, 'para')) addBuff(x, 'para', k.time); flashT = .2; break;
    case 'mhole': { const F = foesOf(e).filter(x => x.kind !== 'ore'); if (!F.length) return fail(); const far = F.reduce((a, b) => dist(e, b) > dist(e, a) ? b : a), cx = far.x, cy = far.y;
      F.forEach(x => { x.x = cx + rnd(-PX(50), PX(50)); x.y = cy + rnd(-PX(50), PX(50)); }); ring(cx, cy, 60, '#6a2aff');
      B.proj.push({x:cx, y:cy, sx:cx, sy:cy, tg:e, t:0, d:.5, kind:'none', fn:() => F.forEach(x => { if (x.dead) return; let d = Math.max(1, x.hp/1.5); if (has(x, 'defUp')) d /= 2; hit(e, x, d, {ign:1, noRoll:1}); addBuff(x, 'para', 5); })}); break; }
    case 'mseal': tg.S.pas = new Set(); tg.sealed = 1; num(tg.x, tg.y - 56, '봉인', '#aaa'); break;
  }
  e.st = 'sk'; e.t = 0; if (k.k !== 'gather' && k.k !== 'autochest') num(e.x, e.y - 56, k.n, e.side ? '#d08aff' : '#c8a8ff'); snd('cast'); return true; }
// 소환물: 전투 기계(U31)는 만든 유닛의 레벨로 (아군 공통 성장식), 분신은 같은 능력치로 20초
function mkMachine(o){ const b = SUMMON.machine, L = o.u ? o.u.lv : o.lv || 1, hp = Math.round(b.hp + 28.75*L); return {id:eid++, side:o.side, kind:'summon', sum:'golem', owner:o, x:o.x + rnd(-20, 20), y:o.y + 10, hp, mhp:hp, S:{at:b.atk + 1.875*L, df:b.df.map(d => Math.floor(d + .045*L)), cr:0, spd:b.spd, ratio:o.S.ratio, t:b.at, rg:0, role:'m', pas:new Set()}, st:'walk', t:0, aT:.5, tg:null, dead:false, bf:{}, gg:{}, lastAct:-9, hitT:0, flip:false, dps:[]}; }
function mkSummon(kind, owner, x, y, life){ const s = owner.S; return {id:eid++, side:owner.side, kind:'summon', sum:kind, owner, x, y, hp:owner.mhp, mhp:owner.mhp, S:Object.assign({}, s, {pas:new Set(s.pas)}), st:'walk', t:0, aT:.5, tg:null, dead:false, bf:{}, gg:{}, lastAct:-9, hitT:0, flip:false, life, dps:[], cls:owner.u ? owner.u.cls : 1}; }
function reviveEnt(x, px, py){ Object.assign(x, mkUnitEnt(x.u, 0), {x:px, y:py, dps:x.dps, mp:x.mp || 0}); ring(px, py, 26, '#7fd0ff'); }
const ring = (x, y, r, c) => fx.push({k:'ring', x, y, t:0, c, r});
function sprFx(img, x, y, n, cw, ch, d, sc, row){ if (fx.length < 300) fx.push({k:'spr', img, x, y, n, cw, ch, d, sc, row, t:0}); }
function shoot(src, tg, kind, fn){ const d = dist(src, tg); B.proj.push({x:src.x, y:src.y - 22, sx:src.x, sy:src.y - 22, tg, t:0, d:Math.max(.1, d/460), kind, fn}); }
// 전술 스킬 (7.5절): 게이지 초당 100 × (1 + 보유 보너스 0/25/50/75/100%), 피해 기준은 보유 유닛 중 가장 높은 공격, 방어 무시, 경험치는 보유 유닛 각자 전부
function glHolders(id){ return B.ents.filter(e => e.kind === 'unit' && !e.dead && e.side === 0 && e.u.sk[id] && e.u.mac[id] && e.u.mac[id].on); }
const glRate = n => 100*(1 + .25*Math.min(4, Math.max(0, n - 1)));
function glHit(src, x, base, H, o){ const d = hit(src, x, base, Object.assign({ign:1, skill:1}, o || {})); if (x.m){ const b = x.m.exp + x.S.ratio*x.lv/8, v = Math.max(1, b*Math.min(1, d/x.mhp)); H.forEach(h => gainExp(h.u, v)); } return d; }
function glCast(id){ const k = SK[id], H = glHolders(id); if (!H.length || (B.gl[id] || 0) < k.cd) return; dq('gluse', 1); B.gl[id] = 0; const src = H.reduce((a, b) => b.S.at > a.S.at ? b : a);
  band(k.n, '', 1); snd('boom'); flashT = .4; const M = () => B.ents.filter(x => x.side === 1 && !x.dead && (x.kind !== 'ore' || B.mode === 'mine'));
  if (k.rev){ B.ents.filter(x => x.kind === 'unit' && x.dead).forEach(x => reviveEnt(x, x.x, x.y)); return; }
  if (k.ship){ B.glShip = {t:100, k:0, src, H, base:src.S.at*k.m, x:-80, y:rnd(110, 200)}; return; }
  const n = k.hits ? ri(k.hits[0], k.hits[1]) : 1, per = k.per ? k.m/k.per : k.m;
  for (let i = 0; i < n; i++) B.proj.push({x:0, y:0, sx:0, sy:0, tg:src, t:0, d:.25*(i + 1), kind:'none', fn:() => { M().forEach(x => { glHit(src, x, src.S.at*per, H, {quake:k.quake}); if (k.freeze) addBuff(x, 'freeze', k.freeze); if (k.para && oneIn(3)) addBuff(x, 'para', k.para); if (k.root) addBuff(x, 'root', k.root); sprFx(k.fire ? 'fx_boom' : 'fx_zap', x.x, x.y - (k.fire ? 12 : 60), k.fire ? 12 : 10, k.fire ? 128 : 64, 128, .4, k.fire ? .5 : 1, 0); });
      if (k.fire) for (let j = 0; j < 8; j++) fireZone(rnd(40, W - 40), rnd(80, TW.y - 40), k.fire, 0, src); shakeT = .3; }}); }
// 수송선 (15.2절): 누를 때마다 3/101 보석, 78/101 마석, 20/101 골드. 나타날 때 8~15회로 정해짐
function shipTap(){ const C = B.d ? B.d.C : 0, r = Math.floor(Math.random()*101); let s;
  if (r < 3){ const v = Math.max(2, Math.round(C*rnd(.7, 1.5)))*tk(); S.crystal += v; s = '보석 +' + v; }
  else if (r < 81){ const v = Math.max(4, Math.round(12*C*rnd(.7, 1.5)))*tk(); S.orb += v; dq('orbget', v); s = '마석 +' + fmtc(v); }
  else { const v = Math.max(24, Math.round(120*C*rnd(.7, 1.5)))*tk(); S.gold += v; dq('goldget', v); s = '골드 +' + fmt(v); }
  dq('ship', 1); num(B.ship.x, B.ship.y + 30, s, '#ffe9a0', 1); snd('coin'); if (--B.ship.n <= 0) B.ship = null; }
// ── 던전 (우리 방식): 토벌·광산을 각각 8시간마다 1회 충전, 최대 2회 보관. 난이도·보상은 가장 멀리 깬 스테이지 기준
const DUN_MAX = 2, DUN_CD = 8*3600*1000, DUN_OPEN = 5;     // 지역 1(5스테이지)을 깨면 열림
const DNAME = {raid:'토벌', mine:'광산'};
function dunTick(){ const now = Date.now(); S.dun = S.dun || {raid:{n:DUN_MAX, t:now}, mine:{n:DUN_MAX, t:now}};
  for (const k of ['raid', 'mine']){ const d = S.dun[k]; if (d.n >= DUN_MAX){ d.t = now; continue; } const add = Math.floor((now - d.t)/DUN_CD); if (add > 0){ d.n = Math.min(DUN_MAX, d.n + add); d.t += add*DUN_CD; if (d.n >= DUN_MAX) d.t = now; } } }
const dunLeft = k => { const d = S.dun[k]; if (d.n >= DUN_MAX) return 0; return Math.max(0, d.t + DUN_CD - Date.now()); };
const hms = ms => { const s = Math.ceil(ms/1000); return Math.floor(s/3600) + ':' + String(Math.floor(s/60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
// 기준: 가장 멀리 깬 스테이지의 마지막 웨이브(레벨·보상 기준 C)와 그 근처의 스테이지 보스
function dunBase(){ const gi = clamp(S.top - 1, 0, STAGES.length - 2), st = STAGES[gi], w = st.waves[st.waves.length - 1]; let bs = st; for (let i = gi; i >= 0 && !bs.boss; i--) bs = STAGES[i]; if (!bs.boss) bs = STAGES.find(s => s.boss); return {st, w, boss:bs.boss}; }
// 광산 (우리 방식): 60초 동안 광맥에 넣은 피해를 모아 보상으로 바꾼다. 강한 만큼 받는다. 채광 패시브(P27)·기계 탑승은 피해 1.5배로 셈
const MINE_T = 60;
function mineHit(src, o, d){ o.hitT = .1; const k = (src.S && src.S.pas.has('p_mine')) || has(src, 'mech') ? 1.5 : 1; B.mineDmg += d*k; }
function mineReward(D){ return {orb:Math.round(D/MINE_ORB)*tk(), gold:Math.round(D/MINE_GOLD)*tk(), cry:Math.floor(MINE_CRY*Math.log10(1 + D))*tk()}; }
let MINE_ORB = 50, MINE_GOLD = 5, MINE_CRY = 5;   // 비율은 우리가 정함 (지역별 실측 후)
function mineEnd(){ if (B.phase !== 'fight') return; const D = Math.round(B.mineDmg), r = mineReward(D); S.orb += r.orb; S.gold += r.gold; S.crystal += r.cry; dq('orbget', r.orb); dq('goldget', r.gold); save();
  endDungeon('채굴 끝 · 피해 ' + fmt(D)); pop('<h3>광산 결과</h3><p style="text-align:center">60초 동안 넣은 피해 <b>' + fmtc(D) + '</b><br>마석 +' + fmtc(r.orb) + ' · 골드 +' + fmt(r.gold) + ' · 보석 +' + r.cry + '</p><p class="gray" style="text-align:center">마석 = 피해 ÷ ' + MINE_ORB + ', 골드 = 피해 ÷ ' + MINE_GOLD + ', 보석 = ' + MINE_CRY + ' × log10(피해)</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); }
// 토벌 단계 (우리 방식): 웨이브 3,847개를 20개 간격으로 끊어 단계를 만든다 (193단계, 웨이브 곡선을 그대로 따라 완만하게 오름).
// n단계 = (n−1)×20번째 웨이브의 레벨·몬스터·보상 기준 C. 정예 보스 = 그 스테이지(없으면 가까운 앞쪽) 일반 보스 종류, 레벨 = 웨이브 레벨 × 1.5, 체력 ×20.
// 193단계를 넘으면 단계마다 레벨 +240, C +220 (반복 지역 증가량을 20웨이브로 나눈 값)
const RAID_STEP = 20, ALLW = []; STAGES.forEach(st => st.waves.forEach(w => ALLW.push({st, w})));
const RAID_N = Math.ceil(ALLW.length/RAID_STEP);
function raidTier(t){ const a = ALLW[Math.min(ALLW.length - 1, (Math.min(t, RAID_N) - 1)*RAID_STEP)], x = Math.max(0, t - RAID_N), lv = a.w.lv + 240*x;
  const ok = s => s.boss && !MOB(s.boss[0]).giant; let bs = a.st; for (let i = a.st.gi; i >= 0 && !ok(bs); i--) bs = STAGES[i]; if (!ok(bs)) bs = STAGES.find(ok);   // 거대 보스(체력 30만~525만)는 빼고 일반 보스 종류만
  return {st:a.st, lv, C:a.w.C + 220*x, mobs:a.w.mobs, boss:[bs.boss[0], Math.max(2, Math.round(lv*1.5))]}; }
// 단계 보상 (도전 성공과 소탕이 같은 양): 보스 덩이 5번어치 골드·마석, 보석 50~400, 상자 3개(+잡몹 처치 골드 몫)
function raidReward(t){ const d = raidTier(t), C = d.C, ar = d.mobs.reduce((a, k) => a + MOB(k).ratio, 0)/d.mobs.length;
  let cry = ri(50, 100); for (let i = 0; i < 3; i++) if (chance(.5)) cry += ri(50, 100);
  return {gold:Math.round(5*120*C*rnd(.7, 1.5) + 120*ar*C*rnd(.6, 1.5))*tk(), orb:Math.max(4, Math.round(5*12*C*rnd(.7, 1.5)))*tk(), cry:cry*tk(), items:3, V:(S.regV[d.st.r] || 0) + 1000}; }
function enterDungeon(k){ dunTick(); if (S.top < DUN_OPEN) return toast('지역 1을 깨면 열립니다');
  if (S.dun[k].n <= 0) return toast('다음 충전까지 ' + hms(dunLeft(k))); S.dun[k].n--; if (S.dun[k].n === DUN_MAX - 1) S.dun[k].t = Date.now();
  S.wave = 0; shut(); closeP(); autoPre(k === 'raid' ? 'boss' : 'mine');
  if (k === 'raid'){ const t = S.raidTier + 1, d = raidTier(t); newField('raid'); B.raidT = t; B.timer = 600; B.gl = {}; B.d = {lv:d.lv, C:d.C, mobs:d.mobs}; B.f = mobF(d.st.r); B.cnt = Math.round(120*B.f); B.spawned = 0; setPortals();
    const e = mkMob(d.boss[0], d.boss[1], W/2, Math.max(90, TW.y - PX(1000)), {boss:1, elite:1}); e.mhp = e.hp = Math.round(e.hp*20*B.f); B.ents.push(e);
    band('토벌 ' + t + '단계: 정예 ' + e.m.n, '10분 안에 쓰러뜨리세요 · Lv.' + fmtc(d.boss[1]), 2.2); snd('roar'); }
  else { const {w} = dunBase(); newField('mine'); B.timer = MINE_T; B.gl = {}; B.d = {lv:w.lv, C:w.C}; B.mineDmg = 0;
    for (let j = 0; j < 6; j++) B.ents.push({id:eid++, side:1, kind:'ore', x:W/2 + (j % 3 - 1)*130, y:TW.y - 120 - Math.floor(j/3)*110, hp:1e15, mhp:1e15, S:{df:[0, 0, 0, 0], ratio:1, pas:new Set(), spd:0}, bf:{}, dead:false, hitT:0, t:0, k:j % 3 === 1 ? 'ore1' : 'ore0'});
    band('광산', '60초 동안 광맥을 때리세요 · 넣은 피해만큼 보상', 2); }
  save(); }
// 소탕: 입장 횟수 1회로 깬 최고 단계 보상을 바로 받음
window.raidSweep = () => { dunTick(); const t = S.raidTier; if (t < 1) return toast('먼저 1단계를 도전해서 깨세요'); if (S.dun.raid.n <= 0) return toast('다음 충전까지 ' + hms(dunLeft('raid')));
  S.dun.raid.n--; if (S.dun.raid.n === DUN_MAX - 1) S.dun.raid.t = Date.now(); const r = raidReward(t); S.gold += r.gold; S.orb += r.orb; S.crystal += r.cry; dq('goldget', r.gold); dq('orbget', r.orb);
  const got = []; for (let i = 0; i < r.items; i++){ const it = makeItem(r.V, true); if (addItem(it)) got.push(it); else S.orb += sellPrice(baseOf(it), it.s); }
  snd('win'); save(); pop('<h3>토벌 ' + t + '단계 소탕</h3><p style="text-align:center">골드 +' + fmt(r.gold) + ' · 마석 +' + fmtc(r.orb) + ' · 보석 +' + r.cry + '</p><div class="flip">' + got.map(it => cardFace({t:'item', it})).join('').replace(/class="fc"/g, 'class="fc" style="width:104px;height:140px;font-size:11px"') + '</div><p class="gray" style="text-align:center">남은 입장 ' + S.dun.raid.n + '/' + DUN_MAX + '</p><div class="row"><button class="btn" onclick="shut();draw()">닫기</button></div>'); };
function dungeonWin(){ if (B.phase !== 'fight') return; B.gl = {}; if (B.mode === 'raid'){ const first = B.raidT > S.raidTier; S.raidTier = Math.max(S.raidTier, B.raidT); save(); endDungeon('토벌 ' + B.raidT + '단계 돌파!' + (first ? ' 이제 이 단계로 소탕할 수 있습니다' : '')); } else endDungeon('광산을 모두 캤습니다!'); }
function dunFail(why){ if (B.mode === 'raid' && S.raidFree !== day()){ S.raidFree = day(); S.dun.raid.n = Math.min(DUN_MAX, S.dun.raid.n + 1); save(); return endDungeon(why + ' · 오늘 첫 실패라 입장 횟수를 돌려받았습니다'); } endDungeon(why + ' · 실패'); }
function endDungeon(msg){ B.phase = 'dend'; B.pT = 2.5; band(msg, '', 2.5); snd('win'); }
// ── 작전 프리셋 (우리 방식): 모든 유닛의 스킬 매크로(켜기·대상·조건·구간·순서)를 칸에 저장했다가 한 번에 불러옴.
// 자동 전환을 켜면 보스 웨이브·토벌은 '보스', 광산은 '광산', 그 밖은 '사냥' 작전으로 바뀜 (그 칸이 저장돼 있을 때만)
const PRESETS = [['hunt', '사냥'], ['boss', '보스'], ['mine', '광산']], PRE_N = {hunt:'사냥', boss:'보스', mine:'광산'};
function snapMac(){ const o = {}; S.units.forEach(u => o[u.id] = {mac:JSON.parse(JSON.stringify(u.mac)), ord:skOrder(u).slice()}); return o; }
function applyMac(k, quiet){ const p = S.presets[k]; if (!p) return false;
  S.units.forEach(u => { const q = p[u.id]; if (!q) return; for (const id in q.mac) if (u.sk[id]) u.mac[id] = Object.assign({}, q.mac[id]); u.ord = q.ord.filter(id => u.sk[id]);
    while (eqCnt(u) > EQ_MAX || capUsed(u) > capMax(u)){ const on = skOrder(u).filter(id => u.mac[id] && u.mac[id].on); u.mac[on[on.length - 1]].on = false; } });   // 그새 장착 한도를 넘으면 아래쪽부터 끔
  S.curPre = k; if (!quiet) toast('작전: ' + PRE_N[k]); save(); return true; }
function autoPre(k){ if (S.autoPre && S.presets[k] && S.curPre !== k && applyMac(k, true)) num(W/2, 120, '작전 → ' + PRE_N[k], '#9ad0ff', 1); }
window.presetPop = () => pop('<h3>작전</h3><p class="gray" style="text-align:center">지금 모든 유닛의 스킬 설정(켜기·대상·조건·구간·순서)을 칸에 저장했다가 한 번에 불러옵니다.</p>' +
  PRESETS.map(([k, n]) => '<div class="anr"><span><b' + (S.curPre === k ? ' style="color:#9ad0ff"' : '') + '>' + n + (S.curPre === k ? ' (사용 중)' : '') + '</b> <span class="gray">' + (S.presets[k] ? '저장됨' : '비어 있음') + '</span></span><span style="display:flex;gap:4px"><button class="btn" style="height:32px" onclick="preSave(\'' + k + '\')">지금 설정 저장</button><button class="btn blue" style="height:32px" onclick="preUse(\'' + k + '\')"' + (S.presets[k] ? '' : ' disabled') + '>불러오기</button></span></div>').join('') +
  '<div class="anr"><span>자동 전환<br><span class="gray" style="font-size:11px">보스 웨이브·토벌 → 보스, 광산 → 광산, 그 밖 → 사냥</span></span><button class="btn' + (S.autoPre ? ' blue' : '') + '" onclick="S.autoPre=!S.autoPre;save();presetPop()">' + (S.autoPre ? '켜짐' : '꺼짐') + '</button></div><div class="row"><button class="btn" onclick="shut();if(PN)draw()">닫기</button></div>');
window.preSave = k => { S.presets[k] = snapMac(); S.curPre = k; save(); toast(PRE_N[k] + ' 작전 저장'); presetPop(); };
window.preUse = k => { applyMac(k); presetPop(); };
// ───────── 진행 ─────────
let flashT = 0, shakeT = 0;
const ANIM = {idle:[0, 6, 6], walk:[1, 6, 10], atk:[2, 6, 12], sk:[3, 6, 10], hit:[4, 3, 10], die:[5, 3, 6]}, FR = {mage:{walk:8}};
// 걷기: 프레임 순서(s)·시작 시점(c, 한 바퀴 0~1)·몸 들썩임(b, px)·한 바퀴 이동 거리(L, px). 다리 움직임을 실제 이동 거리에 맞춰 미끄러짐을 없앤다
const WALK = {"u2":{"s":[0,1,2,3,4,5],"c":[0.0,0.138,0.336,0.466,0.642,0.836],"b":[0.0,2.0,0.0,1.5,2.0,1.0],"L":17.5},"u3":{"s":[0,1,2,3,4,5],"c":[0.0,0.141,0.306,0.453,0.638,0.853],"b":[0.0,0.5,0.0,1.0,2.0,0.0],"L":14.0},"u4":{"s":[1,2,3,4,5],"c":[0.0,0.244,0.402,0.598,0.823],"b":[2.0,0.0,1.0,1.5,0.5],"L":15.0},"u5":{"s":[0,1,2,3,4,5],"c":[0.0,0.151,0.303,0.44,0.628,0.839],"b":[0.5,0.5,0.0,1.5,2.0,0.5],"L":17.5},"u6":{"s":[0,1,2,3,4,5],"c":[0.0,0.142,0.343,0.475,0.647,0.835],"b":[0.5,2.0,0.0,1.0,1.5,1.0],"L":17.5},"u7":{"s":[0,1,2,3,4,5],"c":[0.0,0.134,0.341,0.482,0.652,0.851],"b":[0.0,1.5,0.0,1.0,1.5,0.5],"L":14.0},"u9":{"s":[0,1,2,3,4,5],"c":[0.0,0.141,0.345,0.478,0.659,0.847],"b":[0.0,2.0,0.0,1.5,1.5,0.5],"L":17.5},"u10":{"s":[0,1,2,3,4,5],"c":[0.0,0.134,0.34,0.479,0.66,0.837],"b":[0.0,2.0,0.0,1.5,1.0,1.0],"L":16.5},"u11":{"s":[0,1,2,3,4],"c":[0.0,0.186,0.442,0.609,0.819],"b":[0.5,2.0,0.0,1.0,0.5],"L":17.5},"u12":{"s":[0,1,2,3,4,5],"c":[0.0,0.129,0.28,0.477,0.659,0.856],"b":[0.0,0.5,2.0,1.5,2.0,0.5],"L":17.5},"u13":{"s":[0,1,2,3,4,5],"c":[0.0,0.131,0.332,0.475,0.664,0.848],"b":[0.0,2.0,0.5,1.5,1.5,0.5],"L":17.5},"u14":{"s":[0,1,2,3,4,5],"c":[0.0,0.132,0.308,0.439,0.635,0.837],"b":[0.0,1.0,0.0,1.5,2.0,1.0],"L":14.0},"u15":{"s":[0,1,2,3,4,5],"c":[0.0,0.138,0.35,0.525,0.724,0.862],"b":[0.0,1.0,0.5,1.0,0.0,0.0],"L":14.0},"u16":{"s":[0,1,2,3,4,5],"c":[0.0,0.137,0.336,0.465,0.664,0.863],"b":[0.0,1.5,0.0,1.5,1.5,0.0],"L":14.0},"u17":{"s":[1,2,3,4,5],"c":[0.0,0.236,0.418,0.621,0.835],"b":[2.0,0.5,1.0,1.5,0.5],"L":16.5},"u18":{"s":[0,1,2,3,5],"c":[0.0,0.168,0.397,0.547,0.771],"b":[0.5,2.0,0.0,2.0,2.0],"L":17.5},"u19":{"s":[0,1,2,3,4,5],"c":[0.0,0.128,0.324,0.473,0.658,0.843],"b":[0.0,2.0,0.5,1.5,1.5,1.0],"L":17.5},"u20":{"s":[0,1,2,3,4,5],"c":[0.0,0.135,0.342,0.51,0.697,0.862],"b":[0.0,2.0,1.0,1.5,1.0,0.0],"L":17.5},"u21":{"s":[1,2,3,4,5],"c":[0.0,0.227,0.429,0.631,0.837],"b":[2.0,1.5,1.5,1.5,0.5],"L":17.5},"u22":{"s":[1,2,3,4,5],"c":[0.0,0.181,0.347,0.601,0.819],"b":[0.5,0.0,2.0,1.0,0.5],"L":14.0},"u23":{"s":[1,2,3,4,5],"c":[0.0,0.174,0.42,0.637,0.84],"b":[0.0,1.0,0.5,0.5,0.0],"L":14.0},"u24":{"s":[0,1,2,3,4,5],"c":[0.0,0.132,0.334,0.482,0.669,0.856],"b":[0.0,2.0,0.5,1.5,1.5,0.5],"L":17.5},"u25":{"s":[0,1,2,3,4,5],"c":[0.0,0.144,0.273,0.466,0.658,0.856],"b":[0.5,0.0,2.0,2.0,2.0,0.5],"L":15.0},"mage":{"s":[0,1,2,3,4,5,6,7],"c":[0.0,0.099,0.197,0.336,0.487,0.586,0.724,0.875],"b":[0.0,0.0,0.5,0.5,0.0,0.5,0.5,0.5],"L":14.0},"sword":{"s":[0,1,2,3,4,5],"c":[0.0,0.13,0.329,0.465,0.659,0.847],"b":[0.0,2.0,0.0,2.0,1.5,0.5],"L":14.0}};
// 속도: 저체력 속도(P39) +1/+2/+3, 속도 상승 ×1.65. 속도 감소(6번)는 원작에 능력치를 바꾸는 코드가 없음
function effSpd(e){ let s = e.S.spd || 4; if (e.S.pas && e.S.pas.has('p_lowspd')){ const r = e.hp/e.mhp; s += r <= .05 ? 3 : r <= .3 ? 2 : r <= .5 ? 1 : 0; } if (has(e, 'spdUp')) s *= 1.65; return s; }
const dot = v => v < 5 ? rnd(3.5, 6.5) : Math.max(1, v*rnd(.7, 1.3));
function statusTick(e, dt){ if (e.dead || e.kind === 'ore') return; for (const k in e.bf){ e.bf[k] -= dt; if (e.bf[k] <= 0){ delete e.bf[k]; if (k === 'charm' && e.charmed){ e.side = e.kind === 'unit' ? 0 : 1; e.charmed = 0; e.tg = null; } if (k === 'doom') hit(e, e, e.mhp*2, {ign:1, noRoll:1, dot:1}); if (k === 'bullet') e.bul = 0; } }
  e.tick = (e.tick || 0) + dt; if (e.tick >= 1){ e.tick -= 1;
    if (has(e, 'poison')) hit(e, e, dot(e.hp*.05), {ign:1, noRoll:1, dot:1}); if (has(e, 'bleed')) hit(e, e, dot(e.mhp*.01), {ign:1, noRoll:1, dot:1}); if (has(e, 'regen')) heal(e, e, e.mhp*.01*rnd(.7, 1.3), 1);
    if (has(e, 'freeze') && e.S.pas.has('p_icerest')) e.hp = Math.min(e.mhp, e.hp + Math.ceil(e.mhp*.01));
    if (e.S.pas.has('p_regen')) heal(e, e, Math.min(20000, e.mhp*.001)*rnd(.7, 1.3), 1);
    if (e.S.pas.has('p_ether') && e.kind === 'unit'){ const v = ri(4, 32)*(e.S.pas.has('p_gather2') ? 2 : 1); e.mp = Math.min(e.mmp || MANA_MAX, (e.mp || 0) + v); e.u.an.eth += v; }
    if (e.hp <= 0 && !e.dead) die(e, null); }
  if (e.shdT !== undefined){ e.shdT -= dt; if (e.shdT <= 0){ e.shd = 0; delete e.shdT; } } }
function unitAI(e, dt){ if (e.dead){ if (e.kind === 'unit'){ e.rt -= dt; if (e.rt <= 0 && B.phase === 'fight') reviveEnt(e, TW.x + rnd(-PX(100), PX(100)), TW.y - 40 + rnd(-PX(50), PX(50))); } return; }
  if (e.life){ e.life -= dt; if (e.life <= 0){ e.dead = true; e.gone = true; return; } }
  if (has(e, 'freeze') || has(e, 'para') || has(e, 'stun')) return;
  if (e.st === 'hit' && e.t < .14) return; if ((e.st === 'atk' || e.st === 'sk') && e.t < .3) return;
  const spd = effSpd(e); e.aT -= dt;
  if (!e.tg || e.tg.dead || e.tg.side === e.side || Math.random() < .02) e.tg = pickT(e, 0);
  // 스킬: 장착한 것만. 게이지 = 초당 60 × (1 + log2(min(속도, 14))), 마지막 행동 뒤 min(2×속도, 24)프레임, 자기 마나
  if (e.kind === 'unit'){ e.mmp = manaMax(e.u); const m0 = e.mp || 0; e.mp = Math.min(e.mmp, m0 + MJ(e.u)[1]*dt); if (e.mp > m0) dq('ethget', e.mp - m0); }
  if (e.kind === 'unit' && !e.charmed){ const u = e.u, rate = skGauge(spd)*(1 + ((e.S.tr || {}).gg || 0)/100), cdm = e.S.pas.has('p_cdr') ? .9 : 1;
    for (const id in u.sk){ const m = u.mac[id]; if (!m || !m.on || isGlobal(id) || !exclOK(u, id)) continue; e.gg[id] = Math.min(SK[id].cd*cdm, (e.gg[id] || 0) + dt*rate); }
    if (B.t - e.lastAct >= Math.min(skGap(spd), atkWait(Math.floor(spd), e.S.fixed))) for (const id of skOrder(u)){ const m = u.mac[id], k = SK[id]; if (!m || !m.on || isGlobal(id) || !exclOK(u, id) || (e.gg[id] || 0) < k.cd*cdm) continue; const cost = Math.floor(k.eth*(e.S.pas.has('p_ethsave') ? .8 : 1)*(1 - ((e.S.tr || {}).eth || 0)/100)); if ((e.mp || 0) < cost || !condOK(e, id)) continue;
      if (castSkill(e, id)){ e.mp -= cost; e.gg[id] = 0; e.lastAct = B.t; (e.lc = e.lc || {})[id] = B.t; dq('ethuse', cost); dq('skuse', 1); return; } } }
  const t = e.tg;
  if (has(e, 'fear')){ e.x += (Math.random() - .5)*40*dt; e.y += (e.side ? -1 : 1)*20*dt; return; }
  if (!t){ const hx = TW.x + Math.cos(e.id*1.7)*80, hy = TW.y - 90 + Math.sin(e.id*1.3)*30, d = Math.hypot(hx - e.x, hy - e.y); if (d > 6 && !has(e, 'root')){ e.st = 'walk'; const v = moveSpd(spd); e.x += (hx - e.x)/d*v*dt; e.y += (hy - e.y)/d*v*dt; e.flip = hx < e.x; } else e.st = 'idle'; return; }
  const d = dist(e, t), rg = e.S.rg + (t.m && t.m.giant ? 34 : 14); e.flip = t.x < e.x;
  if (d > rg){ if (!has(e, 'root')){ e.st = 'walk'; const v = moveSpd(spd); e.x += (t.x - e.x)/d*v*dt; e.y += (t.y - e.y)/d*v*dt; } }
  else if (e.aT <= 0){ e.aT = atkWait(Math.floor(spd), e.S.fixed); e.lastAct = B.t; basic(e, t); }
  else if (e.st !== 'idle' && !(e.st === 'atk' && e.t < .4) && !(e.st === 'sk' && e.t < .55)) e.st = 'idle'; }
function step(dt){ if (!B) return; B.t += dt; bandT -= dt; if (bandT <= 0) $('band').style.display = 'none'; flashT -= dt; shakeT -= dt;
  if (S.dq.day !== day()) dqRoll(); if ((B.dunT = (B.dunT || 0) - dt) <= 0){ B.dunT = 1; dunTick(); }
  if (B.timer !== undefined && B.phase === 'fight'){ B.timer -= dt; if (B.timer <= 0){ if (B.mode === 'mine') mineEnd(); else dunFail('시간 끝'); } }
  // 생성 (1초마다)
  if (B.phase === 'fight' && B.d && B.mode !== 'mine' && B.spawned < B.cnt){ B.spT -= dt; if (B.spT <= 0){ B.spT += 1; spawnTick(); } }
  for (const p of B.portals) p.a = B.spawned < B.cnt ? Math.min(1, p.a + dt*3) : Math.max(0, p.a - dt*.6);
  // 수송선
  if (B.ship){ B.ship.t += dt; B.ship.x += B.ship.vx*dt; if (B.ship.x > W + 70) B.ship = null; }
  if (B.glShip){ const s = B.glShip; s.t -= dt; s.x = Math.min(W/2, s.x + 60*dt); s.k += dt; if (s.k >= 1){ s.k -= 1; const M = B.ents.filter(x => x.side === 1 && !x.dead && x.kind !== 'ore'); for (let i = ri(0, 2); i > 0 && M.length; i--){ const x = nearest(s, M); B.proj.push({x:s.x, y:s.y, sx:s.x, sy:s.y, tg:x, t:0, d:.6, kind:'big', fn:() => { glHit(s.src, x, s.base, s.H); sprFx('fx_boom', x.x, x.y - 10, 12, 128, 128, .35, .5, 0); }}); } } if (s.t <= 0) B.glShip = null; }
  // 전술 스킬 게이지
  const GL = new Set(); party().forEach(u => Object.keys(u.sk).forEach(k => { if (isGlobal(k) && u.mac[k] && u.mac[k].on) GL.add(k); }));
  GL.forEach(id => { const h = glHolders(id).length; if (h) B.gl[id] = Math.min(SK[id].cd, (B.gl[id] || 0) + dt*glRate(h)); }); B.glSet = GL;
  for (const e of B.ents){ e.t += dt; e.hitT -= dt; statusTick(e, dt); }
  for (const e of B.ents.slice()){ if (e.kind === 'ore') continue; if (e.kind === 'mob'){ if (e.life){ e.life -= dt; if (e.life <= 0){ e.dead = true; e.gone = true; continue; } } mobAI(e, dt); } else unitAI(e, dt); }
  // 장판 (1초마다)
  for (const z of B.zones){ z.t -= dt; z.k = (z.k || 0) + dt; if (z.k < 1) continue; z.k -= 1; const ally = ['heal', 'swift', 'exp'].includes(z.z);
    for (const x of B.ents){ if (x.dead || x.kind === 'ore' || Math.hypot(x.x - z.x, x.y - z.y) > z.r) continue; if (ally ? x.side !== z.side : x.side === z.side) continue;
      if (z.z === 'fire'){ const v = 32*rnd(.7, 1.3); if (x.S.pas.has('p_firedrink')) x.hp = Math.min(x.mhp, x.hp + v); else hit(z.src, x, v, {ign:1, noRoll:1, dot:1}); }
      if (z.z === 'pollute') hit(z.src, x, Math.max(1, x.mhp*.01), {ign:1, noRoll:1, dot:1}); if (z.z === 'poisonc') addBuff(x, 'poison', 10);
      if (z.z === 'heal') heal(z.src, x, Math.max(1, x.mhp*.01), 1); if (z.z === 'swift') addBuff(x, 'spdUp', 25); if (z.z === 'exp') addBuff(x, 'expUp', 25); } }
  B.zones = B.zones.filter(z => z.t > 0); for (const c of B.corpses) c.t += dt; B.corpses = B.corpses.filter(c => c.t < 10);
  for (const v of B.vapors) v.t += dt; B.vapors = B.vapors.filter(v => v.t < 60);
  // 겹침 풀기
  const L = B.ents.filter(e => !e.dead && e.kind !== 'ore'); for (let i = 0; i < L.length; i++){ const a = L[i]; for (let j = i + 1; j < L.length; j++){ const b = L[j], dx = b.x - a.x, dy = b.y - a.y; if (dx > 20 || dx < -20) continue; const d2 = dx*dx + dy*dy, m = a.m && a.m.giant || b.m && b.m.giant ? 40 : 15; if (d2 < m*m){ const d = Math.sqrt(d2) || 1, p = (m - d)/2*.6; if (!(a.m && a.m.giant)){ a.x -= dx/d*p; a.y -= dy/d*p*.7; } if (!(b.m && b.m.giant)){ b.x += dx/d*p; b.y += dy/d*p*.7; } } } }
  for (const e of L){ e.x = clamp(e.x, 14, W - 14); e.y = clamp(e.y, 60, FH - 30); }
  // 투사체
  for (const p of B.proj){ p.t += dt; if (p.kind === 'none'){ if (p.t >= p.d){ p.dead = true; p.fn(); } continue; } const k = Math.min(1, p.t/p.d), tx = p.tg.x, ty = p.tg.y - 18; p.x = p.sx + (tx - p.sx)*k; p.y = p.sy + (ty - p.sy)*k - Math.sin(k*Math.PI)*(p.kind === 'arrow' ? 18 : 8); p.a = Math.atan2(ty - p.sy, tx - p.sx); if (k >= 1){ p.dead = true; if (!p.tg.dead || p.kind === 'big') p.fn(); fx.push({k:'hit', x:tx, y:ty, t:0, c:p.kind === 'magic' || p.kind === 'big' ? '#c890ff' : p.kind === 'holy' ? '#fff3a0' : '#ffe9c0'}); } }
  B.proj = B.proj.filter(p => !p.dead); for (const e of B.ents) if (e.kind === 'mob' && e.dead){ e.fade -= dt*2.5; if (e.fade <= 0) e.gone = true; } else if (e.kind === 'summon' && e.dead) e.gone = true; B.ents = B.ents.filter(e => !e.gone);
  for (const f of fx){ f.t += dt; if (f.k === 'coin'){ f.vy += 760*dt; f.x += f.vx*dt; f.y += f.vy*dt; if (f.y > f.gy && f.vy > 0){ f.y = f.gy; f.vy = Math.abs(f.vy) > 60 ? -f.vy*.38 : 0; f.vx *= .45; }
      if (f.t >= f.T && !f.done){ f.done = 1; if (f.v){ num(f.x, f.y - 14, '+' + fmt(f.v), '#ffd24a'); gpulse(); } } } } fx = fx.filter(f => f.t < (f.k === 'num' ? .8 : f.k === 'coin' ? f.T + .16 : f.k === 'ring' ? .45 : f.k === 'spr' ? f.d : f.k === 'orbit' ? 4 : f.k === 'beam' ? .35 : .25));
  for (const c of B.chests) c.t += dt; for (const c of B.coins) c.t += dt;
  for (const e of B.ents) if (e.kind === 'unit'){ e.dps = e.dps.filter(x => B.t - x[0] < 5); const v = e.dps.reduce((a, x) => a + x[1], 0)/5; e.u.an.cur = v; if (v > e.u.an.best) e.u.an.best = v; }
  // 판정
  if (B.phase === 'fight'){
    // 넥서스 없음: 출전 유닛이 한꺼번에 모두 쓰러지면 패배 (하나씩 쓰러지면 60초 뒤 부활)
    const P = B.ents.filter(e => e.kind === 'unit'); if (B.mode !== 'mine' && P.length && P.every(e => e.dead)){ if (B.mode === 'stage'){ B.phase = 'fail'; B.pT = 2.2; B.gl = {}; band('전멸', '이 스테이지를 웨이브 1부터 다시 합니다', 2.2); snd('roar'); } else dunFail('전멸'); return; }
    if (B.mode === 'stage' && B.spawned >= B.cnt && !B.bossDue && !alive(1).length){ const st = cur(); dq('wave', 1); S.regV[st.r] = (S.regV[st.r] || 0) + 1;
      if (S.wave < st.waves.length - 1 || st.endless){ if (S.wave < st.waves.length - 1) S.wave++; else { S.wave = 0; S.loop++; } startWave(); }
      else { B.phase = 'clear'; B.pT = 2.4; band('스테이지 클리어', '다음 스테이지로 이동합니다', 2.4); snd('win'); if (st.gi >= S.top) S.top = st.gi + 1; const pm = partyMax(); if (pm > (S.pmax || PARTY_START)){ S.pmax = pm; const off = S.units.find(u => !u.on); if (off){ off.on = true; syncParty(); } toast('지역 해방! 출전 칸 ' + pm + '칸'); } } save(); } }
  else if (B.phase === 'fail' || B.phase === 'clear' || B.phase === 'dend'){ B.pT -= dt; if (B.pT <= 0){
    if (B.phase === 'fail'){ S.wave = 0; B.ents = B.ents.filter(e => e.kind === 'unit'); B.proj = []; B.zones = []; B.ents.forEach(e => reviveEnt(e, TW.x + rnd(-40, 40), TW.y - 40)); startWave(); }
    else if (B.phase === 'clear'){ const st = cur(); S.units.forEach(u => u.an.k = 0); startStage(Math.min(STAGES.length - 1, st.gi + 1)); save(); }
    else { startStage(S.stage, 1); } } } }
// 몬스터 (매혹되면 편이 바뀜). 스킬은 마나 없이 게이지·사거리만
function mobAI(m, dt){ if (m.dead || has(m, 'freeze') || has(m, 'para') || has(m, 'stun')) return; m.born += dt; m.aT -= dt; m.atkT = (m.atkT || 0) - dt;
  if (has(m, 'fear')){ m.x += (m.x - TW.x > 0 ? 1 : -1)*20*dt; m.y += (m.side ? -1 : 1)*20*dt; m.st = 'walk'; return; }
  let t = null; const F = foesOf(m); if (m.tg && !m.tg.dead && m.tg.side !== m.side && dist(m, m.tg) < 220) t = m.tg; else { const tt = F.filter(isTaunt), n = tt.length ? nearest(m, tt) : nearest(m, F); if (n) t = n; m.tg = t; }
  const spd = effSpd(m);
  if (m.m.sk.length && t && dist(m, t) < 220){ const rate = skGauge(spd); for (const id of m.m.sk){ const k = SK[id] || MSK[id]; m.gg[id] = Math.min(k.cd, (m.gg[id] || 0) + dt*rate); }
    if (B.t - m.lastAct >= Math.min(skGap(spd), atkWait(Math.floor(spd)))) for (const id of m.m.sk){ const k = SK[id] || MSK[id]; if (m.gg[id] >= k.cd && castSkill(m, id)){ m.gg[id] = 0; m.lastAct = B.t; return; } } }
  const home = !t && m.side === 1 && B.mode !== 'mine', tx = t ? t.x : home ? TW.x : m.x, ty = t ? t.y : home ? TW.y - 40 : m.y, d = Math.hypot(tx - m.x, ty - m.y), rg = home ? 40 : m.S.rg + (m.m.giant ? 34 : 14); m.flip = tx > m.x;
  if (d > rg){ if (!has(m, 'root')){ const sp = moveSpd(spd)*(m.m.giant ? .6 : 1)*dt; m.x += (tx - m.x)/d*sp; m.y += (ty - m.y)/d*sp; } m.st = 'walk'; }
  else { m.st = 'idle'; if (m.aT <= 0 && t){ m.aT = atkWait(Math.floor(spd)); m.atkT = .25; m.lastAct = B.t;
      if (m.S.role === 'r') shoot(m, t, m.S.t === 1 ? 'magic' : m.S.t === 3 ? 'big' : 'arrow', () => hit(m, t, m.S.at, {basic:1}));
      else hit(m, t, m.S.at, {basic:1}); } } }
function basic(e, t){ const role = e.S.role; e.st = 'atk'; e.t = 0; const at = e.S.at; if (e.kind === 'unit') e.mp = Math.min(e.mmp || MANA_MAX, (e.mp || 0) + MJ(e.u)[2]);
  if (has(e, 'berserk')){ for (const x of foesOf(e)) if (dist(x, e) < 60) hit(e, x, at, {basic:1}); e.hp -= Math.max(1, Math.round(e.mhp*.001)); sprFx('fx_slash', e.x, e.y - 18, 6, 128, 150, .2, .6, 2); snd('slash'); if (e.hp <= 0) die(e, null); return; }
  if (role === 'm'){ snd('slash'); hit(e, t, at, {basic:1}); sprFx('fx_slash', t.x + (e.x < t.x ? -6 : 6), t.y - 18, 6, 128, 150, .2, .35, Math.floor(Math.random()*3)); }
  else shoot(e, t, role === 'r' ? (e.S.t === 3 ? 'big' : 'arrow') : role === 'h' ? 'holy' : 'magic', () => { hit(e, t, at, {basic:1}); snd('hit'); }); }
// ───────── 그리기 ─────────
const cv = $('cv'), g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
const SCU = .64;
function tile(k, x, y, s, white){ const i = DC[k]; g.drawImage(white ? IMG.dc_w : IMG.dc, (i % 16)*32, Math.floor(i/16)*32, 32, 32, x, y, s, s); }
function drawUnitSpr(cls, e, alpha){ const im = IMG['u_' + cls], img = CLS[cls].img, A = ANIM[e.st] || ANIM.idle, fr = (FR[img] || {})[e.st] || A[1]; let f = Math.floor(e.t*A[2]), bob = 0;
  const mv = Math.hypot(e.x - (e.lx ?? e.x), (e.y - (e.ly ?? e.y))/.8); e.lx = e.x; e.ly = e.y; if (mv < 20) e.wd = (e.wd || 0) + mv;   /* 걸은 거리 (위아래 이동은 원근 때문에 걸음을 더 친다) */
  if (img[0] === 'u' && !e.dead) f += e.st === 'atk' ? 2 : e.st === 'sk' ? 1 : 0; /* new sheets: skip wind-up so the hit frame lands with the damage */
  f = e.st === 'idle' || e.st === 'walk' ? f % fr : Math.min(fr - 1, f); if (e.dead) f = Math.min(2, Math.floor(e.t*6));
  const WK = WALK[img]; if (e.st === 'walk' && !e.dead && WK){ const p = ((e.wd || 0)/WK.L) % 1; let i = WK.c.length - 1; while (i > 0 && p < WK.c[i]) i--; f = WK.s[i]; bob = WK.b[i]; }
  const row = e.dead ? 5 : A[0], w = 128*SCU, h = 112*SCU, X = Math.round(e.x), Y = Math.round(e.y);
  g.globalAlpha = (e.dead ? Math.max(0, 1 - e.t*.8) : 1)*(alpha || 1)*(has(e, 'stealth') ? .4 : 1); g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 11, 4, 0, 0, 7); g.fill();
  g.save(); g.translate(X, 0); if (e.flip) g.scale(-1, 1); g.drawImage(im, f*128, row*112, 128, 112, -w*.36, Y - h + 4 - bob, w, h);
  if (e.hitT > 0 && !e.dead){ g.globalAlpha = .5; g.drawImage(IMG[img + '_w'], f*128, row*112, 128, 112, -w*.36, Y - h + 4 - bob, w, h); } g.restore(); g.globalAlpha = 1; }
function bars(e, w, yo){ const X = Math.round(e.x), Y = Math.round(e.y) - yo, r = Math.max(0, e.hp/e.mhp); g.fillStyle = '#000a'; g.fillRect(X - w/2 - 1, Y, w + 2, 4); g.fillStyle = e.side ? '#ffd24a' : r > .5 ? '#5ab0ff' : r > .25 ? '#ffc84a' : '#ff5a4a'; g.fillRect(X - w/2, Y + 1, w*r, 2); if (e.kind === 'unit' && !e.dead){ g.fillStyle = '#000a'; g.fillRect(X - w/2 - 1, Y + 4, w + 2, 3); g.fillStyle = '#a98bff'; g.fillRect(X - w/2, Y + 5, w*Math.min(1, (e.mp || 0)/(e.mmp || MANA_MAX)), 1); }
  if (e.shd > 0){ g.fillStyle = '#9ad0ff'; g.fillRect(X - w/2, Y - 2, w*Math.min(1, e.shd/e.mhp), 2); }
  let i = 0; for (const k in e.bf){ const c = DEBUFF.includes(k) ? '#ff5a8a' : '#7fe07a'; g.fillStyle = c; g.fillRect(X - w/2 + i*5, Y - 5, 4, 3); if (++i > 6) break; } }
function drawEnt(e){ const X = Math.round(e.x), Y = Math.round(e.y);
  if (e.kind === 'unit'){ if (e.charmed){ g.strokeStyle = '#ff8ad8'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y, 15, 5, 0, 0, 7); g.stroke(); } if (e.shd > 0){ g.strokeStyle = '#9ad0ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y - 16, 18, 22, 0, 0, 7); g.stroke(); } if (has(e, 'mech')){ tile('mech', X - 26, Y - 54, 52); } drawUnitSpr(e.u.cls, e); if (!e.dead) bars(e, 24, 48); return; }
  if (e.kind === 'summon'){ if (e.sum === 'clone') drawUnitSpr(e.cls, e, .65); else { const s = e.sum === 'golem' ? 40 : 34; g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 11, 4, 0, 0, 7); g.fill(); tile(e.sum, X - s/2, Y - s + 4 - (e.st === 'walk' ? Math.abs(Math.sin(e.t*9))*2 : 0), s); } if (!e.dead) bars(e, 20, 44); return; }
  if (e.kind === 'ore'){ const s = 64; tile(e.k, X - s/2, Y - s + 8, s, e.hitT > 0); return; }
  const sc = e.m.giant ? 3.6 : e.boss ? 2.2 : e.m.id === 'M51' || e.m.id === 'M52' ? .9 : MON.indexOf(e.m) >= 24 ? 1.6 : 1.25, s = 32*sc*(e.dead ? .6 + .4*e.fade : 1), hop = e.st === 'walk' ? Math.abs(Math.sin(e.t*9))*3 : 0, lunge = e.atkT > 0 ? 5*Math.sin(e.atkT/.25*Math.PI) : 0, rise = Math.min(1, (e.born || 0)/.35 + (e.boss ? 1 : 0));
  g.globalAlpha = e.dead ? Math.max(0, e.fade) : rise; g.fillStyle = '#0008'; g.beginPath(); g.ellipse(X, Y, 13*sc/1.25, 4.5*sc/1.25, 0, 0, 7); g.fill();
  if (e.side === 0 && !e.charmed){ g.strokeStyle = '#6ab8ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(X, Y, 13, 4.5, 0, 0, 7); g.stroke(); }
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
function drawShip(s, gl){ const X = s.x, Y = s.y + Math.sin((s.t || 0)*2)*4; g.fillStyle = '#7a5a3a'; g.fillRect(X - 18, Y + 12, 36, 8); g.fillStyle = '#c8a060'; g.beginPath(); g.ellipse(X, Y, 34, 14, 0, 0, 7); g.fill(); g.fillStyle = '#e8c890'; g.beginPath(); g.ellipse(X - 6, Y - 4, 22, 6, 0, 0, 7); g.fill(); g.strokeStyle = '#4a3a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(X - 14, Y + 10); g.lineTo(X - 10, Y + 12); g.moveTo(X + 14, Y + 10); g.lineTo(X + 10, Y + 12); g.stroke(); if (!gl) txt('Touch ' + s.n, X, Y - 18, 'bold 12px sans-serif', '#fff'); }
function render(){ g.setTransform(2, 0, 0, 2, 0, 0); g.imageSmoothingEnabled = false; if (shakeT > 0) g.translate(Math.round(rnd(-3, 3)), Math.round(rnd(-3, 3)));
  for (let y = -40; y < FH; y += 1104) for (let x = 0; x < W; x += 552) g.drawImage(IMG.ground2, x, y, 552, 1104);
  g.fillStyle = B && B.mode === 'mine' ? '#10203055' : B && B.mode === 'raid' ? '#30101055' : '#0003'; g.fillRect(0, 0, W, FH);
  const vg = g.createRadialGradient(270, FH*.5, 160, 270, FH*.5, FH*.75); vg.addColorStop(0, '#0000'); vg.addColorStop(1, '#000b'); g.fillStyle = vg; g.fillRect(0, 0, W, FH);
  if (!B) return;
  for (const z of B.zones){ const c = {fire:'255,110,40', pollute:'140,200,60', poisonc:'120,220,80', heal:'120,240,140', swift:'120,200,255', exp:'255,220,100'}[z.z] || '200,200,200'; g.fillStyle = 'rgba(' + c + ',' + (.18 + .06*Math.sin(B.t*6)) + ')'; g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r*.45, 0, 0, 7); g.fill(); }
  for (const p of B.portals) if (p.a > .02){ const k = 1 + .07*Math.sin(B.t*6 + p.x); g.globalAlpha = p.a*.9; g.fillStyle = '#1c0828'; g.beginPath(); g.ellipse(p.x, p.y, 28*k, 10*k, 0, 0, 7); g.fill(); g.strokeStyle = '#d060ff'; g.lineWidth = 3; g.stroke(); g.globalAlpha = p.a*.55; g.strokeStyle = '#ffc8ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(p.x, p.y, 17*k, 6*k, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  for (const v of B.vapors){ g.globalAlpha = Math.min(1, (60 - v.t)/5)*.7; g.fillStyle = '#b9a0ff'; g.beginPath(); g.arc(v.x + Math.sin(B.t*3 + v.x)*3, v.y - 10 - Math.sin(B.t*2 + v.y)*4, 3 + Math.min(4, v.v/6), 0, 7); g.fill(); g.globalAlpha = 1; }
  for (const c of B.coins){ const sz = c.big ? 30 : c.v > 2000 ? 24 : 18; tile('goldpile', c.x - sz/2, c.y - sz + 4, sz); }
  for (const c of B.chests) tile('chest', c.x - 14, c.y - 26 + Math.sin(c.t*3)*1.5, 28);
  const E = B.ents.slice().sort((a, b) => (b.dead - a.dead) || a.y - b.y); for (const e of E) drawEnt(e);
  for (const p of B.proj){ if (p.kind === 'none') continue; if (p.kind === 'arrow'){ g.strokeStyle = '#f4e6c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x - Math.cos(p.a)*9, p.y - Math.sin(p.a)*9); g.lineTo(p.x, p.y); g.stroke(); }
    else { const c = p.kind === 'holy' ? '#fff3a0' : p.kind === 'big' ? '#ff9a6a' : '#c890ff', r = p.kind === 'big' ? 6 : 4; g.globalCompositeOperation = 'lighter'; g.fillStyle = c; g.globalAlpha = .35; g.beginPath(); g.arc(p.x, p.y, r*2, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; } }
  for (const f of fx){ if (f.k === 'spr' && IMG[f.img]){ const i = Math.min(f.n - 1, Math.floor(f.t/f.d*f.n)), w = f.cw*f.sc, h = f.ch*f.sc; g.globalCompositeOperation = 'lighter'; g.drawImage(IMG[f.img], i*f.cw, f.row*f.ch, f.cw, f.ch, f.x - w/2, f.y - h/2, w, h); g.globalCompositeOperation = 'source-over'; }
    if (f.k === 'ring'){ const k = f.t/.45; g.globalAlpha = 1 - k; g.strokeStyle = f.c; g.lineWidth = 2; g.beginPath(); g.ellipse(f.x, f.y - 4, f.r*(.4 + .6*k), f.r*(.4 + .6*k)*.45, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (f.k === 'beam'){ g.globalAlpha = 1 - f.t/.35; g.strokeStyle = f.c; g.lineWidth = 10; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x + Math.cos(f.a)*f.L, f.y + Math.sin(f.a)*f.L); g.stroke(); g.globalAlpha = 1; }
    if (f.k === 'orbit' && !f.e.dead){ for (let i = 0; i < f.n; i++){ const a = f.t*8 + i*Math.PI*2/f.n; g.fillStyle = '#e8e8f0'; g.fillRect(f.e.x + Math.cos(a)*50 - 3, f.e.y - 16 + Math.sin(a)*22 - 3, 6, 6); } }
    if (f.k === 'hit'){ const k = f.t/.25; g.globalAlpha = 1 - k; g.fillStyle = f.c; for (let i = 0; i < 5; i++){ const a = i*1.26 + f.x; g.fillRect(f.x + Math.cos(a)*k*12 - 1, f.y + Math.sin(a)*k*10 - 1, 3, 3); } g.globalAlpha = 1; }
    if (f.k === 'coin'){ const z = 18, sx = Math.max(.2, Math.abs(Math.cos(f.t*11 + f.ph))); g.save(); g.globalAlpha = f.t < f.T ? 1 : Math.max(0, 1 - (f.t - f.T)/.16); g.translate(f.x, f.y - (f.t < f.T ? 0 : (f.t - f.T)*40)); g.scale(sx, 1); g.drawImage(IMG.ui_icons20, 280, 0, 20, 20, -z/2, -z/2, z, z); g.restore(); } }
  if (B.ship) drawShip(B.ship); if (B.glShip) drawShip(B.glShip, 1);
  for (const f of fx) if (f.k === 'num'){ const k = f.t/.8; g.globalAlpha = k < .7 ? 1 : (1 - k)/.3; txt(f.s, f.x, f.y - k*22, (f.big ? 'bold italic 16px' : 'bold 12px') + ' sans-serif', f.c); g.globalAlpha = 1; }
  if (flashT > 0){ g.fillStyle = 'rgba(255,240,220,' + flashT*.6 + ')'; g.fillRect(0, 0, W, FH); } }
function txt(s, x, y, font, c){ g.font = font; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
let rubbing = false; const evXY = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left)/r.width*W, (ev.clientY - r.top)/r.height*FH]; };
cv.addEventListener('pointerdown', ev => { if (!B) return; const [x, y] = evXY(ev); if (B.ship && Math.hypot(x - B.ship.x, y - B.ship.y) < 50) return shipTap(); rubbing = true; collectAt(x, y); });
cv.addEventListener('pointermove', ev => { if (!B || !rubbing) return; const [x, y] = evXY(ev); collectAt(x, y); });
addEventListener('pointerup', () => rubbing = false); addEventListener('pointercancel', () => rubbing = false);

// ───────── 화면 위 정보 ─────────
function hud(){ $('cCry').textContent = fmtc(S.crystal); $('cSoul').textContent = fmtc(S.soul); $('cOrb').textContent = fmt(S.orb); $('cGold').textContent = fmt(S.gold); if (!B) return;
  if (B.mode === 'stage'){ const st = cur(); $('sName').textContent = stageName(st) + (st.endless ? ' ·' + (S.loop + 1) : ''); $('sWave').textContent = (S.wave + 1) + '/' + st.waves.length; $('sMob').textContent = Math.max(0, B.cnt - B.killed) + '/' + B.cnt; }
  else { $('sName').textContent = B.mode === 'mine' ? '광산 던전' : '토벌 ' + B.raidT + '단계'; $('sWave').textContent = '-'; $('sMob').textContent = B.mode === 'mine' ? fmt(B.mineDmg || 0) : alive(1).length + ''; }
  const dt = $('dtimer'); if (B.timer !== undefined){ dt.style.display = 'block'; const tm = Math.max(0, B.timer); dt.textContent = Math.floor(tm/60) + ':' + String(Math.floor(tm % 60)).padStart(2, '0'); } else dt.style.display = 'none';
  const P = party(); $('pCnt').textContent = P.length + '/' + partyMax() + (S.curPre ? ' · 작전 ' + PRE_N[S.curPre] : '');
  const pl = $('plist'), key = P.map(u => u.id + ':' + u.cls).join(); if (pl.dataset.k !== key){ pl.dataset.k = key; pl.innerHTML = P.map(u => '<div class="pr" data-u="' + u.id + '"><div class="pp"><img src="' + PORT[u.cls] + '" alt=""><div class="sk"></div><small></small></div><div class="hp"><span></span><u><i></i></u><u class="mp"><i></i></u></div></div>').join(''); }
  for (const r of pl.children){ const u = S.units.find(x => x.id === +r.dataset.u), e = B.ents.find(x => x.u === u); if (!u || !e) continue; r.classList.toggle('dead', e.dead); r.querySelector('img').style.opacity = e.dead ? .25 : 1; r.querySelector('.sk').innerHTML = e.dead ? ic(15) : '';
    r.querySelector('small').textContent = e.dead ? Math.ceil(e.rt) + '초' : 'Lv' + u.lv; r.querySelector('.hp span').textContent = '♥ ' + fmt(e.hp) + '/' + fmt(e.mhp); r.querySelector('.hp i').style.width = e.hp/e.mhp*100 + '%'; r.querySelector('.mp i').style.width = Math.min(100, (e.mp || 0)/(e.mmp || MANA_MAX)*100) + '%'; }
  const gb = $('glbar'), G = [...(B.glSet || [])], gk = G.join(); if (gb.dataset.k !== gk){ gb.dataset.k = gk; gb.innerHTML = G.map(id => '<button data-g="' + id + '" onclick="glCast(\'' + id + '\')"><i></i><span>' + SK[id].n + '<br>' + '전술' + '</span></button>').join(''); }
  for (const b of gb.children){ const v = (B.gl[b.dataset.g] || 0)/SK[b.dataset.g].cd; b.firstChild.style.height = v*100 + '%'; b.classList.toggle('rdy', v >= 1); }
  const tx = $('tix'), open = S.top >= DUN_OPEN, tk2 = B.mode + open + S.raidTier + ':' + S.dun.raid.n + ',' + S.dun.mine.n + (S.dun.raid.n && S.dun.mine.n ? '' : Math.floor(Date.now()/1000)); if (tx.dataset.k !== tk2){ tx.dataset.k = tk2; tx.innerHTML = B.mode !== 'stage' || !open ? '' : [['raid', '토벌', 'g0', 'r'], ['mine', '광산', 'ore0', 'm']].map(t => { const n = S.dun[t[0]].n; return '<button class="' + t[3] + (n > 0 ? ' full' : '') + '" onclick="dunTap(\'' + t[0] + '\')" aria-label="' + t[1] + ' 던전 ' + n + '/' + DUN_MAX + '"><i class="hx">' + dcs(t[2], 30) + '</i><span>' + t[1] + (t[0] === 'raid' ? ' ' + S.raidTier + '단계' : '') + ' ' + n + '/' + DUN_MAX + (n < DUN_MAX ? ' · ' + hms(dunLeft(t[0])) : '') + '</span></button>'; }).join(''); }
  $('bChest').style.display = 'none'; $('bSpd').textContent = 'x' + S.speed; $('bPause').classList.toggle('on', paused);
  badge('bdQuest', qReady()); badge('bdShop', S.dbox.n); badge('bdItem', S.inv.filter(i => i.nw).length); }
const badge = (id, n) => { const b = $(id); b.style.display = n ? 'block' : 'none'; b.textContent = n > 99 ? '99+' : n; };
function toast(s){ const t = $('toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 1800); }
// ───────── 패널 ─────────
let SV = 'tree', ST = 0, PN = null, DU = 0, DT = 'inv', SEL = new Set(), selMode = false, CC = {i:1, g:0};
const COND = ['항상', '적 체력 ≤', '아군 전체 체력 ≤', '내 체력 ≤', '쓰러진 아군 있음', '디버프 걸린 아군', '내 마나 ≥', '주기', '이 버프가 없을 때', '아군 하나라도 체력 ≤'];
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
function pUnit(){ const P = party(), pm = partyMax(); let h = '<div class="mulbar">' + [100, 10, 1].map(m => '<button class="' + (S.mul === m ? 'sel' : '') + '" onclick="S.mul=' + m + ';draw()">+' + m + '</button>').join('') + '<button onclick="presetPop()" style="margin-left:auto">작전' + (S.curPre ? ': ' + PRE_N[S.curPre] : '') + (S.autoPre ? ' · 자동' : '') + '</button></div>';
  // 출전 판: 열린 칸(채움·빈칸) + 잠긴 칸(몇 번째 지역을 해방하면 열리는지)
  h += '<div class="board"><div class="bh"><span><b>출전</b><span class="c">' + P.length + ' / ' + pm + '</span></span><span class="n">' + (pm < PARTY_MAX ? '지역 ' + (regDone() + 1) + ' 해방 시 칸 +1' : '모든 칸 열림') + '</span></div><div class="slots">';
  for (let i = 0; i < PARTY_MAX; i++){ const u = P[i];
    if (u) h += '<div class="slt" style="--gc:' + GRADE_C[u.grade] + '" onclick="det(' + u.id + ')"><img src="' + PORT[u.cls] + '" alt=""><span class="lvb">Lv.' + u.lv + '</span><span class="cn">' + u.name + '</span><button class="rm" onclick="event.stopPropagation();tog(' + u.id + ')" aria-label="' + u.name + ' 출전 해제">✕</button></div>';
    else if (i < pm) h += '<div class="slt empty" onclick="pickSlot()"><b>+</b><span>배치</span></div>';
    else h += '<div class="slt lock"><i class="ic" style="--i:5"></i><span>지역 ' + (i - PARTY_START + 1) + '</span></div>'; }
  h += '</div></div><div class="rh"><b>보유 용병</b><span>' + S.units.length + ' / ' + unitMax() + '</span></div><div class="roster">';
  S.units.forEach(u => { const s = ustats(u), b = buyN(u), need = lvCost(u.lv + 1, CLS[u.cls].ratio);
    h += '<div class="uc' + (u.on ? ' on' : '') + '" style="--gc:' + GRADE_C[u.grade] + '"><div class="ut" onclick="det(' + u.id + ')"><div class="up"><img src="' + PORT[u.cls] + '" alt=""><span class="lvb">Lv.' + u.lv + '</span></div><div class="ui"><b>' + u.name + '</b><span class="k"><em style="color:' + GRADE_C[u.grade] + '">' + GRADE_N[u.grade] + '</em>' + CLS[u.cls].n + '</span><span class="st">공격 ' + fmt(s.at) + ' · 체력 ' + fmt(s.hp) + '</span><span class="xp"><i style="width:' + Math.min(100, u.exp/need*100) + '%"></i></span></div></div>' +
      '<div class="ub"><button class="tg' + (u.on ? ' on' : '') + '" onclick="tog(' + u.id + ')">' + (u.on ? '출전 중' : '대기') + '</button><button class="bLv" data-lv="' + u.id + '" onclick="lvUp(' + u.id + ')"' + (b.ok ? '' : ' disabled') + '><b>' + ico14() + '-' + fmt(b.c) + '</b><small>레벨업 +' + b.n + '</small></button></div></div>'; });
  return h + '</div><button class="addu" onclick="hireOpen()">' + dcs('deck0', 32) + '새로운 유닛 추가 <span style="color:#888;font-size:13px">' + S.units.length + '/' + unitMax() + '</span></button>' + (unitMax() < UNIT_MAX ? '<button class="addu" style="margin-top:6px" onclick="bedUp()">' + dcs('deck0', 32) + '보유 칸 +1 <span style="color:#888;font-size:13px">' + cico('crystal') + fmtc(bedCost()) + ' · 최대 ' + UNIT_MAX + '칸</span></button>' : ''); }
window.pickSlot = () => { const L = S.units.filter(u => !u.on); if (!L.length) return toast('대기 중인 용병이 없습니다');
  pop('<h3>출전시킬 용병</h3><div class="pickg">' + L.map(u => '<div class="pk" style="--gc:' + GRADE_C[u.grade] + '" onclick="shut();tog(' + u.id + ')"><img src="' + PORT[u.cls] + '" alt=""><span>' + u.name + '</span><small>Lv.' + u.lv + ' ' + CLS[u.cls].n + '</small></div>').join('') + '</div><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.bedUp = () => { if (unitMax() >= UNIT_MAX) return; if (S.crystal < bedCost()) return toast('보석이 모자랍니다'); S.crystal -= bedCost(); S.bed++; snd('up'); save(); draw(); toast('보유 칸 ' + unitMax() + '칸'); };
window.tog = id => { const u = S.units.find(x => x.id === id); if (!u.on && party().length >= partyMax()) return toast('지금 출전 칸은 ' + partyMax() + '칸입니다' + (partyMax() < PARTY_MAX ? ' (지역을 해방하면 1칸씩 늘어남)' : '')); u.on = !u.on; snd('click'); syncParty(); save(); draw(); };
window.ord = (i, d) => { const j = i + d; if (j < 0 || j >= S.units.length) return; [S.units[i], S.units[j]] = [S.units[j], S.units[i]]; save(); draw(); };
window.det = id => { DU = id; PN = 'det'; snd('click'); draw(); };
window.detMove = d => { const i = S.units.findIndex(x => x.id === DU); DU = S.units[(i + d + S.units.length) % S.units.length].id; draw(); };
const SLOTN = ['무기', '투구', '갑옷', '장신구', '장신구', '장신구'];
// 갈래 탭 → 단마다 가운데 줄기에 마름모(단 문), 양옆으로 스킬 마디. 마디 상태: 배움 / 숙련 / 지금 배울 수 있음 / 다른 직업 / 단이 닫힘
function skTree(u, on){ const W2 = 524, CX = W2/2, XS = {1:[CX - 92], 2:[CX - 92, CX + 92], 3:[CX - 184, CX - 92, CX + 92], 4:[CX - 184, CX - 92, CX + 92, CX + 184]};
  const all = SKL.map(k => k.id), inTab = tb => all.filter(id => tabOf(id) === tb);
  let h = '<div class="ttabs">' + TREE.map((t, i) => '<button class="' + (ST === i ? 'sel' : '') + '" onclick="ST=' + i + ';draw()">' + t[0] + '<small>' + inTab(i).filter(id => u.sk[id]).length + '/' + inTab(i).length + '</small></button>').join('') + '</div>';
  const ids = inTab(ST), cl = u.clv[u.cls] || 1; let y = 24, svg = '', nodes = '', lit = 24, first = 0;
  for (let t = 1; t <= 5; t++){ const L = ids.filter(id => tierOf(id) === t).sort((a, b) => SK[a].c - SK[b].c || SK[a].req - SK[b].req); if (!L.length) continue;
    const have = tabHave(u, ST, t), need = TREE_GATE[t - 1], op = have >= need; if (!first) first = y;
    nodes += '<div class="tgate' + (op ? ' op' : '') + '" style="left:' + (CX - 17) + 'px;top:' + (y - 17) + 'px"><b>' + t + '단</b></div><div class="tgl' + (op ? ' op' : '') + '" style="left:' + (CX + 30) + 'px;top:' + (y - 8) + 'px">' + (op ? (t === 1 ? '처음부터 열림' : '열림') : '아래 단 스킬 ' + have + '/' + need + '개 배우면 열림') + '</div>';
    if (op) lit = y; y += 34;
    for (let r = 0; r < L.length; r += 4){ const R = L.slice(r, r + 4), xs = XS[R.length], cy = y + 31;
      R.forEach((id, j) => { const k = SK[id], x = xs[j], got = u.sk[id], eqn = on.indexOf(id) + 1, own = CLS_SK(u.cls).includes(id),
          stt = got ? (got === 'c' ? 'got eng' : 'got') : !op ? 'shut' : own && cl >= k.req ? 'can' : 'cls';
        svg += '<path d="M' + CX + ' ' + (cy - 26) + ' C' + CX + ' ' + cy + ' ' + CX + ' ' + cy + ' ' + (x + (x < CX ? 31 : -31)) + ' ' + cy + '" stroke="' + (got ? '#e8b050' : op ? '#6a5040' : '#2e2830') + '" stroke-width="' + (got ? 3 : 2) + '" fill="none"/>';
        nodes += '<div class="tn ' + stt + '" style="left:' + (x - 48) + 'px;top:' + y + 'px" onclick="skPop(\'' + id + '\',' + u.id + ')"><div class="ring">' + skIco(id, 48) + (eqn ? '<b class="eqn">' + eqn + '</b>' : '') + (got === 'c' ? '<span class="st">★</span>' : '') + '</div><span class="nm">' + k.n + '</span><span class="rq">' +
          (got ? (eqn ? '장착 ' + eqn + '번' : '배움 · 꺼짐') : stt === 'can' ? '배울 수 있음' : CLS[k.c].n + ' Lv.' + k.req) + '</span></div>'; });
      y += 118; }
    y += 14; }
  svg = '<line x1="' + CX + '" y1="' + first + '" x2="' + CX + '" y2="' + (y - 40) + '" stroke="#2e2830" stroke-width="6" stroke-linecap="round"/><line x1="' + CX + '" y1="' + first + '" x2="' + CX + '" y2="' + lit + '" stroke="#c8843a" stroke-width="6" stroke-linecap="round"/>' + svg;
  return h + '<div class="tree" style="width:' + W2 + 'px;height:' + y + 'px"><svg width="' + W2 + '" height="' + y + '">' + svg + '</svg>' + nodes + '</div>' +
    '<p style="font-size:12px;color:#8a8494;margin:8px 4px 0;line-height:1.5">마디를 누르면 배우기·장착·매크로를 정합니다. 초록 테두리는 지금 직업으로 바로 배울 수 있는 스킬, 흐린 마디는 다른 직업이 가르치는 스킬입니다.</p>'; }
function pDet(){ const u = S.units.find(x => x.id === DU); if (!u){ PN = 'unit'; return pUnit(); } const s = ustats(u), c = CLS[u.cls], e = B && B.ents.find(x => x.u === u), need = lvCost(u.lv + 1, c.ratio);
  let h = '<div class="dhead"><button class="ar" style="left:4px" onclick="detMove(-1)" aria-label="이전 유닛">‹</button><img class="pimg" src="' + PORT[u.cls] + '" alt=""><span class="gl">GRADE</span><b class="grade" style="color:' + GRADE_C[u.grade] + '">' + GRADE_N[u.grade] + '</b>' +
    '<img class="ped" src="' + MODEL[u.cls] + '" alt=""><span class="cl">직업 Lv. ' + (u.clv[u.cls] || 1) + '</span><span class="cn">' + c.n + ' ' + stars(c.tier) + '</span><button class="ar" style="right:46px" onclick="detMove(1)" aria-label="다음 유닛">›</button><button class="x" onclick="closeP()" aria-label="닫기">✕</button>' +
    (u.reinc ? '<span style="position:absolute;left:8px;top:6px;color:#ffd24a;font-size:14px">★ ' + u.reinc + '</span>' : '') + '</div>';
  h += '<div class="dline"><b class="num">Lv. ' + u.lv + '</b><b>' + u.name + '</b><span style="color:#6ab8ff;font-size:12px">Exp.</span><span class="bar xp" style="height:16px"><i style="width:' + Math.min(100, u.exp/need*100) + '%"></i><span style="line-height:16px">' + fmt(u.exp) + '/' + fmt(need) + '</span></span></div>';
  const gm = GRADE_M[u.grade];
  h += '<div class="stg"><div><em>공격</em>' + fmt(s.at) + ' <span class="g">+' + (c.g.at[c.at] + (c.atk > 0 ? 1.875 : 0)).toFixed(2) + '</span></div><div><em>체력</em>' + fmt(e ? e.hp : s.hp) + '/' + fmt(s.hp) + '</div><div><em>속도</em>' + s.spd + '</div><div><em>치명</em>' + (s.cr/30).toFixed(2) + '%</div>' +
    s.df.map((d, i) => '<div><em>' + AT_N[i] + '방어</em>' + d.toFixed(1) + '</div>').join('') + '<div><em>비율</em>' + c.ratio + '</div><div><em>공격 유형</em>' + AT_N[c.at] + '</div><div><em>마나</em>' + manaMax(u) + ' · 초당 ' + MJ(u)[1] + '</div><div><em>환생</em>' + u.reinc + '</div></div>';
  h += '<div class="trs">' + TRAIT_AT.map((n, i) => { const t = (u.tr || [])[i]; return t ? '<button class="trc" style="--rc:' + TRAIT_RC[t.r] + '" onclick="trPop(' + u.id + ',' + i + ')"><small>' + TRAIT_R[t.r] + '</small>' + trTxt(t) + '</button>' : '<div class="trc lk"><small>각인 ' + (i + 1) + '</small>환생 ' + n + '회</div>'; }).join('') + '</div>';
  h += '<div class="eqs">' + SLOTN.map((n, i) => { const it = u.eq[i] && itemOf(u.eq[i]); return '<div class="slot" style="border-color:' + (it ? IG_C[it.g - 1] : '#3a3c44') + '" onclick="' + (it ? 'itemPop(' + it.id + ',' + u.id + ')' : '') + '">' + (it ? dcs(baseOf(it).ic, 48) : n) + '</div>'; }).join('') + '</div>';
  h += '<div class="tabs">' + [['inv', '인벤토리'], ['sk', '스킬'], ['cls', '직업 변경'], ['an', '전투분석']].map(t => '<button class="' + (DT === t[0] ? 'sel' : '') + '" onclick="dtab(\'' + t[0] + '\')">' + t[1] + '</button>').join('') + '</div>';
  if (DT === 'inv'){ h += '<div class="grid">' + sortedInv().map(it => { const o = ownerOf(it.id); return '<div class="it' + (canEq(u, it) ? ' no' : '') + '" style="border-color:' + IG_C[it.g - 1] + '" onclick="itemPop(' + it.id + ',' + u.id + ')">' + dcs(baseOf(it).ic, 40) + (o ? '<span class="lk">' + (o === u ? '착용' : o.name) + '</span>' : '') + (it.nw ? '<span class="nw">N</span>' : '') + (it.g > 1 ? '<span class="nw" style="left:auto;right:2px;color:' + IG_C[it.g - 1] + '">' + it.g + '</span>' : '') + '</div>'; }).join('') + '</div>';
    h += '<div class="ibar"><span class="t">' + dcs('chest', 22) + S.inv.length + '/' + BAG_MAX + '</span><button class="btn" onclick="bestEq(' + u.id + ')">최강장착</button><button class="btn" onclick="draw()">정렬</button></div>'; }
  if (DT === 'sk'){ const learned = skOrder(u), teach = CLS_SK(u.cls).filter(id => !u.sk[id]), on = learned.filter(id => u.mac[id] && u.mac[id].on);
    h += '<div class="eqbar"><div class="eqh"><span>장착 <b>' + on.length + '/' + EQ_MAX + '</b> · 부담 <b>' + capUsed(u) + '/' + capMax(u) + '</b></span><span class="seg"><button class="' + (SV === 'tree' ? 'sel' : '') + '" onclick="SV=\'tree\';draw()">트리</button><button class="' + (SV === 'list' ? 'sel' : '') + '" onclick="SV=\'list\';draw()">장착·순서</button></span></div><div class="eqs2">' +
      on.map((id, i) => '<span class="eqi" onclick="skPop(\'' + id + '\',' + u.id + ')">' + skIco(id, 32) + '<b>' + (i + 1) + '</b></span>').join('') + '<span class="eqi e"></span>'.repeat(Math.max(0, EQ_MAX - on.length)) + '</div></div>';
    if (SV === 'tree') h += skTree(u, on); else {
    h += '<div class="skfoot" style="justify-content:center"><span style="font-size:12px;color:#888">위에서부터 조건이 맞는 스킬을 씁니다 · ▲▼로 순서 바꾸기</span></div>';
    h += learned.map(id => { const k = SK[id], m = u.mac[id] || {}, ok = exclOK(u, id); return '<div class="skr got" onclick="skPop(\'' + id + '\',' + u.id + ')"><div class="hex"><b>' + k.cap + '</b></div>' + skIco(id, 46) + '<div class="sn">' + (u.sk[id] === 'c' ? '★ ' : '') + k.n + '<small class="e">' + (k.gl ? '전술 · 누르면 씀' : '마나 ' + k.eth) + ' · ' + cdSec(k, s.spd) + '초' + (ok ? '' : ' · <span style="color:#ff6a5a">' + CLS[k.ex[0]].n + ' 전용</span>') + '</small>' +
      (k.gl ? '' : '<span style="display:flex;gap:4px;margin-top:3px"><button class="btn" style="height:24px;font-size:11px;padding:0 6px" onclick="event.stopPropagation();macT(\'' + id + '\',' + u.id + ')">' + TMODE[m.t || 0] + '</button><button class="btn" style="height:24px;font-size:11px;padding:0 6px" onclick="event.stopPropagation();macC(\'' + id + '\',' + u.id + ')">' + condTxt(m) + '</button>' + (CONDV[m.c || 0] ? '<button class="btn" style="height:24px;font-size:11px;padding:0 6px" onclick="event.stopPropagation();macV(\'' + id + '\',' + u.id + ')">구간</button>' : '') + '<button class="btn" style="height:24px;font-size:11px;padding:0 5px" onclick="event.stopPropagation();skMove(\'' + id + '\',' + u.id + ',-1)">▲</button><button class="btn" style="height:24px;font-size:11px;padding:0 5px" onclick="event.stopPropagation();skMove(\'' + id + '\',' + u.id + ',1)">▼</button></span>') + '</div>' +
      '<button class="bOn' + (m.on ? ' on' : '') + '" style="height:42px" onclick="event.stopPropagation();skOn(\'' + id + '\',' + u.id + ')">' + (m.on ? 'On' : 'Off') + '</button></div>'; }).join('');
    h += teach.map(id => { const k = SK[id], ok = (u.clv[u.cls] || 1) >= k.req; return '<div class="skr" onclick="skPop(\'' + id + '\',' + u.id + ')"><div class="hex"><b>' + k.req + '</b></div>' + skIco(id, 46) + '<div class="sn">' + k.n + '<small>직업 레벨 ' + k.req + ' 필요 · 부담 ' + k.cap + '</small></div><button class="btn" ' + (ok ? '' : 'disabled') + ' onclick="event.stopPropagation();skPop(\'' + id + '\',' + u.id + ')">스킬 배우기</button></div>'; }).join('');
    h += '<div class="skr got"><div class="hex"><b>0</b></div><img src="' + PORT[u.cls] + '" alt=""><div class="sn">★ 기본공격<small class="e">' + AT_N[c.at] + ' · 공격 대기 ' + atkWait(c.spd, c.fixed).toFixed(2) + '초 · 사거리 ' + c.rg + '</small></div><button class="bOn on" style="height:42px">On</button></div>'; } }
  if (DT === 'cls'){ h += carou() + cardRow() + '<div style="display:flex;gap:6px;margin-top:6px"><button class="btn" style="flex:1;height:54px;flex-direction:column;gap:0" onclick="cardUp()"><b>계약서 승급</b><small style="font-size:11px">10장 + ' + cico('orb') + fmtc(CARD_UP[Math.min(4, CC.g)]) + '</small></button><button class="btn red" style="flex:1;height:54px;flex-direction:column;gap:0" onclick="chCls(' + u.id + ')"><b style="font-size:18px">' + cico('orb') + ' -' + fmtc(CLS[CC.i].hire) + '</b><small>직업 변경</small></button></div><div class="note">레벨과 쌓인 성장 보너스는 그대로, 직업과 계약서 등급이 바뀝니다. 배운 스킬은 남습니다. 같은 직업은 더 높은 등급 계약서로만 바꿀 수 있습니다. 검병·궁수 C등급은 계약서 없이 됩니다.</div>'; }
  if (DT === 'an'){ const a = u.an; h += [['이번 전투에서 처치', fmtc(a.k)], ['누적 처치', fmtc(a.K)], ['이번 전투 초당 피해', fmt(a.cur || 0)], ['최고 초당 피해', fmt(a.best)], ['누적 피해', fmt(a.dmg)], ['누적 회복량', fmt(a.heal)], ['받아낸 피해', fmt(a.taken)], ['모은 마나', fmt(a.eth)]].map(r => '<div class="anr">' + r[0] + '<b>' + r[1] + '</b></div>').join('') + '<div class="note">탱커·딜러·힐러 역할을 정할 때 참고하세요.</div>'; }
  const b = buyN(u);
  h += '<div class="dbot"><button onclick="reincAsk(' + u.id + ')"' + (u.lv >= 100 ? '' : ' disabled') + '>' + cico('soul') + '<span><b style="color:#d6a8ff">+' + fmtc(reincCry(u)) + '</b><small>환생' + (u.lv >= 100 ? '' : ' (Lv.100부터)') + '</small></span></button><button onclick="fireAsk(' + u.id + ')">' + cico('orb') + '<span><b style="color:#ff9a4a">+' + fmtc(fireOrb(u)) + '</b><small>계약 해지</small></span></button><button data-lv="' + u.id + '" onclick="lvUp(' + u.id + ')"' + (b.ok ? '' : ' disabled') + '>' + cico('gold') + '<span><b style="color:#ffb03a">-' + fmt(b.c) + '</b><small>레벨업 +' + b.n + '</small></span></button></div>';
  return h; }
window.dtab = t => { DT = t; if (t === 'cls'){ const u = S.units.find(x => x.id === DU); CC.i = u.cls; CC.g = Math.max(0, S.cards[u.cls].findIndex(n => n > 0)); } snd('click'); draw(); };
window.macT = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id]; m.t = ((m.t || 0) + 1) % TMODE.length; save(); draw(); };
window.macC = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id]; m.c = ((m.c || 0) + 1) % COND.length; m.v = 1; save(); draw(); };
window.macV = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id], L = CONDV[m.c || 0]; if (!L) return; m.v = (((m.v === undefined ? 1 : m.v) + 1) % L.length); save(); draw(); };
window.skMove = (id, uid, d) => { const u = S.units.find(x => x.id === uid), o = skOrder(u), i = o.indexOf(id), j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; save(); draw(); };
window.skOn = (id, uid) => { const u = S.units.find(x => x.id === uid), m = u.mac[id]; if (!m.on){ if (eqCnt(u) >= EQ_MAX) return toast('스킬은 ' + EQ_MAX + '개까지 장착합니다'); if (capUsed(u) + SK[id].cap > capMax(u)) return toast('스킬 부담이 모자랍니다 (' + capUsed(u) + '+' + SK[id].cap + ' > ' + capMax(u) + ')'); } m.on = !m.on; snd('click'); save(); draw(); };
// 직업 고르기 (고용·직업 변경 공통)
function carou(){ const k = CC.i, c = CLS[k], side = [-2, -1, 0, 1, 2].map(d => ((k - 1 + d + 50) % 25) + 1);
  let h = '<div class="carou"><button class="ar" style="left:2px" onclick="ccMove(-1)" aria-label="이전 직업">‹</button>' + side.map((x, j) => '<div class="c' + (j === 2 ? ' sel' : '') + '"><img src="' + MODEL[x] + '" alt=""><span>' + '★'.repeat(CLS[x].tier) + '</span></div>').join('') + '<button class="ar" style="right:2px" onclick="ccMove(1)" aria-label="다음 직업">›</button><span class="cn">' + k + '. ' + c.n + ' · ' + WF[c.wf] + ' · ' + AT_N[c.at] + ' · 비율 ' + c.ratio + '</span></div>';
  const gm = GRADE_M[CC.g]; h += '<div class="stg" style="margin-top:6px"><div><em>체력</em>' + fmt(gm*c.hp) + ' <span class="g">+' + c.g.hp + '</span></div><div><em>공격</em>' + fmt(gm*c.atk) + ' <span class="g">+' + c.g.at[c.at] + '</span></div><div><em>속도</em>' + c.spd + '</div><div><em>사거리</em>' + c.rg + '</div>' +
    c.def.map((d, i) => '<div><em>' + AT_N[i] + '</em>' + (gm*d).toFixed(1) + '</div>').join('') + '<div><em>마나</em>' + MANA_JOB[k][0] + ' · 초당 ' + MANA_JOB[k][1] + '</div></div><div class="note" style="padding:2px">가르치는 스킬: ' + (CLS_SK(k).map(id => SK[id].n + '(' + SK[id].req + ')').join(', ') || '없음') + '</div>'; return h; }
function cardRow(){ const k = CC.i; return '<div class="cards">' + GRADE_N.map((n, i) => '<button class="' + (CC.g === i ? 'sel' : '') + '" onclick="ccG(' + i + ')"><span class="cg" style="color:' + GRADE_C[i] + '">' + n + '</span><b>' + (CLS[k].free && i === 0 ? '∞' : S.cards[k][i]) + '</b></button>').join('') + '</div>'; }
const reDraw = () => PN === 'det' ? draw() : hireOpen();
window.ccMove = d => { CC.i = ((CC.i - 1 + d + 25) % 25) + 1; const f = S.cards[CC.i].findIndex(n => n > 0); CC.g = f < 0 ? 0 : f; snd('click'); reDraw(); };
window.ccG = i => { CC.g = i; reDraw(); };
const hasCard = (k, g) => (CLS[k].free && g === 0) || S.cards[k][g] > 0;
window.cardUp = () => { const k = CC.i, c = S.cards[k], cost = CARD_UP[CC.g]; if (CC.g >= 5) return toast('SSS는 더 올릴 수 없습니다'); if (CLS[k].free && CC.g === 0) return toast(CLS[k].n + ' C등급은 승급할 수 없습니다'); if (c[CC.g] < 10) return toast('같은 등급 계약서 10장이 필요합니다'); if (S.orb < cost) return toast('마석이 부족합니다'); c[CC.g] -= 10; c[CC.g + 1]++; S.orb -= cost; snd('up'); toast(CLS[k].n + ' ' + GRADE_N[CC.g + 1] + ' 계약서 1장'); save(); reDraw(); };
window.chCls = id => { const u = S.units.find(x => x.id === id), k = CC.i, cost = CLS[k].hire; if (!hasCard(k, CC.g)) return toast(CLS[k].n + ' ' + GRADE_N[CC.g] + ' 계약서가 없습니다'); if (k === u.cls && CC.g <= u.grade) return toast('같은 직업은 더 높은 등급 계약서로만 바꿀 수 있습니다'); if (S.orb < cost) return toast('마석이 부족합니다');
  pop('<h3>직업 변경</h3><p style="text-align:center">' + u.name + ': ' + CLS[u.cls].n + ' ' + GRADE_N[u.grade] + ' → <b style="color:' + GRADE_C[CC.g] + '">' + CLS[k].n + ' ' + GRADE_N[CC.g] + '</b><br><span class="gray">레벨·성장 보너스·배운 스킬은 남습니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="chClsGo(' + id + ')"><b>' + cico('orb') + '-' + fmtc(cost) + '</b></button></div>'); };
window.chClsGo = id => { const u = S.units.find(x => x.id === id), k = CC.i; S.orb -= CLS[k].hire; if (!(CLS[k].free && CC.g === 0)) S.cards[k][CC.g]--; u.cls = k; u.grade = CC.g; u.clv[k] = u.clv[k] || 1; if (u.eq[0] && baseOf(itemOf(u.eq[0])).wf !== CLS[k].wf) u.eq[0] = 0; snd('win'); shut(); syncParty(); save(); toast(u.name + ' → ' + CLS[k].n); DT = 'sk'; draw(); };
window.hireOpen = () => { const k = CC.i; pop('<h3>새로운 유닛 추가</h3>' + carou() + cardRow() + '<div class="row"><button class="btn" onclick="cardUp()">계약서 승급</button><button class="btn red" onclick="hire()"><b>' + cico('orb') + '-' + fmtc(CLS[k].hire) + '</b><small style="display:block;font-size:11px;font-style:normal">고용하기</small></button></div><p class="gray" style="margin-top:8px">계약서 1장과 마석으로 그 직업 유닛을 고용합니다. 검병·궁수 C등급은 계약서 없이 됩니다. 보유 ' + S.units.length + '/' + unitMax() + '칸.</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.hire = () => { const k = CC.i, cost = CLS[k].hire; if (S.units.length >= unitMax()) return toast('보유 칸이 가득 찼습니다 (' + unitMax() + '칸)'); if (!hasCard(k, CC.g)) return toast(CLS[k].n + ' ' + GRADE_N[CC.g] + ' 계약서가 없습니다'); if (S.orb < cost) return toast('마석이 부족합니다');
  S.orb -= cost; if (!(CLS[k].free && CC.g === 0)) S.cards[k][CC.g]--; const u = newUnit(k, CC.g); u.clv[k] = 1; u.on = party().length < partyMax(); S.units.push(u); syncParty(); snd('win'); save(); shut(); toast(CLS[k].n + ' ' + u.name + ' 합류' + (u.on ? ' · 바로 출전' : '')); if (PN) draw(); };
// 스킬 배우기·각인 (7.1절)
window.skPop = (id, uid) => { const u = S.units.find(x => x.id === uid), k = SK[id], got = u.sk[id], own = CLS_SK(u.cls).includes(id), gok = gateOK(u, id), ok = own && gok && (u.clv[u.cls] || 1) >= k.req;
  pop('<div style="display:flex;justify-content:center;margin-bottom:6px">' + skIco(id, 64) + '</div><h3>' + k.n + '</h3><p>' + k.d + '<br><span class="gray">' + k.grp + ' · 부담 ' + k.cap + (k.gl ? '' : ' · 마나 ' + k.eth) + ' · 쿨타임 값 ' + fmtc(k.cd) + (k.gl ? ' (보유 1명 ' + cdSec(k) + '초)' : ' (속도 ' + ustats(u).spd + '에서 ' + cdSec(k, ustats(u).spd) + '초)') + ' · ' + CLS[k.c].n + ' 직업 레벨 ' + k.req + (k.ex ? ' · ' + k.ex.map(x => CLS[x].n).join('·') + ' 전용' : '') + '</span></p><p class="gray" style="margin-top:24px">마석으로 배우면 바로 쓸 수 있지만 환생하면 사라집니다.<br>영혼으로 숙련하면 환생해도, 직업을 바꿔도 계속 씁니다. 영혼이 모자라면 보석으로 채웁니다.</p>' +
    (got === 'c' ? '<p style="text-align:center;color:#ffd24a">숙련한 스킬입니다</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>' :
    '<div class="row"><button class="btn blue" onclick="learn(\'' + id + '\',' + uid + ',\'c\')"' + ((ok || got) && canPay(k.cry) ? '' : ' disabled') + '><b style="font-size:16px">' + payTxt(k.cry) + '</b><small style="display:block;font-size:12px;font-style:normal">숙련하기</small></button>' +
    (got ? '<button class="btn" disabled>배운 스킬</button>' : '<button class="btn red" onclick="learn(\'' + id + '\',' + uid + ',\'o\')"' + (ok && S.orb >= k.orb ? '' : ' disabled') + '><b>' + cico('orb') + '<span style="color:#ff9a4a">-' + fmtc(k.orb) + '</span></b><small style="display:block;font-size:12px;font-style:normal">스킬 배우기</small></button>') + '</div>' +
    (!ok && !got ? '<p class="gray" style="text-align:center;margin-top:8px">' + (!gok ? TREE[tabOf(id)][0] + ' 갈래 ' + tierOf(id) + '단: 아래 단 스킬을 ' + TREE_GATE[tierOf(id) - 1] + '개 배워야 열립니다 (지금 ' + tabHave(u, tabOf(id), tierOf(id)) + '개)<br>' : '') + (own ? '직업 레벨 ' + k.req + '부터 배울 수 있습니다 (지금 ' + (u.clv[u.cls] || 1) + ')' : CLS[k.c].n + ' 직업일 때 배울 수 있습니다') + '</p>' : '')) + '<div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.learn = (id, uid, how) => { const u = S.units.find(x => x.id === uid), k = SK[id]; if (how === 'c'){ if (!canPay(k.cry)) return; payMix(k.cry); } else { if (S.orb < k.orb) return; S.orb -= k.orb; }
  u.sk[id] = how; if (!u.mac[id]) u.mac[id] = {on:eqCnt(u) < EQ_MAX && capUsed(u) + k.cap <= capMax(u), t:0, c:DEF_COND(k.k)}; dq('learn', 1); snd('up'); save(); shut(); toast(k.n + (how === 'c' ? ' 숙련' : ' 배움')); draw(); };
// ── 전생 각인
const traitSlots = u => TRAIT_AT.filter(n => (u.reinc || 0) >= n).length;
const rollTrait = () => ({id:pick(TRAITS).id, r:roll(TRAIT_RW)});
const trChip = t => '<b style="color:' + TRAIT_RC[t.r] + '">' + TRAIT_R[t.r] + ' · ' + trTxt(t) + '</b>';
window.trPop = (uid, i) => { const u = S.units.find(x => x.id === uid), t = u.tr[i], c = rerollCost(i);
  pop('<h3>전생 각인 ' + (i + 1) + '번</h3><p style="text-align:center;font-size:18px">' + trChip(t) + '</p><p class="gray" style="text-align:center">다시 뽑으면 종류와 등급이 새로 정해집니다. 결과를 보고 바꿀지 고릅니다.</p>' +
    '<div class="row"><button class="btn" onclick="shut()">닫기</button><button class="btn blue" onclick="trRoll(' + uid + ',' + i + ')"' + (canPay(c) ? '' : ' disabled') + '><b style="font-size:16px">' + payTxt(c) + '</b><small style="display:block;font-size:12px;font-style:normal">다시 뽑기</small></button></div><p style="text-align:center;margin-top:6px"><a href="#" onclick="oddsPop();return false" style="color:#9ad0ff;font-size:13px">확률 보기</a></p>'); };
window.trRoll = (uid, i) => { const u = S.units.find(x => x.id === uid), c = rerollCost(i); if (!canPay(c)) return; payMix(c); const n = rollTrait(); snd('up'); save(); hud();
  pop('<h3>다시 뽑기 결과</h3><div class="trcmp"><div><small>지금</small>' + trChip(u.tr[i]) + '</div><span>→</span><div><small>새로 뽑음</small>' + trChip(n) + '</div></div>' +
    '<div class="row"><button class="btn" onclick="trKeep(' + uid + ',' + i + ')">지금 것 유지</button><button class="btn blue" onclick="trTake(' + uid + ',' + i + ',\'' + n.id + '\',' + n.r + ')">새것으로 바꾸기</button></div>'); };
window.trKeep = (uid, i) => { shut(); trPop(uid, i); };
window.trTake = (uid, i, id, r) => { const u = S.units.find(x => x.id === uid); u.tr[i] = {id, r}; const e = B && B.ents.find(x => x.u === u && x.kind === 'unit'); if (e) refreshEnt(e); snd('win'); save(); draw(); trPop(uid, i); };
// ── 모집 게시판 · 특급 모집
const bRoll = W => { const tier = roll(W.tierW) + 1, k = pick(TIER_CLS(tier)); let g = roll(W.gradeW); if (CLS[k].free && g === 0) g = 1; return {k, g}; };
function boardTick(){ const b = S.board; if (!b.c.length || Date.now() - b.t >= BOARD.free){ b.c = Array.from({length:BOARD.n}, () => bRoll(BOARD)); b.t = Date.now(); } }
window.bContract = i => { const c = S.board.c[i], cost = BOARD.cost(c.g); if (c.done) return; if (S.orb < cost) return toast('마석이 모자랍니다'); S.orb -= cost; S.cards[c.k][c.g]++; c.done = 1; S.nc.q4++; snd('win'); save(); draw();
  toast(CLS[c.k].n + ' ' + GRADE_N[c.g] + ' 계약서 계약 · 새 유닛 고용이나 직업 변경에 씁니다'); };
window.bRefresh = () => { if (S.crystal < BOARD.refresh) return toast('보석이 모자랍니다'); S.crystal -= BOARD.refresh; S.board.c = Array.from({length:BOARD.n}, () => bRoll(BOARD)); snd('click'); save(); draw(); };
window.elite = n => { if (S.crystal < ELITE.cost*n) return toast('보석이 모자랍니다'); S.crystal -= ELITE.cost*n; S.nc.q4 += n; const R = [];
  for (let j = 0; j < n; j++){ S.board.pity++; let c = bRoll(ELITE); if (S.board.pity >= ELITE.pity && c.g < 3) c.g = 3 + roll(ELITE.pityW); if (c.g >= 3) S.board.pity = 0; S.cards[c.k][c.g]++; R.push({t:'card', c:c.k, g:c.g}); }
  snd('win'); save(); draw(); R.sort((a, b) => b.g - a.g);
  pop('<h3>특급 모집 ' + n + '회</h3><div class="flip">' + R.map(cardFace).join('').replace(/class="fc"/g, n > 1 ? 'class="fc" style="width:104px;height:140px;font-size:11px"' : 'class="fc"') + '</div><p class="gray" style="text-align:center">S 이상 확정까지 ' + (ELITE.pity - S.board.pity) + '회</p><div class="row"><button class="btn" onclick="shut()">확인</button></div>'); };
const pct = (w, i) => (w[i]/w.reduce((a, b) => a + b, 0)*100).toFixed(2) + '%';
window.oddsPop = () => { const tb = (t, W) => '<table class="odds"><tr><th>' + t + '</th>' + W.map((_, i) => '<th>' + (t === '티어' ? i + 1 + '티어' : GRADE_N[i]) + '</th>').join('') + '</tr><tr><td>확률</td>' + W.map((_, i) => '<td>' + pct(W, i) + '</td>').join('') + '</tr></table>';
  pop('<h3>확률 정보</h3><div class="oddsbox"><b>모집 게시판</b> (후보 한 명마다)' + tb('티어', BOARD.tierW) + tb('등급', BOARD.gradeW) + '<p class="gray">티어가 정해지면 그 티어 직업 중 하나가 같은 확률로 나옵니다. 검병·궁수의 C등급은 B등급으로 올려 줍니다. 계약 비용: 마석 ' + GRADE_N.map((n, g) => n + ' ' + fmtc(BOARD.cost(g))).join(' · ') + '</p>' +
    '<b>특급 모집</b> (보석 ' + ELITE.cost + ', 1회마다)' + tb('티어', ELITE.tierW) + tb('등급', ELITE.gradeW) + '<p class="gray">천장: ' + ELITE.pity + '회 안에 S 이상이 나오지 않으면 ' + ELITE.pity + '번째는 S 이상 확정 (S ' + pct(ELITE.pityW, 0) + ' · SS ' + pct(ELITE.pityW, 1) + ' · SSS ' + pct(ELITE.pityW, 2) + '). S 이상이 나오면 횟수가 처음으로 돌아갑니다.</p>' +
    '<b>전생 각인</b> (뽑을 때마다)<table class="odds"><tr><th>등급</th>' + TRAIT_R.map((n, i) => '<th style="color:' + TRAIT_RC[i] + '">' + n + '</th>').join('') + '</tr><tr><td>확률</td>' + TRAIT_R.map((_, i) => '<td>' + pct(TRAIT_RW, i) + '</td>').join('') + '</tr></table><p class="gray">종류 ' + TRAITS.length + '가지는 같은 확률(' + (100/TRAITS.length).toFixed(1) + '%)입니다.</p><table class="odds"><tr><th>종류</th>' + TRAIT_R.map(n => '<th>' + n + '</th>').join('') + '</tr>' + TRAITS.map(t => '<tr><td>' + t.n + '</td>' + t.v.map(v => '<td>+' + v + t.u + '</td>').join('') + '</tr>').join('') + '</table></div><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
// 환생 (5장)·계약 해지 (4.6절)
window.reincAsk = id => { const u = S.units.find(x => x.id === id); pop('<h3>환생</h3><p style="text-align:center">' + u.name + '이(가) 레벨 1로 돌아가고 영혼 <b style="color:#d6a8ff">' + fmtc(reincCry(u)) + '</b>를 받습니다.' + (traitSlots({reinc:u.reinc + 1}) > (u.tr || []).length ? '<br><b style="color:#ffd89a">이번 환생으로 전생 각인 칸이 열립니다</b>' : '') + '<br><span class="gray">쌓인 성장 보너스는 남고, 직업 레벨은 모두 초기화됩니다. 마석으로 배운 스킬은 사라지고 숙련한 스킬은 남습니다. 스킬 부담 +1.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn blue" onclick="reinc(' + id + ')">환생</button></div>'); };
window.reinc = id => { const u = S.units.find(x => x.id === id); S.soul += reincCry(u); u.reinc++; const nt = [];
  u.tr = u.tr || []; while (u.tr.length < traitSlots(u)){ const t = rollTrait(); u.tr.push(t); nt.push([u.tr.length - 1, t]); } u.lv = 1; u.exp = 0; u.clv = {}; u.clv[u.cls] = 1; for (const k in u.sk) if (u.sk[k] === 'o'){ delete u.sk[k]; delete u.mac[k]; } dq('reinc', 1); snd('win'); shut(); const e = B && B.ents.find(x => x.u === u); if (e){ refreshEnt(e); e.hp = e.mhp; } save(); draw(); if (nt.length) setTimeout(() => pop('<h3>전생 각인</h3><p style="text-align:center">' + u.name + '의 ' + nt.map(([i, t]) => (i + 1) + '번 칸이 열렸습니다<br><b style="font-size:20px;color:' + TRAIT_RC[t.r] + '">' + TRAIT_R[t.r] + ' · ' + trTxt(t) + '</b>').join('<br>') + '</p><p class="gray" style="text-align:center">유닛 상세의 각인 칸을 누르면 영혼으로 다시 뽑을 수 있습니다.</p><div class="row"><button class="btn" onclick="shut()">확인</button></div>'), 300); };
window.fireAsk = id => { const u = S.units.find(x => x.id === id); if (S.units.length <= 1) return toast('마지막 유닛은 계약 해지할 수 없습니다'); pop('<h3>계약 해지</h3><p style="text-align:center">' + u.name + ' (' + CLS[u.cls].n + ' Lv.' + u.lv + ')을(를) 계약을 해지하고 마석 <b style="color:#ff9a4a">' + fmtc(fireOrb(u)) + '</b>를 받습니다.<br><span class="gray">되돌릴 수 없습니다. 장비는 가방으로 돌아갑니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="fire(' + id + ')">계약 해지</button></div>'); };
window.fire = id => { const u = S.units.find(x => x.id === id); S.orb += fireOrb(u); S.units = S.units.filter(x => x !== u); syncParty(); shut(); PN = 'unit'; save(); draw(); };
// 아이템 (10장)
function sortedInv(){ return S.inv.slice().sort((a, b) => (!!ownerOf(b.id) - !!ownerOf(a.id)) || b.g - a.g || baseOf(b).req - baseOf(a).req); }
const iScore = it => sellPrice(baseOf(it), it.s);
const cdSec = (k, spd) => (k.gl ? k.cd/100 : k.cd/skGauge(spd || 5)).toFixed(1);
const slotOf = (u, it) => { const t = baseOf(it).ty; if (t === 'w') return 0; if (t === 'ha') return 1; if (t === 'hb') return 2; for (let i = 3; i < 6; i++) if (!u.eq[i]) return i; return 3; };
const stTxt = it => { const s = it.s, b = baseOf(it), L = []; if (s.hp) L.push('체력 +' + fmtc(s.hp)); if (s.at) L.push('공격 +' + fmtc(Math.round(s.at))); s.df.forEach((v, i) => { if (v) L.push(AT_N[i] + '방어 +' + v); }); if (s.cr) L.push('치명 +' + s.cr); if (s.spd) L.push('속도 +' + s.spd); if (b.pas) L.push('<span style="color:#ffd24a">' + PAS_N[b.pas] + '</span>'); return L.join(' · '); };
window.itemPop = (id, uid) => { const it = itemOf(id); if (!it) return; it.nw = false; const b = baseOf(it), u = uid && S.units.find(x => x.id === uid), o = ownerOf(id), why = u ? canEq(u, it) : '';
  pop('<h3 style="color:' + IG_C[it.g - 1] + '">' + b.n + (it.g > 1 ? ' +' + (it.g - 1) : '') + '</h3><div style="display:flex;justify-content:center">' + dcs(b.ic, 96) + '</div><p style="text-align:center">' + (b.ty === 'w' ? WF[b.wf] + ' 무기' : ITY[b.ty] + (b.acc ? ' (' + ACCN[b.acc] + ')' : '')) + ' · 등급 ' + it.g + ' · 요구 레벨 ' + fmtc(it.s.req) + '<br><b>' + stTxt(it) + '</b>' + (o ? '<br><span class="gray">' + o.name + ' 착용 중</span>' : '') + (why ? '<br><span style="color:#ff6a5a">' + why + '</span>' : '') + '</p>' +
    '<div class="row">' + (u && !why && o !== u ? '<button class="btn blue" onclick="equip(' + uid + ',' + id + ')">장착</button>' : '') + (u && o === u ? '<button class="btn" onclick="unEq(' + uid + ',' + id + ')">해제</button>' : '') + (!o ? '<button class="btn red" onclick="sellOne(' + id + ')"><b>' + cico('orb') + '+' + fmtc(sellPrice(b, it.s)) + '</b></button>' : '') + '<button class="btn" onclick="shut()">닫기</button></div>'); };
window.equip = (uid, id) => { const u = S.units.find(x => x.id === uid), it = itemOf(id), o = ownerOf(id); if (o) o.eq = o.eq.map(x => x === id ? 0 : x); u.eq[slotOf(u, it)] = id; snd('up'); shut(); for (const x of [u, o]) if (x){ const e = B && B.ents.find(z => z.u === x); if (e) refreshEnt(e); } save(); draw(); };
window.unEq = (uid, id) => { const u = S.units.find(x => x.id === uid); u.eq = u.eq.map(x => x === id ? 0 : x); shut(); const e = B && B.ents.find(z => z.u === u); if (e) refreshEnt(e); save(); draw(); };
window.bestEq = uid => { const u = S.units.find(x => x.id === uid); for (const [slot, ty] of [[0, 'w'], [1, 'ha'], [2, 'hb']]){ const L = S.inv.filter(it => baseOf(it).ty === ty && !canEq(u, it) && (!ownerOf(it.id) || ownerOf(it.id) === u)); if (L.length){ const best = L.reduce((a, c) => iScore(c) > iScore(a) ? c : a), now = u.eq[slot] && itemOf(u.eq[slot]); if (!now || iScore(best) > iScore(now)) u.eq[slot] = best.id; } } snd('up'); const e = B && B.ents.find(z => z.u === u); if (e) refreshEnt(e); save(); draw(); };
window.sellOne = id => { const it = itemOf(id); if (!it || ownerOf(id)) return; const v = sellPrice(baseOf(it), it.s); S.orb += v; dq('orbget', v); S.inv = S.inv.filter(x => x !== it); dq('sell', 1); snd('coin'); shut(); save(); draw(); };
function pItem(){ const L = sortedInv(), val = [...SEL].reduce((a, id) => { const it = itemOf(id); return a + (it ? sellPrice(baseOf(it), it.s) : 0); }, 0);
  let h = '<div class="ibar"><button class="btn' + (selMode ? ' blue' : '') + '" onclick="selMode=!selMode;SEL.clear();draw()">선택</button><button class="btn" onclick="selAll()">전체</button><button class="btn" onclick="draw()">정렬</button><span class="t" style="justify-content:flex-end">' + cico('orb') + '<b style="color:#ff9a4a">' + fmtc(val) + '</b></span><button class="btn red" onclick="sellSel()"' + (SEL.size ? '' : ' disabled') + '>아이템 매각</button></div>';
  h += '<div class="grid" style="min-height:600px">' + L.map(it => { const o = ownerOf(it.id); return '<div class="it' + (SEL.has(it.id) ? ' sel' : '') + '" style="border-color:' + IG_C[it.g - 1] + '" onclick="itClick(' + it.id + ')">' + dcs(baseOf(it).ic, 40) + (o ? '<span class="lk">' + o.name + '</span>' : '') + (it.nw ? '<span class="nw">N</span>' : '') + (it.g > 1 ? '<span class="nw" style="left:auto;right:2px;color:' + IG_C[it.g - 1] + '">' + it.g + '</span>' : '') + '</div>'; }).join('') + '</div>';
  return h + '<div class="note">' + S.inv.length + '/' + BAG_MAX + ' (필드 상자 포함 450개까지) · 숫자는 등급(1~10). 착용 중인 장비는 팔 수 없습니다.</div>'; }
window.selAll = () => { selMode = true; S.inv.forEach(it => { if (!ownerOf(it.id)) SEL.add(it.id); }); draw(); };
window.itClick = id => { if (selMode){ if (ownerOf(id)) return toast('착용 중인 장비입니다'); SEL.has(id) ? SEL.delete(id) : SEL.add(id); draw(); } else itemPop(id, 0); };
window.sellSel = () => { let v = 0, n = 0; for (const id of SEL){ const it = itemOf(id); if (!it || ownerOf(id)) continue; v += sellPrice(baseOf(it), it.s); n++; S.inv = S.inv.filter(x => x !== it); } S.orb += v; dq('orbget', v); dq('sell', n); SEL.clear(); selMode = false; snd('coin'); toast('아이템 ' + n + '개 매각 · 마석 +' + fmtc(v)); save(); draw(); };
// 퀘스트 (14장)
const regionDone = n => { const last = STAGES.filter(s => s.r === n - 1).pop(); return last && S.top > last.gi; };
const nqProg = q => q.id === 'q1' ? S.nc.q1 : q.id === 'q2' ? (regionDone(S.nq.q2) ? 1 : 0) : q.id === 'q3' ? S.nc.q3 : S.nc.q4;
const nqOK = q => nqProg(q) >= q.goal(S.nq[q.id]);
const dqDef = id => { const d = DQ.find(x => x[0] === id); return {id, n:d[1], goal:d[2], rw:d[3]}; };
const dqOK = id => { const d = dqDef(id); return !S.dq.done[id] && (S.dq.p[id] || 0) >= d.goal; };
function qReady(){ if (S.dq.day !== day()) dqRoll(); return NQ.filter(nqOK).length + S.dq.ids.filter(dqOK).length; }
const rwTxt = r => r.gold ? '골드 +' + fmt(r.gold) : r.orb ? '마석 +' + fmtc(r.orb) : r.crystal ? '보석 +' + r.crystal : '';
function pQuest(){ qReady(); let h = '<button class="btn qtop" onclick="claimAll()"' + (qReady() ? '' : ' disabled') + '>완료된 모든 퀘스트 보상 받기</button><div class="qsec">일반 퀘스트 · 계속 반복됩니다</div>';
  h += NQ.map(q => { const n = S.nq[q.id], g = q.goal(n), v = Math.min(nqProg(q), g), ok = nqOK(q); return '<div class="qr"><div class="qi">' + ic(16) + '</div><div class="qt"><b>Lv ' + n + '. ' + q.n + '</b>' + (typeof q.d === 'function' ? q.d(n) : q.d) + '<br><em>' + fmtc(v) + ' / ' + fmtc(g) + '</em></div><button class="btn' + (ok ? ' red' : '') + '" onclick="claimN(\'' + q.id + '\')"' + (ok ? '' : ' disabled') + '><b>' + q.rn(n) + '</b>보상 받기</button></div>'; }).join('');
  h += '<div class="qsec">일일 퀘스트 · 매일 4개, 하루 한 번</div>' + S.dq.ids.map(id => { const d = dqDef(id), v = Math.min(S.dq.p[id] || 0, d.goal), dn = S.dq.done[id], ok = dqOK(id); return '<div class="qr"' + (dn ? ' style="opacity:.45"' : '') + '><div class="qi">' + ic(2) + '</div><div class="qt"><b>' + d.n + '</b><em>' + fmtc(v) + ' / ' + fmtc(d.goal) + '</em></div><button class="btn' + (ok ? ' red' : '') + '" onclick="claimD(\'' + id + '\')"' + (ok ? '' : ' disabled') + '><b>' + rwTxt(d.rw) + '</b>' + (dn ? '완료' : '보상 받기') + '</button></div>'; }).join('');
  return h; }
function giveRw(r){ if (r.gold) S.gold += r.gold; if (r.orb) S.orb += r.orb; if (r.crystal) S.crystal += r.crystal; }
window.claimN = id => { const q = NQ.find(x => x.id === id); if (!nqOK(q)) return; const n = S.nq[id];
  if (id === 'q1') S.nc.q1 -= q.goal(n); if (id === 'q3'){ S.nc.q3 -= q.goal(n); S.crystal += Math.min(n, 27)*10 + 30; } if (id === 'q4'){ S.nc.q4 -= 5; S.crystal += 300; }
  if (id === 'q2') S.crystal += 100*n + 200; S.nq[id]++; snd('win'); save(); draw(); };
window.claimD = id => { if (!dqOK(id)) return; S.dq.done[id] = 1; giveRw(dqDef(id).rw); snd('win'); save(); draw(); };
window.claimAll = () => { let n = 0; for (const q of NQ) while (nqOK(q) && n < 60){ claimN(q.id); n++; } for (const id of S.dq.ids) if (dqOK(id)){ S.dq.done[id] = 1; giveRw(dqDef(id).rw); n++; } if (n) toast('보상 ' + n + '개를 받았습니다'); save(); draw(); };
// 상점 (13·16장)
function pShop(){ boardTick(); const b = S.board, left = Math.max(0, BOARD.free - (Date.now() - b.t));
  let h = '<div class="qsec">모집 게시판 <a href="#" onclick="oddsPop();return false" class="oddl">확률 보기</a></div><div class="brd">' + b.c.map((c, i) => '<div class="bc' + (c.done ? ' done' : '') + '" style="--gc:' + GRADE_C[c.g] + '"><img src="' + PORT[c.k] + '" alt=""><span class="bg">' + GRADE_N[c.g] + '</span><b>' + CLS[c.k].n + '</b><small>' + stars(CLS[c.k].tier) + '</small>' +
    (c.done ? '<button class="btn" disabled>계약함</button>' : '<button class="btn red" onclick="bContract(' + i + ')"' + (S.orb >= BOARD.cost(c.g) ? '' : ' disabled') + '><b>' + cico('orb') + fmtc(BOARD.cost(c.g)) + '</b>계약</button>') + '</div>').join('') + '</div>' +
    '<div class="brf"><span>새 후보까지 <b data-bt="1">' + hms(left) + '</b></span><button class="btn" onclick="bRefresh()"' + (S.crystal >= BOARD.refresh ? '' : ' disabled') + '>' + cico('crystal') + BOARD.refresh + ' 지금 새로 고침</button></div>';
  h += '<div class="qsec">특급 모집 <a href="#" onclick="oddsPop();return false" class="oddl">확률 보기</a></div><div class="elt"><div><b>높은 등급이 잘 나오는 모집</b><small>S 이상 확정까지 ' + (ELITE.pity - b.pity) + '회</small></div>' + [1, 10].map(n => '<button class="btn red" onclick="elite(' + n + ')"' + (S.crystal >= ELITE.cost*n ? '' : ' disabled') + '><b>' + cico('crystal') + fmtc(ELITE.cost*n) + '</b>' + n + '회</button>').join('') + '</div>';
  const d0 = BOXT[0]; h += '<div class="qsec">매일 보급 상자</div><div class="elt"><div><b>' + d0.n + '</b><small>보관 ' + S.dbox.n + '/99개 · 매일 1개' + (S.ticket ? '(+1)' : '') + ' · 계약서·아이템·재화</small></div>' + [1, 10].map(n => '<button class="btn' + (canBox(0, n) ? ' red' : '') + '" onclick="openBox(0,' + n + ')"' + (canBox(0, n) ? '' : ' disabled') + '><b>상자 ' + n + '개</b>열기</button>').join('') + '</div>';
  h += '<div class="qsec">마석 → 골드 환전</div><div class="pack">' + [[1000, 20000], [100000, 2250000], [10000000, 245000000]].map((p, i) => '<div style="opacity:1;cursor:pointer" onclick="exch(' + i + ')">' + ic(14, 1) + '골드 +' + fmt(p[1]) + '<small>마석 ' + fmt(p[0]) + '</small></div>').join('') + '</div>';
  h += '<div class="qsec">용병단 후원 (결제 상품 자리)</div><div class="note">줍는 골드·마석·보석 2배, 경험치 2배, 2배속, 매일 상자 2개. (안내문의 아이템 드랍 2배는 원작 코드에 없어 넣지 않음) 시험판이라 결제 없이 켜고 끌 수 있습니다.<br><button class="btn' + (S.ticket ? ' blue' : '') + '" onclick="S.ticket=!S.ticket;save();draw()">후원 ' + (S.ticket ? '켜짐' : '꺼짐') + '</button> <button class="btn" onclick="S.crystal+=1000;save();draw()">시험용 보석 +1000</button> <button class="btn" onclick="S.dun.raid.n=DUN_MAX;S.dun.mine.n=DUN_MAX;save();draw();toast(\'던전 입장 횟수 채움\')">시험용 던전 입장 채우기</button></div>';
  return h; }
const canBox = (i, n) => i === 0 ? S.dbox.n >= n : S.crystal >= BOXT[i].cost*n;
window.exch = i => { const p = [[1000, 20000], [100000, 2250000], [10000000, 245000000]][i]; if (S.orb < p[0]) return toast('마석이 부족합니다'); S.orb -= p[0]; S.gold += p[1]; snd('coin'); save(); draw(); };
function boxRoll(i){ const b = BOXT[i], R = []; let p = 1;
  while (R.length < 6){ if (!(R.length === 0 || chance(R.length === 1 ? 90/101 : 30/101))) break; const tier = roll(b.tierW) + 1, k = pick(TIER_CLS(tier)); let gr = roll(b.gradeW); if (i === 2 && gr < 2) gr = 2; if (CLS[k].free && gr === 0) gr = 1; R.push({t:'card', c:k, g:gr}); }
  let ni = 0; while (R.length < 6){ if (!(ni === 0 || chance(ni === 1 ? 50/101 : 5/101))) break; ni++; if (S.inv.length + R.filter(r => r.t === 'item').length >= BAG_MAX) continue; let it = makeItem(b.V, false, true); if (b.minG && baseOf(it).ty !== 'ac' && it.g < b.minG){ it.g = b.minG; it.s = gradeItem(baseOf(it), it.r, it.g); } R.push({t:'item', it}); }
  while (R.length < 6){ if (chance(2/3)) R.push({t:'gold', v:ri(b.gold[0], b.gold[1])}); else R.push({t:'orb', v:ri(b.orb[0], b.orb[1])}); } return R; }
let OB = null;
window.openBox = (i, n) => { if (!canBox(i, n)) return; if (i === 0) S.dbox.n -= n; else S.crystal -= BOXT[i].cost*n; S.nc.q4 += n; const R = []; for (let j = 0; j < n; j++) R.push(...boxRoll(i)); OB = {R, n:0, many:n > 1}; snd('click'); if (OB.many){ R.forEach(boxGet); OB.n = R.length; save(); } boxDraw(); };
function cardFace(r){ return '<div class="fc">' + (r.t === 'gold' ? ic(14, 1) + '<b style="color:#ffd24a">골드 +' + fmt(r.v) + '</b>' : r.t === 'orb' ? ic(12, 1) + '<b style="color:#ff9a4a">마석 +' + fmtc(r.v) + '</b>' : r.t === 'item' ? dcs(baseOf(r.it).ic, 64) + '<b style="color:' + IG_C[r.it.g - 1] + '">' + baseOf(r.it).n + '</b><span class="gray">등급 ' + r.it.g + ' · ' + (baseOf(r.it).ty === 'w' ? WF[baseOf(r.it).wf] : ITY[baseOf(r.it).ty]) + '</span>' : '<img src="' + MODEL[r.c] + '" alt=""><b style="color:' + GRADE_C[r.g] + '">' + CLS[r.c].n + ' ' + GRADE_N[r.g] + '</b><span style="color:#ffd24a;font-size:12px">' + '★'.repeat(CLS[r.c].tier) + ' 계약서</span>') + '</div>'; }
function boxDraw(){ const {R, n, many} = OB; if (many){ const c = R.filter(r => r.t === 'card'), it = R.filter(r => r.t === 'item'), gsum = R.filter(r => r.t === 'gold').reduce((a, r) => a + r.v, 0), osum = R.filter(r => r.t === 'orb').reduce((a, r) => a + r.v, 0);
    return pop('<h3>상자 ' + R.length/6 + '개 결과</h3><p style="text-align:center">계약서 ' + c.length + '장 · 아이템 ' + it.length + '개 · 골드 +' + fmt(gsum) + ' · 마석 +' + fmtc(osum) + '</p><div class="flip">' + c.concat(it).map(cardFace).join('').replace(/class="fc"/g, 'class="fc" style="width:104px;height:140px;font-size:11px"') + '</div><div class="row"><button class="btn" onclick="shut();draw()">닫기</button></div>'); }
  pop('<h3>' + (n < 6 ? '계약서를 확인하세요' : '획득') + '</h3><div class="flip">' + R.map((r, i) => i >= n ? '<div class="fc back">RED SCARF<br>CARD</div>' : cardFace(r)).join('') + '</div><div class="row">' + (n < 6 ? '<button class="btn red" onclick="boxNext()">계약서 확인 (' + n + '/6)</button><button class="btn" onclick="boxAll()">모두 확인</button>' : '<button class="btn" onclick="shut();draw()">닫기</button>') + '</div>'); }
function boxGet(r){ if (r.t === 'gold'){ S.gold += r.v; dq('goldget', r.v); } if (r.t === 'orb'){ S.orb += r.v; dq('orbget', r.v); } if (r.t === 'item'){ if (!addItem(r.it)) S.orb += sellPrice(baseOf(r.it), r.it.s); } if (r.t === 'card') S.cards[r.c][r.g]++; }
window.boxNext = () => { boxGet(OB.R[OB.n]); OB.n++; snd(OB.R[OB.n - 1].t === 'card' ? 'win' : 'coin'); if (OB.n >= 6) save(); boxDraw(); };
window.boxAll = () => { while (OB.n < 6){ boxGet(OB.R[OB.n]); OB.n++; } snd('win'); save(); boxDraw(); };
// 팝업·버튼
function pop(h){ const p = $('pop'); p.firstElementChild.innerHTML = h; p.style.display = 'flex'; }
window.shut = () => { $('pop').style.display = 'none'; };
$('pop').addEventListener('click', e => { if (e.target.id === 'pop' && !(OB && OB.n < 6 && !OB.many && $('pop').innerHTML.includes('boxNext'))) shut(); });
$('bPause').onclick = () => { paused = !paused; snd('click'); hud(); };
// 시험용 배속: 1 → 2 → 3 → 5 → 10 (원작은 2배속까지, 용병단 후원 필요)
const SPEEDS = [1, 2, 3, 5, 10];
$('bSpd').onclick = () => { S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length]; snd('click'); save(); hud(); toast('x' + S.speed + (S.speed > 2 ? ' (시험용)' : '')); };
$('bSet').onclick = () => pop('<h3>설정</h3><div class="row"><button class="btn" onclick="S.snd=!S.snd;save();shut()">소리 ' + (S.snd ? '끄기' : '켜기') + '</button></div><div class="row"><button class="btn red" onclick="pop(\'<h3>처음부터 다시</h3><p style=&quot;text-align:center&quot;>저장된 진행이 모두 지워집니다.</p><div class=&quot;row&quot;><button class=&quot;btn&quot; onclick=&quot;shut()&quot;>취소</button><button class=&quot;btn red&quot; onclick=&quot;localStorage.removeItem(KEY);location.reload()&quot;>지우기</button></div>\')">처음부터 다시</button></div><p class="gray" style="margin-top:10px">유닛 그림은 우리 기본 그림에 색만 바꾼 임시 그림, 몬스터·장비·광석은 Dungeon Crawl Stone Soup 타일(CC0).</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>');
$('bLog').onclick = () => { const L = party().map(u => [u, u.an.cur || 0]).sort((a, b) => b[1] - a[1]); pop('<h3>전투 기록</h3>' + L.map(([u, v]) => '<div class="anr"><span>' + u.name + ' <span class="gray">' + CLS[u.cls].n + ' Lv.' + u.lv + '</span></span><b>초당 ' + fmt(v) + '</b></div>').join('') + '<p class="gray">누적 처치 ' + fmtc(S.kills) + ' · 최고 진행 ' + (S.top ? stageName(STAGES[Math.min(S.top, STAGES.length) - 1]) + ' 클리어' : '없음') + '</p><div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
$('bArena').onclick = () => toast('결투장은 준비 중입니다');
// 나가기: 월드맵(지역·스테이지)과 던전
$('bExit').onclick = () => { if (B && B.mode !== 'stage') return pop('<h3>던전 나가기</h3><p style="text-align:center">지금 나가면 보상 없이 끝납니다.</p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="shut();startStage(S.stage,1)">나가기</button></div>');
  let h = '<h3>월드맵</h3><p class="gray" style="text-align:center">월드맵으로 나가면 지금 스테이지는 웨이브 1부터 다시 합니다</p>';
  REG.forEach((R, ri) => { const L = STAGES.filter(s => s.r === ri); if (L[0].gi > S.top) return; h += '<div class="qsec">' + (ri + 1) + '. ' + R[0] + '</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">' + L.map(s => '<button class="btn' + (s.gi === S.stage ? ' blue' : '') + '" style="height:36px;font-size:13px" onclick="goStage(' + s.gi + ')"' + (s.gi > S.top ? ' disabled' : '') + '>' + (ri + 1) + '-' + (s.s + 1) + (s.boss ? ' ☠' : '') + '</button>').join('') + '</div>'; });
  h += '<div class="qsec">던전 (8시간마다 1회 충전, 최대 ' + DUN_MAX + '회)</div>' + (S.top < DUN_OPEN ? '<p class="gray">지역 1을 깨면 열립니다.</p>' : '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px">' + ['raid', 'mine'].map(k => '<button class="btn" style="height:44px;font-size:12px;flex-direction:column;gap:0" onclick="dunTap(\'' + k + '\')"><b>' + DNAME[k] + ' 던전' + (k === 'raid' ? ' · ' + S.raidTier + '단계' : '') + '</b>입장 ' + S.dun[k].n + '/' + DUN_MAX + (S.dun[k].n < DUN_MAX ? ' · ' + hms(dunLeft(k)) : '') + '</button>').join('') + '</div>');
  pop(h + '<div class="row"><button class="btn" onclick="shut()">닫기</button></div>'); };
window.goStage = gi => { shut(); S.loop = 0; startStage(gi); save(); };
function dunInfo(k){ return '60초 동안 광맥 6개를 때립니다. 넣은 피해만큼 보상을 받습니다.<br>마석 = 피해 ÷ ' + MINE_ORB + ' · 골드 = 피해 ÷ ' + MINE_GOLD + ' · 보석 = ' + MINE_CRY + ' × log10(피해)'; }
const raidLine = t => { const d = raidTier(t), C = d.C; return MOB(d.boss[0]).n + ' 정예 Lv.' + fmtc(d.boss[1]) + ' · 골드 약 ' + fmt(5*120*C*1.1 + 120*d.mobs.reduce((a, k) => a + MOB(k).ratio, 0)/d.mobs.length*C*1.05) + ' · 마석 약 ' + fmtc(Math.round(66*C)) + ' · 보석 50~400 · 상자 3'; };
window.dunTap = k => { dunTick(); const n = S.dun[k].n, left = '남은 입장 ' + n + '/' + DUN_MAX + (n < DUN_MAX ? ' · 다음 충전 ' + hms(dunLeft(k)) : '') + ' · 8시간마다 1회 충전';
  if (k === 'raid'){ const t = S.raidTier;
    return pop('<h3>토벌 던전</h3><p style="text-align:center"><b>도전 ' + (t + 1) + '단계</b><br>' + raidLine(t + 1) + '<br><span class="gray">입장 1회를 씁니다. 실패하면 하루 한 번은 입장 횟수를 돌려받습니다' + (S.raidFree === day() ? ' (오늘은 이미 씀)' : '') + '.</span></p>' +
      (t ? '<p style="text-align:center"><b>소탕 ' + t + '단계</b> (깬 최고 단계)<br>' + raidLine(t) + '</p>' : '<p class="gray" style="text-align:center">1단계를 깨면 소탕(입장 1회로 보상 바로 받기)이 열립니다.</p>') + '<p class="gray" style="text-align:center">' + left + '</p>' +
      '<div class="row"><button class="btn" onclick="shut()">닫기</button>' + (t ? '<button class="btn blue" onclick="raidSweep()"' + (n > 0 ? '' : ' disabled') + '>소탕 ' + t + '단계</button>' : '') + '<button class="btn red" onclick="enterDungeon(\'raid\')"' + (n > 0 ? '' : ' disabled') + '>도전 ' + (t + 1) + '단계</button></div><p class="gray" style="text-align:center">도전하면 지금 스테이지는 웨이브 1부터 다시 합니다.</p>'); }
  pop('<h3>광산 던전</h3><p style="text-align:center">' + dunInfo(k) + '<br><span class="gray">' + left + '<br>들어가면 지금 스테이지는 웨이브 1부터 다시 합니다.</span></p><div class="row"><button class="btn" onclick="shut()">취소</button><button class="btn red" onclick="enterDungeon(\'mine\')"' + (n > 0 ? '' : ' disabled') + '>입장</button></div>'); };
$('bChest').onclick = () => { if (!B || !B.chests.length) return; let n = 0; const L = []; for (const c of B.chests){ const r = openChest(c); n++; if (r) L.push(r); } B.chests = []; snd('coin'); toast('상자 ' + n + '개 회수' + (L.length ? ' · ' + L.slice(0, 2).join(' · ') + (L.length > 2 ? ' 외' : '') : '')); save(); };

// ───────── 반복 ─────────
let last = 0, hudT = 0, saveT = 0, liveT = 0;
function live(){ if (PN === 'shop'){ const left = BOARD.free - (Date.now() - S.board.t); if (left <= 0){ draw(); return; } const bt = document.querySelector('[data-bt]'); if (bt) bt.textContent = hms(left); }
  document.querySelectorAll('[data-lv]').forEach(b => { const u = S.units.find(x => x.id === +b.dataset.lv); if (u) b.disabled = !buyN(u).ok; }); }
function frame(ts){ requestAnimationFrame(frame); const dt = Math.min(.05, (ts - last)/1000 || 0); last = ts;
  if (!paused) for (let i = 0; i < S.speed; i++) step(dt);
  render(); hudT -= dt; if (hudT <= 0){ hudT = .1; hud(); } liveT -= dt; if (liveT <= 0){ liveT = .5; if (PN) live(); if (PN === 'det' && DT === 'an') draw(); } saveT -= dt; if (saveT <= 0){ saveT = 5; save(); } }
function fit(){ let s = innerWidth/540, H = innerHeight/s; if (H < 860){ s = innerHeight/860; H = 860; } H = Math.min(1170, Math.floor(H)); const a = $('app');
  a.style.transform = 'scale(' + s + ')'; a.style.height = H + 'px'; a.style.left = (innerWidth - 540*s)/2 + 'px'; a.style.top = Math.max(0, (innerHeight - H*s)/2) + 'px';
  const fh = H - 66 - 64; if (fh !== FH){ FH = fh; $('field').style.height = FH + 'px'; cv.style.height = FH + 'px'; cv.height = FH*2; $('panel').style.height = (H - 36) + 'px'; g.imageSmoothingEnabled = false; } TW.y = FH - 140; goldTarget(); }
addEventListener('resize', fit); fit();
document.addEventListener('pointerdown', () => { if (!AC){ try { AC = new (window.AudioContext || window.webkitAudioContext)(); loadSfx(); } catch(e){} } }, {once:true});
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
loadImgs(() => { dunTick(); const i = DC.chest; $('bChest').firstElementChild.style.cssText = 'width:56px;height:56px;background-size:896px 504px;background-position:' + -(i % 16)*56 + 'px ' + -Math.floor(i/16)*56 + 'px'; if (S.dq.day !== day()) dqRoll(); startStage(S.stage, 1); hud(); requestAnimationFrame(frame); });
window.__dbg = {get S(){ return S; }, get B(){ return B; }, step, startStage, fresh:() => { fresh(); startStage(0); }};
