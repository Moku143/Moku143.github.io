'use strict';
// ───────── 데이터 (구조는 참고 게임과 같게, 이름·수치·그림은 전부 우리 것) ─────────
const DC = {"rat": 0, "bat": 1, "jackal": 2, "zrat": 3, "hound": 4, "skel": 5, "zomb": 6, "ghoul": 7, "fskull": 8, "skwar": 9, "mummy": 10, "ghost": 11, "wraith": 12, "phantom": 13, "gbat": 14, "wolf": 15, "warg": 16, "spider": 17, "goblin": 18, "kobold": 19, "orc": 20, "orcw": 21, "orck": 22, "ogre": 23, "troll": 24, "shadow": 25, "vamp": 26, "wight": 27, "tower": 28, "chest": 29, "deck0": 30, "deck1": 31, "deck2": 32, "gold": 33, "w_m0": 34, "w_m1": 35, "w_m2": 36, "w_m3": 37, "w_m4": 38, "w_m5": 39, "w_r0": 40, "w_r1": 41, "w_r2": 42, "w_r3": 43, "w_r4": 44, "w_r5": 45, "w_s0": 46, "w_s1": 47, "w_s2": 48, "w_s3": 49, "w_s4": 50, "w_s5": 51, "h0": 52, "h1": 53, "h2": 54, "h3": 55, "h4": 56, "h5": 57, "b0": 58, "b1": 59, "b2": 60, "b3": 61, "b4": 62, "b5": 63, "g0": 64, "g1": 65, "g2": 66, "g3": 67, "g4": 68, "g5": 69, "f0": 70, "f1": 71, "f2": 72, "f3": 73, "f4": 74, "f5": 75, "a0": 76, "a1": 77, "a2": 78, "a3": 79, "a4": 80, "a5": 81};
const VER = 1, KEY = 'redscarf-sav-v1';

// 재화: 크리스탈(환생·상자·각인), 오브(스킬 배우기·고용·클래스 변경), 골드(레벨업)
const CUR = {crystal:{n:'크리스탈', ic:13, c:'#7fd0ff'}, orb:{n:'오브', ic:12, c:'#ff9a4a'}, gold:{n:'골드', ic:14, c:'#ffd24a'}};

// 카드 등급: 높을수록 레벨업 때 오르는 능력치가 크다
const GRADE = [
  {n:'C', m:1.00, c:'#d8b25a'}, {n:'B', m:1.15, c:'#b8c8d8'}, {n:'A', m:1.30, c:'#7fe07a'},
  {n:'S', m:1.50, c:'#6ab8ff'}, {n:'SS', m:1.75, c:'#c890ff'}, {n:'SSS', m:2.00, c:'#ff7a6a'}];

// 직업: 별이 높을수록 고용·변경 비용이 크다. img 는 기본 그림(검병/마법사)에 색을 입혀 임시로 쓴다.
// role: m 근접, r 원거리, s 마법, h 치유. wt: 무기 종류(m 근접, r 활, s 지팡이)
const CLS = {
  soldier: {n:'검병',     star:1, img:'sword', tint:null,             role:'m', wt:'m', hp:480, at:6,  df:2, as:1.0, rg:18,  sp:46, cr:5,  g:{hp:27,  at:.55}, sk:['charge','guard','sweep']},
  mage:    {n:'견습 마법사', star:1, img:'mage',  tint:null,             role:'s', wt:'s', hp:260,  at:7,  df:0, as:1.25, rg:150, sp:40, cr:5,  g:{hp:15,  at:.7},  sk:['bolt','frost','meteor']},
  guard:   {n:'방패병',    star:2, img:'sword', tint:[.72, .9, 1.35],  role:'m', wt:'m', hp:760, at:5,  df:6, as:1.15, rg:18,  sp:40, cr:3,  g:{hp:48, at:.45}, sk:['taunt','wall','bash']},
  archer:  {n:'궁수',      star:2, img:'mage',  tint:[.78, 1.18, .72], role:'r', wt:'r', hp:300, at:9,  df:1, as:.95, rg:170, sp:46, cr:12, g:{hp:18,  at:.9},  sk:['volley','poison','rain']},
  priest:  {n:'사제',      star:3, img:'mage',  tint:[1.25, 1.2, 1.05], role:'h', wt:'s', hp:330, at:5,  df:1, as:1.3, rg:140, sp:42, cr:3,  g:{hp:21,  at:.5},  sk:['heal','bless','revive']},
  dark:    {n:'흑기사',    star:3, img:'sword', tint:[1.3, .62, .62],  role:'m', wt:'m', hp:600, at:11, df:3, as:.9,  rg:18,  sp:48, cr:10, g:{hp:36, at:1.1}, sk:['blood','fear','exec']},
  warlock: {n:'주술사',    star:4, img:'mage',  tint:[1.1, .7, 1.35],  role:'s', wt:'s', hp:320, at:12, df:1, as:1.3, rg:160, sp:40, cr:6,  g:{hp:21,  at:1.25}, sk:['curse','drain','hellfire']},
  paladin: {n:'성기사',    star:5, img:'sword', tint:[1.35, 1.18, .7], role:'m', wt:'m', hp:850, at:10, df:7, as:1.0, rg:18,  sp:44, cr:6,  g:{hp:60, at:1.0}, sk:['smite','aegis','judge']},
};
const CLS_ORDER = ['soldier', 'mage', 'guard', 'archer', 'priest', 'dark', 'warlock', 'paladin'];
const HIRE = [0, 100, 300, 1200, 4000, 12000]; // 별별 고용·변경 오브

// 스킬: req 필요한 클래스 레벨, eth 에테르 소모, cd 재사용(초). k 는 효과 종류
const SK = {
  charge:  {n:'돌진 베기',   req:5,  eth:6,  cd:6,  k:'strike', m:2.2, d:'적 하나에게 달려들어 공격력의 220% 피해'},
  guard:   {n:'방패 들기',   req:15, eth:10, cd:12, k:'shield', t:5, v:50, d:'5초 동안 받는 피해 50% 감소'},
  sweep:   {n:'휩쓸기',     req:30, eth:16, cd:9,  k:'aoe', m:1.6, r:60, d:'주변 적 모두에게 160% 피해'},
  bolt:    {n:'마력 화살',   req:5,  eth:6,  cd:5,  k:'strike', m:2.4, d:'적 하나에게 240% 마법 피해'},
  frost:   {n:'서리 고리',   req:15, eth:14, cd:10, k:'aoe', m:1.2, r:70, slow:3, d:'대상 주변 적에게 120% 피해, 3초 느려짐'},
  meteor:  {n:'별똥별',     req:30, eth:30, cd:14, k:'aoe', m:3.2, r:85, d:'대상 주변 적에게 320% 피해'},
  taunt:   {n:'도발',       req:5,  eth:6,  cd:10, k:'taunt', r:110, t:4, d:'주변 적이 4초 동안 나를 공격'},
  wall:    {n:'철벽',       req:15, eth:12, cd:14, k:'shield', t:6, v:65, d:'6초 동안 받는 피해 65% 감소'},
  bash:    {n:'방패 치기',   req:30, eth:12, cd:8,  k:'aoe', m:1.4, r:50, stun:1.2, d:'주변 적에게 140% 피해, 1.2초 기절'},
  volley:  {n:'연사',       req:5,  eth:8,  cd:6,  k:'multi', m:1.1, n:3, d:'적 셋에게 110% 피해'},
  poison:  {n:'독화살',     req:15, eth:10, cd:8,  k:'dot', m:.5, t:5, d:'5초 동안 매초 50% 피해'},
  rain:    {n:'화살비',     req:30, eth:26, cd:13, k:'aoe', m:2.2, r:90, d:'넓은 범위에 220% 피해'},
  heal:    {n:'치유',       req:1,  eth:8,  cd:4,  k:'heal', m:3.0, d:'체력이 가장 낮은 아군을 공격력의 300%만큼 회복'},
  bless:   {n:'축복',       req:15, eth:20, cd:16, k:'buff', t:8, v:30, d:'8초 동안 아군 전체 공격력 +30%'},
  revive:  {n:'되살림',     req:30, eth:40, cd:30, k:'revive', d:'쓰러진 아군 하나를 바로 되살림'},
  blood:   {n:'피의 일격',   req:5,  eth:8,  cd:6,  k:'strike', m:2.0, leech:.5, d:'200% 피해, 준 피해의 50% 회복'},
  fear:    {n:'공포',       req:15, eth:14, cd:12, k:'aoe', m:.8, r:70, stun:2, d:'주변 적 2초 기절'},
  exec:    {n:'처형',       req:30, eth:18, cd:9,  k:'strike', m:4.5, d:'적 하나에게 450% 피해'},
  curse:   {n:'저주 구름',   req:5,  eth:10, cd:8,  k:'dot', m:.7, t:5, r:60, d:'대상 주변에 5초 동안 매초 70% 피해'},
  drain:   {n:'영혼 흡수',   req:15, eth:0,  cd:10, k:'gather', v:12, d:'에테르 12 흡수'},
  hellfire:{n:'지옥불',     req:30, eth:40, cd:16, k:'aoe', m:4.2, r:100, d:'넓은 범위에 420% 피해'},
  smite:   {n:'성스러운 일격', req:5, eth:8, cd:6, k:'strike', m:2.4, d:'적 하나에게 240% 피해'},
  aegis:   {n:'수호의 빛',   req:15, eth:24, cd:18, k:'healall', m:2.0, d:'아군 전체를 공격력의 200%만큼 회복'},
  judge:   {n:'심판',       req:30, eth:34, cd:15, k:'aoe', m:3.5, r:90, d:'대상 주변 적에게 350% 피해'},
};
const skOrb = id => 50 + SK[id].req*50, skCry = id => 10 + SK[id].req*4;
const SK_SLOT = 4; // 동시에 켜 둘 수 있는 스킬 수

// 지역: 스테이지마다 바뀐다. 몬스터 그림은 DCSS 타일(CC0)
const AREA = [
  {n:'버려진 묘지',  mob:['rat', 'bat', 'jackal', 'zrat']},
  {n:'무너진 예배당', mob:['skel', 'zomb', 'ghoul', 'fskull']},
  {n:'달빛 납골당',  mob:['mummy', 'ghost', 'wraith', 'gbat']},
  {n:'검은 숲길',   mob:['wolf', 'spider', 'goblin', 'kobold']},
  {n:'가시 성벽',   mob:['orc', 'orcw', 'orck', 'ogre']},
];
const WAVES = 10;
const MOBN = (st, w) => 18 + w*4 + st*3;             // 웨이브 몬스터 수
const MLV = (st, w) => (st - 1)*WAVES + w;            // 몬스터 레벨
const MHP = L => Math.round(9*Math.pow(1.15, L - 1));
const MAT = L => 1.8*Math.pow(1.11, L - 1);
const MGOLD = L => Math.max(1, Math.round(1.6*Math.pow(1.105, L - 1)));
const MEXP = L => Math.max(1, Math.round(2*Math.pow(1.1, L - 1)));
const WAVE_ORB = st => 6 + st*4;                      // 웨이브를 넘길 때 오브
const TOWER0 = 5000;

// 유닛 레벨: 사냥 경험치로 오르고, 남은 경험치만큼 골드로 바로 올릴 수도 있다
const NEED = lv => Math.round(40 + 12*Math.pow(lv, 1.8));
const CNEED = clv => 8 + clv*4;                        // 클래스 레벨: 처치마다 1씩
const REINC_LV = 100, reincCry = u => 20 + Math.floor(u.lv/2) + u.reinc*5;
const fireOrb = u => 20 + u.lv*2 + u.grade*40;
const RESPAWN = u => Math.min(40, 8 + u.lv*.25);
const PARTY_MAX = 8;

// 장비: 6칸. 등급(일반~전설)과 단계(지역)로 수치가 정해진다
const SLOT = [{n:'무기', k:'w'}, {n:'머리', k:'h'}, {n:'몸통', k:'b'}, {n:'손', k:'g'}, {n:'발', k:'f'}, {n:'장신구', k:'a'}];
const IG = [{n:'일반', c:'#d8d2c4', m:1}, {n:'고급', c:'#7fe07a', m:1.35}, {n:'희귀', c:'#6ab8ff', m:1.8}, {n:'영웅', c:'#c890ff', m:2.5}, {n:'전설', c:'#ffa94a', m:3.5}];
const INAME = {
  w_m:['몽둥이', '굽은 칼', '팔치온', '넓은 도끼', '대검', '마검'], w_r:['투석구', '짧은 활', '사냥 활', '석궁', '장궁', '대형 석궁'], w_s:['나무 지팡이', '뼈 지팡이', '수정 지팡이', '달 지팡이', '피 지팡이', '별 지팡이'],
  h:['천 모자', '가죽 모자', '철 투구', '뿔 투구', '얼굴 가리개', '왕관 투구'], b:['짐승 가죽', '가죽 갑옷', '사슬 갑옷', '띠 갑옷', '수정 판금', '황금 비늘'],
  g:['천 장갑', '가죽 장갑', '징 장갑', '건틀릿', '강철 손', '룬 장갑'], f:['헝겊 신', '가죽 장화', '줄무늬 장화', '숲 장화', '군화', '강철 장화'], a:['구리 반지', '철 반지', '푸른 부적', '금 반지', '붉은 수정', '황금 가면'],
};
const ISTAT = {w:{at:5}, h:{hp:30, df:1}, b:{hp:60, df:2}, g:{at:2, cr:1}, f:{hp:20, sp:2}, a:{at:2, hp:15, cr:1}};
const INV_MAX = 300, CHEST_P = .025;

// 상점 전리품 상자: 카드 6장
const BOX = [
  {n:'일일 전리품', ic:'deck0', cost:0, free:8*3600, d:'골드 · 오브 · 일반~희귀 장비 · ★1~2 유닛 카드', star:[60, 35, 5, 0, 0], grade:[70, 25, 5, 0, 0, 0], ig:[60, 30, 10, 0, 0]},
  {n:'희귀 전리품', ic:'deck1', cost:300, d:'골드 · 오브 · 고급~영웅 장비 · ★1~4 유닛 카드', star:[30, 35, 25, 10, 0], grade:[40, 35, 18, 6, 1, 0], ig:[0, 45, 40, 14, 1]},
  {n:'전설 전리품', ic:'deck2', cost:1000, d:'골드 · 오브 · 희귀~전설 장비 · ★3~5 유닛 카드', star:[0, 0, 50, 35, 15], grade:[10, 30, 30, 20, 8, 2], ig:[0, 0, 55, 35, 10]},
];

// 임무: 단계형(보상이 영구 강화) + 일일
const QUEST = [
  {id:'kill', n:'에테르 저장소 넓히기', d:'몬스터를 많이 물리칠수록 에테르를 더 많이 담을 수 있습니다.', goal:lv => 500*lv, rw:lv => ({eth:50}), rn:'에테르 최대 +50'},
  {id:'stage', n:'봉인석 다지기', d:'새 스테이지를 열 때마다 봉인석이 단단해집니다.', goal:lv => lv, rw:lv => ({tower:1000}), rn:'봉인석 내구 +1000'},
  {id:'chest', n:'상자 줍기', d:'전투 중 떨어진 아이템 상자를 줍습니다.', goal:lv => 10*lv, rw:lv => ({crystal:40}), rn:'크리스탈 +40'},
  {id:'open', n:'전리품 상자 열기', d:'상점의 전리품 상자를 엽니다.', goal:lv => 3*lv, rw:lv => ({crystal:100}), rn:'크리스탈 +100'},
];
const DAILY = [
  {id:'dkill', n:'오늘의 사냥', d:'몬스터 800마리 처치', goal:800, rw:{crystal:30}},
  {id:'dlearn', n:'배움의 날', d:'스킬 3번 배우기', goal:3, rw:{crystal:50}},
  {id:'dsell', n:'정리 정돈', d:'아이템 10개 매각', goal:10, rw:{crystal:30}},
  {id:'dheal', n:'치유자의 마음', d:'아군 회복 총량 5,000', goal:5000, rw:{crystal:40}},
];
const NAMES = ['한스', '브람', '리나', '에다', '오토', '마렌', '피트', '솔베', '그레타', '카를', '이다', '베른', '루카', '펠릭스', '노라', '야나', '토르', '밀라', '에릭', '하나'];
