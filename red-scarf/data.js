'use strict';
// 데이터. 구조·공식·확률은 정리본(세 번째 게임 시스템 완전 정리 v1.32)을 따른다. 이름·그림은 우리 것.
const DC = {"m00":0,"m01":1,"m02":2,"m03":3,"m04":4,"m05":5,"m06":6,"m07":7,"m08":8,"m09":9,"m10":10,"m11":11,"m12":12,"m13":13,"m14":14,"m15":15,"m16":16,"m17":17,"m18":18,"m19":19,"m20":20,"m21":21,"m22":22,"m23":23,"m24":24,"m25":25,"m26":26,"m27":27,"m28":28,"m29":29,"m30":30,"m31":31,"m32":32,"m33":33,"m34":34,"m35":35,"g0":36,"g1":37,"g2":38,"g3":39,"skel":40,"golem":41,"mech":42,"ore0":43,"ore1":44,"sw0":45,"sw1":46,"sw2":47,"sw3":48,"sw4":49,"sw5":50,"st0":51,"st1":52,"st2":53,"st3":54,"st4":55,"st5":56,"gax0":57,"gax1":58,"gax2":59,"gax3":60,"gax4":61,"gax5":62,"bow0":63,"bow1":64,"bow2":65,"bow3":66,"bow4":67,"bow5":68,"xbow0":69,"xbow1":70,"xbow2":71,"xbow3":72,"xbow4":73,"xbow5":74,"gun0":75,"gun1":76,"gun2":77,"gun3":78,"gun4":79,"gun5":80,"can0":81,"can1":82,"can2":83,"can3":84,"can4":85,"can5":86,"spr0":87,"spr1":88,"spr2":89,"spr3":90,"spr4":91,"spr5":92,"lnc0":93,"lnc1":94,"lnc2":95,"lnc3":96,"lnc4":97,"lnc5":98,"book0":99,"book1":100,"book2":101,"book3":102,"book4":103,"book5":104,"ha0":105,"ha1":106,"ha2":107,"ha3":108,"ha4":109,"ha5":110,"hb0":111,"hb1":112,"hb2":113,"hb3":114,"hb4":115,"hb5":116,"ac_shoe0":117,"ac_shoe1":118,"ac_shield0":119,"ac_shield1":120,"ac_wing0":121,"ac_wing1":122,"ac_ring0":123,"ac_ring1":124,"ac_amu0":125,"ac_amu1":126,"chest":127,"deck0":128,"deck1":129,"deck2":130,"goldpile":131,"crys":132,"orbi":133};
const VER = 2, KEY = 'redscarf-sav-v2';
// ── 시간·거리 단위: 참고 게임은 프레임(초당 30)과 픽셀(가로 720) 기준. 우리 전장은 가로 540이라 거리는 ×0.75
const FPS = 30, RU = 45*.75;                                                       // 사거리 1 = 33.75px
const atkWait = (spd, fixed) => (fixed ? 70 : spd >= 9 ? 8 : (9 - spd)*8)/FPS;     // 공격 사이 대기(초)
const moveSpd = spd => 90*.75/(1.425 - .001*(spd - 2));                            // 초당 이동 px
const skRate = spd => spd >= 15 ? 1 : (spd + 1)/6;                                 // 스킬 게이지 차는 빠르기(속도 5 = 1)
const AT_N = ['물리', '마법', '화살', '포탄'];
const GRADE_N = ['C', 'B', 'A', 'S', 'SS', 'SSS'], GRADE_M = [1, 1.1, 1.2, 1.3, 1.5, 1.8], GRADE_C = ['#d8b25a', '#b8c8d8', '#7fe07a', '#6ab8ff', '#c890ff', '#ff7a6a'];
const CUR = {crystal:{n:'크리스탈', ic:13, c:'#7fd0ff'}, orb:{n:'오브', ic:12, c:'#ff9a4a'}, gold:{n:'골드', ic:14, c:'#ffd24a'}};
// 무기 계열 10개
const WF = {sw:'검·둔기', st:'지팡이', bow:'활', xbow:'석궁', gun:'총', can:'대포', spr:'창', lnc:'랜스', gax:'대검·도끼', book:'마법서'};
const WF_W = {sw:34, st:33, xbow:28, bow:26, spr:24, gun:19, can:18, gax:16, lnc:15, book:15}; // 드랍 후보 목록에 들어가는 무게

// ── 직업 25종 (이름은 우리 것, 능력치는 등급대 범위 안). 방어 [물리, 마법, 화살, 포탄]
const C_ = (n, tier, wf, at, role, img, tint, hp, atk, def, spd, cr, g, rg, hire, o) => Object.assign({n, tier, wf, at, role, img, tint, hp, atk, def, spd, cr, g, rg, hire}, o || {});
const CLS = [null,
  C_('검병', 1, 'sw', 0, 'm', 'sword', null, 1768, 8, [8, 4, 6, 3], 5, 1, {hp:8, at:1, df:.13, cr:0}, 1, 100, {free:1}),
  C_('궁수', 1, 'bow', 2, 'r', 'mage', [.8, 1.15, .75], 1064, 4, [5, 3, 5, 2], 9, 3, {hp:2, at:1, df:0, cr:.13}, 7, 100, {free:1}),
  C_('견습 마법사', 1, 'st', 1, 's', 'mage', null, 1270, 10, [3, 8, 3, 2], 5, 1, {hp:4, at:2, df:0, cr:0}, 5, 250),
  C_('석궁병', 1, 'xbow', 2, 'r', 'mage', [1.1, .95, .7], 824, 8, [6, 3, 8, 4], 4, 1, {hp:4, at:1, df:0, cr:0}, 6, 250),
  C_('수련 사제', 1, 'st', 1, 'h', 'mage', [1.25, 1.2, 1.05], 1270, 8, [3, 8, 3, 3], 5, 1, {hp:4, at:1, df:0, cr:0}, 5, 250),
  C_('방패병', 2, 'sw', 0, 'm', 'sword', [.72, .9, 1.35], 4420, 28, [24, 12, 20, 15], 3, 1, {hp:20, at:1, df:.13, cr:0}, 1, 450),
  C_('총잡이', 2, 'gun', 3, 'r', 'mage', [.9, .9, .9], 2575, 28, [12, 10, 12, 15], 6, 25, {hp:4, at:2.5, df:.07, cr:.5}, 9, 900),
  C_('정찰병', 2, 'sw', 0, 'm', 'sword', [.8, 1.1, .8], 2700, 72, [15, 10, 12, 8], 10, 5, {hp:6, at:4, df:.07, cr:0}, 1, 600),
  C_('창병', 2, 'spr', 0, 'm', 'sword', [1.1, 1.05, .8], 3034, 39, [15, 10, 14, 12], 6, 5, {hp:9, at:2.5, df:.07, cr:0}, 1.6, 900),
  C_('원소술사', 2, 'st', 1, 's', 'mage', [.75, 1, 1.35], 2800, 45, [10, 15, 10, 10], 6, 5, {hp:9, at:3, df:0, cr:0}, 5, 1200),
  C_('연금술사', 2, 'book', 0, 'x', 'mage', [.85, 1.2, 1], 3200, 35, [12, 12, 12, 12], 6, 1, {hp:9, at:2, df:.07, cr:0}, 4, 1400),
  C_('포병', 3, 'can', 3, 'r', 'sword', [.85, .85, .95], 5165, 226, [22, 18, 20, 25], 2, 12, {hp:21, at:2.6, df:.14, cr:0}, 8, 1600, {fixed:1}),
  C_('기사', 3, 'lnc', 0, 'm', 'sword', [.95, .95, 1.2], 6386, 483, [34, 20, 28, 22], 6, 12, {hp:32, at:2.6, df:.25, cr:0}, 1.3, 1825),
  C_('사령술사', 3, 'st', 1, 's', 'mage', [.8, .7, .9], 4172, 500, [18, 25, 15, 15], 6, 12, {hp:8, at:3, df:.14, cr:0}, 5, 1825),
  C_('암살자', 3, 'sw', 0, 'm', 'sword', [.7, .7, .8], 4500, 932, [22, 15, 20, 15], 10, 78, {hp:10, at:5, df:.14, cr:1}, 1, 2960),
  C_('성직자', 3, 'st', 1, 'h', 'mage', [1.3, 1.25, 1.1], 5337, 300, [20, 25, 18, 18], 6, 1, {hp:21, at:1.2, df:.14, cr:0}, 5, 1700),
  C_('광전사', 3, 'gax', 0, 'm', 'sword', [1.3, .75, .7], 6000, 700, [25, 15, 20, 18], 7, 12, {hp:28, at:4, df:.14, cr:0}, 1.2, 2400),
  C_('성기사', 4, 'sw', 0, 'm', 'sword', [1.35, 1.2, .75], 8620, 1986, [40, 35, 38, 30], 5, 16, {hp:100, at:3.5, df:.38, cr:0}, 1, 4480),
  C_('대마법사', 4, 'st', 1, 's', 'mage', [1.1, .7, 1.35], 5220, 5065, [30, 40, 30, 28], 7, 16, {hp:35, at:6, df:.13, cr:0}, 5.5, 15500),
  C_('검성', 4, 'sw', 0, 'm', 'sword', [1.2, 1.2, 1.2], 6449, 3560, [38, 28, 32, 30], 8, 65, {hp:60, at:3.75, df:.29, cr:0}, 1, 8880),
  C_('파수꾼', 4, 'sw', 0, 'm', 'sword', [.7, .8, .85], 8000, 2200, [40, 32, 40, 40], 4, 1, {hp:90, at:3.5, df:.38, cr:0}, 1, 6000),
  C_('학살자', 4, 'gax', 0, 'm', 'sword', [1.35, .6, .6], 7000, 4500, [36, 26, 30, 28], 7, 30, {hp:60, at:5, df:.29, cr:0}, 1.2, 12000),
  C_('그림자 군주', 4, 'sw', 0, 'm', 'sword', [.6, .6, .75], 6000, 4000, [35, 30, 30, 30], 8, 40, {hp:50, at:4, df:.29, cr:0}, 1, 8880),
  C_('대현자', 5, 'st', 1, 's', 'mage', [1.35, 1.3, .8], 9500, 15320, [40, 45, 40, 40], 7, 1, {hp:100, at:8, df:.25, cr:.25}, 6, 24600),
  C_('용기사', 5, 'sw', 0, 'm', 'sword', [1.35, .9, .6], 12000, 16500, [45, 40, 42, 42], 8, 60, {hp:120, at:9, df:.5, cr:.5}, 1.1, 25600),
];
// 비율: 1~2는 2, 그 뒤 세 클래스마다 +1, 마지막 둘은 10
for (let i = 1; i <= 25; i++) CLS[i].ratio = i <= 2 ? 2 : Math.min(10, 2 + Math.ceil((i - 2)/3));
const TIER_CLS = t => CLS.map((c, i) => c && c.tier === t ? i : 0).filter(Boolean);

// ── 스킬 70개 + 몬스터 전용. cap 장착 용량, req 필요 클래스 레벨, c 가르치는 클래스, eth 에테르, cd 쿨타임, orb 오브 가격. 각인 크리스탈 = 오브의 약 12.1%
// k 효과 종류, m 배율, ex 전용 클래스, gl 전역, t 공격 유형(0 물리 1 마법 2 화살 3 포탄, -1 시전자 유형)
const S_ = (id, n, grp, cap, req, c, eth, cd, orb, k, o, d) => { const r = Object.assign({id, n, grp, cap, req, c, eth, cd, orb, cry:Math.round(orb*.1212), k, d}, o || {}); if (o && o.n !== undefined){ r.cnt = o.n; r.n = n; } return r; };
const SKL = [
  // 단일 대상 공격 6
  S_('s_bash', '강타', '단일', 1, 5, 1, 10, 3, 300, 'single', {m:1.0, kb:1, t:0}, '적 하나를 치고 뒤로 밀어낸다 (×1.0)'),
  S_('s_aim', '겨눠 쏘기', '단일', 1, 5, 2, 10, 3.6, 360, 'single', {m:1.5, t:2}, '적 하나에게 ×1.5 화살'),
  S_('s_shove', '방패 밀치기', '단일', 2, 15, 6, 20, 4.2, 900, 'single', {m:1.6, kb:1, t:0}, '×1.6 피해와 넉백'),
  S_('s_dagger', '단검 투척', '단일', 3, 25, 8, 30, 4.5, 1500, 'single', {m:2.0, rg:10, t:0}, '사거리 10까지 던져 ×2.0'),
  S_('s_javelin', '투창', '단일', 4, 40, 9, 40, 5, 2100, 'single', {m:2.0, rg:12, t:0}, '사거리 12까지 던져 ×2.0'),
  S_('s_backstab', '그림자 습격', '단일', 5, 55, 8, 55, 5.4, 2700, 'single', {m:3.0, back:1, t:0, ex:[8, 15]}, '적 뒤로 순간 이동해 ×3.0 (정찰병·암살자 전용)'),
  // 범위·다수 공격 16
  S_('s_burst', '마력 폭발', '범위', 2, 25, 3, 50, 7.2, 1440, 'nova', {m:1.25, r:2.5, t:1}, '주변 다수에게 ×1.25 마법'),
  S_('s_blizzard', '서리 폭풍', '범위', 8, 80, 10, 150, 12, 9600, 'nova', {m:2.0, r:3, freeze:20, t:1}, '주변 다수에게 ×2.0, 빙결 20초'),
  S_('s_firewall', '불의 벽', '범위', 6, 60, 10, 120, 10.5, 6000, 'line', {m:2.0, fire:1, t:1}, '직선 ×2.0, 불 장판'),
  S_('s_lightlance', '빛의 창', '범위', 7, 70, 16, 120, 10, 7000, 'line', {m:2.0, t:1}, '직선 ×2.0 빛'),
  S_('s_whirl', '회오리', '범위', 6, 55, 10, 100, 9, 5000, 'line', {m:1.5, stun:3, t:1}, '직선 ×1.5, 행동 불가 3초'),
  S_('s_fan', '부채꼴 사격', '범위', 4, 30, 4, 60, 8, 2400, 'fan', {m:.33, n:10, t:2, ex:[4]}, '화살 10발 × 0.33 (석궁병 전용)'),
  S_('s_charge', '돌격', '범위', 6, 45, 13, 90, 9, 4320, 'charge', {m:1.5, t:0, ex:[13]}, '직선 돌진 ×1.5, 앞을 막는 적을 대신 공격 (기사 전용)'),
  S_('s_spin', '회전 베기', '범위', 10, 90, 17, 150, 12, 10920, 'spin', {m:2.5, hits:[12, 16], t:0}, '근처 다수를 12~16회 ×2.5'),
  S_('s_leap', '도약 내려찍기', '범위', 5, 35, 9, 80, 8, 2880, 'leap', {m:1.0, bonus:1.5, r:2, t:0, ex:[9]}, '뛰어올라 떨어진 자리 범위 (배수 +1.5, 창병 전용)'),
  S_('s_fireshell', '화염 포격', '범위', 6, 40, 12, 80, 9, 3600, 'shell', {m:1.0, fire:1, r:2.2, t:3, ex:[12]}, '×1.0 포격, 불 장판 (포병 전용)'),
  S_('s_poisonshell', '독구름 포격', '범위', 7, 60, 12, 100, 10, 5400, 'shell', {m:1.0, poison:10, r:2.2, t:3, ex:[12]}, '×1.0 포격, 독 10초 (포병 전용)'),
  S_('s_carpet', '융단 포격', '범위', 12, 128, 12, 200, 16.5, 17280, 'carpet', {m:1.0, hits:[3, 5], n:10, t:3, ex:[12]}, '근처 10명 안팎을 3~5회 ×1.0 (포병 전용)'),
  S_('s_corpse', '시체 폭발', '범위', 9, 100, 14, 160, 11, 10000, 'corpse', {t:1, ex:[14]}, '시체가 연쇄 폭발, 시전자 공격값 피해 (사령술사 전용)'),
  S_('s_vamp', '흡혈 베기', '범위', 11, 110, 22, 180, 13, 12000, 'vamp', {m:1.0, n:5, t:0}, '최대 5명 ×1.0, 준 피해 절반만큼 회복'),
  S_('s_doom', '죽음의 일격', '범위', 15, 120, 22, 200, 15, 16320, 'doom', {t:0}, '시전자 공격값 피해 + 죽음의 선고 10초'),
  S_('s_shuriken', '회전 수리검', '범위', 8, 75, 15, 140, 10, 8640, 'shuriken', {m:1.5, n:[4, 6], t:0, ex:[15]}, '수리검 4~6개가 주변을 돌며 ×1.5 (암살자 전용)'),
  // 지속 피해·상태 이상 14
  S_('s_fireground', '불 장판', '상태', 2, 12, 3, 25, 4, 600, 'zone', {z:'fire', r:1.8, t:1}, '위에 있는 적이 매초 최대 체력 1%'),
  S_('s_poisonarrow', '독화살', '상태', 1, 10, 2, 20, 2.5, 360, 'status', {s:'poison', time:5, t:2}, '독: 매초 현재 체력 5%, 5초'),
  S_('s_bleed', '출혈 베기', '상태', 3, 20, 8, 30, 4, 1200, 'status', {s:'bleed', time:10, t:0}, '출혈: 매초 최대 체력 1%, 10초'),
  S_('s_pollute', '오염 증기', '상태', 5, 40, 11, 60, 6, 3000, 'zone', {z:'pollute', r:2, t:0}, '위에 있는 적이 매초 최대 체력 1%'),
  S_('s_paralyze', '마비', '상태', 6, 50, 10, 80, 7, 4000, 'status', {s:'para', time:5, t:1}, '5초 동안 모든 행동 정지'),
  S_('s_fear', '공포', '상태', 6, 45, 14, 70, 7, 3600, 'status', {s:'fear', time:5, t:1}, '5초 동안 반대 방향으로 도망'),
  S_('s_infect', '언데드 감염', '상태', 7, 60, 14, 90, 8, 5000, 'status', {s:'undead', time:35, t:1, ex:[14]}, '35초 동안 언데드 상태 (사령술사 전용)'),
  S_('s_purge', '언데드 소멸', '상태', 8, 70, 16, 100, 9, 6000, 'purge', {t:1}, '언데드 몬스터·언데드 상태 적을 즉시 소멸'),
  S_('s_deatheye', '즉사의 눈', '상태', 10, 90, 15, 120, 9, 9000, 'death', {n:1, t:0}, '1/3 확률로 최대 체력 1.5배 피해, 실패하면 1'),
  S_('s_deathsong', '죽음의 노래', '상태', 20, 125, 23, 150, 10.8, 18000, 'death', {n:3, t:1}, '주변 셋에게 즉사 판정'),
  S_('s_charm', '유혹', '상태', 12, 100, 19, 120, 9, 11000, 'charm', {n:1}, '1/3 확률로 20초 동안 아군'),
  S_('s_charmsong', '유혹의 노래', '상태', 16, 115, 19, 150, 10.5, 15000, 'charm', {n:5}, '최대 5명에게 각각 1/3 확률로 20초 아군'),
  S_('s_pull', '사슬 끌어오기', '상태', 4, 30, 13, 40, 5, 2000, 'pull', {}, '먼 적을 끌어와 이동 불가 10초'),
  S_('s_taunt', '도발', '상태', 1, 10, 6, 20, 3, 360, 'taunt', {r:3}, '주변 적이 나를 공격'),
  // 회복·부활·해제 9
  S_('s_heal', '치유', '회복', 1, 15, 5, 10, 1.2, 540, 'healweak', {}, '가장 약한 아군을 시전자 공격값만큼 회복'),
  S_('s_selfheal', '자기 치유', '회복', 1, 20, 6, 15, 3, 800, 'healself', {}, '자신을 공격값만큼 회복'),
  S_('s_healvapor', '회복 증기', '회복', 4, 40, 11, 60, 8, 3000, 'zone', {z:'heal', r:2.2, ally:1}, '위에 있는 아군 매초 최대 체력 1%'),
  S_('s_sacrifice', '희생', '회복', 6, 60, 18, 80, 9, 6000, 'sacrifice', {}, '자기 현재 체력 10%로 주변 아군 최대 체력 10% 회복'),
  S_('s_reserve', '부활 예약', '회복', 7, 75, 16, 100, 10, 8000, 'reserve', {}, '즉시 5% 회복, 10초 안에 쓰러지면 바로 부활'),
  S_('s_cleanse', '정화', '회복', 2, 25, 5, 30, 4, 1500, 'cleanse', {}, '디버프 걸린 아군 하나의 디버프 해제'),
  S_('s_revive', '부활', '회복', 10, 95, 16, 150, 12, 12000, 'revive', {}, '쓰러진 아군 하나를 체력 전부로'),
  S_('s_healall', '전체 회복', '회복', 12, 110, 19, 200, 14, 16000, 'healall', {}, '아군 전체 20% + 30초 동안 매초 1%'),
  S_('s_purify', '전체 정화 회복', '회복', 16, 132, 23, 250, 15, 24000, 'purify', {}, '아군 전체 50% + 디버프 해제 + 5초 경험치 2배'),
  // 강화·방어 버프 11
  S_('s_atkup', '공격 상승', '강화', 5, 30, 7, 80, 9, 3000, 'buff', {s:'atkUp', time:25, r:3}, '범위 아군 피해 배수 2, 25초'),
  S_('s_defup', '방어 상승', '강화', 5, 25, 6, 70, 8, 2500, 'buff', {s:'defUp', time:25, r:3}, '범위 아군 방어 배수 +1.5, 받는 피해 절반, 25초'),
  S_('s_swift', '신속 증기', '강화', 4, 20, 11, 50, 6, 1800, 'zone', {z:'swift', r:2.2, ally:1}, '위에 있는 아군 속도 ×1.65'),
  S_('s_expvapor', '경험치 증기', '강화', 3, 12, 11, 35, 3.6, 1080, 'zone', {z:'exp', r:2.2, ally:1}, '위에 있는 아군 경험치 2배'),
  S_('s_bullet', '탄환 충전', '강화', 3, 15, 7, 40, 3.6, 1200, 'bullet', {ex:[7]}, '한 발씩 최대 5발, 발당 배수 +0.4, 25초 (총잡이 전용)'),
  S_('s_stealth', '은신', '강화', 6, 50, 15, 90, 8, 4500, 'self', {s:'stealth', time:10, ex:[15]}, '대상에서 빠지고 공격 배수 +0.2 (암살자 전용)'),
  S_('s_counter', '반격', '강화', 8, 80, 18, 120, 10, 9000, 'self', {s:'counter', time:15}, '받은 피해의 50% 반사'),
  S_('s_shield', '보호막', '강화', 6, 55, 18, 100, 9, 5500, 'shield', {all:0, time:25}, '최대 체력 50% 흡수, 25초'),
  S_('s_shieldall', '수호의 장막', '강화', 12, 150, 18, 200, 12, 20000, 'shield', {all:1, time:15}, '아군 전체 최대 체력 50% 흡수, 15초'),
  S_('s_berserk', '광폭화', '강화', 15, 200, 22, 220, 12.6, 30000, 'self', {s:'berserk', time:15, ex:[22]}, '배수 +2, 주변 모두 공격, 공격마다 자기 체력 0.1% (학살자 전용)'),
  S_('s_escape', '긴급 탈출', '강화', 20, 345, 20, 250, 12, 40200, 'escape', {}, '위험할 때 타워 근처로 날아감'),
  // 소환·변신 4
  S_('s_skeleton', '해골 소환', '소환', 6, 12, 14, 50, 6, 3600, 'skeleton', {}, '시체 1구당 해골 2기, 최대 24기'),
  S_('s_machine', '전투 기계', '소환', 8, 100, 21, 150, 12, 10000, 'machine', {}, '전투 기계 1기 제작, 최대 12기'),
  S_('s_mech', '기계 탑승', '소환', 10, 150, 21, 220, 16.5, 16500, 'self', {s:'mech', time:50, ex:[21]}, '50초 탑승: 피해 +0.5, 방어 배수 3 (파수꾼 전용)'),
  S_('s_clone', '분신술', '소환', 9, 185, 23, 200, 15, 15000, 'clone', {}, '같은 레벨 분신 8명, 20초'),
  // 편의 2
  S_('s_autochest', '상자 열기', '편의', 1, 5, 4, 0, .5, 300, 'autochest', {}, '필드 상자를 저절로 연다'),
  S_('s_gather', '에테르 모으기', '편의', 2, 50, 5, 0, .3, 600, 'gather', {}, '에테르 증기를 집중해서 모은다'),
  // 전역 8 (부대 공용, 화면 아이콘으로 사용)
  S_('g_airship', '비공정 포격', '전역', 16, 132, 19, 420, 23.6, 22020, 'g', {m:1.0, hits:12, t:0, gl:1}, '전장에 지속 포격 ×1.0'),
  S_('g_ice', '얼음 소환', '전역', 18, 160, 20, 500, 28, 40000, 'g', {m:2.0, freeze:1, gl:1, ign:1}, '×2.0, 빙결'),
  S_('g_bolt', '번개 소환', '전역', 20, 200, 20, 600, 30, 60000, 'g', {m:3.5, para:10, gl:1, ign:1}, '×3.5, 일부 마비 10초'),
  S_('g_dragon', '화염 드래곤', '전역', 24, 255, 22, 700, 35, 100000, 'g', {m:6.5, gl:1, ign:1}, '×6.5'),
  S_('g_quake', '지진', '전역', 22, 230, 21, 650, 32, 80000, 'g', {m:1/3.5, hits:[6, 10], root:10, gl:1, ign:1, quake:1}, '×(1/3.5)를 6~10회, 이동 불가 10초'),
  S_('g_flare', '태양 홍염', '전역', 26, 300, 24, 800, 38, 150000, 'g', {m:1/2.5, hits:[8, 12], fire:1, gl:1, ign:1}, '×(1/2.5)를 8~12회, 불 장판'),
  S_('g_meteor', '운석', '전역', 30, 385, 25, 900, 43.75, 364800, 'g', {m:12.5, fire:1, gl:1, ign:1}, '×12.5, 불 장판'),
  S_('g_revive', '전체 부활', '전역', 20, 250, 24, 650, 40, 66000, 'g', {rev:1, gl:1}, '쓰러진 아군 전원을 체력 전부로'),
];
const SK = {}; SKL.forEach(s => SK[s.id] = s);
const CLS_SK = i => SKL.filter(s => s.c === i).map(s => s.id);
// 몬스터 전용 스킬 (가격 0)
const MSK = { // 효과는 정리본 미확인 → 우리가 정함 (에테르 50~2,000 · 쿨타임 5~50초 범위 안)
  m_plague:{n:'역병', eth:50, cd:10, s:'plague', time:10}, m_slow:{n:'둔화', eth:50, cd:8, s:'slow', time:8}, m_atkdn:{n:'약화', eth:60, cd:9, s:'atkDn', time:10}, m_defdn:{n:'방어 붕괴', eth:60, cd:9, s:'defDn', time:10},
  m_bolt:{n:'저주탄', eth:80, cd:6, dmg:2}, m_heal:{n:'어둠의 치유', eth:80, cd:8, heal:.25}, m_roar:{n:'포효', eth:200, cd:15, aoe:1.5},
  m_summon:{n:'무리 부르기', eth:300, cd:20, summon:2}, m_spit:{n:'독 뱉기', eth:70, cd:7, dmg:1, s:'poison', time:5}, m_slam:{n:'내려찍기', eth:120, cd:10, dmg:1.5, s:'stun', time:2},
  m_howl:{n:'울부짖음', eth:150, cd:14, aoeS:'fear', time:3}, m_harden:{n:'단단해지기', eth:100, cd:16, self:'defUp', time:8}, m_frenzy:{n:'광란', eth:100, cd:16, self:'atkUp', time:8}, m_drain:{n:'생명 흡수', eth:2000, cd:50, dmg:1.5, leech:1},
};
// 버프·디버프
const BUFF = {poison:'독', plague:'역병', spdUp:'속도 상승', atkUp:'공격 상승', defUp:'방어 상승', slow:'속도 감소', atkDn:'공격 감소', defDn:'방어 감소', expUp:'경험치 상승', bullet:'탄환', root:'이동 불가', stun:'행동 불가', shield:'보호막', freeze:'빙결', mech:'탑승', berserk:'광폭', stealth:'은신', taunt:'도발', counter:'반격', bleed:'출혈', fear:'공포', reserve:'부활 예약', para:'마비', charm:'매혹', undead:'언데드', regen:'자동 회복', doom:'죽음의 선고'};
const DEBUFF = ['poison', 'plague', 'slow', 'atkDn', 'defDn', 'root', 'stun', 'freeze', 'bleed', 'fear', 'para', 'undead', 'doom'];

// ── 패시브 41종 (장신구 특수 효과)
const PAS = [
  ['p_counter', '반격 10%'], ['p_nomagic', '마법 피해 무효'], ['p_noarrow', '화살 피해 무효'], ['p_nocannon', '포탄 피해 무효'], ['p_noquake', '지진 무효'], ['p_firedrink', '불 흡수'], ['p_icerest', '빙결 회복'],
  ['p_ether', '에테르 자동 수집'], ['p_regen', '자동 회복'], ['p_taunt', '상시 도발'], ['p_pierce', '스킬 방어 무시'],
  ['p_im_death', '즉사 면역'], ['p_im_charm', '유혹 면역'], ['p_im_stun', '행동 불가 면역'], ['p_im_poison', '독 면역'], ['p_im_bleed', '출혈 면역'], ['p_im_fear', '공포 면역'], ['p_im_para', '마비 면역'], ['p_im_undead', '언데드 면역'], ['p_im_doom', '죽음의 선고 면역'], ['p_im_plague', '역병 면역'],
  ['p_bufflong', '버프 지속 2배'], ['p_mine', '채광'], ['p_gold', '골드 ×1.5'], ['p_exp', '경험치 +50%'], ['p_ethsave', '에테르 절약 20%'], ['p_cdr', '쿨타임 −10%'], ['p_chest', '상자 드랍 2%'], ['p_surecharm', '유혹 확정'], ['p_suredeath', '즉사 확정'],
  ['p_leech', '흡혈'], ['p_killheal', '처치 회복'], ['p_lowdodge', '저체력 회피'], ['p_lowatk', '저체력 공격'], ['p_lowspd', '저체력 속도'],
  ['p_im_root', '이동 불가 면역'], ['p_gather2', '에테르 모으기 2배'], ['p_heal2', '받는 회복 2배'],
  ['p_atk10', '최종 공격 +10%'], ['p_hp10', '최종 체력 +10%'], ['p_df0', '물리 방어 +10%'], ['p_df1', '마법 방어 +10%'], ['p_df2', '화살 방어 +10%'], ['p_df3', '포탄 방어 +10%'],
];
const PAS_N = {}; PAS.forEach(p => PAS_N[p[0]] = p[1]);

// ── 시드 난수 (표를 매번 같게 만들기 위함)
function SR(seed){ let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }

// ── 장비 표 (코드 범위 안에서 만든다)
const ITEMS = []; // {id, ty:'w'|'ha'|'hb'|'ac', wf, n, req, main, at, df[4], misc, ic, pas, acc}
(function(){ const r = SR(77);
  const HA_N = ['천 모자', '가죽 모자', '두건', '철 투구', '뿔 투구', '얼굴 가리개', '기사 투구', '룬 투구', '피의 투구', '그림자 두건', '해골 투구', '서리 투구', '용비늘 투구', '성흔 투구', '심연 투구', '왕관 투구', '종말 투구'];
  const HA_R = [1, 8, 15, 25, 35, 45, 55, 65, 75, 85, 95, 105, 115, 130, 140, 152, 165];
  HA_R.forEach((q, i) => ITEMS.push({ty:'ha', n:HA_N[i], req:q, main:Math.round(80 + 21.37*(q - 1)), at:0, df:[0, 1, 2, 3].map(() => Math.floor(r()*7)), misc:0, ic:'ha' + Math.min(5, Math.floor(i/3))}));
  const HB_N = ['짐승 가죽', '누더기 옷', '가죽 갑옷', '징 박은 갑옷', '사슬 갑옷', '비늘 갑옷', '띠 갑옷', '반판금', '판금', '흑철 갑옷', '룬 갑옷', '수정 판금', '서리 갑옷', '불꽃 갑옷', '용비늘 갑옷', '그림자 갑옷', '성흔 갑옷', '심연 갑옷', '황금 비늘', '종말 갑옷'];
  const HB_R = [1, 6, 12, 18, 25, 32, 40, 48, 56, 64, 72, 80, 90, 100, 110, 120, 130, 140, 150, 158];
  HB_R.forEach((q, i) => ITEMS.push({ty:'hb', n:HB_N[i], req:q, main:Math.round(180 + 35.9*(q - 1)), at:0, df:[0, 1, 2, 3].map(() => Math.floor(r()*9)), misc:0, ic:'hb' + Math.min(5, Math.floor(i*6/20))}));
  const CNT = {sw:31, st:26, gax:13, bow:6, xbow:6, gun:6, can:6, spr:6, lnc:6, book:5};
  const PRE = ['낡은', '녹슨', '단단한', '날 선', '병사의', '기사의', '흑철', '룬', '피의', '그림자', '서리', '불꽃', '성스러운', '심연의', '용의', '종말의'];
  const BASE = {sw:'검', st:'지팡이', gax:'도끼', bow:'활', xbow:'석궁', gun:'총', can:'대포', spr:'창', lnc:'랜스', book:'마법서'};
  for (const f in CNT){ const n = CNT[f]; for (let i = 0; i < n; i++){ const q = Math.round(1 + 478*Math.pow(i/(n - 1 || 1), 1.15)), at = Math.max(1, Math.round(1 + 87*(q - 1)/478));
      ITEMS.push({ty:'w', wf:f, n:PRE[Math.floor(i*PRE.length/n)] + ' ' + BASE[f] + (n > PRE.length && i % 2 ? ' II' : ''), req:q, main:r() < .25 ? Math.round(q*4) : 0, at, df:[0, 0, 0, 0], misc:r() < .3 ? Math.floor(r()*8) : 0, ic:f + Math.min(5, Math.floor(i*6/n))}); } }
  // 장신구 55개: 신발·방패·날개는 종류마다 하나만
  const ACC = [['shoe', '신발', 'ac_shoe'], ['shield', '방패', 'ac_shield'], ['wing', '날개', 'ac_wing'], ['ring', '반지', 'ac_ring'], ['amu', '목걸이', 'ac_amu']];
  for (let i = 0; i < 55; i++){ const a = ACC[i % 5], p = PAS[i % PAS.length]; ITEMS.push({ty:'ac', acc:a[0], n:p[1].replace(/ [+−]?\d.*$/, '') + '의 ' + a[1], req:1 + i*3, main:0, at:0, df:[0, 0, 0, 0], misc:0, ic:a[2] + (i >= 27 ? 1 : 0), pas:p[0], add:15000 + Math.round(i*19200/54)}); }
  ITEMS.forEach((it, i) => it.id = i);
})();
const ITY = {w:'무기', ha:'투구', hb:'갑옷', ac:'장신구'};
const itemsOf = (ty, wf) => ITEMS.filter(i => i.ty === ty && (!wf || i.wf === wf)).sort((a, b) => a.req - b.req);
// 등급 1~10 강화
function gradeItem(b, g){ const mainAdd = b.ty === 'ha' ? 17680 : b.ty === 'hb' ? 22240 : 26000, mul = g >= 6 ? 1 + (g - 5)*.25 : 1;
  return {main:b.ty === 'ac' ? 0 : Math.round((b.main + (g - 1)*mainAdd)*mul), at:b.ty === 'ac' ? 0 : Math.round(((b.at || 0) + (g - 1)*365*(b.ty === 'w' ? 1 : 0))*mul), df:b.df.map(v => v > 0 ? v + g : 0), misc:b.misc > 0 ? b.misc + g : 0, req:b.req + 90*g*(g - 1)}; }
const sellPrice = (b, s) => Math.round(2.25*s.req + s.main/28.25 + 1.25*s.at + 7.25*s.df.reduce((a, v) => a + v, 0) + 225*s.misc + (b.pas ? b.add : 0));
const IG_C = ['#d8d2c4', '#7fe07a', '#6ab8ff', '#c890ff', '#ffa94a', '#ff6a6a', '#ff4ad2', '#4affe0', '#fff04a', '#ffffff'];
// 등급 판정 (12.2절): 위 등급부터
const IGR = [[10, 3000, 476], [9, 2500, 276], [8, 1998, 201], [7, 1350, 151], [6, 500, 101], [5, 300, 76], [4, 120, 51], [3, 70, 31], [2, 30, 21]];
const rollGrade = V => { for (const [g, v, n] of IGR) if (V >= v && Math.floor(Math.random()*n) === 0) return g; return 1; };

// ── 몬스터 36종 + 거대 보스 4
const MON = [];
(function(){ const geo = (a, b, i, n) => a*Math.pow(b/a, i/(n - 1));
  const AT = {m11:1, m16:1, m17:1, m20:1, m21:1, m23:1, m27:1, m28:1, m29:1, m35:1, m04:2, m05:2, m19:2, m22:2, m30:2, m31:2, m32:3, m33:3, m34:3};
  const UND = ['m03', 'm06', 'm07', 'm10', 'm11', 'm16', 'm17', 'm18', 'm22', 'm23', 'm27', 'm28', 'm35'];
  const NM = ['굶주린 쥐', '묘지 박쥐', '들개', '썩은 쥐', '코볼트 투석꾼', '고블린 궁수', '해골 병사', '좀비', '사냥개', '독거미', '구울', '떠도는 해골',
    '오크', '오크 전사', '늑대', '와르그', '미라', '유령', '와이트', '놀 사수', '오크 주술사', '오크 사제', '해골 궁병', '망령',
    '오우거', '트롤', '오크 기사', '흡혈귀', '그림자', '엘프 마법사', '엘프 명궁', '켄타우로스', '외눈 거인', '바위 거인', '불의 거인', '죽음의 기사'];
  const DF_MID = [12, 14, 16, 18, 20, 24, 28, 30, 34, 40, 60, 325];
  const PASS = {m11:['explode'], m17:['noarrow'], m18:['icerest'], m23:['nomagic'], m25:['lowatk'], m27:['leech'], m29:['nomagic'], m33:['noquake'], m34:['firedrink'], m28:['nocannon'], m35:['im_all'], m08:['lowatk'], m12:['leech']};
  const SKM = {m02:'m_howl', m03:'m_spit', m07:'m_slam', m09:'m_spit', m10:'m_drain', m13:'m_frenzy', m14:'m_howl', m15:'m_summon', m16:'m_plague', m18:'m_harden', m19:'m_slow', m20:'m_bolt', m21:'m_heal', m22:'m_atkdn', m24:'m_roar', m25:'m_harden', m26:'m_frenzy', m27:'m_drain', m28:'m_defdn', m29:'m_atkdn', m31:'m_summon', m32:'m_slam', m33:'m_slam', m35:'m_slow'};
  for (let i = 0; i < 36; i++){ const k = 'm' + String(i).padStart(2, '0'), band = Math.floor(i/12), j = i % 12;
    const hp = band === 0 ? geo(12, 768, j, 12) : band === 1 ? geo(744, 7266, j, 12) : geo(9018, 103614, j, 12);
    const at = band === 0 ? geo(1, 24, j, 12) : band === 1 ? geo(30, 820, j, 12) : geo(1112, 5658, j, 12);
    const dm = band === 0 ? Math.round(geo(1, 15, j, 12)) : band === 1 ? DF_MID[j] : Math.round(48 + 40*j/11), t = AT[k] || 0;
    const df = [0, 1, 2, 3].map(x => x === t ? dm : (x === 0 ? Math.max(1, Math.round(dm*.6)) : Math.round(dm*(.2 + .1*((i + x) % 3)))));
    MON.push({k, n:NM[i], hp:Math.round(hp), at:Math.round(at), df, t, rg:t ? 4 + (i % 3) : 1, ratio:band + 1, exp:Math.round(band === 0 ? geo(4, 100, j, 12) : band === 1 ? geo(150, 600, j, 12) : geo(600, 1200, j, 12)), und:UND.includes(k), pas:PASS[k] || [], sk:SKM[k], spd:4}); }
  const GB = [['뼈의 용', 300000, 6820, 180, 20, 15000], ['불꽃 악마', 1200000, 20000, 220, 23, 20000], ['그림자 용', 3000000, 45000, 260, 26, 25000], ['황금 용', 5250000, 80000, 300, 30, 30000]];
  GB.forEach((g, i) => MON.push({k:'g' + i, n:g[0], hp:g[1], at:g[2], df:[g[3], g[3], g[3], g[3]], t:i % 2, rg:2, ratio:g[4], exp:g[5], und:i === 0, pas:['immune'], sk:'m_roar', spd:3, giant:1}));
})();
const MOB = k => MON.find(m => m.k === k);

// ── 지역 15 · 스테이지 86 · 웨이브 3,847
const REG = [
  ['버려진 묘지', 5, 57, 1, 14, 100, 8, 12], ['무너진 예배당', 6, 85, 12, 54, 129, 12, 50], ['달빛 납골당', 6, 105, 60, 175, 132, 25, 100], ['검은 숲길', 6, 140, 153, 320, 137, 50, 112], ['가시 성벽', 5, 145, 261, 499, 142, 87, 162],
  ['잿빛 늪', 6, 200, 437, 770, 152, 112, 200], ['피의 협곡', 7, 275, 732, 1351, 169, 137, 316], ['얼어붙은 수도원', 6, 240, 1187, 1881, 180, 187, 300], ['망자의 강', 6, 270, 1836, 2904, 195, 225, 362], ['쇠사슬 감옥', 6, 330, 2256, 3516, 214, 275, 437],
  ['불타는 성채', 6, 370, 2772, 4212, 231, 350, 525], ['거미 둥지', 6, 430, 3348, 4992, 251, 412, 625], ['해골 왕좌', 6, 450, 4032, 6060, 268, 500, 725], ['심연의 문', 8, 650, 5256, 8232, 305, 662, 1037], ['끝없는 검은 숲', 1, 100, 8000, 9200, 300, 937, 1087]];
const STAGES = []; // {r, s, waves:[{lv, cnt, C, mobs:[]}], boss:{k, lv}}
(function(){ const r = SR(4242); let gi = 0;
  REG.forEach((R, ri) => { const [n, S, W, L0, L1, M, C0, C1] = R, wts = []; for (let j = 0; j < S; j++) wts.push(1 + .6*j/(S - 1 || 1)); const sw = wts.reduce((a, b) => a + b, 0);
    let counts = wts.map(w => Math.max(10, Math.min(100, Math.round(W*w/sw)))), diff = W - counts.reduce((a, b) => a + b, 0); for (let j = S - 1; diff !== 0; j = (j - 1 + S) % S){ const d = diff > 0 ? 1 : -1; if (counts[j] + d >= 10 && counts[j] + d <= 100){ counts[j] += d; diff -= d; } }
    const c = Math.round(ri*35/14), pool = []; for (let i = Math.max(0, c - 2); i <= Math.min(35, c + 2); i++) pool.push('m' + String(i).padStart(2, '0'));
    let done = 0;
    counts.forEach((nw, j) => { const e = L0 + (L1 - L0)*(j + 1)/S, inc = ri >= 8 ? 12 : null, s0 = inc ? Math.max(1, e - 12*(nw - 1)) : L0 + (L1 - L0)*j/S*.97, step = inc || (e - s0)/Math.max(1, nw - 1), waves = [];
      for (let w = 0; w < nw; w++){ const q = nw > 1 ? w/(nw - 1) : 1, p = (done + w)/W, kmax = ri <= 1 ? 2 : ri <= 7 ? 3 : ri <= 12 ? 4 : 5, k = 1 + Math.floor(r()*kmax), mobs = [];
        for (let x = 0; x < k; x++){ const m = pool[Math.floor(r()*pool.length)]; if (!mobs.includes(m)) mobs.push(m); }
        waves.push({lv:Math.max(1, Math.round(s0 + step*w)), cnt:Math.max(30, Math.min(400, Math.round(M*(.3 + 1.4*q)))), C:Math.round(C0 + (C1 - C0)*p), mobs}); }
      done += nw; const last = waves[waves.length - 1], hasBoss = !(ri <= 9 && j === 0);
      STAGES.push({gi:gi++, r:ri, s:j, waves, boss:hasBoss ? {k:ri === 13 && j === S - 1 ? 'g2' : pool[pool.length - 1], lv:Math.round(last.lv*1.5)} : null, endless:ri === 14}); }); });
})();
const stageName = st => REG[st.r][0] + ' ' + (st.r + 1) + '-' + (st.s + 1);

// ── 상자 (13장)
const BOXT = [
  {n:'일반 상자', ic:'deck0', cost:0, V:100, tierW:[76.63, 15.33, 5.75, 2.00, .30], gradeW:[85.79, 8.58, 3.15, 1.30, .79, .40], gold:[1000, 10000], orb:[100, 800]},
  {n:'중급 상자', ic:'deck1', cost:299, V:700, tierW:[76.63, 15.33, 5.75, 2.00, .30], gradeW:[85.79, 8.58, 3.15, 1.30, .79, .40], gold:[10000, 100000], orb:[500, 4250]},
  {n:'고급 상자', ic:'deck2', cost:999, V:5000, tierW:[0, 0, 93.01, 6.07, .92], gradeW:[0, 0, 97.51, 1.30, .79, .40], gold:[50000, 500000], orb:[1000, 12500], minG:4},
];
const CARD_UP = [100, 500, 2250, 14500, 51200]; // 10장 + 오브 → 한 등급 위 1장

// ── 퀘스트 (14장)
const Q1_GOAL = [1000, 2500, 7000, 10000, 20000, 50000, 100000, 250000, 500000, 750000, 1000000], Q3_GOAL = [10, 25, 70, 100, 200, 300, 400, 500, 600, 700, 800];
const NQ = [
  {id:'q1', n:'에테르 저장소', d:'몬스터를 처치합니다', goal:n => Q1_GOAL[Math.min(10, n - 1)], rn:n => '에테르 상한 ' + (100*n + 500)},
  {id:'q2', n:'타워 해방', d:n => n + '번째 지역의 마지막 스테이지를 깹니다', goal:n => 1, rn:n => '타워 내구 ' + fmtn(1000*n + 5000)},
  {id:'q3', n:'상자 회수', d:'필드의 아이템 상자를 회수합니다', goal:n => Q3_GOAL[Math.min(10, n - 1)], rn:n => '크리스탈 ' + (Math.min(n, 27)*10 + 30)},
  {id:'q4', n:'전리품 상자 열기', d:'상점에서 전리품 상자 5개를 엽니다', goal:n => 5, rn:n => '크리스탈 300'},
];
const fmtn = n => Math.floor(n).toLocaleString('en-US');
const DQ = [
  ['undead', '언데드 몬스터 처치', 500, {gold:500000}], ['kill', '몬스터 처치', 300, {gold:750000}], ['ethget', '에테르 모으기', 100000, {orb:32500}], ['ethuse', '에테르 쓰기', 100000, {crystal:250}],
  ['ship', '비공정 터치', 30, {crystal:175}], ['wave', '웨이브 진행', 100, {crystal:350}], ['dmg', '준 피해 합', 3000000, {crystal:385}], ['heal', '회복량 합', 500000, {crystal:440}],
  ['taken', '받아낸 피해 합', 1000000, {crystal:390}], ['exp', '경험치 획득', 1000000, {crystal:420}], ['goldget', '골드 획득', 1000000, {crystal:250}], ['orbget', '오브 획득', 10000, {crystal:250}],
  ['itemget', '아이템 획득', 100, {orb:38000}], ['accget', '장신구 획득', 1, {crystal:680}], ['sell', '아이템 판매', 60, {crystal:480}], ['reinc', '환생', 3, {crystal:525}],
  ['lvup', '레벨업', 300, {gold:500000}], ['lvexp', '전투 경험치만으로 레벨업', 100, {crystal:350}], ['learn', '스킬 배우기', 5, {crystal:200}], ['skuse', '스킬 사용', 500, {crystal:250}], ['gluse', '전역 스킬 사용', 5, {crystal:290}],
];
// 진행도 해금 퀘스트(던전 쿠폰): 해금 조건·지급량은 정리본에서 확인되지 않아 '지역 3 클리어 후, 10장'으로 정함
const DQ_COUPON = [['c_mine0', '오브 광산 탐사', 'kill', 500, {coupon:['mine', 0, 10]}], ['c_mine1', '크리스탈 광산 탐사', 'kill', 800, {coupon:['mine', 1, 10]}],
  ['c_raid0', '뼈의 용 추적', 'wave', 30, {coupon:['raid', 0, 10]}], ['c_raid1', '불꽃 악마 추적', 'wave', 40, {coupon:['raid', 1, 10]}], ['c_raid2', '그림자 용 추적', 'wave', 50, {coupon:['raid', 2, 10]}], ['c_raid3', '황금 용 추적', 'wave', 60, {coupon:['raid', 3, 10]}]];

// ── 레벨·경험치·환생·해고 공식
const lvCost = (L, ratio) => Math.floor(Math.pow(Math.floor(L*12.75*Math.pow(ratio, 1.25)), 1.25)); // L = 오를 레벨
const reincCry = u => Math.round((u.lv*CLS[u.cls].ratio*.12 + 30)*(1 + .001*Math.min(100, u.reinc)) + Object.keys(u.sk).filter(k => u.sk[k] === 'o').reduce((a, k) => a + SK[k].orb/2750, 0));
const COND_HP = c => c <= 1 ? .5 : c === 2 ? .8 : 1;
const RESPAWN = 60, PARTY_MAX = 8, UNIT_MAX = 32, EQ_MAX = 11, BAG_MAX = 450, FIELD_CHEST_MAX = 80;
const NAMES = ['한스', '브람', '리나', '에다', '오토', '마렌', '피트', '솔베', '그레타', '카를', '이다', '베른', '루카', '펠릭스', '노라', '야나', '토르', '밀라', '에릭', '하나', '울프', '테아', '로이', '케이', '아델', '닐스', '페트라', '요나스', '실비', '마테오', '이리나', '베라'];
