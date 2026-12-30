/* Kiểm thử bắt buộc cho bộ tạo lịch tập (app/generator.js).
 * Chạy: node tools/test_generator.js (không cần cài gói npm).
 * Kiểm tra đủ 13 bất biến trong docs/THIET_KE_BO_TAO_LICH.md mục 9.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const dataCode = fs.readFileSync(path.join(ROOT, 'app', 'data.js'), 'utf8');
const genCode = fs.readFileSync(path.join(ROOT, 'app', 'generator.js'), 'utf8');

const sandbox = { window: {}, console, Date, Math, Set, Map, Array, Object, Number, String, JSON, RegExp, Infinity, isNaN, parseInt, parseFloat };
vm.createContext(sandbox);
vm.runInContext(dataCode, sandbox);
vm.runInContext(genCode, sandbox);

const DATA = sandbox.window.APP_DATA;
const G = sandbox.window.Generator;
const CATALOG = DATA.catalog;
const RULES = DATA.program_rules;
const WEIGHTS = DATA.weights;

const LOTS = {
  1: [
    'hit-dat-tua-ban', 'hit-dat-chong-goi', 'squat-tay-khong', 'lunge-lui',
    'cau-mong', 'cau-mong-1-chan', 'da-chan-sau', 'nang-chan-nam-nghieng',
    'mo-hong-nam-nghieng', 'superman', 'bird-dog',
  ],
  2: [
    'buoc-chan-sang-ngang', 'burpee-buoc', 'squat-nhay', 'dap-xe-tren-khong',
    'da-chan-luan-phien', 'sumo-squat-om-ta', 'lunge-lui-om-ta', 'buoc-len-ghe-om-ta',
    'rdl-1-chan', 'cau-mong-om-ta', 'xach-ta-di-bo',
  ],
  3: [
    'cheo-ta-cui-nguoi-2-qua', 'keo-day-ngoi', 'tach-day-truoc-nguc', 'di-ngang-voi-day',
    'treo-xa-co-vai', 'keo-xa-am', 'hit-xa', 'nang-goi-treo-xa',
    'hit-dat-pike', 'nhon-bap-chan-tay-khong', 'gap-hong-tay-khong',
  ],
  4: [
    'lunge-cheo-sau', 'lunge-ngang', 'buoc-nang-goi', 'chay-nang-goi',
    'cuon-tay-voi-day', 'duoi-tay-sau-voi-day', 'nang-vai-ngang-voi-day',
    'day-vai-voi-day', 'da-chan-sau-voi-day', 'day-nguc-tren-ghe-2-qua',
  ],
};

// Hỗ trợ --assume-ready N (1..4: bật toàn bộ lô 1..N trong bộ nhớ) và --assume-slugs s1,s2,...
const argv = process.argv.slice(2);
let assumeLabel = 'hiện tại';
const slugToName = {};
for (const [name, entry] of Object.entries(DATA.media || {})) {
  if (entry && entry.slug) slugToName[entry.slug] = name;
}
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === '--assume-ready' && argv[i + 1]) {
    const n = parseInt(argv[++i], 10);
    if (![1, 2, 3, 4].includes(n)) {
      console.error('Lỗi: --assume-ready chỉ nhận 1, 2, 3 hoặc 4');
      process.exit(2);
    }
    const slugs = [];
    for (let k = 1; k <= n; k++) slugs.push(...LOTS[k]);
    for (const s of slugs) {
      const exName = slugToName[s];
      if (exName && CATALOG[exName]) {
        CATALOG[exName].ready = true;
        CATALOG[exName].ready_f = true;
      }
    }
    assumeLabel = `giả lập sẵn sàng lô 1..${n} (+${slugs.length} bài)`;
  } else if (argv[i] === '--assume-slugs' && argv[i + 1]) {
    const slugs = argv[++i].split(',').map(s => s.trim()).filter(Boolean);
    for (const s of slugs) {
      const exName = slugToName[s];
      if (exName && CATALOG[exName]) CATALOG[exName].ready = true;
    }
    assumeLabel = `giả lập sẵn sàng ${slugs.length} bài (${slugs.join(', ')})`;
  }
}

const GENDERS = ['male', 'female'];
const GOALS = ['fat_loss', 'muscle', 'fitness', 'glutes'];
const DURATIONS = [4, 13, 26, 52];
const DPWS = [3, 4, 5, 6];
const EQUIP_SETS = [
  { id: 'bw', eq: ['bodyweight'] },
  { id: 'db1', eq: ['bodyweight', 'mat', 'dumbbell', 'bench'] },
  { id: 'full', eq: ['bodyweight', 'mat', 'dumbbell', 'dumbbell_pair', 'barbell', 'bench', 'band', 'pullup_bar'] },
];
const BMIS = [
  { id: 'bmi20', weightKg: 58, heightCm: 170 },
  { id: 'bmi31', weightKg: 90, heightCm: 170 },
];

const pad = n => String(n).padStart(2, '0');
const addDays = (s, n) => {
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + n);
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
};
const dowOf = s => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

const PUSH_PATS = new Set(['horizontal_push', 'vertical_push']);
const PULL_PATS = new Set(['horizontal_pull', 'vertical_pull', 'rear_delt']);
const LOWER_PATS = new Set(['squat', 'hinge', 'lunge', 'glute_bridge', 'hip_abduction', 'glute_iso', 'calf']);
const LEG_CORE_PATS = new Set(['squat', 'hinge', 'lunge']);

let tested = 0;
let failures = 0;
const sampleErrors = [];
const errorCounts = {};

function fail(tag, msg) {
  failures++;
  const key = msg.replace(/\d+/g, '#');
  errorCounts[key] = (errorCounts[key] || 0) + 1;
  if (sampleErrors.length < 30) sampleErrors.push(`[${tag}] ${msg}`);
}

function checkProgram(params, eqId, extraTag = '') {
  tested++;
  const tag = `${params.gender}/${params.goal}/${params.weeks}w/${params.daysPerWeek}d/${eqId}/bmi${Math.round(G.calcBMI(params.weightKg, params.heightCm))}${extraTag}`;
  const prog = G.createProgram(params, CATALOG, RULES);
  const eqSet = new Set(params.equipment);
  const excludedSet = new Set(params.excluded || []);
  const lims = params.limitations || [];

  // 5. Determinism
  const prog2 = G.createProgram(params, CATALOG, RULES);
  if (JSON.stringify(prog.blocks.map(b => b.picks)) !== JSON.stringify(prog2.blocks.map(b => b.picks))) {
    fail(tag, 'Không xác định khi cùng params và seed');
  }

  // 7. End date = startDate + weeks * 7 - 1
  const expectedEnd = addDays(params.startDate, params.weeks * 7 - 1);
  if (prog.endDate !== expectedEnd) {
    fail(tag, `endDate ${prog.endDate} != ${expectedEnd}`);
  }

  // Check each week in block 0 + deload/last week
  const weekToCheck = new Set([1, 2]);
  if (params.weeks > 4) { weekToCheck.add(3); weekToCheck.add(4); }
  else { weekToCheck.add(4); }
  if (params.weeks >= 8) { weekToCheck.add(7); weekToCheck.add(8); }
  if (params.weeks >= 12) { weekToCheck.add(11); weekToCheck.add(12); }
  weekToCheck.add(params.weeks);

  // Build week 1 for invariants 1, 2, 4, 6, 9, 10, 11, 12
  let pushTotal = 0;
  let pullTotal = 0;
  let hasPush = false, hasPull = false, hasLeg = false, hasAbs = false;
  let hiImpactDays = [];
  const dayHeavyMuscles = {}; // dow -> Set(muscles >= 4 direct sets)
  let prevSetsW3 = null, setsW4 = null;

  for (const w of weekToCheck) {
    const wStart = addDays(params.startDate, (w - 1) * 7);
    let activeCount = 0;
    let totalWeekSets = 0;
    let anyDeload = false;
    let anyTest = false;

    for (let offset = 0; offset < 7; offset++) {
      const d = addDays(wStart, offset);
      const day = G.buildDay(prog, d, CATALOG, RULES, WEIGHTS);
      if (!day) { fail(tag, `buildDay trả null cho ${d}`); continue; }

      // 6. Required day fields
      if (!day.session || !day.title || !Array.isArray(day.blocks) || !day.phase || !day.week) {
        fail(tag, `buildDay thiếu trường bắt buộc tại ${d}`);
      }

      const dow = dowOf(d);
      const isTrainDow = params.trainingDays.includes(dow);
      if (isTrainDow) {
        if (day.session === 'Nghỉ') fail(tag, `Ngày tập T${dow} (${d}) lại bị xếp Nghỉ`);
        activeCount++;
      } else {
        if (day.session !== 'Nghỉ') fail(tag, `Ngày nghỉ T${dow} (${d}) lại có buổi ${day.session}`);
      }

      if (day.isDeload) anyDeload = true;
      if (day.isTestWeek) anyTest = true;

      if (day.session === 'Nghỉ') continue;

      const primDirect = {};
      let dayHighImpact = false;
      for (const b of day.blocks) {
        if (b.type !== 'exercise') continue;
        const v = b.one_dumbbell;
        if (!v || !v.name || typeof v.sets !== 'number') {
          fail(tag, `Block bài tập thiếu trường bắt buộc tại ${d}`);
          continue;
        }
        totalWeekSets += v.sets;
        const entry = CATALOG[v.name];
        if (!entry) { fail(tag, `Bài không có trong catalog: ${v.name}`); continue; }

        // 2. ready, requires, BMI >= 30 high impact
        if (!entry.ready) fail(tag, `Dùng bài chưa ready: ${v.name}`);
        if (!entry.requires.every(r => eqSet.has(r))) fail(tag, `Thiếu dụng cụ cho bài ${v.name}`);
        if (entry.impact === 'high' && (G.calcBMI(params.weightKg, params.heightCm) >= 30 || (params.age && params.age >= 50))) {
          fail(tag, `Dùng bài impact high khi BMI>=30 hoặc tuổi>=50: ${v.name}`);
        }
        if (entry.impact === 'high') dayHighImpact = true;

        // 3c (v3.0.1 Việc 3): bài bụng & đơn khớp tối đa 4 hiệp
        if (w === 3 && (entry.kind === 'core' || entry.kind === 'isolation') && v.sets > 4) {
          fail(tag, `Bài ${entry.kind} ${v.name} vượt 4 hiệp (${v.sets})`);
        }

        // 12. limitations & excluded
        if (excludedSet.has(v.name)) fail(tag, `Bài bị loại trừ vẫn xuất hiện: ${v.name}`);
        if (lims.some(l => (entry.stress || []).includes(l))) {
          fail(tag, `Bài ${v.name} có stress trùng limitations [${lims.join(',')}]`);
        }

        if (w === 1) {
          if (PUSH_PATS.has(entry.pattern)) { pushTotal += v.sets; hasPush = true; }
          if (PULL_PATS.has(entry.pattern)) { pullTotal += v.sets; hasPull = true; }
          if (LEG_CORE_PATS.has(entry.pattern)) hasLeg = true;
          if (entry.muscle_groups && (entry.muscle_groups.primary || []).includes('abs')) hasAbs = true;
          for (const m of ((entry.muscle_groups && entry.muscle_groups.primary) || [])) {
            primDirect[m] = (primDirect[m] || 0) + v.sets;
          }
        }
      }

      if (w === 1) {
        if (dayHighImpact) hiImpactDays.push(dow);
        dayHeavyMuscles[dow] = new Set(Object.keys(primDirect).filter(m => primDirect[m] >= 4));
        const exBlocks = day.blocks.filter(b => b.type === 'exercise');
        // v3.0.1 Việc 3: mỗi buổi (trừ Cardio + Bụng) có ít nhất 1 bài bụng khi có bài bụng hợp lệ
        if (day.title !== 'Cardio + Bụng' && !exBlocks.some(b => {
          const e = CATALOG[b.one_dumbbell.name];
          return e && e.muscle_groups && (e.muscle_groups.primary || []).includes('abs');
        })) {
          fail(tag, `Buổi ${day.title} thiếu bài bụng`);
        }
        // v3.0.1 Việc 3: khi thư viện còn đủ bài hợp lệ, mỗi buổi có ít nhất slotCount - 1 bài
        const expectedSlots = (RULES.slotCountsByMinutes && RULES.slotCountsByMinutes[String(params.minutes || 45)]) || 5;
        if (eqId !== 'bw' && lims.length === 0 && exBlocks.length < expectedSlots - 1) {
          fail(tag, `Buổi ${day.title} chỉ có ${exBlocks.length} bài (< ${expectedSlots - 1})`);
        }
        // 11. Estimated minutes within minutes +/- 5 (bỏ qua nếu Đợt 1 tay không thiếu bài chân nên buổi quá ít bài)
        const skipTimeCheck = (eqId === 'bw' && exBlocks.length < 3);
        if (!skipTimeCheck) {
          if (day.estimatedMinutes < params.minutes - 5 || day.estimatedMinutes > params.minutes + 5) {
            fail(tag, `Thời gian buổi ${day.title} (${day.estimatedMinutes}p) ngoài [${params.minutes - 5}, ${params.minutes + 5}]p`);
          }
        }
      }
    }

    // 1. daysPerWeek per week & >= 1 full rest day
    if (activeCount !== params.daysPerWeek) fail(tag, `Tuần ${w}: ${activeCount} buổi != ${params.daysPerWeek}`);
    if (activeCount >= 7) fail(tag, `Tuần ${w}: không có ngày nghỉ hẳn`);

    // 3. Deload positions
    const expectDeload = (params.weeks > 4) && (w % 4 === 0) && (w < params.weeks);
    if (anyDeload !== expectDeload) {
      fail(tag, `Tuần ${w}: isDeload=${anyDeload}, kỳ vọng ${expectDeload}`);
    }
    if (params.weeks === 4 && w === 4) {
      const expectTest = !(params.age !== null && params.age !== undefined && params.age < 18);
      if (anyTest !== expectTest) {
        fail(tag, `Lịch 4 tuần: kỳ vọng isTestWeek=${expectTest}, thực tế ${anyTest}`);
      }
    }
    if (w === 3) prevSetsW3 = totalWeekSets;
    if (w === 4) setsW4 = totalWeekSets;
  }

  // 3b. Deload week has strictly fewer sets than week 3
  if (params.weeks > 4 && prevSetsW3 !== null && setsW4 !== null && setsW4 >= prevSetsW3) {
    fail(tag, `Tuần 4 giảm tải (${setsW4} hiệp) không ít hơn tuần 3 (${prevSetsW3} hiệp)`);
  }

  // 4. Push, Pull, Leg, Abs presence (bw Đợt 1 chưa có bài chân ready nên chấp nhận nếu có warning)
  if (eqId !== 'bw' && lims.length === 0) {
    if (!hasPush) fail(tag, 'Tuần 1 thiếu bài đẩy');
    if (!hasPull) fail(tag, 'Tuần 1 thiếu bài kéo');
    if (!hasLeg) fail(tag, 'Tuần 1 thiếu bài chân (squat/hinge/lunge)');
    if (!hasAbs) fail(tag, 'Tuần 1 thiếu bài bụng');
  } else if (eqId === 'bw' && !hasLeg) {
    if (!prog.warnings.some(w => w.includes('chân'))) {
      fail(tag, 'Bộ tay không thiếu bài chân nhưng không ghi warning');
    }
  }

  // 9. No muscle >=4 direct sets on consecutive days (including Sun->Mon)
  for (let d = 0; d < 7; d++) {
    const a = dayHeavyMuscles[d];
    const b = dayHeavyMuscles[(d + 1) % 7];
    if (!a || !b) continue;
    for (const m of a) {
      if (b.has(m)) {
        fail(tag, `Nhóm cơ ${m} tập nặng >=4 hiệp 2 ngày liền nhau (T${d} → T${(d + 1) % 7})`);
      }
    }
  }
  // 9b. high impact <= 2 days/week and never consecutive
  if (hiImpactDays.length > 2) fail(tag, `Có ${hiImpactDays.length} buổi impact high (>2)`);
  for (let i = 0; i < hiImpactDays.length; i++) {
    for (let j = i + 1; j < hiImpactDays.length; j++) {
      const dist = Math.min(Math.abs(hiImpactDays[i] - hiImpactDays[j]), 7 - Math.abs(hiImpactDays[i] - hiImpactDays[j]));
      if (dist === 1) fail(tag, 'Hai buổi impact high liền nhau');
    }
  }

  // 10. Total pull sets >= total push sets (khi có bài kéo/đẩy)
  if (hasPull && hasPush && pullTotal < pushTotal) {
    fail(tag, `Tổng hiệp kéo (${pullTotal}) < tổng hiệp đẩy (${pushTotal})`);
  }

  // v3.0.1 Việc 3: lịch 3 buổi Toàn thân thì 3 buổi trong tuần không giống hệt nhau
  if (params.daysPerWeek === 3 && params.goal !== 'glutes') {
    const sessSigs = Object.values(prog.blocks[0].picks || {}).map(arr => [...arr].sort().join('|'));
    if (sessSigs.length === 3 && sessSigs[0] === sessSigs[1] && sessSigs[1] === sessSigs[2]) {
      fail(tag, 'Lịch 3 buổi Toàn thân giống hệt nhau cả 3 buổi');
    }
  }
}

// === Chạy toàn bộ 768 tổ hợp chính ===
for (const gender of GENDERS) {
  for (const goal of GOALS) {
    for (const weeks of DURATIONS) {
      for (const daysPerWeek of DPWS) {
        for (const eq of EQUIP_SETS) {
          for (const bmi of BMIS) {
            checkProgram({
              name: 'Test',
              startDate: '2027-02-08',
              weeks,
              gender,
              weightKg: bmi.weightKg,
              heightCm: bmi.heightCm,
              level: 'beginner',
              goal,
              daysPerWeek,
              trainingDays: RULES.defaultTrainingDays[String(daysPerWeek)],
              minutes: daysPerWeek >= 5 ? 45 : (goal === 'fat_loss' && bmi.id === 'bmi31' ? 30 : 45),
              equipment: eq.eq,
              maxDumbbellKg: 14.5,
              seed: 12345,
            }, eq.id);
          }
        }
      }
    }
  }
}

// === Kiểm thử bổ sung: 30p & 60p, limitations, excluded, 3 ngày liền, age 55 & 16, focus ===
for (const minutes of [30, 60]) {
  for (const goal of GOALS) {
    checkProgram({
      startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 70, heightCm: 170,
      level: 'novice', goal, daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
      minutes, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, seed: 99,
    }, 'full', `/m${minutes}`);
  }
}
for (const lim of [['knee'], ['lower_back'], ['shoulder'], ['wrist'], ['knee', 'lower_back']]) {
  checkProgram({
    startDate: '2027-02-08', weeks: 13, gender: 'female', weightKg: 60, heightCm: 160,
    level: 'beginner', goal: 'glutes', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
    minutes: 45, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 12, limitations: lim, seed: 42,
  }, 'full', `/lim-${lim.join('+')}`);
}
checkProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 72, heightCm: 172,
  level: 'beginner', goal: 'muscle', daysPerWeek: 3, trainingDays: [1, 2, 3],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5,
  excluded: ['Goblet squat', 'Floor press 1 tay'], focus: ['chest', 'arms'], seed: 77,
}, 'db1', '/consec-excl-focus');

checkProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 68, heightCm: 168,
  level: 'intermediate', goal: 'fitness', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 45, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, age: 55, seed: 55,
}, 'full', '/age55');

checkProgram({
  startDate: '2027-02-08', weeks: 4, gender: 'male', weightKg: 60, heightCm: 168,
  level: 'intermediate', goal: 'muscle', daysPerWeek: 3, trainingDays: [1, 3, 5],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5, age: 16, seed: 16,
}, 'db1', '/age16');

// === Bất biến 13: So sánh 3 người cùng lựa chọn, chỉ khác cơ thể ===
const baseOpts = {
  startDate: '2027-02-08', weeks: 13, level: 'beginner', goal: 'fitness',
  daysPerWeek: 3, trainingDays: [1, 3, 5], minutes: 45,
  equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, seed: 7,
};
const p55 = Object.assign({}, baseOpts, { gender: 'male', weightKg: 55, heightCm: 170 });
const p100 = Object.assign({}, baseOpts, { gender: 'male', weightKg: 100, heightCm: 170 });
const pf50 = Object.assign({}, baseOpts, { gender: 'female', weightKg: 50, heightCm: 155 });

const h55 = G.startWeightHint('Goblet squat', p55, CATALOG, WEIGHTS);
const h100 = G.startWeightHint('Goblet squat', p100, CATALOG, WEIGHTS);
const hf50 = G.startWeightHint('Goblet squat', pf50, CATALOG, WEIGHTS);
if (h55 === h100 || h55 === hf50 || h100 === hf50) {
  fail('3-person', `Gợi ý tạ không khác nhau: ${h55} | ${h100} | ${hf50}`);
}

const push55 = G.startingPushup(p55, CATALOG).idealName;
const push100 = G.startingPushup(p100, CATALOG).idealName;
const pushf50 = G.startingPushup(pf50, CATALOG).idealName;
if (push55 !== 'Hít đất' || push100 !== 'Hít đất tựa bàn' || pushf50 !== 'Hít đất chống gối') {
  fail('3-person', `Hít đất khởi điểm sai: 55=${push55}, 100=${push100}, f50=${pushf50}`);
}

const pull55 = G.startingPullup(p55, CATALOG).idealName;
const pull100 = G.startingPullup(p100, CATALOG).idealName;
if (pull55 !== 'Kéo xà âm' || pull100 !== 'Treo xà co vai') {
  fail('3-person', `Xà đơn khởi điểm sai: 55=${pull55}, 100=${pull100}`);
}

const stepsFat95 = G.stepsTargetFor({ goal: 'fat_loss', weightKg: 95, heightCm: 170 }, 1);
const stepsFat55 = G.stepsTargetFor({ goal: 'fat_loss', weightKg: 55, heightCm: 170 }, 1);
if (stepsFat95 !== 6000 || stepsFat55 !== 9000) {
  fail('3-person', `Mục tiêu bước chân sai: 95kg=${stepsFat95}, 55kg=${stepsFat55}`);
}

// Check 3 consecutive days warning & light middle leg day
const pConsec = G.createProgram({
  startDate: '2027-02-08', weeks: 4, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'beginner', goal: 'fitness', daysPerWeek: 3, trainingDays: [1, 2, 3],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5, seed: 11,
}, CATALOG, RULES);
if (!pConsec.warnings.some(w => w.includes('liên tiếp'))) {
  fail('consec', 'Chọn T2, T3, T4 phải có cảnh báo ngày liên tiếp');
}

// Check safe weight-change pace warning
const paceBad = G.checkGoalWeightPace({ weightKg: 70, weeks: 4 }, 60);
if (paceBad.ok) fail('pace', 'Cần cảnh báo khi giảm >1%/tuần');
const paceOk = G.checkGoalWeightPace({ weightKg: 70, weeks: 13 }, 67);
if (!paceOk.ok) fail('pace', 'Không nên cảnh báo khi giảm hợp lý');

// Check BMI < 18.5 + fat_loss gentle suggestion
const pThin = G.createProgram({
  startDate: '2027-02-08', weeks: 4, gender: 'male', weightKg: 50, heightCm: 175,
  level: 'beginner', goal: 'fat_loss', daysPerWeek: 3, trainingDays: [1, 3, 5],
  minutes: 45, equipment: EQUIP_SETS[1].eq, maxDumbbellKg: 14.5, seed: 1,
}, CATALOG, RULES);
if (!pThin.warnings.some(w => w.includes('Tăng cơ'))) {
  fail('thin', 'BMI < 18.5 + fat_loss phải có gợi ý nhẹ Tăng cơ / Khỏe và giữ dáng');
}

// === Bất biến 8: Khối lượng tuần nhóm focus >= không focus & không vượt trần mục 11.2 ===
const noFocus = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'female', weightKg: 60, heightCm: 160,
  level: 'novice', goal: 'fitness', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: [], seed: 21,
}, CATALOG, RULES);
const focusGlutes = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'female', weightKg: 60, heightCm: 160,
  level: 'novice', goal: 'fitness', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: ['glutes'], seed: 21,
}, CATALOG, RULES);
const vNo = G.computeWeeklyVolume(noFocus.blocks[0].sessions, CATALOG, noFocus.params, 3).vol;
const vGl = G.computeWeeklyVolume(focusGlutes.blocks[0].sessions, CATALOG, focusGlutes.params, 3).vol;
if (vGl.glutes < vNo.glutes) {
  fail('inv8-focus', `Khối lượng mông khi focus (${vGl.glutes}) < không focus (${vNo.glutes})`);
}
const focusChest = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'novice', goal: 'muscle', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: ['chest'], seed: 21,
}, CATALOG, RULES);
const baseMuscle = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'novice', goal: 'muscle', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 60, equipment: EQUIP_SETS[2].eq, maxDumbbellKg: 14.5, focus: [], seed: 21,
}, CATALOG, RULES);
const vChBase = G.computeWeeklyVolume(baseMuscle.blocks[0].sessions, CATALOG, baseMuscle.params, 3).vol;
const vCh = G.computeWeeklyVolume(focusChest.blocks[0].sessions, CATALOG, focusChest.params, 3).vol;
if (vCh.chest < vChBase.chest) {
  fail('inv8-chest', `Khối lượng ngực khi focus (${vCh.chest}) < không focus (${vChBase.chest})`);
}

// === Kiểm tra swapCandidates ===
const sKey0 = Object.keys(focusChest.blocks[0].sessions)[0];
const slot0 = focusChest.blocks[0].sessions[sKey0][0];
const swCands = G.swapCandidates(focusChest, 0, sKey0, 0, CATALOG, RULES, { excluded: [] });
const targetPat0 = slot0.slotPattern || slot0.pattern;
for (const c of swCands) {
  const e = CATALOG[c.name];
  if (!e || e.pattern !== targetPat0) fail('swap', `Ứng viên ${c.name} sai pattern (${e && e.pattern} != ${targetPat0})`);
  if (!e.requires.every(r => focusChest.params.equipment.includes(r))) fail('swap', `Ứng viên ${c.name} thiếu dụng cụ`);
}
// Kiểm tra loại trừ trong swapCandidates
if (swCands.length) {
  const exclName = swCands[0].name;
  const swAfter = G.swapCandidates(focusChest, 0, sKey0, 0, CATALOG, RULES, { excluded: [exclName] });
  if (swAfter.some(x => x.name === exclName)) fail('swap-excl', `Bài đã loại trừ ${exclName} vẫn hiện trong swapCandidates`);
}

// === v3.0.1 Tests ===
// Việc 6: Đạm theo cân tham chiếu khi BMI >= 27.5 (Nam 95kg/170cm fat_loss -> 145g đạm, 3250ml nước)
const nut95 = G.nutritionTargets({ weightKg: 95, heightCm: 170, goal: 'fat_loss' });
if (nut95.proteinG !== 145 || nut95.waterMl !== 3250) {
  fail('v301-nut95', `Kỳ vọng đạm=145g, nước=3250ml; thực tế ${nut95.proteinG}g, ${nut95.waterMl}ml`);
}
// Việc 7: Lịch Nữ có tạ đơn không bị cảnh báo Hít đất tựa bàn/chống gối khi không có ô Hít đất
const pFemDb = G.createProgram({
  startDate: '2027-02-08', weeks: 13, gender: 'female', weightKg: 60, heightCm: 160,
  level: 'beginner', goal: 'glutes', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 45, equipment: ['bodyweight', 'dumbbell', 'bench', 'mat'], maxDumbbellKg: 10, seed: 101,
}, CATALOG, RULES);
const hasPushupSlot = Object.values(pFemDb.blocks[0].sessions).some(arr => arr.some(s => s.name === 'Hít đất'));
const hasPushupWarn = pFemDb.warnings.some(w => w.includes('Hít đất chống gối') || w.includes('Hít đất tựa bàn'));
if (!hasPushupSlot && hasPushupWarn) {
  fail('v301-warn-pushup', 'Lịch Nữ có tạ đơn không chứa Hít đất nhưng vẫn hiện cảnh báo hít đất khởi điểm');
}
// Việc 1: applySwap đổi Dead bug -> Plank phải đổi sang hold_sec 30-40s & giữ thời gian 45 ± 5
const dbSessKey = Object.keys(pFemDb.blocks[0].sessions).find(k => pFemDb.blocks[0].sessions[k].some(s => s.name === 'Dead bug'));
if (dbSessKey) {
  const dbSlotIdx = pFemDb.blocks[0].sessions[dbSessKey].findIndex(s => s.name === 'Dead bug');
  const swRes = G.applySwap(pFemDb, 0, dbSessKey, dbSlotIdx, 'Plank', CATALOG, RULES);
  if (!swRes.ok || swRes.slot.reps_mode !== 'hold_sec' || swRes.slot.reps_min !== 30 || swRes.slot.reps_max !== 40) {
    fail('v301-swap-plank', `applySwap Dead bug -> Plank sai đơn vị: ${JSON.stringify(swRes.slot)}`);
  }
  if (swRes.estimatedMinutes < 40 || swRes.estimatedMinutes > 50) {
    fail('v301-swap-time', `applySwap Plank thời gian ${swRes.estimatedMinutes}p ngoài [40,50]p`);
  }
}
// Việc 2: excludeExerciseFromProgram loại "Floor press 1 tay" từ tuần 5 trở đi — tuần 1..4 PHẢI GIỮ NGUYÊN
const pMan6m = G.createProgram({
  startDate: '2027-02-08', weeks: 26, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'beginner', goal: 'muscle', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 45, equipment: ['bodyweight', 'dumbbell', 'bench', 'mat'], maxDumbbellKg: 14.5, seed: 202,
}, CATALOG, RULES);
// Kiểm tra (a) trước khi loại, tuần 1 có "Floor press 1 tay"
const fpDatesW1 = [0, 1, 2, 3, 4, 5, 6].map(k => addDays('2027-02-08', k));
const hadFpW1 = fpDatesW1.some(d => {
  const day = G.buildDay(pMan6m, d, CATALOG, RULES, WEIGHTS);
  return day && day.blocks.some(b => b.type === 'exercise' && b.one_dumbbell && b.one_dumbbell.name === 'Floor press 1 tay');
});
if (!hadFpW1) fail('v302-setup', 'Kịch bản thử cần có Floor press 1 tay ở tuần 1');

G.excludeExerciseFromProgram(pMan6m, 'Floor press 1 tay', 5, CATALOG, RULES);
// Tuần 1..4 phải GIỮ NGUYÊN "Floor press 1 tay"
for (let w = 1; w <= 4; w++) {
  const wStart = addDays('2027-02-08', (w - 1) * 7);
  let foundInW = false;
  for (let k = 0; k < 7; k++) {
    const day = G.buildDay(pMan6m, addDays(wStart, k), CATALOG, RULES, WEIGHTS);
    if (day && day.blocks.some(b => b.type === 'exercise' && b.one_dumbbell && b.one_dumbbell.name === 'Floor press 1 tay')) {
      foundInW = true;
    }
  }
  if (!foundInW) fail('v302-keep-past', `Loại ở tuần 5 nhưng tuần ${w} đã bị mất Floor press 1 tay`);
}
// Tuần 5..26 không được còn "Floor press 1 tay"
for (let w = 5; w <= 26; w++) {
  const wStart = addDays('2027-02-08', (w - 1) * 7);
  for (let k = 0; k < 7; k++) {
    const day = G.buildDay(pMan6m, addDays(wStart, k), CATALOG, RULES, WEIGHTS);
    if (day && day.blocks.some(b => b.type === 'exercise' && b.one_dumbbell && b.one_dumbbell.name === 'Floor press 1 tay')) {
      fail('v302-excl-future', `Tuần ${w} vẫn còn Floor press 1 tay sau khi loại ở tuần 5`);
    }
  }
}
// Kiểm tra (b) applySwap không tạo 2 bài trùng tên trong 1 buổi
const dupSk = Object.keys(pMan6m.blocks[0].sessions).find(k => pMan6m.blocks[0].sessions[k].length >= 2);
if (dupSk) {
  const existingName = pMan6m.blocks[0].sessions[dupSk][1].name;
  const dupRes = G.applySwap(pMan6m, 0, dupSk, 0, existingName, CATALOG, RULES, 1);
  if (dupRes.ok) fail('v302-dup-swap', `applySwap cho phép tạo 2 bài trùng tên "${existingName}" trong buổi ${dupSk}`);
}
// Kiểm tra cảnh báo không lộ mã pattern tiếng Anh
const rawEngPatterns = Object.keys(RULES.patternLabels || {});
for (const wMsg of pMan6m.warnings) {
  if (rawEngPatterns.some(pat => wMsg.includes(`"${pat}"`) || (pat.includes('_') && wMsg.includes(pat)))) {
    fail('v302-eng-warn', `Cảnh báo lộ mã tiếng Anh: ${wMsg}`);
  }
}
const pBwWarn = G.createProgram({
  startDate: '2027-02-08', weeks: 4, gender: 'male', weightKg: 95, heightCm: 170,
  level: 'beginner', goal: 'fat_loss', daysPerWeek: 3, trainingDays: [1, 3, 5],
  minutes: 30, equipment: ['bodyweight'], maxDumbbellKg: 14.5, seed: 1,
}, CATALOG, RULES);
for (const wMsg of pBwWarn.warnings) {
  if (rawEngPatterns.some(pat => wMsg.includes(`"${pat}"`) || (pat.includes('_') && wMsg.includes(pat)))) {
    fail('v302-bw-eng-warn', `Cảnh báo tay không lộ mã tiếng Anh: ${wMsg}`);
  }
}
// Kiểm tra tạo lại từ params (như sau khi "Đổi dụng cụ") cũng không quay lại
const pRebuilt = G.createProgram(pMan6m.params, CATALOG, RULES, {}, pMan6m.overrides);
for (let bi = 0; bi < pRebuilt.blocks.length; bi++) {
  for (const [sk, arr] of Object.entries(pRebuilt.blocks[bi].sessions)) {
    if (arr.some(s => s.name === 'Floor press 1 tay')) {
      fail('v301-excl-rebuild', `Tạo lại vẫn còn "Floor press 1 tay" tại khối ${bi} buổi ${sk}`);
    }
  }
}

// === v3.0.3 Tests: rebuildProgramFromWeek giữ nguyên tuần đã qua & ranh giới tuần 8 ===
function weekExercisesSnapshot(prog, week) {
  const start = addDays(prog.params.startDate, (week - 1) * 7);
  const out = {};
  for (let k = 0; k < 7; k++) {
    const dt = addDays(start, k);
    const day = G.buildDay(prog, dt, CATALOG, RULES, WEIGHTS);
    if (!day || day.session === 'Nghỉ') continue;
    out[dt] = day.blocks.filter(b => b.type === 'exercise').map(b => b.one_dumbbell.name);
  }
  return out;
}
function needsBench(name) {
  const e = CATALOG[name];
  return !!(e && Array.isArray(e.requires) && e.requires.includes('bench'));
}
const pRev = G.createProgram({
  startDate: '2026-12-14', weeks: 26, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'beginner', goal: 'muscle', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 45, equipment: ['bodyweight', 'dumbbell', 'bench', 'mat'], maxDumbbellKg: 14.5, seed: 303,
}, CATALOG, RULES);
const snapW1 = weekExercisesSnapshot(pRev, 1);
const snapW2 = weekExercisesSnapshot(pRev, 2);
const hadBenchW1 = Object.values(snapW1).some(list => list.some(needsBench));
const hadBenchW2 = Object.values(snapW2).some(list => list.some(needsBench));
if (!hadBenchW1 || !hadBenchW2) {
  fail('v303-setup', 'Kịch bản thử v3.0.3 cần có bài dùng bench ở tuần 1 và tuần 2');
}
// Loại Floor press 1 tay từ tuần 2, sau đó bỏ ghế từ tuần 3
G.excludeExerciseFromProgram(pRev, 'Floor press 1 tay', 2, CATALOG, RULES);
G.rebuildProgramFromWeek(pRev, 3, { equipment: ['bodyweight', 'dumbbell', 'mat'] }, CATALOG, RULES, {});
const afterW1 = weekExercisesSnapshot(pRev, 1);
const afterW2 = weekExercisesSnapshot(pRev, 2);
if (JSON.stringify(afterW1) !== JSON.stringify(snapW1)) {
  fail('v303-keep-w1', `Tuần 1 bị đổi sau khi loại bài ở tuần 2 & bỏ ghế ở tuần 3: ${JSON.stringify(afterW1)} != ${JSON.stringify(snapW1)}`);
}
if (!Object.values(afterW2).some(list => list.some(needsBench))) {
  fail('v303-keep-w2-bench', 'Tuần 2 bị mất bài cần ghế sau khi bỏ ghế ở tuần 3');
}
if (Object.values(afterW2).some(list => list.includes('Floor press 1 tay'))) {
  fail('v303-excl-w2', 'Tuần 2 vẫn còn Floor press 1 tay sau khi loại ở tuần 2');
}
for (let w = 3; w <= 26; w++) {
  const sw = weekExercisesSnapshot(pRev, w);
  for (const [dt, list] of Object.entries(sw)) {
    if (list.some(needsBench)) fail('v303-future-bench', `Ngày ${dt} (tuần ${w}) vẫn còn bài cần ghế sau khi bỏ ghế ở tuần 3`);
    if (list.includes('Floor press 1 tay')) fail('v303-future-excl', `Ngày ${dt} (tuần ${w}) Floor press 1 tay quay lại sau rebuild`);
  }
}
// Ranh giới tuần 8 (phải thuộc khối 0, không nhảy sang khối 1)
const pW8 = G.createProgram({
  startDate: '2026-12-14', weeks: 26, gender: 'male', weightKg: 70, heightCm: 170,
  level: 'beginner', goal: 'muscle', daysPerWeek: 4, trainingDays: [1, 2, 4, 5],
  minutes: 45, equipment: ['bodyweight', 'dumbbell', 'bench', 'mat'], maxDumbbellKg: 14.5, seed: 303,
}, CATALOG, RULES);
G.rebuildProgramFromWeek(pW8, 8, { equipment: ['bodyweight', 'dumbbell', 'mat'] }, CATALOG, RULES, {});
const w7HasBench = Object.values(weekExercisesSnapshot(pW8, 7)).some(list => list.some(needsBench));
const w8HasBench = Object.values(weekExercisesSnapshot(pW8, 8)).some(list => list.some(needsBench));
if (!w7HasBench) fail('v303-w8-keep-w7', 'Tuần 7 mất bài cần ghế khi đổi dụng cụ từ tuần 8');
if (w8HasBench) fail('v303-w8-drop-bench', 'Tuần 8 vẫn còn bài cần ghế khi đổi dụng cụ từ tuần 8 (lỗi startBlk)');

// Nam và nữ nhu cầu khác nhau: lịch tại nhà của nữ phải nhiều bài mông, hông hơn; tự chọn vùng ưu tiên thì theo lựa chọn đó
{
  const HIP = new Set(['glute_bridge', 'hip_abduction', 'glute_iso']);
  const hipSets = P => Object.values(P.blocks[0].scheduleByDow)
    .reduce((n, k) => n + (P.blocks[0].sessions[k] || []).reduce((t, e) => t + (HIP.has(e.pattern) ? e.sets : 0), 0), 0);
  for (const level of ['beginner', 'novice', 'intermediate']) for (const goal of ['fitness', 'muscle', 'fat_loss']) for (const daysPerWeek of [3, 4, 5, 6]) {
    const mk = o => G.createProgram({ weightKg: 60, heightCm: 165, level, goal, daysPerWeek, minutes: 45, weeks: 13, startDate: '2027-02-08', ...o }, CATALOG, RULES);
    const m = hipSets(mk({ gender: 'male' })), f = hipSets(mk({ gender: 'female' }));
    if (!(f > m)) fail('Nam nữ giống nhau', `${level}/${goal}/${daysPerWeek} buổi: hiệp mông, hông nữ ${f}, nam ${m}`);
    const days = o => Object.values(mk(o).blocks[0].scheduleByDow).join('|');
    if (days({ gender: 'female', focus: ['chest'] }) !== days({ gender: 'male', focus: ['chest'] })) fail('Vùng ưu tiên bị giới tính lấn', `${level}/${goal}/${daysPerWeek}`);
  }
}

console.log(`[${assumeLabel}] Đã kiểm tra ${tested} lịch tập + kiểm thử 3 người, chỗ đau, tuổi, bước chân, tốc độ đổi cân, focus, đổi bài, v3.0.1, v3.0.2 & v3.0.3.`);
if (failures > 0) {
  console.error(`TỔNG SỐ LỖI THẬT: ${failures} LỖI (phân loại):`);
  Object.entries(errorCounts)
    .sort((a, b) => b[1] - a[1])
    .forEach(([k, cnt]) => console.error(`  ${cnt}× ${k}`));
  console.error(`Mẫu tối đa 30 lỗi đầu:`);
  sampleErrors.forEach(e => console.error(' - ' + e));
  process.exit(1);
}
console.log('KẾT QUẢ: 0 lỗi!');
