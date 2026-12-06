'use strict';
// ───────── 데이터 (전부 우리 수치. 스테이지·유물·용병은 표로 분리, 세이브에는 버전) ─────────
const VER = 10, KEY = 'redscarf-proto-v10';
const CW = 128, CH = 112, SC = .85, UK = SC/.625, ATK_D = .34, SK_D = .44, MATK_D = .78;
const CLS = {
  sword: {n:'검병', img:'sword', ax:.36, hp:95, at:9, as:.62, range:14, spd:165, hg:.05, ag:.045, melee:1, sk:'guard'},
  mage:  {n:'견습 마법사', img:'mage', ax:.36, hp:52, at:13, as:.95, range:150, spd:120, hg:.045, ag:.05, sk:'burst'},
};
const SKL = {
  guard: {n:'방패 세우기', cd:8}, spin: {n:'회전 베기', cd:6}, burst: {n:'별빛 폭발', cd:5.5}, frost: {n:'서리 화살', cd:9}, heal: {n:'치유의 빛', cd:8},
};
// 트리: 가운데 뿌리에서 상하좌우로 뻗는 마디 그래프. 이어진 마디를 찍어야 다음이 열린다. 스킬은 트리에서만 얻는다.
// t: s 작은 마디(여러 번) · k 스킬 마디 · K 핵심 마디. ic: 아이콘 번호. e: 1레벨당 효과. l: 이어진 마디.
const N = (id, x, y, t, ic, n, d, max, o, l) => Object.assign({id, x, y, t, ic, n, d, max, l}, o);
const TREE = {
  sword: [
    N('g1', -1, 0, 's', 0, '단련된 몸', '체력 +8%', 3, {e:{hp:8}}, ['root']), N('g2', -2, 0, 'k', 3, '방패 세우기', '[스킬] 5초 동안 받는 피해 절반, 몬스터가 나를 노림. 레벨당 지속 +0.5초', 5, {sk:'guard'}, ['g1']),
    N('g3', -3, 0, 's', 3, '버티기', '받는 피해 -5%', 3, {e:{dr:5}}, ['g2']), N('g4', -4, 0, 'K', 11, '반격 태세', '방패를 세운 동안 공격 +40%', 1, {f:'guardAtk'}, ['g3']), N('g5', -3, -1, 's', 0, '굳은살', '체력 +8%', 3, {e:{hp:8}}, ['g3']),
    N('b1', 0, -1, 's', 1, '날 세우기', '공격 +6%', 3, {e:{at:6}}, ['root']), N('b2', 0, -2, 'k', 4, '회전 베기', '[스킬] 주변 몬스터 전부에게 180% 피해. 레벨당 피해 +20%', 5, {sk:'spin'}, ['b1']),
    N('b3', 0, -3, 's', 2, '몰아치기', '공격 속도 +5%', 3, {e:{as:5}}, ['b2']), N('b4', 0, -4, 'K', 4, '두 바퀴', '회전 베기를 두 번 연속으로', 1, {f:'spin2'}, ['b3']), N('b5', -1, -3, 's', 1, '무게 싣기', '공격 +6%', 3, {e:{at:6}}, ['b3']),
    N('c1', 1, 0, 'k', 6, '증원', '출전 수 +1', 1, {e:{entry:1}}, ['root']), N('c2', 2, 0, 's', 7, '빠른 복귀', '재출전 -0.4초', 3, {e:{rsp:.4}}, ['c1']),
    N('c3', 3, 0, 'k', 6, '대규모 증원', '출전 수 +1', 1, {e:{entry:1}}, ['c2']), N('c4', 4, 0, 'K', 5, '돌격 나팔', '출전 직후 5초 동안 공격 속도 +50%', 1, {f:'rally'}, ['c3']), N('c5', 3, 1, 's', 0, '예비대', '체력 +8%', 3, {e:{hp:8}}, ['c3']),
    N('d1', 0, 1, 's', 2, '잰걸음', '이동 속도 +10%', 3, {e:{spd:10}}, ['root']), N('d2', 0, 2, 's', 1, '숙련', '공격 +6%', 3, {e:{at:6}}, ['d1']), N('d3', 0, 3, 'K', 11, '최후의 저항', '체력이 30% 아래일 때 공격 +60%', 1, {f:'lastStand'}, ['d2']),
    N('r1', -1, -1, 's', 0, '끈기', '체력 +8%', 3, {e:{hp:8}}, ['g1', 'b1']), N('r2', 1, -1, 's', 8, '빈틈 찌르기', '치명타 +4%', 3, {e:{cr:4}}, ['b1', 'c1']),
    N('r3', -1, 1, 's', 14, '숨 고르기', '초당 체력 1% 회복', 3, {e:{regen:1}}, ['g1', 'd1']), N('r4', 1, 1, 's', 2, '기동', '이동 속도 +10%', 3, {e:{spd:10}}, ['c1', 'd1']),
  ],
  mage: [
    N('f1', -1, 0, 's', 10, '긴 사거리', '사거리 +10', 3, {e:{range:10}}, ['root']), N('f2', -2, 0, 'k', 13, '서리 화살', '[스킬] 120% 피해, 3초 동안 몬스터 공격 속도 -40%. 레벨당 피해 +15%', 5, {sk:'frost'}, ['f1']),
    N('f3', -3, 0, 's', 9, '빠른 영창', '스킬 재사용 -7%', 3, {e:{cdr:7}}, ['f2']), N('f4', -4, 0, 'K', 15, '깨지는 얼음', '얼어붙은 몬스터가 받는 피해 +20%', 1, {f:'frostVuln'}, ['f3']), N('f5', -3, -1, 's', 1, '냉기 응축', '공격 +6%', 3, {e:{at:6}}, ['f3']),
    N('a1', 0, -1, 's', 1, '마력 집중', '공격 +6%', 3, {e:{at:6}}, ['root']), N('a2', 0, -2, 'k', 12, '별빛 폭발', '[스킬] 대상과 주변에 220% 피해. 레벨당 피해 +20%', 5, {sk:'burst'}, ['a1']),
    N('a3', 0, -3, 's', 8, '급소 조준', '치명타 +4%', 3, {e:{cr:4}}, ['a2']), N('a4', 0, -4, 'K', 17, '초신성', '별빛 폭발 피해 +80%', 1, {f:'burstUp'}, ['a3']), N('a5', -1, -3, 's', 1, '마력 증폭', '공격 +6%', 3, {e:{at:6}}, ['a3']),
    N('s1', 1, 0, 's', 0, '두꺼운 로브', '체력 +8%', 3, {e:{hp:8}}, ['root']), N('s2', 2, 0, 'k', 14, '치유의 빛', '[스킬] 주변 아군 체력 25% 회복. 레벨당 +3%', 5, {sk:'heal'}, ['s1']),
    N('s3', 3, 0, 'k', 6, '증원', '출전 수 +1', 1, {e:{entry:1}}, ['s2']), N('s4', 4, 0, 'K', 16, '축복', '치유받은 아군이 5초 동안 공격 +25%', 1, {f:'healBuff'}, ['s3']), N('s5', 3, 1, 's', 7, '빠른 복귀', '재출전 -0.4초', 3, {e:{rsp:.4}}, ['s3']),
    N('d1', 0, 1, 's', 2, '빠른 손', '공격 속도 +5%', 3, {e:{as:5}}, ['root']), N('d2', 0, 2, 's', 9, '주문 연구', '스킬 피해 +8%', 3, {e:{sk:8}}, ['d1']), N('d3', 0, 3, 'K', 17, '마력 폭주', '스킬 피해 +40%', 1, {e:{sk:40}}, ['d2']),
    N('r1', -1, -1, 's', 8, '집중', '치명타 +4%', 3, {e:{cr:4}}, ['f1', 'a1']), N('r2', 1, -1, 's', 0, '활력', '체력 +8%', 3, {e:{hp:8}}, ['a1', 's1']),
    N('r3', -1, 1, 's', 9, '암기', '스킬 재사용 -5%', 3, {e:{cdr:5}}, ['f1', 'd1']), N('r4', 1, 1, 's', 2, '손놀림', '공격 속도 +5%', 3, {e:{as:5}}, ['s1', 'd1']),
  ],
};
for (const c in TREE){ TREE[c].by = {}; TREE[c].forEach(n => TREE[c].by[n.id] = n); }
// 등급 3단계(우선). 영웅은 뽑기로 얻고, 다시 뽑으면 성급이 오른다.
const GR = [{n:'일반', c:'#b9adbb', m:1, p:75}, {n:'희귀', c:'#7fc0e8', m:1.5, p:21}, {n:'전설', c:'#ffcf6a', m:2.2, p:4}];
const HERO = {
  hagen: {n:'떠돌이 검객 하겐', cls:'sword', g:0, tint:[.95, .95, .95], p:{}, pd:'고유 효과 없음'},
  mira:  {n:'수습 점술사 미라', cls:'mage', g:0, tint:[.85, 1.12, .9], p:{}, pd:'고유 효과 없음'},
  rowan: {n:'철벽의 로완', cls:'sword', g:1, tint:[.78, .95, 1.32], p:{hp:30}, pd:'체력 +30%'},
  elda:  {n:'서리손 엘다', cls:'mage', g:1, tint:[.78, 1.05, 1.38], p:{as:20}, pd:'공격 속도 +20%'},
  kain:  {n:'붉은 목도리 카인', cls:'sword', g:2, tint:[1.32, .82, .82], p:{at:60, cr:10}, pd:'공격 +60%, 치명타 +10%'},
  vesper:{n:'별의 마녀 베스퍼', cls:'mage', g:2, tint:[1.3, 1.12, .68], p:{sk:50}, pd:'스킬 피해 +50%'},
};
const STAR_MAX = 5, ENTRY0 = {sword:2, mage:1}, PT_MAX = 40;
const MON = {
  ghoul:  {n:'묘지 구울', img:'ghoul_l', ax:.5, hp:130, at:11, as:1.2, range:16, spd:58, sc:1.5, cw:256, ch:224, tall:138},
  imp:    {n:'구울', img:'ghoul_l', ax:.5, hp:130, at:11, as:1.25, range:10, spd:74, sc:.62, cw:256, ch:224, tall:60, rad:26, mob:1},
  warden: {n:'묘지기', img:'warden_l', ax:.5, hp:130, at:13, as:1.6, range:22, spd:46, sc:1.5, cw:256, ch:224, tall:198, boss:1},
};
const STAR = [0, 1, 1.3, 1.7];
const HIRE_COST = 100;
// 원정 곡선: 단계 n 에 대해 적 체력 ~ n^1.75, 보상 ~ n^1.2 (환생이 필요해지도록 벌어지는 형태)
// 밸런스: 참고 자료의 곡선 모양을 따른다(값은 우리 것).
//  적 체력 ∝ 스테이지^1.8, 보상 ∝ 스테이지^1.2, 1스테이지는 웨이브마다 +25%(스테이지가 오를수록 웨이브 차이는 사라짐),
//  적 공격은 스테이지 3개마다 +1배, 보스 배율은 초반 낮고 이후 높게. 강화 비용 지수(1.25~1.75) > 보상 지수(1.2) → 환생이 필요해진다.
const BAL = {hpExp:1.65, goldExp:1.2, gold0:18, unitA:14, unitExp:1.25, tapA:5, tapExp:1.6, tapPow:1.35, tap0:8, eqExp:1.75, bossMul:st => st <= 10 ? 2 : 3, rebirthStage:5};
const STG = { // n = (스테이지-1)*10 + 웨이브
  hp: n => { const st = Math.ceil(n/10), w = (n - 1) % 10; return Math.pow(st, BAL.hpExp)*(1 + .25*w/st); },
  at: n => 1 + (Math.ceil(n/10) - 1)/3, gold: n => { const st = Math.ceil(n/10), w = (n - 1) % 10; return BAL.gold0*Math.pow(st, BAL.goldExp)*(1 + .1*w/st); },
  bossTime: 30,
};
const tapDmg = () => (Math.pow(S.tap, BAL.tapPow) + BAL.tap0)*(1 + rel(0)/100), tapCost = () => Math.round(Math.pow((S.tap + 1)*BAL.tapA, BAL.tapExp));
const ADD_MAX = 4, addCost = u => Math.round(300*Math.pow(2.5, u.add || 0)*(u.kind === 'hero' ? 1.5 : 1));
const lvCost = lv => Math.round(Math.pow((lv + 1)*BAL.unitA, BAL.unitExp));
const RELIC = [
  {n:'녹슨 종', d:'모든 용병 공격력', per:10, u:'%'},
  {n:'까마귀 깃', d:'모든 용병 체력', per:10, u:'%'},
  {n:'검은 동전', d:'금화 획득', per:15, u:'%'},
  {n:'모래시계', d:'보스 제한시간', per:3, u:'초'},
  {n:'붉은 실', d:'스킬 재사용 단축', per:4, u:'%', max:10},
  {n:'달빛 등불', d:'환생 후 시작 스테이지', per:1, u:'', max:8},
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
const INV_MAX = 40, eqName = it => RAR[it.r][0] + ' ' + EQK[it.k].n + ' Lv.' + (it.l || 1) + (it.p ? ' +' + it.p : '');
const eqVal = (it, st) => EQK[it.k][st] ? EQK[it.k][st][it.r]*(1 + it.p*.1)*(st === 'cr' || st === 'cdr' ? 1 : 1 + ((it.l || 1) - 1)*.04) : 0; // 장비 레벨 1당 +4%
const eqText = it => Object.keys(STN).filter(st => EQK[it.k][st]).map(st => STN[st] + ' +' + (Math.round(eqVal(it, st)*10)/10) + '%').join(' · ');
const eqScore = it => ['at', 'hp', 'cr', 'cdr'].reduce((a, st) => a + eqVal(it, st)*(st === 'cr' || st === 'cdr' ? 1.6 : 1), 0);
const upCost = it => Math.round(Math.pow((it.p + 1)*(5 + it.r*3)*(1 + ((it.l || 1) - 1)*.3), BAL.eqExp)) + 20, sellGold = it => Math.round(15*(it.r + 1)*(it.p + 1)*Math.pow(it.l || 1, 1.1));
const TG = {near:'가까운 적', weak:'체력 낮은 적', far:'먼 적', pack:'뭉친 적'};
const IFS = {always:'항상', hp50:'내 체력 50% 이하', n3:'적 3명 이상', boss:'보스가 있을 때'};
const NAMES = ['라일라','에덴','모르간','세실','빈센트','이졸데','다미안','루시아','카인','오필리아','테오','헤이즐','녹스','베로니카','아셀','미레유'];

// ───────── 저장 ─────────
let S;
function fresh(){ const s = {v:VER, gold:0, gem:300, soul:0, step:1, best:0, auto:true, speed:1, snd:true, nid:1, units:[], relic:[0,0,0,0,0,0,0,0], rebirth:0, rate:0, t:Date.now(), mul:1, q:0, top:0, c:{lv:0, hire:0, fury:0, macro:0, relic:0, tap:0, tree:0}, inv:[], iid:1, tap:1, qd:[]};
  for (const cls of ['sword', 'mage']) s.units.push({id:s.nid++, kind:'base', cls, lv:1, star:1, build:[], eq:{}}); return s; }
function load(){ try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === VER) return j; } catch(e){} return null; }
function save(){ try { if (!document.hidden) S.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch(e){} }
const rel = i => S.relic[i]*RELIC[i].per;
const itemOf = id => S.inv.find(i => i.id === id), ownerOf = id => S.units.find(u => Object.values(u.eq).includes(id));
const nameOf = u => u.kind === 'hero' ? HERO[u.hid].n : CLS[u.cls].n, gradeOf = u => u.kind === 'hero' ? HERO[u.hid].g : -1;
const points = u => Math.min(PT_MAX, u.lv - 1);
const lvOf = (u, id, n) => { let k = 0; const lim = n === undefined ? points(u) : n; for (let i = 0; i < u.build.length && i < lim; i++) if (u.build[i] === id) k++; return k; };
function tre(u){ const o = {e:{hp:0, at:0, cr:0, cdr:0, as:0, dr:0, range:0, entry:0, rsp:0, sk:0, regen:0, spd:0}, sk:[], skl:{}, f:{}}, cnt = {}; // 지금 레벨로 켜진 마디만
  for (const id of u.build.slice(0, points(u))) cnt[id] = (cnt[id] || 0) + 1;
  for (const id in cnt){ const n = TREE[u.cls].by[id], L = cnt[id]; if (n.e) for (const k in n.e) o.e[k] += n.e[k]*L; if (n.sk){ o.sk.push(n.sk); o.skl[n.sk] = L; } if (n.f) o.f[n.f] = 1; } return o; }
function stats(u){ const c = CLS[u.cls], L = u.lv - 1, T = tre(u), b = Object.assign({}, T.e), h = u.kind === 'hero' ? HERO[u.hid] : null, m = h ? GR[h.g].m*(1 + .15*(u.star - 1)) : 1;
  if (h) for (const k in h.p) b[k] = (b[k] || 0) + h.p[k];
  for (const k in u.eq){ const it = itemOf(u.eq[k]); if (it) for (const st of ['at', 'hp', 'cr', 'cdr']) b[st] += eqVal(it, st); }
  return {hp:Math.round(c.hp*(1 + c.hg*L)*m*(1 + rel(1)/100)*(1 + b.hp/100)), at:c.at*(1 + c.ag*L)*m*(1 + rel(0)/100)*(1 + b.at/100), cr:5 + rel(6) + b.cr, cdr:Math.min(60, rel(4) + b.cdr),
    as:c.as/(1 + b.as/100), range:c.range + b.range, dr:b.dr, skm:1 + b.sk/100, entry:(u.kind === 'hero' ? 1 : ENTRY0[u.cls] + b.entry) + (u.add || 0), rsp:Math.max(1, RESPAWN - b.rsp), sk:T.sk, skl:T.skl, f:T.f, regen:b.regen, spd:c.spd*(1 + b.spd/100)}; }
function dropItem(n, boss, sure){ if (!sure && !boss && Math.random() > .07) return null; const ks = Object.keys(EQK), k = ks[Math.floor(Math.random()*ks.length)], x = Math.random()*100 + (boss ? 30 : 0) + Math.min(15, n*.05), r = x > 96 ? 2 : x > 72 ? 1 : 0, it = {id:S.iid++, k, r, p:0, l:Math.ceil(n/10)};
  return it; }
const fmt = n => n >= 1e6 ? (n/1e6).toFixed(2) + 'M' : n >= 1e4 ? (n/1e3).toFixed(1) + 'K' : '' + Math.floor(n);

// ───────── 그림·소리 ─────────
const IMG = {}; let loaded = 0; const LIST = ['mage','sword','ghoul_l','warden_l','ground','icons','p_mage','p_sword','fx_slash','fx_boom','fx_burst','fx_bolt','fx_light','fx_spark','fx_zap','eq','bg_far','floor'];
function loadImgs(cb){ LIST.forEach(k => { const im = new Image(); im.onload = im.onerror = () => { if (im.width){ IMG[k] = im; if (k !== 'ground' && k !== 'icons' && k[1] !== '_' && k[2] !== '_') IMG[k + '_w'] = whiten(im); if (k === 'mage' || k === 'sword') IMG[k + '_k'] = darken(im); } if (++loaded === LIST.length){ heroArt(); fxArt(); mobArt(); cb(); } }; im.src = 's/' + k + '.png'; }); }
function mobArt(){ if (!IMG.ghoul_l) return; IMG.ghoul_r = tinted(IMG.ghoul_l, [1.32, .78, .74]); IMG.ghoul_b = tinted(IMG.ghoul_l, [.72, .9, 1.32]); IMG.ghoul_r_w = IMG.ghoul_b_w = IMG.ghoul_l_w; }
function tinted(im, t){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); try { const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4){ if (!p[i + 3]) continue; const mx = Math.max(p[i], p[i + 1], p[i + 2]), mn = Math.min(p[i], p[i + 1], p[i + 2]); if (mx < 40 || (p[i] > 150 && p[i] > p[i + 2] && mx - mn < 70)) continue; p[i] = Math.min(255, p[i]*t[0]); p[i + 1] = Math.min(255, p[i + 1]*t[1]); p[i + 2] = Math.min(255, p[i + 2]*t[2]); } x.putImageData(d, 0, 0); } catch(e){} return c; }
const PORT = {}, TINT = {v:[.8, .62, 1], c:[.5, .9, 1], g:[.62, 1, .6], y:[1, .86, .5], r:[1, .5, .45], w:[1, 1, 1]};
function mul(im, t){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(' + t.map(v => Math.round(v*255)).join() + ')'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); return c; }
function fxArt(){ for (const k of ['fx_bolt', 'fx_light', 'fx_slash']) if (IMG[k]) for (const t in TINT) IMG[k + ':' + t] = t === 'w' ? IMG[k] : mul(IMG[k], TINT[t]); }
// 효과 정의: 날아가는 그림(bolt)과 닿았을 때 그림(hit)을 색과 함께 조합한다. 새 스킬은 여기에 한 줄만 추가하면 된다.
const BOLT = {a:[0, 5], b:[5, 5], c:[10, 5], d:[15, 5]}, LIGHT = {orb:[0, 5], burst:[5, 5], cross:[10, 5], swirl:[15, 5], flare:[20, 5]};
const VFX = {
  magic: {bolt:'b', tint:'v', sc:.5, hit:'burst', hsc:.6},
  burst: {bolt:'d', tint:'v', sc:.95, hit:'flare', hsc:1.5, boom:'fx_burst'},
  frost: {bolt:'a', tint:'c', sc:.8, hit:'cross', hsc:1.2, spark:1},
};
const aim = t => t.side === 1 ? {x:PX(t.u, t.v), y:PY(t.u, t.v) - t.c.tall*.42} : {x:PX(t.u, t.v), y:PY(t.u, t.v) - 20*UK};
const light = (kind, tint, x, y, sc, d) => fx.push({k:'spr', img:'fx_light:' + tint, row:0, f0:LIGHT[kind][0], n:LIGHT[kind][1], cw:76, ch:76, x, y, t:0, d:d || .28, sc, add:1});
function shoot(e, t, vf, dur, fn){ const a = aim(e); B.proj.push({vf:VFX[vf], x:a.x + (e.flip ? -6 : 6), y:a.y - 8, sx:a.x + (e.flip ? -6 : 6), sy:a.y - 8, tg:t, t:0, d:dur, rot:0, fn}); }
function heroArt(){ for (const id in HERO){ const h = HERO[id], src = IMG[CLS[h.cls].img]; if (!src) continue; IMG['h_' + id] = tinted(src, h.tint); IMG['h_' + id + '_w'] = IMG[CLS[h.cls].img + '_w']; IMG['h_' + id + '_k'] = IMG[CLS[h.cls].img + '_k']; const pi = IMG['p_' + CLS[h.cls].img]; if (pi) try { PORT[id] = tinted(pi, h.tint).toDataURL(); } catch(e){} } }
const OUTL = [[-2, 0], [2, 0], [0, -2], [0, 2]];
function darken(im){ const c = whiten(im), x = c.getContext('2d'); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0b080e'; x.fillRect(0, 0, c.width, c.height); return c; }
function whiten(im){ const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); return c; }
const ANIM = {idle:[0, 6, 6], walk:[1, 6, 9], atk:[2, 6, 11], sk:[3, 6, 9], hit:[4, 3, 10], die:[5, 3, 6]};
const FRAMES = {mage:{idle:6, walk:8, atk:6, sk:6, hit:6, die:6}};
let AC = null; const BUF = {}, SLAST = {};
const SFX = {slash:['slash1','slash2','slash3', .5], hit:['hit1','hit2','hit3', .55], cast:['cast1','cast2', .45], boom:['boom1','boom2', .6], smash:['smash1','smash2', .7], die:['die1','die2', .6], roar:['roar1','roar2', .8], coin:['coin1','coin2','coin3', .4], up:['up1','up2', .55], click:['click1', .4], crit:['crit1', .6]};
function loadSfx(){ const names = new Set(); for (const k in SFX) SFX[k].slice(0, -1).forEach(n => names.add(n)); names.forEach(n => fetch('a/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); return new Promise((ok, no) => AC.decodeAudioData(b, ok, no)); }).then(d => BUF[n] = d).catch(() => {})); }
// 배경음악: 파일 앞뒤에 0.5초씩 같은 곡을 덧대 두었으므로, 0.25초 지점부터 곡 길이만큼만 돌리면 이음매가 없다
const MUS = {battle:[98.4615, .30], boss:[61.9355, .34]}, MB = {}; let musCur = null, musG = null, musS = null;
function loadBgm(){ for (const k in MUS) fetch('a/bgm_' + k + '.mp3').then(r => r.arrayBuffer()).then(b => { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); return new Promise((ok, no) => AC.decodeAudioData(b, ok, no)); }).then(d => MB[k] = d).catch(() => {}); }
function bgm(){ if (!AC || AC.state !== 'running') return; let want = !S.snd || document.hidden ? null : B && B.boss && B.phase === 'fight' ? 'boss' : 'battle'; if (want && !MB[want]) want = MB.battle ? 'battle' : null; if (want === musCur) return;
  const t = AC.currentTime; if (musS){ const g0 = musG, s0 = musS; g0.gain.cancelScheduledValues(t); g0.gain.setValueAtTime(g0.gain.value, t); g0.gain.linearRampToValueAtTime(0, t + .7); try { s0.stop(t + .75); } catch(e){} musS = musG = null; }
  musCur = want; if (!want) return; const s2 = AC.createBufferSource(), g2 = AC.createGain(); s2.buffer = MB[want]; s2.loop = true; s2.loopStart = .25; s2.loopEnd = .25 + MUS[want][0]; g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(MUS[want][1], t + (want === 'boss' ? .4 : 1.2)); s2.connect(g2); g2.connect(AC.destination); s2.start(t, .25); musS = s2; musG = g2; }
addEventListener('pointerdown', () => { if (AC && AC.state === 'suspended' && S.snd) AC.resume(); }, true);
function snd(type){ if (!S.snd) return; const now = performance.now(); if (now - (SLAST[type] || 0) < 55) return; SLAST[type] = now;
  const def = SFX[type]; if (def && AC){ const n = def[Math.floor(Math.random()*(def.length - 1))], b = BUF[n]; if (b){ try { if (AC.state === 'suspended') AC.resume(); const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = b; src.playbackRate.value = type === 'win' ? 1 : .92 + Math.random()*.16; g.gain.value = def[def.length - 1]; src.connect(g); g.connect(AC.destination); src.start(); } catch(e){} return; } }
  if (!{hit:1, slash:1, cast:1, boom:1, coin:1, up:1, die:1, win:1, lose:1}[type]) type = type === 'smash' || type === 'roar' ? 'boom' : 'hit';
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.connect(g); g.connect(AC.destination);
  const P = {hit:['square', 150, 60, .08, .05], slash:['sawtooth', 500, 120, .09, .04], cast:['triangle', 500, 1200, .25, .05], boom:['sawtooth', 120, 30, .35, .09], coin:['square', 900, 1400, .07, .03], up:['triangle', 400, 900, .2, .06], die:['square', 200, 40, .25, .05], win:['triangle', 500, 1000, .5, .07], lose:['sawtooth', 300, 60, .7, .06]}[type];
  o.type = P[0]; o.frequency.setValueAtTime(P[1], t); o.frequency.exponentialRampToValueAtTime(P[2], t + P[3]); g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(.0001, t + P[3]); o.start(t); o.stop(t + P[3] + .02); } catch(e){} }

// ───────── 전투 ─────────
// u: 전진 방향(화면 오른쪽 위), v: 가로 방향. 아군은 뒤에서, 적은 앞에서 보인다.
const PX = (u, v) => u, PY = (u, v) => v;
const homeOf = p => ({u:16 + p[0]*58, v:p[1]*60});
let B = null, fx = [], shake = 0, flash = 0, hold = 0, fury = 0, furyT = 0, stop = 0, combo = 0, comboT = 0;
const rnd = (a, b) => a + Math.random()*(b - a);
function mk(side, o){ return Object.assign({side, st:'idle', t:rnd(0, 1), hitT:0, aT:rnd(.2, .8), cd:rnd(1.5, 3), guard:0, alive:true, gone:false, fade:1, done:false}, o); }
let scroll = 0; const MARCH = 340, RESPAWN = 7, POST = {u:270, v:268}, SPAWN = i => ({u:270 + ((i*67 + 31) % 280 - 140) + rnd(-12, 12), v:Math.max(470, FH - OFF + 24) + (i % 3)*16});
const HSLOT = () => Math.min(4, 1 + Math.floor(Math.floor(S.top/10)/3)), power = u => { const s = stats(u); return s.hp*.2 + s.at*8; };
const squad = () => S.units.filter(u => u.kind === 'base').concat(S.units.filter(u => u.kind === 'hero').sort((a, b) => power(b) - power(a) || a.id - b.id).slice(0, HSLOT()));
const imgOf = u => u.kind === 'hero' ? 'h_' + u.hid : CLS[u.cls].img;
function setup(e){ const s = stats(e.un), r = e.mhp ? e.hp/e.mhp : 1; e.mhp = s.hp; e.hp = Math.round(s.hp*r); e.at = s.at; e.S = s; return e; }
function ally(un, k, i){ const c = CLS[un.cls], p = SPAWN(i); return setup(mk(0, {un, k, c, img:imgOf(un), ax:c.ax, u:p.u, v:p.v, rt:0, cds:{}, rally:0, buf:0, ang:(12 + (i*.618 % 1)*156)*Math.PI/180})); }
function sync(){ if (!B) return; const sq = squad(); let i = 0; // 출전 명단과 전투 중인 개체를 맞춘다
  B.ents.forEach(e => { if (e.side === 0 && (!sq.includes(e.un) || e.k >= stats(e.un).entry)) e.gone = true; }); B.ents = B.ents.filter(e => !e.gone);
  for (const un of sq){ const n = stats(un).entry; for (let k = 0; k < n; k++, i++) if (!B.ents.some(e => e.un === un && e.k === k)){ const e = ally(un, k, i); if (e.S.f.rally) e.rally = 5; B.ents.push(e); } } }
function startStep(n, retry){ // 웨이브마다 소환진에서 몬스터 무리가 쏟아진다. 10번째 웨이브는 보스. 전멸하면 같은 웨이브를 다시.
  const old = B ? B.ents.filter(e => e.side === 0) : [];
  B = {n, ents:old, proj:[], phase:'fight', t:0, boss:n % 10 === 0, limit:0, kills:0, gap:0}; sync();
  const w = waveOf(n), cnt = B.boss ? 4 : 6 + w, mb = MON.imp, k = 2 + (n % 2), P = [];
  B.q = B.qn = cnt; B.qt = .5; B.mhp = Math.round(mb.hp*STG.hp(n)*2.4/(B.boss ? 8 : cnt)); B.mat = mb.at*STG.at(n)*.5;
  for (let i = 0; i < k; i++) P.push({u:130 + (i + .5)*280/k + rnd(-30, 30), v:rnd(46, 96), a:0}); B.portals = P;
  B.march = retry ? 0 : MARCH;
  if (B.boss){ const m = MON.warden, hp = Math.round(m.hp*STG.hp(n)*BAL.bossMul(Math.ceil(n/10))); B.ents.push(mk(1, {c:m, img:m.img, ax:m.ax, mhp:hp, hp, at:m.at*STG.at(n), u:POST.u, v:POST.v - 50 - B.march, hu:POST.u, hv:POST.v - 50, boss:m.boss})); }
  if (w === 1 && !retry) log('스테이지 ' + stageOf(n) + ' 시작!'); if (B.boss) log('보스전이 시작되었습니다!', 1);
  if (B.boss){ B.limit = STG.bossTime + rel(3); say('보스 등장!', '제한시간 안에 적을 물리치세요'); shake = .4; snd('roar'); }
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
function decide(e){ if (e.side === 1) return {t:pickTarget(e, 'near'), a:'at'};
  const t = pickTarget(e, 'near'); if (!t) return {t:null}; for (const id of e.S.sk){ if ((e.cds[id] || 0) > 0) continue; if (id === 'heal' && !B.ents.some(x => x.side === 0 && x.alive && x.hp < x.mhp*.7 && dist(x, e) < 110)) continue; return {t, a:'sk', id}; } return {t, a:'at'}; }
const covered = un => false && !!un && !!un.pos && S.units.some(o => o !== un && o.pos && o.pos[1] === un.pos[1] && o.pos[0] > un.pos[0] && (!B || B.ents.some(e => e.un === o && e.alive)));
function setSt(e, st){ if (e.st !== st){ e.st = st; e.t = 0; } }
function hurt(src, t, mult){ if (!t.alive) return; let d = src.at*mult*rnd(.9, 1.1)*(src.side === 0 && furyT > 0 ? 1.3 : 1), crit = src.side === 0 && (src.S ? Math.random()*100 < src.S.cr : Math.random() < .08); if (crit) d *= 1.8; if (t.guard > 0) d *= .5;
  if (src.S){ if (src.guard > 0 && src.S.f.guardAtk) d *= 1.4; if (src.buf > 0) d *= 1.25; if (src.S.f.lastStand && src.hp < src.mhp*.3) d *= 1.6; } if (t.vuln > 0) d *= 1.2; if (t.S) d *= 1 - t.S.dr/100; d = Math.max(1, Math.round(d));
  t.hp -= d; if (t.side === 0) t.hitT = .18; else if (!(t.bcd > 0)){ t.hitT = .07; t.bcd = .3; } if (crit){ shake = Math.max(shake, .12); stop = Math.max(stop, .03); snd('crit'); } fx.push({k:'num', u:t.u + (t.side ? rnd(t.mob ? -10 : -30, t.mob ? 10 : 30) : 0), v:t.v, h:t.side ? t.c.tall*.75 + rnd(-20, 20) : 34, t:0, s:crit ? d + '!' : '' + d, c:src.tap ? '#ffb86a' : t.side ? (crit ? '#ffd87a' : '#f4ece0') : '#e0666f'}); fx.push({k:'spark', u:t.u + (t.side ? rnd(-20, 20) : 0), v:t.v, h:t.side ? t.c.tall*.4 + rnd(-25, 25) : 14, t:0});
  if (t.hp <= 0){ t.hp = 0; t.alive = false; t.rt = t.S ? t.S.rsp : RESPAWN; setSt(t, 'die'); snd('die');
    if (t.side === 1){ B.kills++; const it = (!t.mob || Math.random() < .15) ? dropItem(B.n, t.boss) : null; if (it){ drop('item', it, t.u, t.v); fx.push({k:'num', u:t.u, v:t.v, t:-.15, s:eqName(it), c:RAR[it.r][1]}); } fury = Math.min(100, fury + (t.boss ? 50 : t.mob ? 3 : 14)); combo++; comboT = 2.2; stop = Math.max(stop, t.boss ? .25 : .035); fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#f4e6c8', r:t.mob ? 18 : 30}); const g = STG.gold(B.n)*(t.boss ? 12 : t.mob ? 2.6/B.qn : 1)*(1 + rel(2)/100); drop('gold', g, t.u, t.v, t.boss ? 16 : t.mob ? 1 : 5); if (t.boss){ shake = .6; flash = .5; snd('boom'); for (let i = 0; i < 4; i++) fx.push({k:'spr', img:'fx_boom', row:0, n:12, cw:128, ch:128, u:t.u + rnd(-60, 60), v:t.v, h:rnd(20, 150), t:-i*.12, d:.6, sc:1.6}); } } }
  else if (t.side === 0 && t.st !== 'atk' && t.st !== 'sk') setSt(t, 'hit'); }
let rateAcc = 0, rateT = 0;
function gain(g){ S.gold += g; rateAcc += g; }
const DROPS = [], loot = () => S.loot || (S.loot = {gold:0, gem:0, items:[]});
function piece(k, x, y, it, val){ if (DROPS.length >= (k === 'item' ? 420 : 80)) return; DROPS.push({k, it, val, sx:x, sy:y, x:Math.max(30, Math.min(440, x + rnd(-95, 95))), y:Math.max(150, Math.min(388, y + rnd(-40, 80))), t:-Math.random()*.12, fly:-1}); }
function drop(k, amt, u, v, it){ const L = loot(), x = PX(u, v), y = PY(u, v); if (k === 'gold'){ L.gold += amt; rateAcc += amt; for (let i = 0; i < (it || 3); i++) piece('gold', x, y, null, amt/(it || 3)); } else if (k === 'gem'){ L.gem += amt; for (let i = 0; i < Math.min(6, amt); i++) piece('gem', x, y, null, amt/Math.min(6, amt)); } else { L.items.push(amt); piece('item', x, y, amt); } }
function collect(){ const L = loot(); if (!L.gold && !L.gem && !L.items.length) return; let sold = 0, got = 0; for (const it of L.items){ if (S.inv.length >= INV_MAX) sold += sellGold(it); else { S.inv.push(it); got++; } }
  const gold = Math.floor(L.gold + sold), P = []; S.gold += L.gold + sold; S.gem += L.gem; if (gold) P.push('금화 +' + fmt(gold)); if (L.gem) P.push('혼정 +' + L.gem); if (got) P.push('장비 ' + got + '개'); if (sold) P.push('가방 가득 · ' + (L.items.length - got) + '개 분해');
  let nn = 0; for (const p of DROPS) if (p.fly < 0){ p.fly = -Math.random()*.12 + 0; p.fly = 0; p.dl = Math.random()*.12; p.num = p.val && nn++ < 70; } S.loot = {gold:0, gem:0, items:[]}; fx.push({k:'sum', s:P.join('   '), t:0}); log('[획득] ' + P.join(' · '), 1); snd('coin'); save(); ui(); }
function awayPay(){ const sec = Math.min(8*3600, (Date.now() - S.t)/1000); S.t = Date.now(); if (sec < 60) return; const gold = Math.floor(sec*S.rate*.5), its = []; for (let i = 0; i < Math.min(8, Math.floor(sec/1800)); i++){ const it = dropItem(S.step, false, true); if (S.inv.length < INV_MAX){ S.inv.push(it); its.push(it); } }
  if (!gold && !its.length) return; S.gold += gold; const h = Math.floor(sec/3600), m = Math.floor(sec % 3600/60); save();
  pop('<h3>방치 보상</h3><p>' + (h ? h + '시간 ' : '') + m + '분 동안 용병단이 싸웠습니다.' + (sec >= 8*3600 ? '<br><small>방치 보상은 최대 8시간까지 쌓입니다</small>' : '') + '</p><p>' + ico('gold') + ' <b style="color:var(--gold)">+' + fmt(gold) + '</b></p>' + (its.length ? '<p>' + its.map(it => '<span style="color:' + RAR[it.r][1] + '">' + eqName(it) + '</span>').join('<br>') + '</p>' : '') + '<div class="row2"><button class="bt g" onclick="shut();ui()">받기</button></div>'); }
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else if (S) awayPay(); });
function step(dt){
  bgm(); if (!B) return; B.t += dt;
  rateT += dt; if (rateT > 10){ S.rate = S.rate*.7 + rateAcc/rateT*.3; rateAcc = rateT = 0; }
  furyT = Math.max(0, furyT - dt); if (hold > 0) hold -= dt; comboT -= dt; if (comboT <= 0) combo = 0;
  const mv = B.march > 0 ? Math.min(B.march, 400*dt) : 0; if (mv){ B.march -= mv; scroll += mv; for (const e of B.ents) if (e.side === 1 || !e.alive) e.v += mv; for (const f of fx) if (f.v != null) f.v += mv; else if (f.y != null && f.k !== 'tap') f.y += mv; }
  for (const e of B.ents){ e.t += dt; e.hitT = Math.max(0, e.hitT - dt); e.guard = Math.max(0, e.guard - dt); if (e.S && e.alive && e.S.regen && e.hp < e.mhp) e.hp = Math.min(e.mhp, e.hp + e.mhp*e.S.regen/100*dt); if (e.bcd > 0) e.bcd -= dt; if (e.slow > 0) e.slow -= dt; if (e.vuln > 0) e.vuln -= dt; if (e.buf > 0) e.buf -= dt; if (e.rally > 0) e.rally -= dt; if (e.cds) for (const id in e.cds) e.cds[id] -= dt*(furyT > 0 ? 3 : 1);
    if (!e.alive){ if (e.t > (e.side ? 1.5 : .45)) e.fade = Math.max(0, e.fade - dt*(e.side ? 1.6 : 3));
      if (e.side === 1){ if (e.fade <= 0) e.gone = true; }
      else { e.rt -= dt; if (e.rt <= 0){ const p = SPAWN(e.un.id*3 + e.k); e.alive = true; e.mhp = 0; setup(e); e.u = p.u; e.v = p.v; e.fade = 1; e.guard = 0; e.rally = e.S.f.rally ? 5 : 0; setSt(e, 'walk'); } }
      continue; }
    if (e.st === 'hit'){ if (e.t > .16) setSt(e, 'idle'); else continue; }
    if (e.st === 'atk' || e.st === 'sk'){ const dur = e.side ? MATK_D : e.st === 'sk' ? SK_D : ATK_D, at = dur*(e.side ? .62 : .5);
      if (!e.done && e.t >= at){ e.done = true; act(e); }
      if (e.t >= dur){ setSt(e, 'idle'); e.aT = Math.max(.02, (e.S ? e.S.as : e.c.as) - dur)*rnd(.9, 1.1); } continue; }
    if (e.side === 1){ // 몬스터: 등장한 뒤에는 노린 용병에게 걸어가서 때린다. 가끔 뒤에 있는 원거리 용병을 노린다.
      if (!e.in){ if (B.march > 0){ setSt(e, 'idle'); continue; } e.in = true; }
      e.aT -= dt*(e.slow > 0 ? .6 : 1); const L = foes(e); if (!L.length){ setSt(e, 'idle'); continue; }
      if (!e.tg || !e.tg.alive || e.tg.side !== 0 || e.pick){ e.pick = false; const g = L.filter(x => x.guard > 0), far = L.filter(x => !x.c.melee);
        e.tg = g.length ? g.reduce((a, b) => dist(e, a) <= dist(e, b) ? a : b) : far.length && Math.random() < (e.mob ? .2 : .45) ? far[Math.floor(Math.random()*far.length)] : L.reduce((a, b) => dist(e, a) <= dist(e, b) ? a : b); }
      const t = e.tg, d = dist(e, t), reach = e.c.range + (e.c.rad || (e.boss ? 74 : 50)); e.flip = t.u > e.u;
      if (d <= reach){ if (e.aT <= 0){ e.done = false; e.pick = true; setSt(e, 'atk'); } else if (e.st !== 'idle') setSt(e, 'idle'); }
      else { setSt(e, 'walk'); const sp = e.c.spd*(e.slow > 0 ? .6 : 1)*dt; e.u += (t.u - e.u)/d*sp; e.v += (t.v - e.v)/d*sp; e.u = Math.max(60, Math.min(480, e.u)); e.v = Math.max(30, Math.min(400, e.v)); }
      continue; }
    e.aT -= dt*(furyT > 0 ? 2 : 1)*(e.rally > 0 ? 1.5 : 1); const dc = decide(e), t = dc.t;
    if (B.march > 0 && B.phase === 'fight'){ const r = e.c.melee ? 118 : 176, tu = POST.u + Math.cos(e.ang)*r*1.25, tv = POST.v + 14 + Math.sin(e.ang)*r*.62, du = tu - e.u, dv = tv - e.v, d0 = Math.hypot(du, dv); setSt(e, 'walk'); if (d0 > 6){ const s2 = Math.min(d0, e.S.spd*.8*dt); e.u += du/d0*s2; e.v += dv/d0*s2; e.flip = Math.abs(du) > 8 ? du < 0 : e.flip; } continue; }
    if (!t || B.phase !== 'fight'){ const cu = POST.u - e.u, cv2 = POST.v + 40 - e.v, cd = Math.hypot(cu, cv2); if (cd > 190){ setSt(e, 'walk'); e.flip = cu < 0; e.u += cu/cd*e.S.spd*dt; e.v += cv2/cd*e.S.spd*dt; } else setSt(e, 'idle'); continue; }
    e.flip = t.u < e.u; const d = dist(e, t), rg = e.S.range + (t.c.rad || (t.boss ? 74 : 50));
    if (d <= rg && t.in){ if (e.aT <= 0){ e.tg = t; e.done = false; if (dc.a === 'sk'){ setSt(e, 'sk'); e.skc = dc.id; e.cds[dc.id] = SKL[dc.id].cd*(1 - e.S.cdr/100); fx.push({k:'num', u:e.u, v:e.v, t:-.05, s:SKL[dc.id].n, c:'#cdb6ff'}); } else setSt(e, 'atk'); } else if (e.st === 'walk') setSt(e, 'idle'); }
    else if (d <= rg){ setSt(e, 'idle'); }
    else { setSt(e, 'walk'); const s = e.S.spd*dt, q = rg - 8, du = t.u + Math.cos(e.ang)*q*1.1 - e.u, dv = t.v + Math.sin(e.ang)*q*.8 - e.v, d2 = Math.hypot(du, dv) || 1; e.u += du/d2*s; e.v += dv/d2*s; } }
  // 겹침 풀기
  const L = B.ents.filter(e => e.alive); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++){ const a = L[i], b = L[j], du = b.u - a.u, dv = b.v - a.v, d = Math.hypot(du, dv) || 1, m = a.side !== b.side ? ((a.boss || b.boss) ? 70 : (a.mob || b.mob) ? 30 : 46) : a.side ? 30 : 12, mm = a.side && b.side; if (d < m){ const p = (m - d)/2*.8; if (a.side === 0 || (mm && !a.boss)){ a.u -= du/d*p; a.v -= dv/d*p; } if (b.side === 0 || (mm && !b.boss)){ b.u += du/d*p; b.v += dv/d*p; } } }
  
  for (const p of B.proj){ p.t += dt; const k = Math.min(1, p.t/p.d);
    if (p.vf){ const a = aim(p.tg), nx = p.sx + (a.x - p.sx)*k, ny = p.sy + (a.y - p.sy)*k - Math.sin(k*Math.PI)*14; if (k < 1) p.rot = Math.atan2(ny - p.y, nx - p.x) || p.rot; p.x = nx; p.y = ny;
      if (k >= 1){ p.dead = true; const v = p.vf; light(v.hit, v.tint, a.x, a.y, v.hsc); if (v.spark && IMG.fx_spark) fx.push({k:'spr', img:'fx_spark', row:0, n:7, cw:32, ch:32, x:a.x, y:a.y, t:0, d:.35, sc:2.4, add:1}); if (v.boom) fx.push({k:'spr', img:v.boom, row:0, n:12, cw:128, ch:128, x:a.x, y:a.y, t:0, d:.5, sc:1.5}); p.fn(a); } continue; }
    if (k >= 1){ p.dead = true; p.fn(); } }
  B.proj = B.proj.filter(p => !p.dead); B.ents = B.ents.filter(e => !e.gone);
  for (const p of DROPS){ p.t += dt; if (p.fly >= 0) p.fly += dt; } for (let i = DROPS.length - 1; i >= 0; i--) if (DROPS[i].fly > .62) DROPS.splice(i, 1);
  for (const p of B.portals || []) p.a = B.q > 0 && B.march <= 0 ? Math.min(1, p.a + dt*3) : Math.max(0, p.a - dt*.7);
  for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < (f.k === 'sum' ? 1.9 : f.k === 'num' ? .8 : f.k === 'coin' ? .7 : f.k === 'ring' ? .5 : f.k === 'slash' ? .22 : f.k === 'tap' ? .32 : f.k === 'spr' ? f.d : f.k === 'claw' ? .34 : .25));
  shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);
  if (B.phase === 'fight'){
    if (B.boss){ B.limit -= dt; if (B.limit <= 0) return lose('시간 초과'); }
    if (B.march <= 0 && B.q > 0){ if (!B.shown){ B.shown = 1; if (!B.boss) say('웨이브 ' + waveOf(B.n), '', 1.1); } B.qt -= dt;
      if (B.qt <= 0 && B.ents.filter(e => e.side === 1 && e.alive).length < 14){ const p = B.portals[B.q % B.portals.length], m = MON.imp, im = ['ghoul_l', 'ghoul_r', 'ghoul_b'][(stageOf(B.n) + B.q) % 3];
        B.ents.push(mk(1, {c:m, img:IMG[im] ? im : 'ghoul_l', ax:m.ax, mhp:B.mhp, hp:B.mhp, at:B.mat, u:p.u + rnd(-14, 14), v:p.v + rnd(-5, 5), mob:1, in:true})); p.a = 1; fx.push({k:'ring', u:p.u, v:p.v, t:0, c:'#b56cff', r:30}); B.q--; B.qt = rnd(.22, .5); } }
    const al = B.ents.filter(e => e.side === 0); if (al.length && !al.some(e => e.alive)) return lose('전멸');
    if (B.q <= 0 && !B.ents.some(e => e.side === 1 && e.alive)) win(); }
  else { B.gap -= dt; if (B.gap <= 0) startStep(B.next, B.retry); } }
function act(e){ const t = e.tg; if (!t) return;
  if (e.st === 'sk'){ const k = e.skc, L = (e.S.skl[k] || 1) - 1, sm = e.S.skm;
    if (k === 'guard'){ e.guard = 5 + L*.5; const a = aim(e); light('orb', 'c', a.x, a.y, .8, .4); fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#c9d6ff', r:20}); snd('cast'); }
    if (k === 'spin'){ const go = () => { snd('slash'); const a = aim(e); for (let i = 0; i < 3; i++) fx.push({k:'spr', img:'fx_slash:y', row:i % 2, n:6, cw:128, ch:150, x:a.x, y:a.y, t:-i*.04, d:.24, sc:.9, add:1, rot:i*2.1}); fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#ffb89a', r:44}); for (const x of foes(e)) if (dist(x, e) < 80 + (x.boss ? 40 : 20)) hurt(e, x, (1.8 + L*.2)*sm); }; go(); if (e.S.f.spin2) B.proj.push({su:e.u, sv:e.v, u:e.u, v:e.v, h:0, tg:e, t:0, d:.18, hide:1, fn:go}); }
    if (k === 'burst'){ snd('cast'); shoot(e, t, 'burst', Math.max(.22, dist(e, t)/520), () => { snd('boom'); shake = Math.max(shake, .18); fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#cdb6ff', r:78}); for (const x of foes(e)) if (dist(x, t) < 110) hurt(e, x, (2.2 + L*.2)*sm*(e.S.f.burstUp ? 1.8 : 1)); }); }
    if (k === 'frost'){ snd('cast'); shoot(e, t, 'frost', Math.max(.2, dist(e, t)/560), () => { snd('hit'); t.slow = 3; if (e.S.f.frostVuln) t.vuln = 3; hurt(e, t, (1.2 + L*.15)*sm); }); }
    if (k === 'heal'){ snd('cast'); fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#9fe08a', r:90}); for (const x of B.ents) if (x.side === 0 && x.alive && dist(x, e) < 110){ const hv = x.mhp*(.25 + L*.03)*sm; x.hp = Math.min(x.mhp, x.hp + hv); if (e.S.f.healBuff) x.buf = 5; { const a = aim(x); light('swirl', 'g', a.x, a.y, .7, .45); } fx.push({k:'num', u:x.u, v:x.v, h:34, t:0, s:'+' + Math.round(hv), c:'#9fe08a'}); } }
    return; }
  if (e.c.melee || e.side === 1){ snd(e.side ? 'smash' : 'slash'); if (e.side === 0){ const m = {x:PX(t.u, t.v), y:PY(t.u, t.v) - t.c.tall*.2}, a = aim(e), dx = a.x - m.x, dy = a.y - m.y, dd = Math.hypot(dx, dy) || 1, r = Math.min(dd - 6, t.boss ? 34 : 24); fx.push({k:'spr', img:'fx_slash', row:Math.floor(Math.random()*3), n:6, cw:128, ch:150, x:m.x + dx/dd*r, y:m.y + dy/dd*r, t:0, d:.2, sc:.5, add:1, flip:e.u > t.u}); } else { fx.push({k:'claw', u:t.u, v:t.v, t:0, big:e.boss, a:Math.atan2(t.v - e.v, t.u - e.u)}); fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#d8c8b0', r:e.boss ? 60 : 34}); shake = Math.max(shake, e.boss ? .35 : .16); stop = Math.max(stop, e.boss ? .07 : .04); } if (e.boss){ shake = .25; fx.push({k:'ring', u:t.u, v:t.v, t:0, c:'#e0c9a0', r:46}); for (const x of foes(e)) if (dist(x, t) < 34) hurt(e, x, 1); } else if (t.alive && dist(e, t) < (e.S ? e.S.range + 90 : e.c.range + 90)) hurt(e, t, 1); }
  else { snd('cast'); shoot(e, t, 'magic', Math.max(.12, dist(e, t)/640), () => { snd('hit'); hurt(e, t, 1); }); } }
function win(){ const n = B.n, first = n > S.best, firstEver = n > S.top; if (first) S.best = n; if (firstEver){ S.top = n; drop('gem', B.boss ? 25 : 1, POST.u, POST.v - 20); if (n % 5 === 0 || B.boss) drop('item', dropItem(n, B.boss, true), POST.u, POST.v - 20); }
  if (B.boss){ say('스테이지 ' + Math.ceil(n/10) + ' 돌파', firstEver ? '혼정 +25' : ''); snd('win'); } else if (first) snd('coin');
  B.phase = 'gap'; B.gap = B.boss ? 1.4 : .35; B.keep = true; B.next = (S.auto && hold <= 0) ? n + 1 : n; S.step = B.next; save(); hud(); }
function lose(why){ say(why, '같은 웨이브에 다시 도전합니다'); snd('lose'); hold = 0; B.q = 0; S.fails = (S.fails || 0) + 1;
  B.ents.forEach((e, i) => { if (e.side === 1){ e.gone = true; return; } const p = SPAWN(i); e.alive = true; e.mhp = 0; setup(e); e.u = p.u; e.v = p.v; e.fade = 1; e.rt = 0; e.guard = 0; setSt(e, 'walk'); });
  B.phase = 'gap'; B.gap = 1.6; B.next = B.n; B.retry = 1; S.step = B.n; save(); hud(); }
let msgT = 0; function say(a, b, dur){ const m = document.getElementById('msg'); m.innerHTML = a + (b ? '<small>' + b + '</small>' : ''); m.classList.toggle('sm', !!dur && dur < 1.5); m.style.opacity = 1; msgT = dur || 1.8; }

// ───────── 그리기 ─────────
// 레트로 화면: 전투 장면을 절반 해상도(270×222)로 그린 뒤 정해 둔 색(66색)으로만 칠하고, 점을 4배로 키워 보여준다. 글자는 그 위에 선명하게 따로 그린다.
const cv = document.getElementById('cv'), G = cv.getContext('2d'); G.imageSmoothingEnabled = false;
let FH = 444, OFF = 0, BH = 70; const lo = document.createElement('canvas'); lo.width = 1080; lo.height = 888; const g = lo.getContext('2d'); g.imageSmoothingEnabled = false;
const PAL = '0b080e0c0a09140d0d16101a1812191a1513211d1a231a1b26115b28211e2822202f262c3229253327283626253b2f2a3c313642293142363d432383433a36453b35463a414932394aa8d84b3e454e31304fae5a51423c51444b544342584951591e5d5b473e5c473e5e504960505860e8d06940456c5b646d594e704a587058587653497971f87e675a854f7b8b5f6d8f5fe08fe6ff92745f976d7f9fe88aa78f7db03814b4ada3c29fa3c9a0ffd8433cd9b36af4e6c8ff8a70ffc14effd24affe9a8ffffff'.match(/.{6}/g).map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]), LUT = new Uint8Array(32768*3);
for (let i = 0; i < 32768; i++){ const r = (i >> 10 << 3) + 4, gg = ((i >> 5) & 31) * 8 + 4, b = (i & 31) * 8 + 4; let best = 0, bd = 1e9; for (let k = 0; k < PAL.length; k++){ const p = PAL[k], d = (r - p[0])**2*.3 + (gg - p[1])**2*.59 + (b - p[2])**2*.11; if (d < bd){ bd = d; best = k; } } LUT.set(PAL[best], i*3); }
const TXT = [], T = (s, x, y) => { const m = g.getTransform(); TXT.push([s, x + m.e/m.a, y + m.f/m.d, g.font, g.fillStyle, g.textAlign, g.globalAlpha]); };
// 전리품은 UI와 같은 아이콘을 선명하게 그린다(픽셀화 화면 위에 따로)
function drawDrops(c){ for (const p of DROPS){ if (p.t < 0) continue; let x, y, a = 1;
    if (p.fly >= 0){ const k = Math.max(0, Math.min(1, (p.fly - p.dl)/.3)); x = p.x; y = p.y - k*8; a = 1 - k; if (p.num && p.fly > p.dl){ const n = Math.min(1, (p.fly - p.dl)/.5); TXT.push(['+' + fmt(Math.max(1, Math.round(p.val))), x, y + OFF - 10 - n*18, '11px Galmuri11, monospace', p.k === 'gem' ? '#d9b8ff' : '#ffd24a', 'center', 1 - n*n]); } }
    else { const k = Math.min(1, p.t/.42); x = p.sx + (p.x - p.sx)*k; y = p.sy + (p.y - p.sy)*k - Math.sin(k*Math.PI)*46 - (k >= 1 ? Math.abs(Math.sin((p.t - .42)*9))*Math.max(0, 6 - (p.t - .42)*14) : 0); }
    const X = Math.round(x), Y = Math.round(y + OFF); c.globalAlpha = .3*a; c.fillStyle = '#000'; if (p.fly < 0) c.fillRect(X - 6, Math.round(p.y + OFF) + 7, 12, 2); c.globalAlpha = a;
    if (p.k === 'item'){ if (!IMG.eq) continue; c.fillStyle = RAR[p.it.r][1]; c.globalAlpha = a*(.35 + .2*Math.sin(B.t*5)); c.beginPath(); c.arc(X, Y, 13, 0, 7); c.fill(); c.globalAlpha = a; c.drawImage(IMG.eq, EQK[p.it.k].ic*32, 0, 32, 32, X - 12, Y - 12, 24, 24); }
    else c.drawImage(IMG.icons, CUR[p.k][1]*32, 0, 32, 32, X - 8, Y - 8, 16, 16); } c.globalAlpha = 1; }
function quant(top){ const d = g.getImageData(0, 0, lo.width, lo.height), p = d.data; for (let i = 0; i < p.length; i += 4){ if (top){ const a = p[i + 3]; if (a < 40){ p[i + 3] = 0; continue; } if (a > 150) p[i + 3] = 255; } const l = p[i]*.3 + p[i + 1]*.59 + p[i + 2]*.11, r = l + (p[i] - l)*1.45, q = l + (p[i + 1] - l)*1.45, b = l + (p[i + 2] - l)*1.45, j = ((r < 0 ? 0 : r > 255 ? 255 : r) >> 3 << 10 | (q < 0 ? 0 : q > 255 ? 255 : q) >> 3 << 5 | (b < 0 ? 0 : b > 255 ? 255 : b) >> 3)*3; p[i] = LUT[j]; p[i + 1] = LUT[j + 1]; p[i + 2] = LUT[j + 2]; } g.putImageData(d, 0, 0); }
function blit(){ G.setTransform(1, 0, 0, 1, 0, 0); G.imageSmoothingEnabled = false; G.drawImage(lo, 0, 0, 1080, FH*2); G.setTransform(2, 0, 0, 2, 0, 0); }
function floorLayer(){ g.save(); g.setTransform(1, 0, 0, 1, 0, 0);  G.setTransform(1, 0, 0, 1, 0, 0); G.clearRect(0, 0, 1080, FH*2); blit(); g.clearRect(0, 0, lo.width, lo.height); g.restore(); if (B) drawDrops(G); }
function present(){ g.save(); g.setTransform(1, 0, 0, 1, 0, 0);  g.restore(); blit();
  for (const t of TXT){ G.font = t[3]; G.fillStyle = t[4]; G.textAlign = t[5]; G.globalAlpha = t[6]; G.fillText(t[0], Math.round(t[1]/2)*2, Math.round(t[2]/2)*2); } G.globalAlpha = 1; TXT.length = 0; }
function drawEnt(e){ const im = IMG[e.img]; const X = Math.round(PX(e.u, e.v)), Y = Math.round(PY(e.u, e.v)), sc = e.c.sc || (e.un && e.un.kind === 'hero' ? .78*UK : SC);
  g.globalAlpha = .38*e.fade; g.fillStyle = '#05030a'; g.beginPath(); g.ellipse(X, Y + 1, e.boss ? 84 : e.mob ? 20 : e.side ? 46 : 8*UK, e.boss ? 30 : e.mob ? 7 : e.side ? 17 : 3.5*UK, 0, 0, 7); g.fill(); g.globalAlpha = e.fade;
  if (e.un && e.un.kind === 'hero' && e.alive){ g.globalAlpha = .75; g.strokeStyle = GR[HERO[e.un.hid].g].c; g.lineWidth = 1.5; g.beginPath(); g.ellipse(X, Y + 1, 11*UK, 5*UK, 0, 0, 7); g.stroke(); g.globalAlpha = e.fade; }
  if (!im){ g.fillStyle = e.side ? '#7a5a4a' : '#6a4a7a'; g.fillRect(X - 12, Y - 60, 24, 60); g.globalAlpha = 1; return; }
  const A = ANIM[e.st], nf = (FRAMES[e.img] && FRAMES[e.img][e.st]) || A[1]; let f = Math.floor(e.t*A[2]);
  if (e.st === 'idle' || e.st === 'walk') f %= nf; else if (e.st === 'atk' || e.st === 'sk'){ const p = Math.min(1, e.t/(e.side ? MATK_D : e.st === 'sk' ? SK_D : ATK_D)); f = Math.min(nf - 1, Math.floor((e.side ? (p < .5 ? p*.66 : .33 + (p - .5)*1.34) : p)*nf)); } else f = Math.min(nf - 1, f);
  let row = e.st === 'hit' && nf === 6 ? 4 : A[0], lx = 0, ly = 0, pop = 1;
  if (e.side === 1 && e.st === 'die'){ const k = Math.floor(e.t/.14); if (k < 3){ row = 4; f = k; } else { row = 5; f = Math.min(2, Math.floor((e.t - .42)/.2)); } }
  if ((e.st === 'atk' || e.st === 'sk') && e.tg){ const p = Math.min(1, e.t/(e.side ? MATK_D : ATK_D)), w = e.side ? (p < .5 ? -p*.5 : Math.sin(Math.min(1, (p - .5)/.5)*Math.PI)) : Math.sin(p*Math.PI), L = e.side ? (e.boss ? 34 : 24) : 5, a = Math.atan2(e.tg.v - e.v, e.tg.u - e.u); lx = Math.cos(a)*L*w*(e.flip ? -1 : 1); ly = Math.sin(a)*L*w; if (e.side) pop = 1 + .07*Math.max(0, w); }
  const cw = e.c.cw || CW, ch = e.c.ch || CH, s2 = sc*pop, dx = Math.round((X + lx - cw*e.ax*s2)/2)*2, dy = Math.round((Y + ly - (ch - 4)*s2)/2)*2;
  if (e.flip){ g.save(); g.translate(X, 0); g.scale(-1, 1); g.translate(-X, 0); }
  if (false){ const K = IMG[e.img + '_k']; g.globalAlpha = .85; for (const o of OUTL) g.drawImage(K, f*cw, row*ch, cw, ch, dx + o[0], dy + o[1], cw*s2, ch*s2); g.globalAlpha = e.fade; }
  g.drawImage(im, f*cw, row*ch, cw, ch, dx, dy, cw*s2, ch*s2); if (e.hitT > (e.side ? 0 : .12) && e.alive){ g.globalAlpha = e.side ? .16 : .45; g.drawImage(IMG[e.img + '_w'], f*cw, row*ch, cw, ch, dx, dy, cw*s2, ch*s2); g.globalAlpha = e.fade; }
  if (e.flip) g.restore();
  if (e.guard > 0){ g.globalAlpha = .5 + .2*Math.sin(B.t*10); g.strokeStyle = '#c9d6ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(X, Y - 1, 10*UK, 4.5*UK, 0, 0, 7); g.stroke(); }
  if (e.side === 0 && e.alive && furyT > 0){ g.globalAlpha = .55 + .25*Math.sin(B.t*14); g.strokeStyle = '#ffcf7a'; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y, 9*UK, 4*UK, 0, 0, 7); g.stroke(); }
  g.globalAlpha = 1;
  if (e.alive && e.side === 0 && e.hp < e.mhp){ const w = 22, top = Y - (e.img === 'mage' ? 45 : 39)*UK + 4; g.fillStyle = '#0b080e'; g.fillRect(X - w/2 - 1, top - 1, w + 2, 5); g.fillStyle = e.side ? '#b8404a' : '#86b56c'; g.fillRect(X - w/2, top, w*e.hp/e.mhp, 3); } }
function render(){ g.setTransform(2, 0, 0, 2, 0, 0); const sx = shake > 0 ? Math.round(rnd(-3, 3)*Math.min(1, shake*4)) : 0, sy = shake > 0 ? Math.round(rnd(-3, 3)*Math.min(1, shake*4)) : 0; g.translate(sx, sy);
  if (IMG.ground){ if (!IMG.ground2){ const c = document.createElement('canvas'); c.width = IMG.ground.width; c.height = IMG.ground.height*2; const x = c.getContext('2d'); x.drawImage(IMG.ground, 0, 0); x.translate(0, c.height); x.scale(1, -1); x.drawImage(IMG.ground, 0, 0); IMG.ground2 = c; }
    const o = Math.round(scroll) % 1104; for (let y = -58 - 1104 + o; y < FH + 8; y += 1104) g.drawImage(IMG.ground2, -6, y, 552, 1104); }
  g.translate(0, OFF);
  floorLayer();
  if (!B) return;
  if (tab === 'form'){ g.globalAlpha = .5; for (let x = 0; x < 3; x++) for (let y = 0; y < 4; y++){ const h = homeOf([x, y]); g.strokeStyle = '#c2a363'; g.lineWidth = 1; g.beginPath(); const q = (du, dv) => [PX(h.u + du, h.v + dv), PY(h.u + du, h.v + dv)]; let p = q(-26, -26); g.moveTo(p[0], p[1]); for (const d of [[26, -26], [26, 26], [-26, 26], [-26, -26]]){ p = q(d[0], d[1]); g.lineTo(p[0], p[1]); } g.stroke(); } g.globalAlpha = 1; }
  if (DROPS.some(p => p.fly < 0 && p.t > 5)){ g.globalAlpha = .55 + .35*Math.sin(B.t*4); g.font = '15px Galmuri11, monospace'; g.textAlign = 'center'; g.fillStyle = '#0b080e'; T('화면을 눌러 줍기', 271, FH - 13 - OFF); g.fillStyle = '#ffe9a8'; T('화면을 눌러 줍기', 270, FH - 14 - OFF); }
  g.globalAlpha = 1;
  for (const p of B.portals || []) if (p.a > .02){ const X = PX(p.u, p.v), Y = PY(p.u, p.v), k = 1 + .08*Math.sin(B.t*6 + p.u); g.globalAlpha = p.a*.85; g.fillStyle = '#1c0828'; g.beginPath(); g.ellipse(X, Y, 30*k, 11*k, 0, 0, 7); g.fill(); g.strokeStyle = '#a45cf0'; g.lineWidth = 3; g.stroke(); g.globalAlpha = p.a*.6; g.strokeStyle = '#e2c4ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(X, Y, 19*k, 6.5*k, 0, 0, 7); g.stroke(); g.globalAlpha = 1; }
  const L = B.ents.slice().sort((a, b) => (a.alive - b.alive) || (PY(a.u, a.v) - PY(b.u, b.v))); for (const e of L) drawEnt(e);
  g.globalCompositeOperation = 'lighter';
  for (const p of B.proj){ if (!p.vf || !IMG['fx_bolt:' + p.vf.tint]) continue; const v = p.vf, fr = BOLT[v.bolt], i = fr[0] + Math.floor(p.t*22) % fr[1], w = 80*v.sc; g.globalAlpha = 1;
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.drawImage(IMG['fx_bolt:' + v.tint], i*80, 0, 80, 80, -w*.62, -w/2, w, w); g.restore(); }
  for (const f of fx){ const X = PX(f.u, f.v), Y = PY(f.u, f.v);
    if (f.k === 'spark'){ const k = f.t/.25; g.globalAlpha = 1 - k; g.fillStyle = '#ffe9c0'; for (let i = 0; i < 6; i++){ const a = i*1.05 + f.u; g.fillRect(Math.round(X + Math.cos(a)*k*20), Math.round(Y - (f.h || 34) + Math.sin(a)*k*16), 3, 3); } }
    if (f.k === 'tap'){ const k = f.t/.32, r = 10 + k*16; g.globalAlpha = 1 - k; g.fillStyle = '#fff6e0'; g.beginPath(); for (let i = 0; i < 16; i++){ const a = f.a + i*Math.PI/8, rr = i % 2 ? r*.45 : r; g.lineTo(f.x + Math.cos(a)*rr, f.y + Math.sin(a)*rr*.8); } g.fill(); g.strokeStyle = '#ffe2b0'; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, r + 12, f.a, f.a + 4.2); g.stroke(); }
    if (f.k === 'ring'){ const k = f.t/.5; g.globalAlpha = (1 - k)*.9; g.strokeStyle = f.c; g.lineWidth = 3*(1 - k) + 1; g.beginPath(); g.ellipse(X, Y - 4, f.r*k*.95 + 4, (f.r*k*.95 + 4)*.5, 0, 0, 7); g.stroke(); g.globalAlpha = (1 - k)*.25; g.fillStyle = f.c; g.fill(); }
    if (f.k === 'claw'){ const k = f.t/.34, R0 = f.big ? 74 : 48; g.globalAlpha = (1 - k)*(1 - k); for (let i = -1; i <= 1; i++){ g.strokeStyle = i ? '#ffb89a' : '#fff4e6'; g.lineWidth = (f.big ? 9 : 6)*(1 - k) + 1; g.beginPath(); g.arc(X - Math.cos(f.a)*R0*.55, Y - 10 - Math.sin(f.a)*R0*.55 + i*(f.big ? 13 : 9), R0, f.a - .95 + k*.5, f.a + .95 - k*.3); g.stroke(); } }
    if (f.k === 'slash'){ const k = f.t/.22; g.globalAlpha = 1 - k; g.strokeStyle = '#f4ece0'; g.lineWidth = 3; g.beginPath(); g.arc(X - 6, Y - (f.h || 30), f.h ? 34 : 22, -1.2 + k*1.5, .3 + k*1.5); g.stroke(); } }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const f of fx) if (f.k === 'spr' && f.t >= 0 && IMG[f.img]){ const i = (f.f0 || 0) + Math.min(f.n - 1, Math.floor(f.t/f.d*f.n)), w = f.cw*f.sc, h = f.ch*f.sc, X = f.x !== undefined ? f.x : PX(f.u, f.v), Y = f.y !== undefined ? f.y : PY(f.u, f.v) - (f.h || 0);
    g.globalCompositeOperation = f.add ? 'lighter' : 'source-over'; g.save(); g.translate(X, Y); if (f.flip) g.scale(-1, 1); if (f.rot) g.rotate(f.rot); g.drawImage(IMG[f.img], i*f.cw, f.row*f.ch, f.cw, f.ch, -w/2, -h/2, w, h); g.restore(); }
  g.globalCompositeOperation = 'source-over';
  for (const f of fx){ const X = PX(f.u, f.v), Y = PY(f.u, f.v);
    if (f.k === 'coin' && f.t > 0){ const k = f.t/.7, x = X + f.dx*k, y = Y - 20 + f.dy*k + 160*k*k - 60*k; g.globalAlpha = 1 - k*k; if (IMG.icons) g.drawImage(IMG.icons, 0, 0, 32, 32, Math.round(x - 8), Math.round(y - 8), 16, 16); else { g.fillStyle = '#e0c06a'; g.fillRect(x - 3, y - 3, 6, 6); } }
    if (f.k === 'sum'){ const k = f.t/1.9, a = k < .08 ? k/.08 : k > .75 ? (1 - k)/.25 : 1, y = BH + 58 - OFF - Math.min(1, f.t/.25)*14; g.globalAlpha = a; g.font = '19px Galmuri11, monospace'; g.textAlign = 'center'; const w = g.measureText(f.s).width + 28; g.fillStyle = 'rgba(11,8,14,.78)'; g.fillRect(270 - w/2, y - 21, w, 30); g.fillStyle = '#d9b36a'; g.fillRect(270 - w/2, y - 21, w, 2); g.fillRect(270 - w/2, y + 7, w, 2); g.fillStyle = '#ffe9a8'; T(f.s, 270, y); continue; }
    if (f.k === 'num'){ const k = f.t/.8; g.globalAlpha = 1 - k*k; const big = f.s.endsWith('!'); g.font = (big ? 22 : 15) + 'px Galmuri11, monospace'; g.textAlign = 'center'; g.fillStyle = '#0b080e'; T(f.s, X + 1, Y - (f.h || 50) - k*26 + 1); g.fillStyle = f.c; T(f.s, X, Y - (f.h || 50) - k*26); } }
  if (combo >= 3){ g.globalAlpha = Math.min(1, comboT); g.textAlign = 'right'; g.font = '26px Galmuri11, monospace'; g.fillStyle = '#0b080e'; T(combo + ' 연속', 440, BH + 32 - OFF); g.fillStyle = '#e8d49a'; T(combo + ' 연속', 438, BH + 30 - OFF); }
  g.globalAlpha = 1; if (flash > 0){ g.fillStyle = 'rgba(255,240,220,' + flash*.6 + ')'; g.fillRect(-6, -6 - OFF, 552, FH + 12); } present(); }

// ───────── 화면 ─────────
const $ = id => document.getElementById(id); let tab = 'unit';
const por = u => '<i class="po" style="background-image:url(' + (u.kind === 'hero' && PORT[u.hid] ? PORT[u.hid] : 's/p_' + CLS[u.cls || u].img + '.png') + ')"></i>';
const short = u => u.kind === 'hero' ? HERO[u.hid].n.split(' ').pop() : CLS[u.cls].n;
const tag = u => u.kind === 'hero' ? '<span class="gr" style="color:' + GR[gradeOf(u)].c + ';border-color:' + GR[gradeOf(u)].c + '">' + GR[gradeOf(u)].n + '</span> ' + stars(u.star) : '<span class="gr">기본</span>';
const stars = n => '<span class="star">' + '★'.repeat(n) + '</span>';
const placed = () => squad();
const CUR = {gold:['금화', 0], gem:['혼정', 1], soul:['혼석', 2]};
const ico = (k, l) => '<i class="ic' + (l ? ' l' : '') + '" style="background-position:' + (-(l ? 32 : 16)*CUR[k][1]) + 'px 0"></i>';
const stageOf = n => Math.ceil(n/10), waveOf = n => (n - 1) % 10 + 1;
// 기록 줄: 전투 화면 왼쪽 아래에 최근 일을 쌓는다
const LOG = []; function log(t, hi){ LOG.push([t, hi]); if (LOG.length > 4) LOG.shift(); $('log').innerHTML = LOG.map((l, i) => '<div class="' + (l[1] || i === LOG.length - 1 ? 'hi' : '') + '">' + l[0] + '</div>').join(''); }
// 임무
const Q = [
  {t:'전투 화면을 20번 눌러 공격하기', n:20, v:() => S.c.tap, r:['gold', 150]},
  {t:'용병을 3번 강화하기', n:3, v:() => S.c.lv, r:['gem', 50]},
  {t:'트리에 점수 3번 찍기 (용병 줄의 트리 버튼)', n:3, v:() => S.c.tree, r:['gem', 50]},
  {t:'영웅 뽑기', n:1, v:() => S.c.hire, r:['gem', 50]},
  {t:'영웅 3명 모으기', n:3, v:() => S.units.filter(u => u.kind === 'hero').length, r:['gem', 100]},
  {t:'스테이지 2 돌파', n:20, v:() => S.top, r:['gem', 50]},
  {t:'장비 장착하기', n:1, v:() => S.units.reduce((a, u) => a + Object.keys(u.eq).length, 0), r:['gem', 50]},
  {t:'장비 강화하기', n:1, v:() => S.inv.reduce((a, it) => a + it.p, 0), r:['gem', 50]},
  {t:'총공격 써 보기', n:1, v:() => S.c.fury, r:['gold', 400]},
  {t:'스테이지 5 돌파', n:50, v:() => S.top, r:['gem', 100]},
  {t:'환생하기', n:1, v:() => S.rebirth, r:['soul', 3]},
  {t:'유물 3번 강화하기', n:3, v:() => S.c.relic, r:['gem', 100]},
  {t:'스테이지 10 돌파', n:100, v:() => S.top, r:['gem', 200]},
  {t:'스테이지 20 돌파', n:200, v:() => S.top, r:['gem', 300]},
];
const qReady = () => Q.filter((q, i) => !S.qd[i] && q.v() >= q.n).length;
window.claim = i => { const q = Q[i]; if (!q || S.qd[i] || q.v() < q.n) return; S.qd[i] = 1; S[q.r[0]] += q.r[1]; snd('coin'); log('[임무 완료] ' + q.t + ' · ' + CUR[q.r[0]][0] + ' +' + q.r[1], 1); save(); ui(); };
window.claimAll = () => { Q.forEach((q, i) => { if (!S.qd[i] && q.v() >= q.n){ S.qd[i] = 1; S[q.r[0]] += q.r[1]; } }); snd('coin'); save(); ui(); };
window.go = t => { if (t === 'relic' && !relicOpen()){ toast('유물은 스테이지 ' + BAL.rebirthStage + ' 보스를 쓰러뜨리면 열립니다'); return; } if (t){ tab = t; ui(); } };
function toast(t){ const m = $('msg'); m.innerHTML = '<small>' + t + '</small>'; m.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => m.style.opacity = 0, 1600); }

const AREA = ['버려진 묘지', '무너진 예배당', '달빛 납골당', '검은 숲길', '가시 성벽'];
function hud(){ if (!B) return; const st = stageOf(B.n), w = waveOf(B.n), el = $('stg'); el.className = B.boss ? 'boss' : '';
  el.children[0].textContent = '스테이지 ' + st; el.children[1].textContent = AREA[(st - 1) % AREA.length] + ' · ' + (B.boss ? '보스전' : '웨이브 ' + w + '/10'); el.children[2].firstChild.style.width = Math.min(100, (w - 1)/9*100) + '%'; }
$('stg').onclick = () => { if (!B) return; const st = stageOf(B.n), mx = stageOf(S.top + 1);
  pop('<h3>스테이지</h3><p>지금 스테이지 ' + st + ' · 갈 수 있는 곳 ' + mx + '까지</p><div class="row2"><button class="bt" ' + (st > 1 ? '' : 'disabled') + ' onclick="shut();gotoStage(' + (st - 1) + ')">‹ 스테이지 ' + (st - 1 || 1) + '</button><button class="bt" ' + (st < mx ? '' : 'disabled') + ' onclick="shut();gotoStage(' + (st + 1) + ')">스테이지 ' + (st + 1) + ' ›</button></div><div class="row2"><button class="bt" onclick="shut()">닫기</button></div>'); };
window.gotoStage = st => { const mx = stageOf(S.top + 1); if (st < 1 || st > mx) return; hold = 0; B.ents.forEach(e => { if (e.side === 1) e.gone = true; }); B.ents = B.ents.filter(e => !e.gone); S.step = (st - 1)*10 + 1; startStep(S.step); save(); };
function buy(u){ const want = S.mul || 9999; let n = 0, cost = 0, g = S.gold; while (n < want){ const c = lvCost(u.lv + n); if (g < c) break; g -= c; cost += c; n++; } return n ? {n, cost, ok:true} : {n:1, cost:lvCost(u.lv), ok:false}; }
const atAt = (u, n) => { u.lv += n; const a = stats(u).at; u.lv -= n; return a; }, f1 = v => v < 100 ? String(Math.round(v*10)/10) : fmt(v);
function rows(){ // 용병 줄의 움직이는 값(버튼, 다음 값, 상태)만 갱신
  document.querySelectorAll('[data-up]').forEach(b => { const u = S.units.find(x => x.id === +b.dataset.up); if (!u) return; const r = buy(u); b.disabled = !r.ok; b.className = 'bt up' + (r.ok ? ' g' : ''); const k = r.n + ':' + r.cost; if (b.dataset.k !== k){ b.dataset.k = k; b.innerHTML = '강화 +' + r.n + '<small>' + ico('gold') + ' ' + fmt(r.cost) + '</small>';
      const nx = document.querySelector('[data-nx="' + u.id + '"]'); if (nx) nx.innerHTML = '공격 <em>' + f1(stats(u).at) + '</em> → <em class="nx">' + f1(atAt(u, r.n)) + '</em>'; } });
  document.querySelectorAll('[data-st]').forEach(d => { const u = S.units.find(x => x.id === +d.dataset.st), L = B && u ? B.ents.filter(e => e.un === u) : []; let t;
    if (!L.length) t = '대기 · 영웅 자리 없음'; else { const al = L.filter(e => e.alive); t = al.length ? '출전 ' + al.length + '/' + L.length : '재출전 ' + Math.max(0, Math.min(...L.map(e => e.rt))).toFixed(1) + '초'; }
    if (d.textContent !== t) d.textContent = t; });
  document.querySelectorAll('[data-add]').forEach(b => { const u = S.units.find(x => x.id === +b.dataset.add); if (!u) return; const mx = (u.add || 0) >= ADD_MAX, c = addCost(u), k = mx ? 'm' : c + ':' + (S.gold >= c); b.disabled = mx || S.gold < c; if (b.dataset.k !== k){ b.dataset.k = k; b.innerHTML = mx ? '인원<small>최대</small>' : '+1명<small>' + ico('gold') + ' ' + fmt(c) + '</small>'; } });
  const a = $('upAll'); if (a) a.disabled = !squad().some(u => S.gold >= lvCost(u.lv)); }
window.addOne = id => { const u = S.units.find(x => x.id === id); if (!u || (u.add || 0) >= ADD_MAX) return; const c = addCost(u); if (S.gold < c) return; S.gold -= c; S.spent = (S.spent || 0) + c; u.add = (u.add || 0) + 1; snd('up'); save(); log('[인원] ' + nameOf(u) + ' 한 명 추가 · 출전 ' + stats(u).entry + '명', 1); ui(); };
// 출전 용병 초상 줄: 스킬 대기시간이 차오르고 준비되면 금색 테두리
function sqRow(){ const el = $('squad'); if (el.dataset.k) return; el.dataset.k = 1;
  el.innerHTML = '<div class="cc"><i class="ui s" style="background-position:-420px 0" aria-hidden="true"></i><b id="gold">0</b></div><div class="cc"><i class="ui s" style="background-position:-360px 0" aria-hidden="true"></i><b id="gem">0</b></div><span style="flex:1"></span>'; const sd = $('side'); el.appendChild(sd); el.insertAdjacentHTML('beforeend', '<button class="bt" id="bFold" onclick="fold()" aria-label="목록 접고 펴기">' + ($('stage').classList.contains('fold') ? '▲' : '▼') + '</button>'); }
window.fold = () => { const st = $('stage'); st.classList.toggle('fold'); const b = $('bFold'); if (b) b.textContent = st.classList.contains('fold') ? '▲' : '▼'; fit(); };
// 지금 할 임무 한 줄
function qchip(){ const el = $('qchip'), i = Q.findIndex((q, k) => !S.qd[k] && q.v() >= q.n); if (i < 0){ el.style.display = 'none'; el.dataset.k = ''; return; } const q = Q[i], v = Math.min(q.n, q.v()), ok = v >= q.n, k = i + ':' + v;
  if (el.dataset.k === k) return; el.dataset.k = k; el.style.display = 'flex'; el.className = ok ? 'ok' : '';
  el.innerHTML = '<span class="sl"><i class="ui s" style="background-position:' + (q.r[0] === 'gold' ? -420 : q.r[0] === 'gem' ? -360 : -390) + 'px 0"></i></span><div><b>임무 완료 · 눌러서 받기</b>' + CUR[q.r[0]][0] + ' +' + q.r[1] + '</div>'; }
$('qchip').onclick = () => { const i = Q.findIndex((q, k) => !S.qd[k] && q.v() >= q.n); if (i >= 0 && Q[i].v() >= Q[i].n) claim(i); else go('quest'); };
const relicOpen = () => S.rebirth > 0 || S.soul > 0 || S.top >= BAL.rebirthStage*10;
function tick(){ sqRow(); $('gold').textContent = fmt(S.gold); $('gem').textContent = fmt(S.gem);
  const P = [], pl = $('plates'); if (B && B.phase === 'fight'){ for (const e of B.ents) if (e.side === 1 && e.alive && e.boss) P.push([e.c.n, fmt(e.hp), e.hp/e.mhp]); const rem = B.ents.filter(e => e.side === 1 && e.alive && !e.boss).length + (B.q || 0); if (!B.boss && rem) P.push(['남은 적', rem + ' / ' + B.qn, rem/B.qn]); }
  const key = P.map(p => p[0]).join(); if (pl.dataset.k !== key){ pl.dataset.k = key; pl.innerHTML = P.map(p => '<div class="plt"><u></u><span>' + p[0] + '</span><em></em></div>').join(''); }
  P.forEach((p, i) => { const d = pl.children[i]; if (!d) return; d.children[2].textContent = p[1]; d.children[0].style.width = p[2]*100 + '%'; });
  const tm = $('timer'); if (B && B.boss && B.phase === 'fight'){ tm.style.display = 'block'; tm.textContent = Math.max(0, B.limit).toFixed(1) + '초'; } else tm.style.display = 'none';
  const ba = $('bAuto'); ba.firstChild.style.backgroundPosition = (S.auto ? -180 : -210) + 'px 0'; ba.lastChild.textContent = S.auto ? '전진' : '반복'; ba.classList.toggle('on', S.auto); ba.setAttribute('aria-pressed', S.auto); $('bSpd').lastChild.textContent = '×' + S.speed; const bs = $('bSnd'); bs.firstChild.style.backgroundPosition = (S.snd ? -270 : -300) + 'px 0'; bs.setAttribute('aria-pressed', S.snd);
  const rt = $('retry'); if (hold > 0 && S.auto){ rt.style.display = 'block'; rt.textContent = '바로 재도전 (' + Math.ceil(hold) + '초 뒤 자동)'; } else rt.style.display = 'none';
  const fb = $('bFury'); fb.firstElementChild.firstElementChild.style.height = (furyT > 0 ? furyT/6*100 : fury) + '%'; fb.className = fury >= 100 ? 'rdy' : furyT > 0 ? 'act' : ''; fb.lastChild.textContent = furyT > 0 ? furyT.toFixed(1) + '초' : fury >= 100 ? '총공격!' : Math.floor(fury) + '%'; sqRow(); qchip();
  const sk2 = squad().map(u => u.id + ':' + stats(u).entry).join(); if (sk2 !== sqKey){ sqKey = sk2; sync(); if (tab === 'unit') return ui(); }
  rows();
  const dots = {quest:qReady()}; $('nav').querySelector('[data-t=relic]').classList.toggle('lk', !relicOpen());
  document.querySelectorAll('#nav button').forEach(b => { const v = dots[b.dataset.t], d = b.querySelector('.bdg'); if (v && !d) b.insertAdjacentHTML('beforeend', '<i class="bdg">' + v + '</i>'); else if (v && d) d.textContent = v; else if (!v && d) d.remove(); });
  document.querySelectorAll('[data-cost]').forEach(b => b.disabled = S[b.dataset.cur || 'gold'] < +b.dataset.cost); }
let sqKey = '';
const eqi = (it, big) => '<span class="eq' + (big ? ' lg' : '') + '" style="border-color:' + (it ? RAR[it.r][1] : '#4a3a52') + '">' + (it ? '<i class="ic l" style="background-image:url(s/eq.png);background-position:' + (-EQK[it.k].ic*32) + 'px 0"></i>' + (it.p ? '<b>+' + it.p + '</b>' : '') : '<em>+</em>') + '</span>';
const canUse = (u, it) => !EQK[it.k].cls || EQK[it.k].cls === u.cls;
const dps = () => squad().reduce((a, u) => { const s = stats(u); return a + s.at/s.as*s.entry; }, 0);
function ui(){ hud(); const b = $('body'); document.querySelectorAll('#nav button').forEach(x => { x.classList.toggle('on', x.dataset.t === tab); x.setAttribute('aria-selected', x.dataset.t === tab); }); let h = '';
  if (tab === 'unit'){ const sq = squad(), ML = {1:'×1', 10:'×10', 0:'최대'};
    h += '<div class="tool"><div class="t">용병단 초당 피해<span>' + fmt(dps()) + '</span></div><button class="bt" onclick="cycMul()" aria-label="한 번에 올릴 레벨 수 바꾸기">' + ML[S.mul] + '</button><button class="bt g" id="upAll" onclick="upAll()">전체 강화</button></div>';
    S.tap++; const nt = tapDmg(); S.tap--;
    h += '<div class="urow"><div class="sl pf" style="cursor:default;display:flex;align-items:center;justify-content:center"><i class="ui" style="background-position:-640px 0"></i><b class="lv">Lv.' + S.tap + '</b></div><div class="mid"><div class="nm">단장의 일격</div><div class="stl">터치 <em>' + f1(tapDmg()) + '</em> → <em class="nx">' + f1(nt) + '</em></div><div class="stt">전투 화면을 눌러 직접 공격</div></div><button class="bt up' + (S.gold >= tapCost() ? ' g' : '') + '" data-cost="' + tapCost() + '" onclick="tapUp()">강화 +1<small>' + ico('gold') + ' ' + fmt(tapCost()) + '</small></button></div>';
    const row = u => { const left = points(u) - Math.min(points(u), u.build.length); return '<div class="urow' + (sq.includes(u) ? '' : ' out') + '" onclick="detail(' + u.id + ')" role="button" aria-label="' + nameOf(u) + ' 트리와 장비 보기"><div class="sl pf">' + por(u) + (left > 0 ? '<i class="pt" title="트리 점수 남음"></i>' : '') + '<b class="lv">Lv.' + u.lv + '</b></div><div class="mid"><div class="nm">' + nameOf(u) + ' ' + tag(u) + '</div><div class="stl" data-nx="' + u.id + '"></div><div class="stt" data-st="' + u.id + '"></div></div><button class="bt add" data-add="' + u.id + '" onclick="event.stopPropagation();addOne(' + u.id + ')" aria-label="' + nameOf(u) + ' 한 명 더 출전"></button><button class="bt up" data-up="' + u.id + '" onclick="event.stopPropagation()"></button></div>'; };
    h += S.units.filter(u => u.kind === 'base').map(row).join('');
    const hs = S.units.filter(u => u.kind === 'hero').sort((a, b) => sq.includes(b) - sq.includes(a) || power(b) - power(a));
    h += '<div class="sec">영웅<span>출전 ' + hs.filter(u => sq.includes(u)).length + '/' + HSLOT() + '</span></div>' + (hs.length ? hs.map(row).join('') : '<div class="card"><div class="inf"><span>아직 영웅이 없습니다.</span></div><button class="bt g" onclick="go(\'hire\')">뽑으러 가기</button></div>');
    h += '<div class="note">용병 줄을 누르면 트리와 장비를 봅니다. 강화 버튼은 길게 누르면 계속 올라갑니다.</div>'; }
  if (tab === 'gear'){ const L = S.inv.slice().sort((a, b) => !!ownerOf(b.id) - !!ownerOf(a.id) || b.r - a.r || eqScore(b) - eqScore(a));
    h += '<div class="tool"><div class="t">가방 ' + S.inv.length + '/' + INV_MAX + '</div><button class="bt" onclick="sellAll()">낡은 것 분해</button><button class="bt g" onclick="autoEquip()">자동 장착</button></div>';
    h += L.length ? '<div id="inv">' + L.map(it => { const o = ownerOf(it.id); return '<div class="iv" onclick="item(' + it.id + ')">' + eqi(it) + (o ? '<u>' + short(o) + '</u>' : '') + '</div>'; }).join('') + '</div>' : '<div class="note">아직 장비가 없습니다. 몬스터를 쓰러뜨리면 가끔 떨어지고, 보스는 반드시 줍니다.</div>';
    h += '<div class="note">장비를 누르면 강화·분해할 수 있습니다. 끼우는 것은 용병을 눌러 장비 탭에서 하거나 자동 장착으로 합니다.<br><span style="color:' + RAR[0][1] + '">낡은</span> · <span style="color:' + RAR[1][1] + '">단단한</span> · <span style="color:' + RAR[2][1] + '">저주받은</span> 순으로 좋습니다.</div>'; }
  if (tab === 'quest'){ h += '<div class="tool"><div class="t">임무<span>받을 수 있는 보상 ' + qReady() + '개</span></div><button class="bt g" ' + (qReady() ? '' : 'disabled') + ' onclick="claimAll()">모두 받기</button></div>';
    Q.map((q, i) => [q, i]).sort((a, b) => (S.qd[a[1]] || 0) - (S.qd[b[1]] || 0) || (b[0].v() >= b[0].n) - (a[0].v() >= a[0].n)).forEach(([q, i]) => { const v = Math.min(q.n, q.v()), ok = v >= q.n, dn = S.qd[i];
      h += '<div class="card' + (dn ? ' out' : '') + '" style="cursor:default"><div class="inf"><b>' + q.t + '</b><br><span>' + v + ' / ' + q.n + '</span> <span class="rw">' + ico(q.r[0]) + ' ' + q.r[1] + '</span><u class="pgb"><b style="width:' + v/q.n*100 + '%"></b></u></div>' + (dn ? '<span style="color:var(--dim);font-size:var(--f-sm);min-width:60px;text-align:center">완료</span>' : '<button class="bt ' + (ok ? 'g' : '') + '" ' + (ok ? '' : 'disabled') + ' onclick="claim(' + i + ')">받기</button>') + '</div>'; }); }
  if (tab === 'relic'){ const can = S.best >= BAL.rebirthStage*10, get = soulGain();
    h += '<div class="card" style="cursor:default">' + ico('soul', 1) + '<div class="inf"><b>환생</b><br><span>' + (can ? '금화·레벨·진행을 되돌리고 혼석 <em>' + get + '</em>개를 얻습니다. 용병·장비·유물은 남습니다.' : '스테이지 ' + BAL.rebirthStage + ' 보스를 쓰러뜨리면 열립니다.') + '</span></div><button class="bt r" ' + (can ? '' : 'disabled') + ' onclick="askRebirth()">환생</button></div><div class="sec">유물<span>혼석으로 영구 강화</span></div><div>';
    RELIC.forEach((r, i) => { const lv = S.relic[i], mx = r.max && lv >= r.max, c = lv + 1; h += '<div class="card" style="cursor:default"><i class="ic l" style="background-position:' + (-(i + 3)*32) + 'px 0;margin:0 6px" aria-hidden="true"></i><div class="inf"><b>' + r.n + '</b> <em>Lv.' + lv + '</em><br><span>' + r.d + ' +' + lv*r.per + r.u + ' → +' + (lv + 1)*r.per + r.u + '</span></div>' + (mx ? '<span style="color:var(--dim)">최대</span>' : '<button class="bt" data-cur="soul" data-cost="' + c + '" onclick="relUp(' + i + ')">강화<small>' + ico('soul') + ' ' + c + '</small></button>') + '</div>'; });
    h += '</div><div class="note">환생 ' + S.rebirth + '회 · 이번 생 최고 ' + stageOf(Math.max(1, S.best)) + '-' + waveOf(Math.max(1, S.best)) + ' · 역대 최고 ' + stageOf(Math.max(1, S.top)) + '-' + waveOf(Math.max(1, S.top)) + '</div>'; }
  if (tab === 'hire'){ h += '<div class="card" style="cursor:default">' + ico('gem', 1) + '<div class="inf"><b>용병 카드 뽑기</b><br><span>카드 한 장으로 새 용병이 합류합니다. 같은 카드가 또 나오면 성급이 오릅니다(최대 ★' + STAR_MAX + ', 성급마다 능력 +15%). 합류한 뒤에는 용병 목록의 <em>+1명</em>으로 금화를 내고 인원을 늘립니다.</span></div><button class="bt g up" data-cur="gem" data-cost="' + HIRE_COST + '" onclick="hire()">모집<small>' + ico('gem') + ' ' + HIRE_COST + '</small></button></div>';
    h += '<table class="rt"><tr>' + GR.map(x => '<td style="color:' + x.c + '">' + x.n + ' ' + x.p + '%<br><span style="color:var(--dim);font-size:var(--f-xs)">능력 ' + Math.round(x.m*100) + '%</span></td>').join('') + '</tr></table><div class="sec">영웅 도감</div>';
    for (const id in HERO){ const hh = HERO[id], own = S.units.find(u => u.hid === id), fake = {kind:'hero', hid:id, cls:hh.cls};
      h += '<div class="card' + (own ? '' : ' out') + '" style="cursor:default"><div class="sl" style="width:60px;height:60px">' + por(fake) + '</div><div class="inf"><b style="color:' + GR[hh.g].c + '">' + hh.n + '</b> ' + (own ? stars(own.star) : '') + '<br><span>' + GR[hh.g].n + ' · ' + CLS[hh.cls].n + ' 계열 · ' + hh.pd + '</span></div><span style="font-size:var(--f-sm);color:var(--dim)">' + (own ? '보유' : '미보유') + '</span></div>'; }
    h += '<div class="note">같은 등급 안에서는 영웅마다 확률이 같습니다. 혼정은 새 웨이브를 처음 넘을 때 1개, 스테이지 보스를 처음 잡을 때 25개, 임무 보상으로 얻습니다. 시험판이라 결제는 없습니다. 영웅 그림은 임시로 기본 용병 그림의 색만 바꾼 것입니다.</div>'; }
  b.innerHTML = h; tick(); }
window.setMul = m => { S.mul = m; save(); ui(); }; window.cycMul = () => setMul(S.mul === 1 ? 10 : S.mul === 10 ? 0 : 1);
function lvN(u, n){ let k = 0; for (let i = 0; i < n; i++){ const c = lvCost(u.lv); if (S.gold < c) break; S.gold -= c; S.spent = (S.spent || 0) + c; u.lv++; k++; } if (k){ S.c.lv += k; refresh(u); } return k; }
window.lvUp = id => { const u = S.units.find(x => x.id === id); if (u && lvN(u, S.mul || 9999)){ snd('up'); save(); ui(); return true; } };
window.upAll = () => { let k = 0; for (let i = 0; i < 2000; i++){ const u = squad().sort((a, b) => a.lv - b.lv)[0]; if (!u || !lvN(u, 1)) break; k++; } if (k){ snd('up'); save(); ui(); } };
window.tapUp = () => { let k = 0; for (let i = 0; i < (S.mul || 9999); i++){ const c = tapCost(); if (S.gold < c) break; S.gold -= c; S.spent = (S.spent || 0) + c; S.tap++; k++; } if (k){ snd('up'); save(); ui(); } };
function refresh(u){ if (!B) return; for (const e of B.ents) if (e.un === u){ setup(e); if (e.alive && !fx.some(f => f.k === 'ring' && f.u === e.u && f.t < .1)) fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#e8d49a', r:16}); } }
let holdT = null, holdI = null; const stopHold = () => { clearTimeout(holdT); clearInterval(holdI); };
$('body').addEventListener('pointerdown', ev => { const b = ev.target.closest('[data-up]'); if (!b || b.disabled) return; const id = +b.dataset.up; lvUp(id); stopHold(); holdT = setTimeout(() => { holdI = setInterval(() => { if (!lvUp(id)) stopHold(); }, 80); }, 350); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(e => addEventListener(e, stopHold));
// 용병 상세
// 트리 창: 가운데 뿌리에서 사방으로 뻗는 마디를 끌어서 보고, 눌러서 찍는다
let TV = {id:0, sel:null, x:0, y:0, view:'tree'}; const GS = 50;
const reach = (u, n) => n.l.some(p => p === 'root' || u.build.includes(p));
window.detail = (id, keep) => { const u = S.units.find(x => x.id === id); if (!u) return; if (!keep || TV.id !== id) TV = {id, sel:null, x:0, y:0, view:keep === 'gear' ? 'gear' : 'tree'};
  const T = TREE[u.cls], pts = points(u), used = Math.min(pts, u.build.length), left = pts - used, hh = u.kind === 'hero' ? HERO[u.hid] : null; let lines = '', nodes = '';
  for (const n of T){ const L = lvOf(u, n.id), all = lvOf(u, n.id, 999);
    for (const p of n.l){ const q = p === 'root' ? {x:0, y:0} : T.by[p], on = L > 0 && (p === 'root' || lvOf(u, p) > 0); lines += '<line x1="' + q.x*GS + '" y1="' + q.y*GS + '" x2="' + n.x*GS + '" y2="' + n.y*GS + '" class="' + (on ? 'on' : '') + '"/>'; }
    const can = left > 0 && all < n.max && reach(u, n);
    nodes += '<div class="tn t' + n.t + (L > 0 ? ' on' : all > 0 ? ' wait' : '') + (can ? ' can' : '') + (TV.sel === n.id ? ' sel' : '') + '" style="left:' + n.x*GS + 'px;top:' + n.y*GS + 'px" data-n="' + n.id + '"><i style="background-position:' + (-n.ic*32) + 'px 0"></i><b>' + (n.max > 1 ? all + '/' + n.max : all ? '✓' : '') + '</b></div>'; }
  const sn = TV.sel && T.by[TV.sel]; let info;
  if (sn){ const all = lvOf(u, sn.id, 999), L = lvOf(u, sn.id), ok = left > 0 && all < sn.max && reach(u, sn);
    info = '<div class="ti"><b>' + sn.n + '</b> <em>' + all + '/' + sn.max + '</em>' + (all > L ? ' <span style="color:#e0a070">레벨이 오르면 켜짐</span>' : '') + '<br><span>' + sn.d + (sn.max > 1 && sn.e ? ' (1점당)' : '') + '</span></div><button class="bt ' + (ok ? 'g' : '') + '" ' + (ok ? '' : 'disabled') + ' onclick="node(' + id + ',\'' + sn.id + '\')">' + (all >= sn.max ? '완료' : !reach(u, sn) ? '이어진 마디 먼저' : left <= 0 ? '점수 부족' : '찍기') + '</button>'; }
  else info = '<div class="ti"><span>마디를 누르면 설명이 나옵니다. 판을 끌어서 옮길 수 있습니다.<br>가운데에서 이어진 마디부터 찍을 수 있습니다.</span></div>';
  const s = stats(u), head = '<div class="hd"><div class="sl" style="width:68px;height:68px">' + por(u) + '</div><div class="t"><b>' + nameOf(u) + '</b><span>Lv.' + u.lv + (hh ? ' · <em style="color:' + GR[hh.g].c + '">' + GR[hh.g].n + ' ★' + u.star + '</em> · ' + hh.pd : ' · 기본 용병') + '<br>공격 <em>' + fmt(s.at) + '</em> · 체력 <em>' + fmt(s.hp) + '</em> · 출전 <em>' + s.entry + '</em>명<br>스킬 <em>' + (s.sk.length ? s.sk.map(k => SKL[k].n + ' ' + s.skl[k]).join(', ') : '없음 (트리에서 배웁니다)') + '</em></span></div></div>'
    + '<div class="tabs" role="tablist"><button class="bt' + (TV.view === 'tree' ? ' on' : '') + '" role="tab" onclick="TV.view=\'tree\';detail(' + id + ',1)">트리' + (left > 0 ? '<i class="bdg">' + left + '</i>' : '') + '</button><button class="bt' + (TV.view === 'gear' ? ' on' : '') + '" role="tab" onclick="TV.view=\'gear\';detail(' + id + ',1)">장비</button></div>';
  if (TV.view === 'gear'){ pop(head + '<div class="scr">' + ['w', 'a', 'x'].map(sl => { const it = itemOf(u.eq[sl]); return '<div class="gslot">' + eqi(it, 1) + '<div class="inf"><span>' + SLOT[sl] + '</span><br>' + (it ? '<b style="color:' + RAR[it.r][1] + '">' + eqName(it) + '</b><br><span>' + eqText(it) + '</span>' : '<b style="color:var(--dim)">비어 있음</b>') + '</div><button class="bt' + (it ? '' : ' g') + '" onclick="picker(' + id + ',\'' + sl + '\')">' + (it ? '바꾸기' : '끼우기') + '</button></div>'; }).join('') + '<div class="note" style="text-align:left">장비는 몬스터가 떨어뜨립니다. 강화와 분해는 아래 장비 메뉴에서 합니다.</div></div><div class="row2"><button class="bt g" onclick="shut()">닫기</button></div>'); return; }
  pop(head + '<div id="tv"><div id="tl" style="transform:translate(' + TV.x + 'px,' + TV.y + 'px)"><svg width="2" height="2" style="overflow:visible;position:absolute;left:0;top:0" aria-hidden="true">' + lines + '</svg><div class="tn tR on" style="left:0;top:0"><u style="background-image:url(' + (hh && PORT[u.hid] ? PORT[u.hid] : 's/p_' + CLS[u.cls].img + '.png') + ')"></u></div>' + nodes + '</div><div id="tp">남은 점수 <b>' + left + '</b> <span>(' + used + '/' + pts + ' 사용 · 레벨당 1점)</span></div><button class="bt" id="tc" onclick="event.stopPropagation();TV.x=0;TV.y=0;detail(' + id + ',1)">가운데로</button></div>'
    + '<div class="tinfo">' + info + '</div><div class="row2"><button class="bt" onclick="resetTree(' + id + ')">초기화</button><button class="bt g" onclick="shut()">닫기</button></div>');
  const tv = $('tv'), tl = $('tl'); let sx, sy, ox, oy, mv = 0, dn = false;
  tv.onpointerdown = e => { if (e.target.id === 'tc') return; dn = true; mv = 0; sx = e.clientX; sy = e.clientY; ox = TV.x; oy = TV.y; tv.setPointerCapture && tv.setPointerCapture(e.pointerId); };
  tv.onpointermove = e => { if (!dn) return; const k = tv.getBoundingClientRect().width/tv.offsetWidth || 1, dx = (e.clientX - sx)/k, dy = (e.clientY - sy)/k; mv = Math.max(mv, Math.abs(dx) + Math.abs(dy)); TV.x = Math.max(-260, Math.min(260, ox + dx)); TV.y = Math.max(-260, Math.min(260, oy + dy)); tl.style.transform = 'translate(' + TV.x + 'px,' + TV.y + 'px)'; };
  tv.onpointerup = e => { dn = false; if (mv > 8) return; const k = tv.getBoundingClientRect().width/tv.offsetWidth || 1, r = tv.getBoundingClientRect(), px = (e.clientX - r.left)/k - tv.offsetWidth/2 - TV.x, py = (e.clientY - r.top)/k - tv.offsetHeight/2 - TV.y; if (e.target.id === 'tc') return; let best = null, bd = 34; for (const n of T){ const d = Math.hypot(n.x*GS - px, n.y*GS - py); if (d < bd){ bd = d; best = n; } } if (best){ if (TV.sel === best.id) node(id, best.id); else { TV.sel = best.id; detail(id, 1); } } }; };
window.node = (id, nid) => { const u = S.units.find(x => x.id === id), n = TREE[u.cls].by[nid]; TV.sel = nid; if (lvOf(u, nid, 999) >= n.max || points(u) - u.build.length <= 0 || !reach(u, n)) return detail(id, 1); u.build.push(nid); S.c.tree++; snd('up'); refresh(u); save(); sqKey = ''; detail(id, 1); };
window.resetTree = id => { const u = S.units.find(x => x.id === id); u.build = []; refresh(u); save(); sqKey = ''; detail(id, 1); };
// 장비
function equip(u, it){ const o = ownerOf(it.id); if (o){ for (const k in o.eq) if (o.eq[k] === it.id) delete o.eq[k]; refresh(o); } u.eq[EQK[it.k].s] = it.id; refresh(u); }
window.picker = (uid, sl) => { const u = S.units.find(x => x.id === uid), cur = itemOf(u.eq[sl]), L = S.inv.filter(it => EQK[it.k].s === sl && canUse(u, it) && it !== cur).sort((a, b) => eqScore(b) - eqScore(a));
  const row = (it, btn) => { const o = ownerOf(it.id); return '<div class="card" style="cursor:default;text-align:left">' + eqi(it) + '<div class="inf"><b style="color:' + RAR[it.r][1] + '">' + eqName(it) + '</b><br><span>' + eqText(it) + (o && o !== u ? ' · ' + short(o) + ' 착용 중' : '') + '</span></div>' + btn + '</div>'; };
  pop('<h3>' + nameOf(u) + ' · ' + SLOT[sl] + '</h3>' + (cur ? row(cur, '<button class="bt" onclick="unequip(' + uid + ',\'' + sl + '\')">해제</button>') + '<div class="dv"></div>' : '') + '<div class="scr" style="max-height:520px">' + (L.length ? L.map(it => row(it, '<button class="bt g" onclick="doEquip(' + uid + ',' + it.id + ')">장착</button>')).join('') : '<p style="color:var(--dim)">바꿔 낄 ' + SLOT[sl] + '가 없습니다.<br>몬스터를 쓰러뜨리면 가끔 떨어집니다.</p>') + '</div><div class="row2"><button class="bt" onclick="detail(' + uid + ',\'gear\')">뒤로</button></div>'); };
window.doEquip = (uid, iid) => { const u = S.units.find(x => x.id === uid); equip(u, itemOf(iid)); snd('up'); save(); ui(); TV.id = 0; detail(uid, 'gear'); };
window.unequip = (uid, sl) => { const u = S.units.find(x => x.id === uid); delete u.eq[sl]; refresh(u); save(); ui(); TV.id = 0; detail(uid, 'gear'); };
window.autoEquip = () => { S.units.forEach(u => u.eq = {}); const sq = squad(), pw = u => sq.includes(u)*1e9 + power(u); for (const u of S.units.slice().sort((a, b) => pw(b) - pw(a))) for (const sl of ['w', 'a', 'x']){ const c = S.inv.filter(it => EQK[it.k].s === sl && canUse(u, it) && !ownerOf(it.id)).sort((a, b) => eqScore(b) - eqScore(a))[0]; if (c) u.eq[sl] = c.id; } S.units.forEach(refresh); snd('up'); save(); ui(); };
window.item = iid => { const it = itemOf(iid); if (!it) return shut(); const o = ownerOf(iid), c = upCost(it);
  pop('<h3 style="color:' + RAR[it.r][1] + '">' + eqName(it) + '</h3>' + eqi(it, 1) + '<p>' + SLOT[EQK[it.k].s] + (EQK[it.k].cls ? ' · ' + CLS[EQK[it.k].cls].n + ' 전용' : '') + '<br><span style="color:var(--gold)">' + eqText(it) + '</span><br><span style="color:var(--dim)">' + (o ? nameOf(o) + ' 착용 중' : '가방에 있음') + ' · 강화는 실패하지 않습니다</span></p><div class="row2">' + (it.p < 10 ? '<button class="bt g" ' + (S.gold >= c ? '' : 'disabled') + ' onclick="enh(' + iid + ')">강화 ' + ico('gold') + fmt(c) + '</button>' : '<span style="color:var(--gold)">최대 강화</span>') + (o ? '' : '<button class="bt r" onclick="sell(' + iid + ')">분해 ' + ico('gold') + sellGold(it) + '</button>') + '<button class="bt" onclick="shut()">닫기</button></div>'); };
window.enh = iid => { const it = itemOf(iid), c = upCost(it); if (S.gold < c || it.p >= 10) return; S.gold -= c; it.p++; snd('up'); const o = ownerOf(iid); if (o) refresh(o); save(); ui(); item(iid); };
window.sell = iid => { const it = itemOf(iid); if (!it || ownerOf(iid)) return; S.gold += sellGold(it); S.inv = S.inv.filter(x => x !== it); snd('coin'); save(); shut(); ui(); };
window.sellAll = () => { let g = 0; S.inv = S.inv.filter(it => { if (it.r === 0 && !it.p && !ownerOf(it.id)){ g += sellGold(it); return false; } return true; }); if (g){ S.gold += g; snd('coin'); log('[분해] 금화 +' + g); save(); ui(); } };
function reform(){ sync(); }
// 유물·환생·고용
window.relUp = i => { const c = S.relic[i] + 1; if (S.soul < c) return; S.soul -= c; S.relic[i]++; S.c.relic++; snd('up'); S.units.forEach(refresh); save(); ui(); };
const soulGain = () => Math.floor((2 + Math.floor(S.best/10)*.8)*(1 + Math.min(1, (S.spent || 0)/3e5))*(1 + rel(7)/100)); // (진행 + 기본) × 쓴 금화 배율(1~2)
function pop(h){ const p = $('pop'); p.firstElementChild.innerHTML = h; p.style.display = 'flex'; } window.shut = () => $('pop').style.display = 'none';
$('pop').addEventListener('click', e => { if (e.target.id === 'pop') shut(); });
window.askRebirth = () => pop('<h3>환생</h3><p>혼석 <b style="color:var(--gold)">' + soulGain() + '</b>개를 얻고<br>금화·용병 레벨·일격 레벨·진행이 처음으로 돌아갑니다.<br><span style="color:var(--dim)">용병·성급·장비·유물·혼정은 그대로입니다.</span></p><div class="row2"><button class="bt r" onclick="rebirth()">환생한다</button><button class="bt" onclick="shut()">취소</button></div>');
window.rebirth = () => { S.soul += soulGain(); S.rebirth++; S.gold = 0; S.best = 0; S.spent = 0; S.tap = 1; S.units.forEach(u => u.lv = 1); S.step = 1 + rel(5)*10; S.auto = true; hold = 0; shut(); flash = 1; snd('win'); B = null; startStep(S.step); tab = 'relic'; save(); ui(); say('환생', '유물을 강화해 더 깊이 내려가세요'); };
window.hire = () => { if (S.gem < HIRE_COST) return; S.gem -= HIRE_COST; S.c.hire++; let r = Math.random()*100, g = 0; for (let i = 0; i < GR.length; i++){ if (r < GR[i].p){ g = i; break; } r -= GR[i].p; }
  const pool = Object.keys(HERO).filter(k => HERO[k].g === g), hid = pool[Math.floor(Math.random()*pool.length)], hh = HERO[hid]; let u = S.units.find(x => x.hid === hid), msg;
  if (u){ if (u.star < STAR_MAX){ u.star++; msg = '성급 상승 → ★' + u.star; } else { S.gem += 50; msg = '이미 최대 성급 · 혼정 50 환급'; } refresh(u); } else { u = {id:S.nid++, kind:'hero', hid, cls:hh.cls, lv:1, star:1, build:[], eq:{}}; S.units.push(u); msg = squad().includes(u) ? '새 영웅 · 바로 출전합니다' : '새 영웅 · 영웅 자리가 차서 대기합니다'; }
  snd(g === 2 ? 'win' : 'up'); if (g === 2){ flash = .5; shake = .3; } save(); sqKey = ''; ui(); log('[영웅] ' + hh.n + ' (' + GR[g].n + ') ' + msg, 1);
  pop('<h3 style="color:' + GR[g].c + '">' + GR[g].n + ' 영웅</h3><div style="display:flex;justify-content:center;margin:6px 0"><div class="sl" style="width:176px;height:176px;box-shadow:0 0 26px ' + GR[g].c + '">' + por(u) + '</div></div><p><span style="font-size:18px;color:' + GR[g].c + '">' + hh.n + '</span> ' + stars(u.star) + '<br><span style="color:var(--dim)">' + CLS[hh.cls].n + ' 계열 · ' + hh.pd + '</span><br><span style="color:var(--gold)">' + msg + '</span></p><div class="row2">' + (S.gem >= HIRE_COST ? '<button class="bt" onclick="hire()">한 번 더 ' + HIRE_COST + '</button>' : '') + '<button class="bt g" onclick="shut()">확인</button></div>'); };
// 터치 공격: 누른 자리에 타격 자국이 남고, 가까운 몬스터가 맞는다
const cvEl = $('cv');
function tapHit(ev){ if (!B || B.phase !== 'fight') return; const r = cvEl.getBoundingClientRect(), x = ev && ev.clientX !== undefined ? (ev.clientX - r.left)/r.width*540 : 270 + rnd(-40, 40), y = ev && ev.clientY !== undefined ? (ev.clientY - r.top)/r.height*FH - OFF : 230 + rnd(-40, 40);
  const L = B.ents.filter(e => e.side === 1 && e.alive && e.in); fx.push({k:'tap', x, y, t:0, a:rnd(0, 6)}); fx.push({k:'spr', img:'fx_slash', row:3 + Math.floor(Math.random()*2), n:6, cw:128, ch:150, x, y, t:0, d:.18, sc:.8, add:1, rot:rnd(-.6, .6)}); if (!L.length) return;
  const m = L.reduce((a, b) => Math.hypot(PX(a.u, a.v) - x, PY(a.u, a.v) - a.c.tall*.4 - y) <= Math.hypot(PX(b.u, b.v) - x, PY(b.u, b.v) - b.c.tall*.4 - y) ? a : b);
  S.c.tap++; fury = Math.min(100, fury + .6); hurt({at:tapDmg(), side:0, tap:1}, m, 1); snd('hit'); }
cvEl.addEventListener('pointerdown', ev => { collect(); tapHit(ev); });
window.furyGo = () => { if (fury < 100 || !B || B.phase !== 'fight') return; fury = 0; furyT = 6; S.c.fury++; flash = .35; shake = .3; snd('win'); say('총공격', ''); log('총공격! 6초 동안 공격이 빨라집니다', 1); for (const m of B.ents) if (m.side === 1 && m.alive && IMG.fx_zap){ const a = aim(m); fx.push({k:'spr', img:'fx_zap', row:0, n:10, cw:64, ch:128, x:a.x, y:a.y - 70, t:0, d:.45, sc:2.2, add:1}); }
  for (const e of B.ents) if (e.side === 0 && e.alive){ e.cds = {}; e.aT = 0; fx.push({k:'ring', u:e.u, v:e.v, t:0, c:'#ffcf7a', r:26}); } };
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { tab = b.dataset.t; snd('click'); ui(); });
$('bAuto').onclick = () => { S.auto = !S.auto; if (B && B.phase === 'gap') B.next = S.auto && hold <= 0 ? B.n + 1 : B.n; save(); tick(); };
$('bSpd').onclick = () => { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 3 : 1; save(); tick(); };
$('bSnd').onclick = () => { S.snd = !S.snd; save(); tick(); };
$('bFury').onclick = () => furyGo();
$('retry').onclick = () => { hold = 0; if (B && B.phase === 'fight' && !B.boss){ B.ents.forEach(e => { if (e.side === 1) e.gone = true; }); B.phase = 'gap'; B.gap = .25; B.next = B.n + 1; S.step = B.next; } tick(); };
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
function fit(){ const s = Math.min(innerWidth/540, innerHeight/880), st = $('stage'), H = Math.min(1320, innerHeight/s); st.style.height = H + 'px'; st.style.transform = 'scale(' + s + ')'; st.style.setProperty('--s', s);
  const fh = Math.floor($('field').getBoundingClientRect().height/s/4)*4, nf = Math.max(444, Math.min(1200, fh || 444));
  if (nf !== FH || cvEl.height !== nf*2){ FH = nf; BH = 70; OFF = Math.max(0, Math.min(FH - 444, Math.round((FH - 444)*.55))); cvEl.height = FH*2; lo.height = FH*2; g.imageSmoothingEnabled = false; G.imageSmoothingEnabled = false; cvEl.style.height = FH + 'px'; st.style.setProperty('--fh', FH + 'px'); st.style.setProperty('--bh', BH + 'px'); } } addEventListener('resize', fit);

// ───────── 시작 ─────────
let last = 0, uiT = 0;
function frame(ts){ const dt = Math.min(.05, (ts - last)/1000 || 0); last = ts; if (stop > 0) stop -= dt; else for (let i = 0; i < S.speed; i++) step(dt); if (RM){ shake = 0; flash = 0; } render();
  if (msgT > 0){ msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; } uiT += dt; if (uiT > .2){ uiT = 0; tick(); } requestAnimationFrame(frame); }
function boot(){ S = load() || fresh(); fit(); startStep(S.step); ui(); requestAnimationFrame(frame); setInterval(save, 5000);
  const L = loot(); for (let i = 0; i < Math.min(14, Math.ceil(L.gold > 0 ? 8 : 0)); i++) piece('gold', 270, 250); for (let i = 0; i < Math.min(6, L.gem); i++) piece('gem', 270, 250); for (const it of L.items) piece('item', 270, 250, it); awayPay(); }
window.__dbg = { get S(){ return S; }, get B(){ return B; }, get fury(){ return fury; }, get hold(){ return hold; }, step, startStep, reset(){ try { localStorage.removeItem(KEY); } catch(e){} S = fresh(); B = null; hold = 0; fury = 0; startStep(1); ui(); } };
loadImgs(boot); loadSfx();
