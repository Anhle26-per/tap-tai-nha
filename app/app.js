/* App theo dõi tập luyện đến Tết 2027.
 * JS thuần, không cần build. Dữ liệu giáo án nằm ở data.js (sinh từ data/*.json).
 * Mọi thứ người dùng nhập được lưu trong localStorage của trình duyệt.
 */
(() => {
  'use strict';

  // ===================== Dữ liệu tĩnh =====================
  const DATA = window.APP_DATA;
  const PLAN = DATA.plan;
  const DAYS = PLAN.days;
  const WEIGHTS = DATA.weights;
  const MEDIA = DATA.media || {};
  const CATALOG = DATA.catalog || {};
  const RULES = DATA.program_rules || {};
  const GEN = window.Generator;
  const BUDDY = window.Buddy || { animFor: () => 'idle', keep() {}, mouth() {}, zoneAt: () => 'head', tap() {}, sync() {}, set() {}, pose() {}, free() {}, react() {}, prefetch() {}, confetti() {} };
  const UI = window.APP_UI || { icon: () => '', renderProgressRing: () => '', renderPoseViewer: () => '', launchTetConfetti: () => {}, lunarText: () => '' };
  const POSE = window.APP_POSE || { mountAll: () => {}, sync: () => {}, setMode: () => {}, togglePlay: () => {}, cycleSpeed: () => {}, setScrub: () => {} };
  const ICS = window.APP_ICS || { downloadWorkoutICS: () => false };
  const PROGRAMS = window.APP_PROGRAMS || [];
  const ER = window.EquipmentResolver || {
    mapModeToEquipment: () => [],
    resolveExerciseVariant: (b, ctx) => b[(ctx && ctx.mode) || 'one_dumbbell'],
  };
  const YOGA = window.Yoga || null;
  const ACCOUNT = window.Account || null;
  const YDATA = Object.assign({ propLabels: {}, goalLabels: {}, poses: {} }, DATA.yoga || {});
  const POSES = YDATA.poses || {};
  const GYM_LABELS = RULES.gymEquipmentLabels || {};
  if (UI.ICONS) Object.assign(UI.ICONS, { home: '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>' });
  // Ba loại lịch. Lịch cũ không có `kind` lẫn `params.place` là lịch tập tại nhà.
  const PLACES = {
    home: { label: 'Tại nhà', icon: 'home', tone: 'cardio' },
    gym: { label: 'Phòng gym', icon: 'today', tone: 'pull' },
    yoga: { label: 'Yoga', icon: 'lotus', tone: 'yoga' },
  };
  const placeOf = prog => (!prog ? 'home' : (prog.kind === 'yoga' ? 'yoga' : (prog.params && prog.params.place === 'gym' ? 'gym' : 'home')));
  const DAY_BY_DATE = Object.fromEntries(DAYS.map(d => [d.date, d]));
  const PLAN_START = PLAN.meta.start;
  const PLAN_END = PLAN.meta.end;
  const TET = '2027-02-06';
  const NO_TRAIN_DATES = new Set(['2027-02-05', '2027-02-06']);
  const STORE_KEY = 'tlt_state_v1';
  const CACHE_NAME = 'tap-den-tet-v31';
  const MODES = { one_dumbbell: '1 quả tạ', full_kit: 'Đủ dụng cụ' };
  const SHORT = { 'Đẩy': 'Đẩy', 'Chân': 'Chân', 'Kéo': 'Kéo', 'Cardio': 'Cardio', 'Tay': 'Tay', 'Toàn thân': 'Toàn thân', 'Nghỉ': 'Nghỉ' };
  const SESSION_PRIORITY = { 'Đẩy': 6, 'Kéo': 5, 'Tay': 4, 'Chân': 3, 'Toàn thân': 2, 'Cardio': 1, 'Nghỉ': 0 };
  const PROTEIN_PRESETS = [
    { lbl: '🥚 Trứng +6g', p: 6 },
    { lbl: '🥛 Sữa +8g', p: 8 },
    { lbl: '🍗 Ức gà/thịt +28g', p: 28 },
    { lbl: '🐟 Cá/đậu +22g', p: 22 },
    { lbl: '🥤 Whey +25g', p: 25 },
    { lbl: '+10g', p: 10 },
  ];
  const WATER_PRESETS = [
    { lbl: '💧 +250ml', w: 250 },
    { lbl: '🍼 +500ml', w: 500 },
  ];
  const PHOTO_ANGLES = [
    { key: 'front', label: 'Trước' },
    { key: 'side', label: 'Nghiêng' },
    { key: 'back', label: 'Sau' },
  ];
  const RPE_OPTS = [
    { key: 'easy', label: '😌 Nhẹ' },
    { key: 'ok', label: '💪 Vừa sức' },
    { key: 'hard', label: '🥵 Nặng' },
  ];
  const STRETCH_STEPS = [
    'Đùi trước (kéo gót về mông)',
    'Đùi sau (ngồi duỗi chân gập người)',
    'Tư thế bồ câu (mở hông)',
    'Giãn ngực (tay chống khung cửa)',
    'Giãn vai (kéo tay ngang ngực)',
    'Tư thế em bé (thả lỏng lưng)',
    'Tư thế rắn hổ mang (giãn bụng)',
  ];

  // ===================== Ngày tháng =====================
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
  const todayISO = () => iso(new Date());
  const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
  const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const WD_LONG = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  const dm = s => { const d = parseISO(s); return `${d.getDate()}/${d.getMonth() + 1}`; };
  const wdShort = s => WD[parseISO(s).getDay()];
  const wdLong = s => WD_LONG[parseISO(s).getDay()];
  const mondayOf = s => { const wd = parseISO(s).getDay(); return addDays(s, wd === 0 ? -6 : 1 - wd); };

  // ===================== Số & chữ =====================
  const parseNum = v => {
    if (v === null || v === undefined || v === '') return null;
    const n = parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };
  const fmt = n => (n === null || n === undefined) ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stripAccents = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const secondsOf = txt => {
    if (!txt) return 0;
    const nums = String(txt).match(/\d+/g);
    if (!nums) return 0;
    const n = Math.max(...nums.map(Number));
    return /phút/.test(txt) ? n * 60 : n;
  };
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

  // ===================== Trạng thái (lưu offline) =====================
  const COACH_DEFAULT = { on: true, level: 'mid', rate: 'normal', pace: 'mid', lang: 'vi' };
  const COACH_OPTS = { level: ['low', 'mid', 'high'], rate: ['slow', 'normal', 'fast'], pace: ['slow', 'mid', 'fast'], lang: ['vi', 'en'] };
  const MUSIC_DEFAULT = { calm: true, train: true, style: 'drive', vol: 'mid' };
  const MUSIC_OPTS = { style: ['drive', 'soft'], vol: ['low', 'mid', 'high'] };
  const defaultState = () => ({
    v: 1,
    theme: 'auto',    // 'auto' | 'light' | 'dark'
    lastBackupAt: null,
    defaultMode: 'one_dumbbell',
    modeByDate: {},   // date -> mode
    moves: {},        // date -> ngày nguồn trong giáo án, hoặc 'rest'
    logs: {},         // date -> { src, ex: {blockIdx: {sets:[{w,r,ok,m,lr}]}}, rounds: {blockIdx: n}, chk: {blockIdx: true}, warmup: [bool, bool], done }
    habits: {},       // date -> [bool, bool, bool]
    measures: {},     // date -> { weight, waist }
    photos: {},       // date -> true
    notes: {},        // date -> { feel, text }
    skipped: {},      // date -> { reason, at }
    nutrition: {},    // date -> { protein, water, log: [{dp, dw, lbl}] }
    goals: { protein: 100, water: 2000, weight: null, waist: null },
    profile: {
      programId: 'tet-2027', gender: 'male', equipment: null, reminderTime: '18:00',
      weightKg: null, heightCm: null, level: 'beginner', age: null,
      limitations: [], focus: [], excluded: [], stepsTarget: null,
    },
    programs: { activeId: 'none', items: {} },   // activeId: 'none' (chưa chọn lịch), 'tet-2027' hoặc id lịch tự tạo
    extras: {},       // date -> [{ kind: 'yoga' | 'quick', minutes, ..., at }]: buổi tập lẻ ngoài lịch
    quick: {},        // lựa chọn lần trước của Tập nhanh: { minutes, focus, equip, level, quiet }
    challenge: {},    // thứ 2 của tuần -> { id, done }: thử thách tuần, done là lúc đạt
    badges: {},       // id huy hiệu -> lúc nhận
    food: {},         // món cần tránh khi gợi ý: { veg, sea, egg, milk }
    guide: {},        // phần hướng dẫn đã xem: { hi, today, train, set }, xem guide.js
    circle: {},       // nhóm tập: { code, name, cheers: { uid: ngày } }
    buddy: { name: '', call: '' },   // tên linh thú bạn tập, tên linh thú gọi người dùng
    coach: { ...COACH_DEFAULT },     // huấn luyện viên giọng nói (giọng đã chọn lưu riêng từng máy, xem coach.js)
    music: { ...MUSIC_DEFAULT },     // nhạc nền, xem music.js
  });
  const normalizeState = st => {
    const base = defaultState();
    const out = Object.assign(base, st), blank = defaultState(), isMap = o => !!o && typeof o === 'object' && !Array.isArray(o);
    // Mục bị hỏng (null, sai kiểu) thì coi như trống, phần còn lại vẫn giữ
    Object.keys(blank).forEach(k => { if (isMap(blank[k]) && !isMap(out[k])) out[k] = blank[k]; });
    ['modeByDate', 'moves', 'logs', 'habits', 'measures', 'photos', 'notes', 'skipped', 'nutrition', 'extras'].forEach(k => {
      if (Object.values(out[k]).some(x => x === null)) out[k] = Object.fromEntries(Object.entries(out[k]).filter(([, x]) => x !== null));
    });
    Object.values(out.logs).forEach(l => ['ex', 'rounds', 'chk'].forEach(k => { if (!isMap(l[k])) l[k] = {}; }));
    out.theme = (st && (st.theme === 'light' || st.theme === 'dark')) ? st.theme : 'auto';
    out.lastBackupAt = (st && st.lastBackupAt) || null;
    out.goals = Object.assign({ protein: 100, water: 2000, weight: null, waist: null }, (st && st.goals) || {});
    out.profile = Object.assign({
      programId: 'tet-2027', gender: 'male', equipment: null, reminderTime: '18:00',
      weightKg: null, heightCm: null, level: 'beginner', age: null,
      limitations: [], focus: [], excluded: [], stepsTarget: null,
    }, (st && st.profile) || {});
    if (!Array.isArray(out.profile.limitations)) out.profile.limitations = [];
    if (!Array.isArray(out.profile.focus)) out.profile.focus = [];
    if (!Array.isArray(out.profile.excluded)) out.profile.excluded = [];
    out.buddy = Object.assign({ name: '', call: '' }, (st && st.buddy) || {});
    const co = (st && st.coach) || {};
    out.coach = Object.assign({}, COACH_DEFAULT, co, { on: co.on !== false });
    Object.keys(COACH_OPTS).forEach(k => { if (!COACH_OPTS[k].includes(out.coach[k])) out.coach[k] = COACH_DEFAULT[k]; });
    const mu = (st && st.music) || {};
    out.music = Object.assign({}, MUSIC_DEFAULT, mu, { calm: mu.calm !== false, train: mu.train !== false });
    Object.keys(MUSIC_OPTS).forEach(k => { if (!MUSIC_OPTS[k].includes(out.music[k])) out.music[k] = MUSIC_DEFAULT[k]; });
    out.programs = Object.assign({ activeId: 'tet-2027', items: {} }, (st && st.programs) || {});
    if (out.programs.history) out.programs.history = (Array.isArray(out.programs.history) ? out.programs.history : []).filter(m => m && typeof m.from === 'string' && m.id);
    if (!out.programs.items || typeof out.programs.items !== 'object') out.programs.items = {};
    const marks = out.programs.history || [], ids = ['tet-2027', 'none'];
    if (!ids.includes(out.programs.activeId) && !out.programs.items[out.programs.activeId]) {
      out.programs.activeId = marks.some(m => m.id === 'none') && !marks.some(m => m.id === 'tet-2027') ? 'none' : 'tet-2027';
    }
    // Bản cũ tự gán lịch Tết cho mọi máy. Máy chưa ghi gì và chưa từng chọn thì coi như chưa có lịch
    if (out.programs.activeId === 'tet-2027' && !marks.length && !(out.guide || {}).hi && !Object.keys(out.programs.items).length
      && !['logs', 'habits', 'measures', 'photos', 'notes', 'nutrition', 'moves', 'skipped', 'extras', 'modeByDate'].some(k => Object.keys(out[k]).length)) out.programs.activeId = 'none';
    return out;
  };
  const loadState = () => {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && s.v === 1) return normalizeState(s);
    } catch (e) { /* bỏ qua */ }
    return defaultState();
  };
  let S = loadState();
  let ACC = null;            // chỉ có khi app/account_config.js đã khai báo dự án
  let HELP = null;           // hướng dẫn cho người mới, tạo ở cuối tệp
  let renderLater = 0;
  // Dữ liệu vừa đổi từ bên ngoài (máy khác, đổi tài khoản): đang gõ hoặc đang chạy đồng hồ thì đợi xong mới vẽ lại
  function renderWhenFree() {
    clearTimeout(renderLater);
    const a = document.activeElement;
    if (!$('#interval').hidden || (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && view.contains(a))) { renderLater = setTimeout(renderWhenFree, 1500); return; }
    rerender();
  }
  // Thanh trạng thái của điện thoại ăn theo màu mảng trên cùng của màn đang mở
  function syncThemeColor() {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    meta.setAttribute('content', getComputedStyle(document.body).backgroundColor);
  }
  function applyTheme(theme) {
    const root = document.documentElement;
    const t = (theme === 'light' || theme === 'dark') ? theme : 'auto';
    if (t === 'auto') delete root.dataset.theme;
    else root.dataset.theme = t;
    syncThemeColor();
  }
  applyTheme(S.theme);
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', () => { if (S.theme === 'auto') applyTheme('auto'); });
  }
  const persist = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch (e) { toast('Không lưu được dữ liệu: bộ nhớ trình duyệt bị đầy hoặc bị chặn'); }
  };
  let winTimer = 0;
  const save = () => { persist(); if (ACC) ACC.touch(); clearTimeout(winTimer); winTimer = setTimeout(() => checkWins(), 400); };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ===================== Đa chương trình & getDay() =====================
  const dayBuildCache = new Map();
  function clearDayCache() { dayBuildCache.clear(); }

  function activeProgram() {
    const id = S.programs && S.programs.activeId;
    if (!id || id === 'tet-2027' || id === 'none') return null;
    return (S.programs.items && S.programs.items[id]) || null;
  }

  function programRange(prog) {
    if (!prog || !prog.params) return { start: PLAN_START, end: PLAN_END, weeks: 8, isTet: true, prog: null };
    const end = prog.endDate || GEN.endDateOf(prog.params.startDate, prog.params.weeks);
    return { start: prog.params.startDate, end, weeks: prog.params.weeks, isTet: false, prog };
  }

  // Mốc đổi lịch { from, id }: ngày trước mốc vẫn thuộc lịch cũ, nên buổi đã tập không bị hiểu nhầm sang lịch mới
  const progMarks = () => (S.programs && Array.isArray(S.programs.history) ? S.programs.history : []);
  const noPlan = () => !!S.programs && S.programs.activeId === 'none';
  const tetUsed = () => S.programs.activeId === 'tet-2027' || progMarks().some(m => m.id === 'tet-2027');
  // Ngày này có thuộc lịch Tết không. Người chưa từng chọn lịch Tết thì không ngày nào thuộc
  function tetOn(date) {
    if (date < PLAN_START || date > PLAN_END || programForDate(date)) return false;
    const marks = progMarks(), last = (marks.length ? marks.filter(m => m.from <= date).map(m => m.id).reverse() : [S.programs.activeId]).find(id => id === 'none' || id === 'tet-2027');
    return last !== 'none';
  }
  // Vào lịch Tết giữa chừng thì tính từ ngày vào, không coi các tuần trước là bỏ buổi
  function tetRange() {
    const m = progMarks(), join = m.length && m[0].id === 'none' ? (m.find(x => x.id === 'tet-2027') || {}).from : '';
    return { start: join > PLAN_START ? join : PLAN_START, end: PLAN_END, weeks: 8, isTet: true, prog: null };
  }

  function programForDate(date) {
    const items = (S.programs && S.programs.items) || {}, marks = progMarks();
    const ids = marks.length ? marks.filter(m => m.from <= date).map(m => m.id).reverse() : [S.programs && S.programs.activeId];
    for (const id of ids) {
      if (id === 'none') return null;
      if (id === 'tet-2027') { if (date >= PLAN_START && date <= PLAN_END) return null; continue; }
      if (!items[id]) continue;
      const r = programRange(items[id]);
      if (date >= r.start && date <= r.end) return items[id];
    }
    if (date >= PLAN_START && date <= PLAN_END) return null; // lịch Tết
    // Nếu không thuộc lịch Tết lẫn lịch đang chọn, kiểm tra lịch tự tạo khác
    for (const p of Object.values(items)) {
      const r = programRange(p);
      if (date >= r.start && date <= r.end) return p;
    }
    return null;
  }

  function weightAtDate(date, fallbackKg) {
    const keys = Object.keys(S.measures || {}).filter(d => d <= date).sort().reverse();
    for (const d of keys) {
      const w = parseNum(S.measures[d] && S.measures[d].weight);
      if (w && w > 0) return w;
    }
    return parseNum(fallbackKg) || 65;
  }

  function goalsFor(date) {
    const prog = programForDate(date);
    if (prog && GEN) {
      const effW = weightAtDate(date, prog.params.weightKg);
      const targets = GEN.nutritionTargets(Object.assign({}, prog.params, { weightKg: effW }));
      const ov = prog.goalOverride || {};
      return {
        protein: (ov.protein && ov.protein > 0) ? ov.protein : targets.proteinG,
        water: (ov.water && ov.water > 0) ? ov.water : targets.waterMl,
      };
    }
    return {
      protein: (S.goals && S.goals.protein) || 100,
      water: (S.goals && S.goals.water) || 2000,
    };
  }

  // Ngày yoga chỉ có phần tư thế; thêm các mục mà màn Hôm nay, Lịch và Tiến độ cần
  function completeYogaDay(d, startDate) {
    if (!d) return null;
    const blocks = Array.isArray(d.blocks) ? d.blocks : [];
    return Object.assign({
      notes: [], measure: !!startDate && diffDays(startDate, d.date) % 28 === 0, photo: false, singleMode: true,
      estimatedMinutes: Number(d.minutes) || blocks.reduce((s, b) => s + (Number(b.minutes) || 0), 0),
    }, d, d.session === 'Nghỉ' ? { blocks: [{ type: 'rest', text: 'Nghỉ ngơi, đi bộ nhẹ hoặc hít thở sâu vài phút.' }] } : { blocks });
  }
  // Lịch yoga đổi giữa chừng thì giữ thông số cũ cho những ngày trước đó (prog.versions)
  function buildYogaDay(prog, date) {
    if (!YOGA) return null;
    const old = (prog.versions || []).find(v => date < v.before);
    return completeYogaDay(YOGA.buildDay(old ? Object.assign({}, prog, { params: old.params, blocks: old.blocks }) : prog, date, YDATA), prog.params.startDate);
  }
  // Đếm buổi cả lịch thì chỉ cần thứ tập, khỏi xếp chuỗi tư thế cho từng ngày (lịch 1 năm có hơn 300 buổi)
  const yogaTrainsOn = (prog, date) => {
    const p = ((prog.versions || []).find(v => date < v.before) || prog).params;
    return !p.pregnant && p.trainingDays.includes(parseISO(date).getDay());
  };
  // Bật tắt buổi nhẹ cho một ngày (chỉ có khi lịch bật "tập nhẹ hơn vào ngày hành kinh")
  function toggleYogaLight(date) {
    const prog = programForDate(date);
    if (!prog || placeOf(prog) !== 'yoga') return;
    const target = (prog.versions || []).find(v => date < v.before) || prog;
    const cur = target.params.lightDates || [], on = !cur.includes(date);
    target.params = Object.assign({}, target.params, { lightDates: on ? [...cur, date] : cur.filter(x => x !== date) });
    prog.updatedAt = Date.now();
    save(); rerender();
    toast(on ? 'Đã đổi sang buổi nhẹ' : 'Về lại buổi thường');
  }
  function patchYogaProgram(prog, patch, fromDate) {
    const next = YOGA.createProgram(Object.assign({}, prog.params, patch), YDATA);
    if (fromDate > prog.params.startDate) {
      prog.versions = [...(prog.versions || []).filter(v => v.before < fromDate), { before: fromDate, params: prog.params, blocks: prog.blocks }];
    } else delete prog.versions;
    Object.assign(prog, { params: Object.assign({}, next.params, { name: prog.name }), blocks: next.blocks, warnings: next.warnings, endDate: next.endDate || prog.endDate, updatedAt: Date.now() });
  }

  function buildDayCached(prog, date) {
    const effW = weightAtDate(date, prog.params.weightKg);
    const key = `${prog.id}|${prog.updatedAt || prog.createdAt || 0}|${effW}|${date}`;
    if (dayBuildCache.has(key)) return dayBuildCache.get(key);
    if (placeOf(prog) === 'yoga') {
      const y = buildYogaDay(prog, date);
      dayBuildCache.set(key, y);
      return y;
    }
    // Truyền bản sao params với cân mới nhất (<= date), KHÔNG sửa prog.params.weightKg gốc
    const effProg = Object.assign({}, prog, { params: Object.assign({}, prog.params, { weightKg: effW }) });
    const d = GEN.buildDay(effProg, date, CATALOG, RULES, WEIGHTS);
    dayBuildCache.set(key, d);
    return d;
  }

  function getDay(date) {
    if (!date) return null;
    const p = programForDate(date);
    if (p && GEN) return buildDayCached(p, date);
    return (tetOn(date) && DAY_BY_DATE[date]) || null;
  }

  // ---------- Đổi lịch đang dùng ----------
  // Bắt đầu ngay: tính tuần 1 từ thứ Hai tuần này. Chủ nhật mà không tập thì để sang thứ Hai cho đủ tuần
  const startMondayFor = (from, days) => (parseISO(from).getDay() === 0 && !(days || []).includes(0) ? addDays(from, 1) : mondayOf(from));
  /* now: kéo ngày bắt đầu của lịch chưa tới về hôm nay. fresh: lịch vừa tạo. Trả về câu báo cho người dùng. */
  function switchProgram(id, { now = false, fresh = false } = {}) {
    const P = S.programs, t = todayISO(), p = P.items[id] || null;
    const move = p && (now ? p.params.startDate > t : fresh && p.params.startDate <= t);
    const startAt = from => (move ? startMondayFor(from, p.params.trainingDays) : (p ? p.params.startDate : PLAN_START));
    const before = P.activeId && P.items[P.activeId], cur = programForDate(t);
    let from = t;
    if (startAt(t) <= t && cur !== p && logHasProgress(S.logs[t])) {
      if (!S.logs[t].done && confirm('Hôm nay bạn đã tick vài mục của lịch cũ.\n\nOK: đổi luôn hôm nay, các dấu tick đó sẽ mất.\nHủy: giữ buổi hôm nay, lịch mới bắt đầu từ mai.')) delete S.logs[t];
      else from = addDays(t, 1);
    }
    let marks = progMarks();
    if (!marks.length) marks = [{ from: '0000-00-00', id: before && before.params.startDate <= t ? before.id : (noPlan() ? 'none' : 'tet-2027') }];
    if (move) {
      const start = startAt(from);
      p.params = Object.assign({}, p.params, { startDate: start });
      p.endDate = GEN.endDateOf(start, p.params.weeks);
      p.updatedAt = Date.now();
      marks = marks.filter(m => m.id !== id);
    }
    marks = marks.filter(m => m.from < from);
    if (!marks.length || marks[marks.length - 1].id !== id) marks.push({ from, id });
    const wasNone = P.activeId === 'none';
    P.history = marks; P.activeId = id;
    clearDayCache();
    // Buổi đã dời, nghỉ chủ động và nháp chưa tick là của lịch cũ, chỉ dọn từ ngày lịch mới có hiệu lực
    const eff = p && p.params.startDate > from ? p.params.startDate : from;
    [S.moves, S.skipped].forEach(o => Object.keys(o || {}).forEach(d => { if (d >= eff) delete o[d]; }));
    Object.keys(S.logs).forEach(d => { if (d >= eff && !logHasProgress(S.logs[d])) delete S.logs[d]; });
    if (eff > addDays(t, 1)) return `Lịch này bắt đầu từ ${dm(eff)}.${wasNone ? '' : ' Từ nay tới đó vẫn tập theo lịch cũ.'}`;
    let first = eff;
    for (let k = 0; k < 7 && (d => !d || d.session === 'Nghỉ')(getDay(first)); k++) first = addDays(first, 1);
    const when = first === t ? 'ngay hôm nay' : `${wdLong(first)} ${dm(first)}`;
    return `${from > t ? 'Giữ buổi bạn đã tập hôm nay.' : (wasNone ? 'Đã chọn lịch.' : 'Đã đổi lịch.')} Buổi đầu của lịch mới: ${when}.`;
  }

  function activeRange(refDate = curDate) {
    const p = programForDate(refDate);
    if (p) {
      const r = programRange(p), mark = progMarks().find(m => m.id === p.id);
      return mark && mark.from > r.start ? Object.assign(r, { start: mark.from }) : r;   // đổi lịch giữa tuần thì tính từ ngày đổi
    }
    if (tetOn(refDate)) return tetRange();
    const ap = activeProgram();
    if (ap) return programRange(ap);
    if (!noPlan()) return tetRange();
    // Chưa có lịch: tính từ ngày đầu tiên có ghi gì đó, để biểu đồ số đo vẫn có chỗ bắt đầu
    const t = todayISO(), first = [...Object.keys(S.measures), ...Object.keys(S.extras), ...Object.keys(S.logs)].sort()[0];
    return { start: first && first < t ? first : t, end: addDays(t, 27), weeks: 4, isTet: false, none: true, prog: null };
  }

  function isNoTrainDate(date) {
    return !programForDate(date) && NO_TRAIN_DATES.has(date);
  }

  const inPlanFor = (s, ref = s) => {
    const r = activeRange(ref);
    return s >= r.start && s <= r.end;
  };
  const inPlan = s => !!getDay(s);

  // ===================== Lịch & dời buổi =====================
  const srcOf = (date, moves = S.moves) => {
    if (Object.prototype.hasOwnProperty.call(moves, date)) return moves[date];
    return getDay(date) ? date : null;
  };
  // Buổi tập được xếp vào một ngày (sau khi đã dời)
  const sessionFor = (date, moves = S.moves) => {
    // Ngày đã có dữ liệu tập thì giữ đúng buổi đã tập, dù lịch có dời sau đó
    const log = S.logs[date];
    const src = log && log.src && logHasProgress(log) ? log.src : srcOf(date, moves);
    if (src === null) return null;
    if (src === 'rest') return { src: null, day: null, rest: true, moved: true };
    const day = getDay(src);
    if (!day) return null;
    return { src, day, rest: day.session === 'Nghỉ', moved: src !== date };
  };
  const sessionName = s => !s ? '' : (s.rest ? 'Nghỉ' : s.day.session);

  // Dời buổi ở `date` lùi 1 ngày. Các buổi phía sau trong tuần đẩy theo,
  // ngày nghỉ gần nhất sẽ "hấp thụ" buổi bị đẩy. Không vượt qua Chủ nhật.
  function shiftOnce(moves, date) {
    const r = activeRange(date);
    const end = (() => { const sun = addDays(mondayOf(date), 6); return sun > r.end ? r.end : sun; })();
    // Bỏ qua những ngày đã có dữ liệu tập: chúng đứng yên, các buổi khác "nhảy qua"
    const dates = [];
    for (let d = date; d <= end; d = addDays(d, 1)) {
      if (d !== date && (logHasProgress(S.logs[d]) || isNoTrainDate(d))) continue;
      dates.push(d);
    }
    let j = dates.findIndex((d, i) => i > 0 && sessionFor(d, moves) && sessionFor(d, moves).rest);
    let dropped = null;
    if (j === -1) {
      j = dates.length - 1;
      if (j === 0) return { ok: false, dropped: null };
      dropped = srcOf(dates[j], moves);
    }
    for (let i = j; i >= 1; i--) moves[dates[i]] = srcOf(dates[i - 1], moves);
    moves[date] = 'rest';
    for (const d of dates) if (moves[d] === d) delete moves[d];
    return { ok: true, dropped };
  }
  function simulateShift(date, steps) {
    const moves = JSON.parse(JSON.stringify(S.moves));
    const dropped = [];
    let cur = date;
    for (let k = 0; k < steps; k++) {
      const r = shiftOnce(moves, cur);
      if (!r.ok) return { ok: false, moves, dropped };
      const dd = r.dropped && r.dropped !== 'rest' ? getDay(r.dropped) : null;
      if (dd && dd.session !== 'Nghỉ') dropped.push(r.dropped);
      cur = addDays(cur, 1);
    }
    return { ok: true, moves, dropped };
  }
  const weekDates = date => { const m = mondayOf(date); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(m, i)); };
  const weekHasMoves = date => weekDates(date).some(d => Object.prototype.hasOwnProperty.call(S.moves, d) || !!(S.skipped && S.skipped[d]));

  // ===================== Trợ lý bù buổi thông minh =====================
  function missedInWeek(refDate) {
    return weekDates(refDate).filter(d => d < refDate && inPlanFor(d, refDate) && programForDate(d) === programForDate(refDate) && dayStatus(d) === 'missed');
  }
  function previewOfWeek(refDate, moves, skipped, highlightDate) {
    return weekDates(refDate).map(d => {
      if (!getDay(d)) return { d, empty: true };
      const log = S.logs[d];
      if (log && log.done) {
        const s = sessionFor(d, moves);
        return { d, label: SHORT[sessionName(s)] || sessionName(s), cls: 'done' };
      }
      if (skipped && skipped[d]) return { d, label: 'Nghỉ*', cls: 'skipped' };
      const s = sessionFor(d, moves);
      if (s && s.rest) return { d, label: 'Nghỉ', cls: 'rest' };
      const lbl = SHORT[sessionName(s)] || sessionName(s);
      return { d, label: lbl, cls: d === highlightDate ? 'hi' : '' };
    });
  }
  function renderWeekPreview(cells) {
    return `<div class="week-preview">${cells.map(c => c.empty
      ? `<div class="wp-cell" style="visibility:hidden"></div>`
      : `<div class="wp-cell ${c.cls}"><b>${wdShort(c.d)}</b><span>${esc(c.label)}</span></div>`).join('')}</div>`;
  }
  function buildWeekPlan(missedDates, fromDate, mode, reason = 'ignored') {
    const mon = mondayOf(fromDate);
    const sun = addDays(mon, 6);
    const rangeEnd = activeRange(fromDate).end;
    const end = sun > rangeEnd ? rangeEnd : sun;
    const missedSet = new Set(missedDates);
    const availDates = [];
    for (let d = fromDate; d <= end; d = addDays(d, 1)) {
      if (!inPlanFor(d, fromDate) || missedSet.has(d) || isNoTrainDate(d)) continue;
      if (logHasProgress(S.logs[d]) || (S.skipped && S.skipped[d])) continue;
      availDates.push(d);
    }
    const pendingSrcs = [];
    const seenSrc = new Set();
    for (const d of [...missedDates, ...availDates]) {
      const src = srcOf(d, S.moves);
      const sd = src && src !== 'rest' ? getDay(src) : null;
      if (sd && sd.session !== 'Nghỉ' && !seenSrc.has(src)) {
        seenSrc.add(src);
        pendingSrcs.push(src);
      }
    }
    const moves = JSON.parse(JSON.stringify(S.moves));
    const skipped = JSON.parse(JSON.stringify(S.skipped || {}));
    let dropped = [];
    if (mode === 'ignore') {
      missedDates.forEach(d => { skipped[d] = { reason, at: Date.now() }; });
    } else {
      let orderedKept = pendingSrcs;
      if (mode === 'priority' && pendingSrcs.length > availDates.length) {
        const sorted = [...pendingSrcs].sort((a, b) => {
          const pa = SESSION_PRIORITY[(getDay(a) || {}).session] || 0;
          const pb = SESSION_PRIORITY[(getDay(b) || {}).session] || 0;
          return pb !== pa ? pb - pa : a.localeCompare(b);
        });
        const kept = new Set(sorted.slice(0, availDates.length));
        orderedKept = pendingSrcs.filter(s => kept.has(s));
        dropped = pendingSrcs.filter(s => !kept.has(s));
      }
      for (let k = 0; k < availDates.length; k++) {
        const d = availDates[k];
        if (k < orderedKept.length) moves[d] = orderedKept[k];
        else if (getDay(d) && getDay(d).session === 'Nghỉ') delete moves[d];
        else moves[d] = 'rest';
      }
      missedDates.forEach(d => {
        if (getDay(d) && getDay(d).session === 'Nghỉ') delete moves[d];
        else moves[d] = 'rest';
        delete skipped[d];
      });
      weekDates(fromDate).forEach(d => { if (moves[d] === d) delete moves[d]; });
    }
    const nextNonRest = (() => {
      for (let d = fromDate; d <= end; d = addDays(d, 1)) {
        if (skipped[d]) continue;
        const s = sessionFor(d, moves);
        if (s && !s.rest) return { date: d, session: s.day.session };
      }
      return null;
    })();
    const firstDaySess = (() => {
      if (skipped[fromDate]) return 'Nghỉ';
      const s = sessionFor(fromDate, moves);
      return s ? (s.rest ? 'Nghỉ' : s.day.session) : 'Nghỉ';
    })();
    const preview = previewOfWeek(fromDate, moves, skipped, fromDate);
    return { mode, moves, skipped, dropped, nextNonRest, firstDaySess, preview, canFitAll: pendingSrcs.length <= availDates.length, hasAvail: availDates.length > 0 };
  }
  function buildRecoveryOptions(missedDates, fromDate, isFutureSkip, reason = 'busy') {
    const opts = [];
    const probe = buildWeekPlan(missedDates, fromDate, 'shift_all', reason);
    const targetDayLabel = `${wdShort(fromDate)} ${dm(fromDate)}`;
    if (probe.hasAvail) {
      if (probe.canFitAll) {
        opts.push({
          mode: 'shift_all',
          best: true,
          badge: 'Khuyên dùng',
          title: isFutureSkip
            ? `Dời sang ${targetDayLabel}: ${probe.firstDaySess}`
            : `Bù buổi lỡ ngay hôm nay (${probe.firstDaySess})`,
          desc: 'Các buổi sau lùi lại, dùng cả ngày nghỉ cuối tuần để tuần này vẫn đủ buổi.',
          plan: probe,
        });
      } else {
        const pr = buildWeekPlan(missedDates, fromDate, 'priority', reason);
        const yogaWeek = placeOf(programForDate(fromDate)) === 'yoga';
        const dropTxt = yogaWeek ? `${pr.dropped.length} buổi` : pr.dropped.map(s => (getDay(s) || {}).session || s).join(', ');
        opts.push({
          mode: 'priority',
          best: true,
          badge: yogaWeek ? 'Khuyên dùng' : 'Ưu tiên thân trên',
          title: isFutureSkip
            ? `Giữ buổi chính · ${targetDayLabel} tập ${pr.firstDaySess}`
            : (yogaWeek ? `Tập ${pr.firstDaySess} ngay hôm nay` : `Ưu tiên thân trên & tay (${pr.firstDaySess})`),
          desc: dropTxt && yogaWeek ? `Tuần này không đủ ngày bù nên bỏ bớt ${dropTxt}.` : dropTxt ? `Không đủ ngày bù nên tự cắt buổi nhẹ hơn (${dropTxt}) để giữ các buổi chính.` : 'Xếp lại các buổi ưu tiên cao nhất trong tuần.',
          plan: pr,
        });
      }
    }
    const ig = buildWeekPlan(missedDates, fromDate, 'ignore', isFutureSkip ? reason : 'ignored');
    const skipDate = missedDates[0];
    const skipLbl = skipDate === todayISO() ? 'hôm nay' : `${wdShort(skipDate)} ${dm(skipDate)}`;
    opts.push({
      mode: 'ignore',
      best: !probe.hasAvail,
      badge: probe.hasAvail ? '' : 'Khuyên dùng',
      title: isFutureSkip ? `Nghỉ chủ động ${skipLbl} · ${targetDayLabel} giữ lịch gốc` : `Bỏ qua buổi lỡ, tập đúng lịch hôm nay (${ig.firstDaySess})`,
      desc: isFutureSkip ? `Không đẩy các buổi sau; ${skipLbl} chuyển thành ngày nghỉ phục hồi.` : 'Đánh dấu buổi trước là nghỉ chủ động và tiếp tục giáo án bình thường.',
      plan: ig,
    });
    return opts;
  }

  // ===================== Nhật ký tập =====================
  const getLog = (date, create) => {
    let log = S.logs[date];
    if (log && !logHasProgress(log)) {
      // nhật ký rỗng nhưng lịch đã dời: tạo lại theo buổi mới
      const s = sessionFor(date);
      if (s && s.src !== log.src) { delete S.logs[date]; log = undefined; }
    }
    if (!log && create) {
      const s = sessionFor(date);
      log = S.logs[date] = { src: s ? s.src : null, ex: {}, rounds: {}, chk: {}, done: false };
    }
    return log;
  };
  const logHasProgress = log => !!log && (
    log.done ||
    (log.warmup && log.warmup.some(Boolean)) ||
    Object.values(log.ex || {}).some(e => e.sets.some(x => x.ok)) ||
    Object.values(log.rounds || {}).some(n => n > 0) ||
    Object.values(log.chk || {}).some(Boolean)
  );
  const isGymDate = date => placeOf(programForDate(date)) === 'gym';
  // Ở phòng gym không có chuyện "1 quả tạ" hay "đủ dụng cụ": luôn theo danh sách máy của lịch
  const modeFor = date => (isGymDate(date) ? 'full_kit' : (S.modeByDate[date] || S.defaultMode));

  function dayStatus(date) {
    const s = sessionFor(date);
    if (!s) return 'none';
    const log = S.logs[date];
    if (log && log.done) return 'done';
    if (S.skipped && S.skipped[date] && !logHasProgress(log)) return 'skipped';
    if (s.rest) return 'rest';
    const t = todayISO();
    if (logHasProgress(log)) return date < t ? 'partial' : 'progress';
    if (date < t) return 'missed';
    if (date === t) return 'today';
    return 'future';
  }

  // ===================== Tăng tạ (double progression) =====================
  function lastPerformance(mode, name, beforeDate) {
    const dates = Object.keys(S.logs).filter(d => d < beforeDate).sort().reverse();
    for (const d of dates) {
      const log = S.logs[d];
      const day = getDay(log.src);
      for (const [i, e] of Object.entries(log.ex || {})) {
        if (!e) continue;
        const b = day && day.blocks ? day.blocks[i] : null;
        const bName = b && b.type === 'exercise' && b[mode] ? b[mode].name : null;
        const bMatch = b && b.type === 'exercise' && (bName === name || (b.one_dumbbell && b.one_dumbbell.name === name) || (b.full_kit && b.full_kit.name === name));
        // Việc 2 (v3.0.2): nếu log có e.name thì CHỈ khớp khi e.name === name; chỉ fallback sang bMatch cho log cũ không có e.name
        if (e.name) {
          if (e.name !== name) continue;
        } else if (!bMatch) {
          continue;
        }
        const sets = (e.sets || []).filter(x => x.ok && (!x.m || x.m === mode || e.name === name));
        if (sets.length) {
          const target = (b && b.type === 'exercise' && b[mode] && b[mode].name === name)
            ? b[mode]
            : { sets: sets.length, reps_min: e.reps_min || 8, reps_max: e.reps_max || 12 };
          return { date: d, sets, target };
        }
      }
    }
    return null;
  }
  const stepOf = kg => WEIGHTS.steps.find(s => Math.abs(s.kg - kg) < 0.01);
  const nextKg = kg => {
    const st = stepOf(kg);
    if (st) return st.next_kg;
    const higher = WEIGHTS.steps.find(s => s.kg > kg);
    return higher ? higher.kg : null;
  };
  const platesText = kg => { const st = stepOf(kg); return st ? `mỗi đầu: ${st.each_end} kg` : ''; };
  const nearestStepKg = (targetKg, mode) => {
    if (!targetKg || targetKg <= 0) return null;
    if (mode === 'full_kit') return Math.max(2.5, Math.round(targetKg * 2) / 2);
    let best = WEIGHTS.steps[0];
    for (const st of WEIGHTS.steps) {
      if (Math.abs(st.kg - targetKg) < Math.abs(best.kg - targetKg)) best = st;
    }
    return best.kg;
  };
  const parsePlates = eachEndStr => {
    if (!eachEndStr) return [];
    return String(eachEndStr).split('+').map(s => parseNum(s.trim())).filter(n => n !== null).sort((a, b) => b - a);
  };
  const PLATE_STYLE = {
    2.5: { h: 24, w: 6.5, c: '#c8322a' },
    2: { h: 20, w: 5.5, c: '#b7791f' },
    1.5: { h: 17, w: 5, c: '#3b6e8c' },
    1.25: { h: 14, w: 4.5, c: '#2f7d4f' },
  };
  function renderPlateSVG(kg, compact) {
    if (!kg) return '';
    const st = stepOf(kg);
    if (!st) return '';
    const plates = parsePlates(st.each_end);
    if (!plates.length) return '';
    const W = 142, H = 30, cy = 15;
    let shapes = `<rect x="4" y="${cy - 2}" width="${W - 8}" height="4" rx="2" fill="#8e867f"/>`;
    shapes += `<rect x="44" y="${cy - 3.5}" width="54" height="7" rx="2" fill="#524b46"/>`;
    let lx = 39, rx = 103;
    for (const p of plates) {
      const ps = PLATE_STYLE[p] || { h: 16, w: 5, c: '#666' };
      const y = cy - ps.h / 2;
      shapes += `<rect x="${lx - ps.w}" y="${y}" width="${ps.w}" height="${ps.h}" rx="1.5" fill="${ps.c}"/>`;
      shapes += `<rect x="${rx}" y="${y}" width="${ps.w}" height="${ps.h}" rx="1.5" fill="${ps.c}"/>`;
      lx -= ps.w + 1.5;
      rx += ps.w + 1.5;
    }
    return `<div class="plate-viz ${compact ? 'compact' : ''}">
      <svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${shapes}</svg>
      <span class="pv-txt">Mỗi đầu: <b>${esc(st.each_end)}</b> kg</span>
    </div>`;
  }
  const parseHintKg = hint => {
    if (!hint) return null;
    const m = String(hint).match(/(\d+(?:[.,]\d+)?)/);
    return m ? parseNum(m[1]) : null;
  };

  // Nấc tạ kế trên và kế dưới của bài ở phòng gym: { next, prev }, chưa có hàm thì null
  function weightStepOf(name, kg, date) {
    const prog = programForDate(date);
    if (!GEN.weightStep || !kg || placeOf(prog) !== 'gym') return null;
    return GEN.weightStep(name, kg, prog.params, CATALOG, WEIGHTS) || null;
  }

  function suggestion(mode, v, date, phase) {
    const last = lastPerformance(mode, v.name, date);
    if (!last) return null;
    const repsList = last.sets.map(x => x.r || '?').join(' · ');
    const when = `${wdShort(last.date)} ${dm(last.date)}`;
    if (v.reps_mode !== 'reps') {
      return { kind: 'info', weight: null, text: `Lần trước (${when}): ${repsList} lần` };
    }
    const w = parseNum(last.sets[0].w);
    const prev = `Lần trước (${when}): ${w ? fmt(w) + ' kg × ' : ''}${repsList}`;
    const hit = last.sets.length >= last.target.sets &&
      last.sets.every(x => (parseNum(x.r) ?? 0) >= last.target.reps_max);
    if (phase === 'Tuần Tết') return { kind: 'hold', weight: w, text: `${prev}. Tuần Tết: giữ nguyên tạ.` };
    if (!hit) return { kind: 'hold', weight: w, text: `${prev}. Giữ ${w ? fmt(w) + ' kg' : 'tạ'}, cố thêm lần.` };
    const gymStep = weightStepOf(v.name, w, date);
    if (gymStep && gymStep.next) return { kind: 'up', weight: gymStep.next, text: `${prev}. Đạt mục tiêu: lên ${fmt(gymStep.next)} kg.` };
    if (gymStep) return { kind: 'harder', weight: w, text: `${prev}. Hết nấc tạ rồi: hạ chậm 3–4 giây hoặc thêm 2–3 lần mỗi hiệp.` };
    if (mode === 'full_kit') return { kind: 'up', weight: w, text: `${prev}. Đạt mục tiêu: tăng tạ!` };
    if (!w || w >= WEIGHTS.max_kg) {
      return { kind: 'harder', weight: w, text: `${prev}. Tăng độ khó: hạ tạ chậm 3–4 giây, dừng 2 giây ở điểm khó, hoặc thêm 2–3 lần mỗi hiệp.` };
    }
    const nk = nextKg(w);
    if (!nk) return { kind: 'harder', weight: w, text: `${prev}. Tăng độ khó.` };
    return { kind: 'up', weight: nk, text: `${prev}. Lên ${fmt(nk)} kg (${platesText(nk)}).` };
  }

  // ===================== Tiện ích UI =====================
  const $ = sel => document.querySelector(sel);
  const view = $('#view');
  let toastTimer = null;
  function toast(msg, ms = 2600) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms);
  }
  function openSheet(html) {
    $('#sheet').innerHTML = html;
    const ov = $('#overlay');
    ov.classList.add('open');
    ov.setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    const ov = $('#overlay');
    ov.classList.remove('open');
    ov.setAttribute('aria-hidden', 'true');
    if (ov.classList.contains('chatting')) endChat();
    HLV.hush('end');
    if (HELP) HELP.maybe();
  }
  function closeLightbox() {
    const lb = $('#lightbox');
    lb.classList.remove('open');
    lb.setAttribute('aria-hidden', 'true');
    HLV.hush('read');
    if (VOX) VOX.stopFollow();
    POSE.sync();
    const pet = lb.querySelector('.pv-buddy, .gp-buddy'); if (pet) setTimeout(() => pet.remove(), 300);
  }

  const MEDIA_BY_LOWER = Object.fromEntries(Object.keys(MEDIA).map(k => [k.toLowerCase(), k]));
  // Hình của động tác ngoài kho bài (circuit cardio, giãn cơ) và tên gọi khác của bài trong kho.
  const DEMOS = (DATA.demos && DATA.demos.items) || {};
  const DEMO_ALIAS = (DATA.demos && DATA.demos.alias) || {};
  const DEMO_BY_LOWER = Object.fromEntries(Object.keys(DEMOS).map(k => [k.toLowerCase(), k]));
  const MEDIA_KEYS_DESC = Object.keys(MEDIA).sort((a, b) => b.length - a.length);
  // Hai tư thế yoga dùng trong phần khởi động: mượn hình và lời của kho yoga
  const WARM_POSES = Object.fromEntries(['Mèo bò', 'Lunge cao xoay người'].filter(k => POSES[k]).map(k => [k, POSES[k]]));
  // Thông tin bài kể cả khi chưa có hình (nhóm cơ, cách làm, lỗi hay gặp)
  const getInfo = name => {
    const low = String(name || '').toLowerCase();
    return MEDIA[name] || MEDIA[MEDIA_BY_LOWER[low]] || MEDIA[DEMO_ALIAS[low]] || DEMOS[DEMO_BY_LOWER[low]] || WARM_POSES[name] || null;
  };
  // Có hình thì trả hình theo giới tính, thiếu bản nữ hoặc bản nam thì dùng bản kia; chưa có hình nào thì null
  const pickMedia = raw => {
    if (!raw || (!raw.img && !raw.img_f)) return null;
    const who = wizStep && wizDraft ? wizDraft : S.profile;      // đang tạo lịch thì theo giới tính vừa chọn
    const isFemale = who && who.gender === 'female';
    if (raw.img_f && (isFemale || !raw.img)) {
      return Object.assign({}, raw, {
        img: raw.img_f,
        video: raw.video_f || null,
        pose: raw.pose_f || null,          // số căn đo riêng từng hình, không mượn của bản nam
        still: !!raw.still_f,
      });
    }
    return raw;
  };
  const getMedia = name => pickMedia(getInfo(name));
  // Bài chỉ có ở phòng gym thì gọi là ghế phẳng, không gọi ghế sofa như ở nhà
  const eqText = t => (/rack|Máy/.test(t || '') ? t.replace('Ghế / sofa chắc', (RULES.gymBasicLabels || {}).bench || 'Ghế phẳng') : t);
  const poseMedia = pose => pickMedia(POSES[pose]);
  const readyMediaCount = () => Object.keys(MEDIA).filter(getMedia).length + Object.keys(POSES).filter(poseMedia).length;

  // ---------- Bài và tư thế chưa có hình: ô chữ thay hình ----------
  const toneOfGroup = g => ({ 'Đẩy': 'push', 'Kéo': 'pull', 'Chân': 'legs', 'Mông': 'legs', 'Tay': 'arms', 'Bụng': 'full' }[g] || 'cardio');
  const POSITIONS = { stand: 'Đứng', kneel: 'Quỳ', seated: 'Ngồi', prone: 'Nằm sấp', supine: 'Nằm ngửa' };
  const LEVELS = { 1: 'Dễ', 2: 'Trung bình', 3: 'Khó', 4: 'Chuyên nghiệp' };
  const POSE_GROUPS = [...Object.values(POSITIONS), 'Chống tay', 'Lộn ngược'];
  const poseGroup = p => (p && (p.pos_text || POSITIONS[p.position])) || '';
  // Trình độ yoga lưu riêng: khỏe tạ chưa chắc đã quen yoga, và bộ xếp lịch tạ chỉ biết 3 mức
  const YOGA_LEVELS = [
    ['beginner', 'Dễ', 'Mới tập, học tư thế nền'],
    ['novice', 'Trung bình', 'Đã quen chuỗi chào mặt trời'],
    ['intermediate', 'Khó', 'Tập trên 1 năm: con quạ, bánh xe'],
    ['advanced', 'Chuyên nghiệp', 'Tập lâu năm: trồng chuối, đom đóm'],
  ];
  const yogaLevelOf = prof => [prof && prof.yogaLevel, prof && prof.level].find(l => YOGA_LEVELS.some(([id]) => id === l)) || 'beginner';
  const yogaLevelNote = lv => (lv === 'advanced' ? 'Chỉ chọn khi bạn đã giữ vững con quạ, cá heo và bánh xe. Đau cổ, vai, cổ tay hoặc lưng thì khai ở mục chỗ đang đau, app sẽ bỏ các tư thế dồn lực vào đó.'
    : lv === 'intermediate' ? 'Chưa hạ người bốn điểm chắc thì nên tập mức Trung bình trước.' : '');
  const textThumb = (tone, text, cls = '') => `<span class="tx-thumb ${cls}" data-tone="${tone}"><b>${esc(text)}</b></span>`;
  const exText = info => (info.muscles || []).slice(0, 2).join(', ') || info.group || '';
  const exThumb = (name, cls = '') => {
    const m = getMedia(name), info = getInfo(name);
    if (m) return `<img class="${cls}" src="${esc(m.img)}" alt="" width="800" height="450" decoding="async" loading="lazy">`;
    return info ? textThumb(toneOfGroup(info.group), exText(info), cls) : '';
  };
  const poseThumb = (pose, cls = '') => {
    const m = poseMedia(pose);
    return m ? `<img class="${cls}" src="${esc(m.img)}" alt="" width="800" height="450" decoding="async" loading="lazy">` : textThumb('yoga', poseGroup(POSES[pose]) || 'Yoga', cls);
  };
  // Tách câu hướng dẫn thành từng bước để đọc nhanh khi đang tập
  const cueSteps = cue => String(cue || '').replace(/([.!?])\s+/g, '$1\n').split('\n').map(s => s.trim()).filter(Boolean);
  const cueList = cue => {
    const st = cueSteps(cue);
    if (!st.length) return '<p class="muted small">Hướng dẫn từng bước đang được bổ sung.</p>';
    return st.length === 1 ? `<p class="cue-one">${esc(st[0])}</p>` : `<ol class="cue-steps">${st.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
  };
  // Bảng màu có Tin làm cùng, đứng vào chỗ của hình khi bài chưa có hình
  const guidePanel = (tone, anim, big, small) => `<div class="guide-panel" data-tone="${tone}">${buddyCanvas(anim, 'gp-buddy')}<div><b>${esc(big)}</b>${small ? `<span>${esc(small)}</span>` : ''}</div></div>`;

  function exerciseStats(name) {
    let last = null, maxW = null, maxR = 0;
    Object.keys(S.logs).sort().forEach(d => {
      const log = S.logs[d]; const day = getDay(log.src);
      Object.entries(log.ex || {}).forEach(([i, e]) => {
        if (!e) return;
        const b = day && day.blocks ? day.blocks[i] : null;
        const matchedSets = e.sets.filter(x => {
          if (!x.ok) return false;
          if (e.name) return e.name === name;
          return !!(b && b.type === 'exercise' && x.m && b[x.m] && b[x.m].name === name);
        });
        matchedSets.forEach(x => {
          const w = parseNum(x.w), r = parseNum(x.r) ?? 0;
          if (w !== null) { last = `${fmt(w)} kg × ${r} lần (${dm(d)})`; maxW = Math.max(maxW ?? 0, w); }
          else if (r) { last = `${r} lần (${dm(d)})`; }
          maxR = Math.max(maxR, r);
        });
      });
    });
    return { last, maxW, maxR };
  }
  function openExerciseModal(name) {
    const pic = getMedia(name), m = pic || getInfo(name);
    if (!m) return;
    const st = exerciseStats(name);
    const muscles = (m.muscles || []).map(x => `<span class="mtag">${esc(x)}</span>`).join('');
    const statHtml = st.last
      ? `<div class="sugg" style="margin-top:8px">Thành tích gần nhất: <b>${esc(st.last)}</b>${st.maxW ? ` · Nặng nhất: <b>${fmt(st.maxW)} kg</b>` : ''}</div>` : '';
    $('#lightbox .lightbox-card').innerHTML = `
      <div class="lightbox-head">
        <div>
          <h3 id="lb-title">${esc(name)}</h3>
          <div class="head-meta" style="margin-top:4px"><span class="badge">${esc(m.group)}</span><span class="badge accent">${esc(eqText(m.equipment))}</span></div>
        </div>
        <button type="button" class="lightbox-close" data-action="close-lightbox" aria-label="Đóng">✕</button>
      </div>
      ${pic ? UI.renderPoseViewer(m, name, { defaultMode: 'anim', zoomable: false, buddy: poseBuddy(name) }) : guidePanel(toneOfGroup(m.group), BUDDY.animFor(name, CATALOG), exText(m), 'Nhóm cơ chính')}
      ${pic && muscles ? `<div class="muscles">${muscles}</div>` : ''}
      ${pic ? `<div style="font-size:15px;margin-top:6px">${esc(m.cue)}</div>` : cueList(m.cue)}
      ${m.mistakes ? `<div class="mistake">${esc(m.mistakes)}</div>` : ''}
      ${listenBtn(name)}
      ${statHtml}`;
    showLightbox();
  }
  function showLightbox() {
    HLV.hush('read');
    if (VOX) VOX.stopFollow();
    const lb = $('#lightbox');
    lb.classList.add('open');
    lb.setAttribute('aria-hidden', 'false');
    lb.querySelector('.lightbox-card').scrollTop = 0;
    POSE.mountAll(lb);
    BUDDY.sync(lb);
  }
  // Tư thế dễ hơn mà không dính chỗ đang đau
  function easierOf(pose) {
    const prof = S.profile || {};
    if (!YOGA || !YOGA.easierPose) return POSES[pose].easier || null;
    return YOGA.easierPose(pose, YOGA.normalizeParams({ kind: 'yoga', startDate: todayISO(), weeks: 4, daysPerWeek: 3, level: yogaLevelOf(prof), gender: prof.gender, limitations: prof.limitations || [], props: prof.yogaProps || ['mat'] }), YDATA);
  }
  function openPoseModal(pose) {
    const p = POSES[pose];
    if (!p) return;
    const m = poseMedia(pose), pos = poseGroup(p);
    const easier = easierOf(pose);
    const props = (p.props || []).map(x => YDATA.propLabels[x]).filter(Boolean);
    const sore = (p.stress || []).map(x => (WIZ_LIMITS.find(l => l.id === x) || {}).label).filter(Boolean).map(x => x.toLowerCase());
    $('#lightbox .lightbox-card').innerHTML = `
      <div class="lightbox-head">
        <div>
          <h3 id="lb-title">${esc(pose)}</h3>
          <div class="head-meta" style="margin-top:4px"><span class="badge">${esc(pos)}</span><span class="badge ${{ 2: 'gold', 3: 'accent', 4: 'pro' }[p.level] || 'good'}">Mức ${esc((LEVELS[p.level] || 'Dễ').toLowerCase())}</span><span class="badge">${durText(p.secs)}${p.per_side ? ' mỗi bên' : ''}</span></div>
        </div>
        <button type="button" class="lightbox-close" data-action="close-lightbox" aria-label="Đóng">✕</button>
      </div>
      ${m ? `<div class="pose-photo">${m.video ? `<video src="${esc(m.video)}" poster="${esc(m.img)}" autoplay loop muted playsinline aria-label="${esc(pose)}"></video>` : `<img src="${esc(m.img)}" alt="${esc(pose)}" width="800" height="450">`}</div>`
        : guidePanel('yoga', yogaAnim(pose).anim, pos, (p.muscles || []).slice(0, 3).join(', '))}
      ${m && (p.muscles || []).length ? `<div class="muscles">${p.muscles.map(x => `<span class="mtag">${esc(x)}</span>`).join('')}</div>` : ''}
      ${cueList(p.cue)}
      ${p.breath_cue ? `<div class="sugg"><b>Nhịp thở:</b> ${esc(p.breath_cue)}</div>` : ''}
      ${p.prop_cue ? `<div class="sugg"><b>${esc(props[0] || 'Dụng cụ')}:</b> ${esc(p.prop_cue)}</div>` : ''}
      ${Object.entries(p.prop_alt || {}).filter(([id, t]) => t && YDATA.propLabels[id]).map(([id, t]) => `<div class="sugg"><b>${esc(YDATA.propLabels[id])}:</b> ${esc(t)}</div>`).join('')}
      ${p.mistakes ? `<div class="mistake">${esc(p.mistakes)}</div>` : ''}
      ${p.caution ? `<div class="warn-box">${esc(p.caution)}</div>` : ''}
      ${listenBtn(pose, true)}
      ${sore.length ? `<div class="muted small" style="margin-top:8px">Đang đau ${esc(sore.join(', '))} thì làm nhẹ hoặc bỏ qua tư thế này.</div>` : ''}
      ${easier && POSES[easier] ? `<button type="button" class="link" data-action="open-pose" data-pose="${esc(easier)}">Bản dễ hơn: ${esc(easier)}</button>` : ''}`;
    showLightbox();
  }

  // ===================== IndexedDB ảnh tiến độ =====================
  let activeObjectUrls = [];
  function trackUrl(blob) { const u = URL.createObjectURL(blob); activeObjectUrls.push(u); return u; }
  function revokeObjectUrls() { activeObjectUrls.forEach(u => URL.revokeObjectURL(u)); activeObjectUrls = []; }

  // Mỗi tài khoản một kho ảnh riêng trên máy; ảnh không bao giờ gửi lên mạng
  const photoDbName = uid => (uid ? `tlt_photos_u_${uid}` : 'tlt_photos_v1');
  function openPhotoDB(name = photoDbName(ACC && ACC.user && ACC.user.uid)) {
    return new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no-idb'));
      const req = indexedDB.open(name, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('photos')) req.result.createObjectStore('photos'); };
      req.onsuccess = () => res(req.result);
      req.onerror = () => rej(req.error);
    });
  }
  async function putPhotoBlob(date, angle, blob) {
    const db = await openPhotoDB();
    return new Promise((res, rej) => {
      const tx = db.transaction('photos', 'readwrite');
      tx.objectStore('photos').put({ blob, updatedAt: Date.now() }, `${date}_${angle}`);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  }
  async function deletePhotoBlob(date, angle) {
    const db = await openPhotoDB();
    return new Promise((res, rej) => {
      const tx = db.transaction('photos', 'readwrite');
      tx.objectStore('photos').delete(`${date}_${angle}`);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  }
  async function clearPhotoStore(name) {
    const db = await openPhotoDB(name);
    return new Promise((res, rej) => {
      const tx = db.transaction('photos', 'readwrite');
      tx.objectStore('photos').clear();
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  }
  async function putPhotoEntry(key, blob, updatedAt, name) {
    const db = await openPhotoDB(name);
    return new Promise((res, rej) => {
      const tx = db.transaction('photos', 'readwrite');
      tx.objectStore('photos').put({ blob, updatedAt: updatedAt || Date.now() }, key);
      tx.oncomplete = () => res();
      tx.onerror = () => rej(tx.error);
    });
  }
  // Chuyển ảnh từ kho này sang kho kia: chép đủ rồi mới dọn kho cũ
  async function movePhotos(fromUid, toUid) {
    const from = photoDbName(fromUid), to = photoDbName(toUid);
    const all = await listPhotoEntries(from);
    if (!all.length) return;
    const had = new Set((await listPhotoEntries(to)).map(e => e.key));
    for (const e of all) if (!had.has(e.key)) await putPhotoEntry(e.key, e.blob, e.updatedAt, to);
    const now = new Set((await listPhotoEntries(to)).map(e => e.key));
    if (all.every(e => now.has(e.key))) await clearPhotoStore(from);
  }
  function blobToDataUrl(blob) {
    return new Promise((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.readAsDataURL(blob);
    });
  }
  async function listPhotoEntries(name) {
    const db = await openPhotoDB(name);
    return new Promise((res, rej) => {
      const tx = db.transaction('photos', 'readonly');
      const store = tx.objectStore('photos');
      const out = [];
      const req = store.openCursor();
      req.onsuccess = () => {
        const cur = req.result;
        if (!cur) return res(out);
        const [date, angle] = String(cur.key).split('_');
        out.push({ key: cur.key, date, angle, blob: cur.value.blob, updatedAt: cur.value.updatedAt });
        cur.continue();
      };
      req.onerror = () => rej(req.error);
    });
  }
  function compressImageFile(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const maxSide = 1200;
        let w = img.naturalWidth, h = img.naturalHeight;
        if (w > maxSide || h > maxSide) {
          if (w >= h) { h = Math.round(h * maxSide / w); w = maxSide; }
          else { w = Math.round(w * maxSide / h); h = maxSide; }
        }
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        cv.toBlob(b => b ? res(b) : rej(new Error('encode')), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('decode')); };
      img.src = url;
    });
  }

  // Ảnh không tải được (mất mạng, chưa lưu sẵn) thì ẩn đi, để lại nền màu chứ không hiện biểu tượng ảnh vỡ
  document.addEventListener('error', ev => { if (ev.target && ev.target.tagName === 'IMG') ev.target.classList.add('img-fail'); }, true);

  // Âm báo & rung
  let audioCtx = null;
  const AC = window.AudioContext || window.webkitAudioContext;
  function unlockAudio() {
    HLV.unlock();
    if (audioCtx) { if (audioCtx.state !== 'running') audioCtx.resume(); return; }
    if (AC) audioCtx = new AC();
    if (VOX) VOX.preload(['c-num']);
  }
  function beep(freq = 880, dur = 0.18, times = 1, vol = 0.35) {
    if (!audioCtx || HLV.busy()) return;              // giọng đang nói thì không để bíp đè lên
    for (let i = 0; i < times; i++) {
      const t0 = audioCtx.currentTime + i * (dur + 0.12);
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }
  }
  const buzz = p => { if (navigator.vibrate) navigator.vibrate(p); };

  // Giữ màn hình sáng khi đang tập
  let wakeLock = null;
  let wantWake = false;
  async function keepAwake(on) {
    wantWake = on;
    try {
      if (on && !wakeLock && 'wakeLock' in navigator) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* không hỗ trợ */ }
  }

  // ===================== Huấn luyện viên giọng nói (coach.js) =====================
  // Giọng thu sẵn chạy theo nhịp video (voice.js). Máy không phát được thì dùng giọng đọc có sẵn trên máy.
  const VOX = window.VOICE && window.VOICE_DATA && AC && window.fetch ? window.VOICE.create({
    data: window.VOICE_DATA, lang: () => S.coach.lang, who: () => (S.profile && S.profile.gender === 'female' ? 'f' : 'm'), ctx: () => audioCtx, busy: () => HLV.busy(),
    onVoice: ms => { if (BGM) BGM.duck(ms); }, keepSession: () => !!BGM && BGM.playing(),
  }) : null;
  // ===================== Nhạc nền (music.js) =====================
  const BGM = window.MUSIC && AC && window.fetch ? window.MUSIC.create({
    ctx: () => audioCtx, prefs: () => S.music, coach: () => S.coach.on, onChange: () => syncMusic(),
    onFail: () => toast('Chưa tải được nhạc, kiểm tra mạng rồi bật lại nhé.', 3200),
  }) : null;
  const busyNow = () => iv.on || timer.running;
  let musicAt = 0;                                     // lần cuối người tập chạm vào app
  // Nhạc tập chạy suốt buổi, kể cả giữa hai hiệp. Bỏ máy 8 phút không đụng tới thì tự tắt.
  function startMusic(kind) { musicAt = Date.now(); if (BGM) BGM.play(kind); }
  setInterval(() => { if (BGM && BGM.playing() && !busyNow() && Date.now() - musicAt > (BGM.trial() ? 40000 : 480000)) BGM.stop(4); }, 5000);
  const musicKind = () => (iv.on ? (iv.opts.yoga || iv.opts.calm ? 'calm' : 'train') : (BGM && BGM.kind()) || 'train');
  function syncMusic() {
    const on = !!BGM && !!BGM.kind();
    document.querySelectorAll('.music-toggle').forEach(b => { b.hidden = !BGM; b.innerHTML = UI.icon(on ? 'music' : 'musicoff'); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Tắt nhạc nền' : 'Bật nhạc nền'); });
    $('#music-chip').innerHTML = UI.icon('music'); $('#music-chip').hidden = !on || busyNow() || BGM.trial() || TRN.on;
    $('#trn-music').hidden = !BGM; $('#trn-music').innerHTML = UI.icon(on ? 'music' : 'musicoff'); $('#trn-music').setAttribute('aria-label', on ? 'Chỉnh nhạc nền' : 'Bật nhạc nền');
    const box = $('#music-sheet'); if (box) { if (on) box.innerHTML = musicSheet(); else closeSheet(); }
    document.querySelectorAll('[data-action="music-test"]').forEach(b => { const me = on && BGM.trial() && BGM.kind() === b.dataset.key; b.setAttribute('aria-pressed', me); b.innerHTML = testLabel(b.dataset.key, me); });
  }
  const testLabel = (k, on) => `${UI.icon(on ? 'stop' : 'music')} ${on ? 'Dừng' : (k === 'calm' ? 'Nghe nhạc yoga' : 'Nghe nhạc tập')}`;
  const segOf = (action, key, cur, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, l]) => `<button type="button" data-action="${action}" data-key="${key}" data-val="${v}" aria-pressed="${String(cur) === v}">${l}</button>`).join('')}</div>`;
  const volSeg = () => `<div class="wiz-field"><span>Âm lượng</span>${segOf('music-set', 'vol', S.music.vol, [['low', 'Nhỏ'], ['mid', 'Vừa'], ['high', 'Lớn']], 'Âm lượng nhạc')}</div>`;
  const trainSeg = () => `<div class="wiz-field"><span>Lúc tập</span>${segOf('music-set', 'train', S.music.train ? S.music.style : 'off', [['drive', 'Sôi động'], ['soft', 'Nhẹ nhàng'], ['off', 'Tắt']], 'Nhạc lúc tập')}</div>`;
  const calmSeg = () => `<div class="wiz-field"><span>Yoga và giãn cơ</span>${segOf('music-set', 'calm', S.music.calm, [['true', 'Nhạc thiền'], ['false', 'Tắt']], 'Nhạc yoga và giãn cơ')}</div>`;
  function musicCard() {
    if (!BGM) return '<div class="muted small">Trình duyệt này không phát được nhạc nền.</div>';
    const test = k => `<button type="button" class="btn" data-action="music-test" data-key="${k}" aria-pressed="false">${testLabel(k, false)}</button>`;
    return `${calmSeg()}${trainSeg()}${volSeg()}
      ${S.music.calm || S.music.train ? `<div class="music-tests">${S.music.calm ? test('calm') : ''}${S.music.train ? test('train') : ''}</div>` : ''}
      <div class="muted small coach-note">Nhạc tự nhỏ lại khi huấn luyện viên nói. Muốn nghe nhạc từ app khác thì chọn Tắt. Nhạc của HoliznaCC0.</div>`;
  }
  const musicSheet = () => `<h3>Nhạc nền</h3>${BGM.kind() === 'calm' ? '' : trainSeg()}${volSeg()}
    <div class="actions"><button type="button" class="btn" data-action="music-next">Đổi bài</button><button type="button" class="btn primary" data-action="music-stop">Dừng nhạc</button></div>`;
  function setMusic(key, val) {
    if (key === 'train') { S.music.train = val !== 'off'; if (val !== 'off') S.music.style = val; }
    else S.music[key] = key === 'calm' ? val === 'true' : val;
    save();
    if (BGM) BGM.apply();
    const card = $('#music-card'); if (card) card.innerHTML = musicCard();
    syncMusic();
  }
  // Nút nốt nhạc trên đồng hồ: tắt hay bật đúng loại nhạc của buổi đang tập
  function toggleMusic() {
    if (!BGM) return;
    const k = musicKind(), on = !!BGM.kind();
    S.music[k] = !on; save();
    if (on) BGM.stop(.6); else { unlockAudio(); startMusic(k); }
    syncMusic();
  }
  const videoOf = slug => [...document.querySelectorAll('#trn-stage video, .pose-viewer video, .pose-photo video')].find(v => window.VOICE.fileOf(v.currentSrc || v.src).replace(/^.*\//, '') === `${slug}.mp4`);
  // Mở xem một động tác: giọng chạy cùng video. Đang có đồng hồ tập thì thôi, để khỏi hai người cùng nói.
  function startFollow(name, isPose) {
    if (!VOX || !S.coach.on) return;
    const info = isPose ? POSES[name] : getInfo(name), video = $('#lightbox.open video') || $('#trn-stage video');
    if (info && video) VOX.follow({ video, slug: info.slug, pose: isPose, level: HLV.level(), onChange: syncListen, onFail: () => { if ($('#lightbox').classList.contains('open') || TRN.on) toast('Chưa tải được giọng, kiểm tra mạng rồi bấm nghe lại nhé.', 3200); } });
  }
  const autoFollow = (name, isPose) => { if (!iv.on && !(timer.running && timer.mode !== 'rest')) startFollow(name, isPose); };
  const HLV = window.COACH.create({
    onBeat: b => { const v = $('#iv-demo video'); if (VOX && v) VOX.drive(v, b.which, b.ms); },
    data: window.COACH_DATA, dataEn: window.COACH_DATA_EN,
    prefs: () => S.coach,
    info: name => {
      const m = getInfo(name), c = CATALOG[name] || CATALOG[Object.keys(CATALOG).find(k => MEDIA[k] === m)] || {};
      const sore = (S.profile.limitations || []).some(x => (c.stress || []).includes(x));
      return m && { slug: m.slug, cue: m.cue, mistakes: m.mistakes, pattern: c.pattern, gentle: sore, bodyweight: !needsWeight(c) };
    },
    pose: name => POSES[name],
    onChange: () => { syncListen(); syncCoachButtons(); if (tab === 'more' && !wizStep && $('#coach-card')) $('#coach-card').innerHTML = coachCard(); },
  }, VOX ? { synth: VOX.synth, Utterance: function (text) { this.text = text; }, rec: VOX } : undefined);
  const needsWeight = c => (c.requires || []).some(x => /dumbbell|barbell/.test(x));
  // Nút loa: bật tắt nhanh ngay trên đồng hồ
  function syncCoachButtons() {
    const on = S.coach.on && HLV.status() !== 'novoice' && HLV.status() !== 'none';
    document.querySelectorAll('.coach-toggle').forEach(b => {
      b.innerHTML = UI.icon(on ? 'sound' : 'mute');
      b.setAttribute('aria-pressed', on);
      b.setAttribute('aria-label', on ? 'Tắt giọng huấn luyện viên' : 'Bật giọng huấn luyện viên');
    });
  }
  function toggleCoach() {
    if (HLV.status() === 'novoice' || HLV.status() === 'none') { toast(`Máy này chưa có giọng ${voiceWord()}. Vào tab Thêm để xem cách tải.`, 3600); return; }
    S.coach.on = !S.coach.on; save();
    if (S.coach.on) { unlockAudio(); HLV.sayOn(); } else { HLV.hush(); if (VOX) VOX.stopFollow(); }
    syncCoachButtons();
  }
  const listenLabel = on => `${UI.icon(on ? 'stop' : 'sound')} ${on ? (VOX ? 'Dừng giọng' : 'Dừng đọc') : (VOX ? 'Nghe hô theo video' : 'Nghe hướng dẫn')}`;
  const listenBtn = (name, pose) => (S.coach.on && HLV.status() !== 'none' ? `<button type="button" class="btn listen-btn" data-action="coach-read" data-key="${esc(name)}" data-pose="${pose ? 1 : ''}" aria-pressed="false">${listenLabel(false)}</button>` : '');
  function syncListen() {
    document.querySelectorAll('.listen-btn').forEach(b => { const on = VOX ? !!VOX.following() : HLV.reading() === b.dataset.key; if ((b.getAttribute('aria-pressed') === 'true') !== on) { b.setAttribute('aria-pressed', on); b.innerHTML = listenLabel(on); } });
  }
  const PACE_LBL = { slow: 'Chậm', mid: 'Vừa', fast: 'Nhanh' };
  function cyclePace() {
    S.coach.pace = COACH_OPTS.pace[(COACH_OPTS.pace.indexOf(S.coach.pace) + 1) % 3]; save();
    document.querySelectorAll('[data-pace-lbl]').forEach(x => { x.textContent = PACE_LBL[S.coach.pace]; });
  }
  const voiceWord = () => (S.coach.lang === 'en' ? 'Anh' : 'Việt');
  const openVoiceHelp = () => openSheet(`<h3>Tải giọng ${voiceWord()}</h3>${voiceHelp()}<div class="actions"><button type="button" class="btn primary" data-action="close-sheet">Đã hiểu</button></div>`);
  const COACH_NOTE = { low: 'Chỉ đếm và báo giờ.', mid: 'Đếm, hô nhịp và nhắc vài ý chính.', high: 'Nói thêm cách làm, nhịp thở và động viên.' };
  const isIPhone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/mac/i.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  const voiceHelp = () => (isIPhone()
    ? `<ol class="steps"><li>Mở <b>Cài đặt</b> của iPhone, chọn <b>Trợ năng</b>.</li><li>Chọn <b>Nội dung được đọc</b> (có máy ghi là <b>Đọc và nói</b>), rồi <b>Giọng nói</b>.</li><li>${S.coach.lang === 'en' ? 'Chọn <b>Tiếng Anh</b>, bấm vào một giọng, ví dụ <b>Samantha</b>, để tải.' : 'Chọn <b>Tiếng Việt</b>, bấm vào giọng <b>Linh</b> để tải.'}</li><li>Đóng hẳn app rồi mở lại.</li></ol><p class="muted small">Không nghe thấy gì thì tăng âm lượng và gạt nút im lặng ở cạnh máy sang chế độ chuông.</p>`
    : `<ol class="steps"><li>Mở <b>Cài đặt</b> của điện thoại, gõ tìm <b>chuyển văn bản thành giọng nói</b>.</li><li>Chọn bộ đọc của <b>Google</b>, bấm bánh răng bên cạnh, rồi <b>Cài đặt dữ liệu giọng nói</b>.</li><li>Chọn <b>Tiếng ${voiceWord()}</b> và tải về.</li><li>Đóng hẳn app rồi mở lại.</li></ol>${S.coach.lang === 'en' ? '' : '<p class="muted small">Nghe ra giọng nước ngoài cũng làm như trên.</p>'}`);
  function coachCard() {
    const c = S.coach, st = HLV.status(), vs = HLV.voices();
    const seg = (key, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button type="button" data-action="coach-set" data-key="${key}" data-val="${v}" aria-pressed="${String(c[key]) === v}">${l}</button>`).join('')}</div>`;
    if (st === 'none') return '<div class="muted small">Trình duyệt này không đọc thành tiếng được. App vẫn báo giờ bằng tiếng bíp.</div>';
    let h = seg('on', [['true', 'Bật'], ['false', 'Tắt']]);
    if (!c.on) return `${h}<div class="muted small coach-note">Đồng hồ báo bằng tiếng bíp.</div>`;
    h += `<div class="wiz-field"><span>Nói bằng</span>${seg('lang', [['vi', 'Tiếng Việt'], ['en', 'English']])}${c.lang === 'en' ? '<div class="muted small coach-note">Chỉ đổi lời đọc, chữ trên màn hình vẫn là tiếng Việt.</div>' : ''}</div>`;
    if (st === 'novoice') return `${h}<div class="warn-box">Máy này chưa có giọng ${voiceWord()} nên app chỉ báo bằng tiếng bíp. Cách tải giọng, miễn phí:</div>${voiceHelp()}<button type="button" class="btn block" data-action="coach-recheck">Kiểm tra lại</button>`;
    const lv = `<div class="wiz-field"><span>Nói nhiều hay ít</span>${seg('level', [['low', 'Ít'], ['mid', 'Vừa'], ['high', 'Nhiều']])}<div class="muted small coach-note">${COACH_NOTE[c.level]}</div></div>`;
    if (HLV.recorded) return `${h}${lv}<button type="button" class="btn primary block coach-test" data-action="coach-test">${UI.icon('sound')} Nghe thử</button>
      <div class="muted small coach-note">Giọng thu sẵn, hô theo đúng nhịp video: hồ sơ nam nghe giọng nam, hồ sơ nữ nghe giọng nữ. Đang mở nhạc trên iPhone thì nhạc có thể tạm dừng khi huấn luyện viên nói.</div>`;
    h += `<div class="wiz-field"><span>Nói nhiều hay ít</span>${seg('level', [['low', 'Ít'], ['mid', 'Vừa'], ['high', 'Nhiều']])}<div class="muted small coach-note">${COACH_NOTE[c.level]}</div></div>
      <div class="wiz-field"><span>Tốc độ nói</span>${seg('rate', [['slow', 'Chậm'], ['normal', 'Vừa'], ['fast', 'Nhanh']])}</div>
      ${vs.length > 1 ? `<label class="wiz-field"><span>Giọng</span><select class="coach-voice" data-action="coach-voice">${vs.map(v => `<option value="${esc(v.id)}" ${v.on ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>` : ''}
      ${st === 'fail' ? '<div class="warn-box">Giọng trên máy không đọc được. Bấm Nghe thử để thử lại, chưa được thì xem mục bên dưới.</div>' : ''}
      <button type="button" class="btn primary block coach-test" data-action="coach-test">${UI.icon('sound')} Nghe thử</button>
      <button type="button" class="acc-link" data-action="coach-help">${c.lang === 'en' ? 'Không nghe thấy gì?' : 'Không nghe thấy hoặc nghe giọng nước ngoài?'}</button>`;
    return h;
  }

  document.addEventListener('visibilitychange', () => {
    HLV.setHidden(document.visibilityState !== 'visible');
    if (BGM) BGM.setHidden(document.visibilityState !== 'visible');
    if (VOX && document.visibilityState !== 'visible') VOX.stopFollow();
    if (document.visibilityState === 'visible') {
      if (wantWake) keepAwake(true);
      tickTimer();
      tickInterval();
      if (ACC && ACC.user && Date.now() - (ACC.state.syncedAt || 0) > 60000) ACC.sync();
    } else if (ACC && ACC.user && ACC.dirty()) ACC.sync();
  });

  // ===================== Đồng hồ nghỉ & Dẫn nhịp Tempo 3-2-1 =====================
  const timer = { mode: 'rest', end: 0, total: 0, label: '', running: false, iv: null, beeped: false, tempoSec: 0, tempoPhase: '' };
  // Mỗi lúc chỉ một đồng hồ dưới đáy màn: mở cái mới thì cái cũ dừng và im
  function dropTimer() {
    clearInterval(timer.iv);
    HLV.restStop(); HLV.tempoStop();
    if (timer.guide) { const g = timer.guide; timer.guide = null; g.stop(); }
  }
  // Nút giữa của thanh đồng hồ: +15 giây lúc nghỉ, đổi nhịp lúc đếm giúp
  function timerButtons(mode) {
    $('#timer-add').hidden = mode !== 'rest';
    $('#timer-pace').hidden = mode !== 'set';
    $('#timer-stop').textContent = mode === 'rest' ? 'Bỏ qua' : 'Dừng';
    document.querySelectorAll('[data-pace-lbl]').forEach(x => { x.textContent = PACE_LBL[S.coach.pace]; });
    syncCoachButtons();
  }
  // say: lời cho huấn luyện viên, xem restStart() trong coach.js
  function startRest(seconds, label, say = {}) {
    if (!seconds) return;
    dropTimer();
    timer.mode = 'rest';
    timer.end = Date.now() + seconds * 1000;
    timer.total = seconds;
    timer.label = label;
    timer.running = true;
    timer.beeped = false;
    $('#timer').hidden = false;
    timerButtons('rest');
    $('#timer').classList.remove('over');
    timerBuddy('rest');
    HLV.restStart({ secs: seconds, ...say });
    startMusic('train');
    timer.iv = setInterval(tickTimer, 250);
    tickTimer();
  }
  function timerBuddy(anim) {
    const cv = $('#timer-buddy');
    cv.dataset.stage = buddyStats().stage;
    BUDDY.free(cv);
    BUDDY.set(cv, anim);
  }
  function startTempo(block) {
    if (timer.running && timer.mode === 'tempo') { stopRest(); return; }
    dropTimer();
    timer.mode = 'tempo';
    timer.running = true;
    timer.tempoSec = HLV.active() ? -3 : 0;            // có giọng thì đếm ba hai một trước khi vào nhịp
    timer.tempoPhase = '';
    const cur = sessionFor(curDate), t = setTarget(block);
    timer.anim = t ? BUDDY.animFor(t.name, CATALOG) : (cur && cur.day && !cur.rest ? currentAnim(curDate, cur.day, modeFor(curDate), getLog(curDate, false), true) : 'squat');
    timer.words = HLV.tempoStart({ name: t ? t.name : '', reps: t ? t.reps : 0 });
    $('#timer').hidden = false;
    timerBuddy(timer.anim);
    timerButtons('tempo');
    startMusic('train');
    $('#timer').classList.remove('over');
    tickTempo();
    timer.iv = setInterval(tickTempo, 1000);
  }
  function tickTempo() {
    if (!timer.running || timer.mode !== 'tempo') return;
    const sec = timer.tempoSec, w = timer.words;
    HLV.tempoTick(sec);
    if (sec < 0) {
      $('#timer-time').textContent = `${-sec}s`;
      $('#timer-lbl').textContent = 'Nhịp 3-2-1 · Chuẩn bị';
      $('#timer-bar').style.width = '0%';
      beep(440, 0.05);
      timer.tempoSec++;
      return;
    }
    const s = (sec + w.off) % 6;
    let phase, left, freq;
    if (s < 3) { phase = /chậm/i.test(w.low) ? w.low : `${w.low} chậm`; left = 3 - s; freq = 523; }
    else if (s < 5) { phase = 'Giữ yên'; left = 5 - s; freq = 659; }
    else { phase = w.high; left = 1; freq = 988; }
    if (phase !== timer.tempoPhase) { timer.tempoPhase = phase; beep(freq, 0.14); }
    else { beep(440, 0.05); }
    BUDDY.pose($('#timer-buddy'), timer.anim, s < 3 ? 1 - (s + 1) / 3 : (s < 5 ? 0 : 1));
    $('#timer-time').textContent = `${left}s`;
    $('#timer-lbl').textContent = `Nhịp 3-2-1 · ${phase}`;
    $('#timer-bar').style.width = `${((s + 1) / 6) * 100}%`;
    timer.tempoSec++;
  }
  function stopRest() {
    timer.running = false;
    dropTimer();
    $('#timer').hidden = true;
    syncMusic();
  }

  // Mục tiêu của hiệp đang tập trong một thẻ bài: số lần đã gõ, không thì số trên của khoảng lần
  function setTarget(i) {
    const s = sessionFor(curDate), b = s && s.day && s.day.blocks[i];
    if (!b || b.type !== 'exercise') return null;
    const log = getLog(curDate, false), v = exView(i, b, modeFor(curDate), log).v, entry = log && log.ex[i], name = (entry && entry.name) || v.name;
    const sets = (entry && entry.sets) || [];
    let k = 0; while (k < v.sets - 1 && sets[k] && sets[k].ok) k++;
    const typed = sets[k] && !sets[k].ok ? parseNum(sets[k].r) : null, c = CATALOG[name] || {};
    return { name, set: k + 1, sets: v.sets, perSide: name === v.name ? v.per_side : !!c.per_side, reps: typed > 0 ? Math.min(60, Math.round(typed)) : (v.reps_mode === 'reps' ? Number(v.reps_max) || 0 : 0), weighted: needsWeight(c) };
  }
  // Huấn luyện viên đếm trọn một hiệp. Chỉ dẫn nhịp, không tự đánh dấu xong hiệp.
  function startGuide(i) {
    const t = setTarget(i);
    if (!t) return;
    dropTimer();
    timer.mode = 'set'; timer.running = true;
    timer.anim = BUDDY.animFor(t.name, CATALOG); timer.pos = null;
    $('#timer').hidden = false;
    $('#timer').classList.remove('over');
    timerBuddy(timer.anim);
    timerButtons('set');
    startMusic('train');
    keepAwake(true);
    if (VOX) VOX.stopFollow();
    const slug = (getInfo(t.name) || {}).slug, clip = VOX && slug ? videoOf(slug) : null;      // video trên thẻ bài chạy đúng nhịp đếm
    if (VOX && slug) VOX.preload([`m-${slug}`]);
    timer.guide = HLV.guide({
      ...t,
      onHalf: (which, ms) => { if (clip && clip.isConnected) VOX.drive(clip, which, ms); },
      onState: st => {
        const side = st.side ? ` · Bên ${st.side}/2` : '';
        $('#timer-time').textContent = st.phase === 'rep' || st.phase === 'done' ? (st.total ? `${st.n}/${st.total}` : String(st.n)) : String(st.left);
        $('#timer-lbl').textContent = st.phase === 'prep' ? `Chuẩn bị · ${t.name}` : (st.phase === 'swap' ? 'Đổi bên' : (st.phase === 'done' ? 'Xong hiệp, ghi lại nhé!' : `${st.word || 'Theo nhịp đếm'}${side}`));
        $('#timer-bar').style.width = `${Math.min(100, 100 * st.frac)}%`;
        $('#timer').classList.toggle('over', st.phase === 'done');
        if (st.to !== undefined && timer.pos !== st.to) { timer.pos = st.to; BUDDY.pose($('#timer-buddy'), timer.anim, st.to); }
      },
      onBeep: k => { if (k === 'tick') beep(523, 0.08); else if (k === 'down') beep(523, 0.12); else if (k === 'up') beep(784, 0.1); else if (k === 'swap') beep(660, 0.3, 2); else beep(988, 0.2, 3); },
      onEnd: why => {
        timer.guide = null;
        if (clip) VOX.relax(clip);
        if (why === 'done' || why === 'hidden') { timer.running = false; $('#timer').hidden = true; syncMusic(); if (why === 'done') { buzz([200, 100, 200]); const r = $(`#trn-body .set.now[data-block="${i}"] input[data-field="r"]`); if (r && !r.value && t.reps) { r.value = t.reps; r.dispatchEvent(new Event('input', { bubbles: true })); } } else toast('Đã dừng đếm vì bạn rời khỏi app'); }
      },
    });
  }
  function tickTimer() {
    if (!timer.running || timer.mode !== 'rest') return;
    const left = (timer.end - Date.now()) / 1000;
    const el = $('#timer');
    HLV.restTick(left);
    if (left <= 0) {
      $('#timer-time').textContent = '0:00';
      $('#timer-lbl').textContent = 'Hết giờ nghỉ! Vào hiệp tiếp.';
      $('#timer-bar').style.width = '100%';
      el.classList.add('over');
      if (!timer.beeped) { timer.beeped = true; timerBuddy('cheer'); beep(988, 0.2, 3); buzz([300, 120, 300]); }
      if (left < -8) stopRest();
      return;
    }
    $('#timer-time').textContent = mmss(left);
    $('#timer-lbl').textContent = timer.label;
    $('#timer-bar').style.width = `${100 * (1 - left / timer.total)}%`;
  }

  // ===================== Đồng hồ chuỗi tập (Cardio / Bụng / Giãn cơ) =====================
  // opts: { yoga, onStep(ph, skipped), onDone(), onStop() }
  const iv = { on: false, paused: false, plan: [], idx: 0, phaseEnd: 0, pausedLeft: 0, timer: null, doneMsg: 'Xong! 💪', opts: {}, skip: false };
  function startGuidedSequence(steps, doneMsg = 'Xong! 💪', opts = {}) {
    if (!steps || !steps.length) return;
    stopRest();
    iv.plan = steps.map(s => Object.assign({}, s));
    iv.doneMsg = doneMsg;
    iv.opts = opts; iv.skip = false; iv.posed = '';
    $('#interval').classList.toggle('yoga', !!opts.yoga);
    if (!TRN.on && !iv.on && !(history.state && history.state.iv)) pushScreen({ iv: 1 });
    iv.on = true; iv.paused = false; iv.idx = 0;
    iv.phaseEnd = Date.now() + iv.plan[0].secs * 1000;
    $('#interval').hidden = false;
    $('#iv-pause').textContent = 'Tạm dừng';
    keepAwake(true);
    clearInterval(iv.timer);
    if (VOX) { VOX.stopFollow(); VOX.preload([...new Set(iv.plan.slice(0, 40).map(s => { const x = s.pose ? POSES[s.pose] : getInfo(String(s.name || '').replace(/\s*(·\s*Bên (trái|phải)|\(bên (trái|phải)\))$/, '')); return x && x.slug && `${s.pose ? 'y' : 'm'}-${x.slug}`; }))]); }
    HLV.seqStart({ yoga: !!opts.yoga, calm: !!opts.calm });
    HLV.seqStep(iv.plan[0], iv.plan[1]);
    syncCoachButtons();
    startMusic(opts.yoga || opts.calm ? 'calm' : 'train');
    syncMusic();
    iv.timer = setInterval(tickInterval, 100);
    tickInterval();
  }
  function intervalNames(block) {
    const listMatch = (block.cue || '').match(/bài:\s*([^.]+)\./);
    return listMatch ? listMatch[1].split('→').map(s => s.trim()) : [];
  }
  function startInterval(block, opts) {
    const m = block.text.match(/(\d+)\s*\/\s*(\d+)\s*×\s*(\d+)\s*bài\s*×\s*(\d+)\s*vòng/);
    if (!m) return;
    const [work, rest, nEx, rounds] = m.slice(1).map(Number);
    let names = intervalNames(block);
    if (names.length !== nEx) names = Array.from({ length: nEx }, (_, i) => `Bài ${i + 1}`);
    const steps = [{ kind: 'prep', secs: 10, name: names[0], meta: `Vòng 1/${rounds} · Bài 1/${nEx}` }];
    for (let r = 1; r <= rounds; r++) {
      for (let e = 1; e <= nEx; e++) {
        steps.push({ kind: 'work', secs: work, name: names[e - 1], meta: `Vòng ${r}/${rounds} · Bài ${e}/${nEx}` });
        if (!(r === rounds && e === nEx)) {
          const nr = e === nEx ? r + 1 : r, ne = e % nEx + 1;
          steps.push({ kind: 'rest', secs: rest, name: names[e % nEx], meta: `Vòng ${nr}/${rounds} · Bài ${ne}/${nEx}` });
        }
      }
    }
    startGuidedSequence(steps, 'Xong circuit! 💪', opts);
  }
  function startAbsHoldTimer(label, secs, perSide) {
    const steps = [{ kind: 'prep', secs: 5, name: perSide ? `${label} (bên trái)` : label, meta: perSide ? 'Lượt 1/2' : `${secs} giây` }];
    if (perSide) {
      steps.push({ kind: 'work', secs, name: `${label} · Bên trái`, meta: 'Lượt 1/2 · Giữ thẳng hông' });
      steps.push({ kind: 'rest', secs: 5, name: `${label} (bên phải)`, meta: 'Đổi bên' });
      steps.push({ kind: 'work', secs, name: `${label} · Bên phải`, meta: 'Lượt 2/2 · Giữ thẳng hông' });
    } else {
      steps.push({ kind: 'work', secs, name: label, meta: 'Thở đều, siết chặt cơ lõi' });
    }
    startGuidedSequence(steps, `Xong ${label}! 💪`);
  }
  // Độ dài theo số phút ghi trên thẻ: 5 phút như cũ, 6-8 phút giữ lâu hơn, từ 9 phút làm 2 lượt
  function startCooldownTimer(minutes = 5, opts = {}) {
    const n = STRETCH_STEPS.length, rounds = minutes >= 9 ? 2 : 1, total = n * rounds;
    const hold = minutes > 5 ? Math.max(30, Math.round((minutes * 60 - 5 * total) / total)) : 35;
    const lbl = k => `${rounds > 1 ? `Lượt ${Math.floor(k / n) + 1}/${rounds} · ` : ''}Tư thế ${k % n + 1}/${n}`;
    const steps = [{ kind: 'prep', secs: 5, name: STRETCH_STEPS[0], meta: lbl(0) }];
    for (let k = 0; k < total; k++) {
      steps.push({ kind: 'work', secs: hold, name: STRETCH_STEPS[k % n], meta: `${lbl(k)} · Thở sâu` });
      if (k < total - 1) steps.push({ kind: 'rest', secs: 5, name: STRETCH_STEPS[(k + 1) % n], meta: `Đổi tư thế · ${lbl(k + 1)}` });
    }
    startGuidedSequence(steps, 'Xong giãn cơ! 🧘', { calm: true, ...opts });
  }
  function skipIntervalStep() {
    if (!iv.on) return;
    iv.paused = false; iv.skip = true;
    if (BGM) BGM.hold(false);
    $('#iv-pause').textContent = 'Tạm dừng';
    iv.phaseEnd = Date.now();
    tickInterval();
  }
  function stopInterval() {
    iv.on = false;
    if (!TRN.on && history.state && history.state.iv) popScreen();
    clearInterval(iv.timer);
    HLV.seqStop();
    $('#interval').hidden = true;
    const demo = $('#iv-demo'); demo.innerHTML = ''; demo.hidden = true; delete demo.dataset.name;
    $('#iv-cue').hidden = true;
    if (iv.opts.yoga) keepAwake(false);
    if (BGM) { BGM.hold(false); if (BGM.kind() === 'calm') BGM.stop(5); }
    syncMusic();
  }
  // Hình 3D của bài đang tập (lúc nghỉ thì chiếu trước bài kế tiếp). Bài không có hình thì linh thú đứng to hơn.
  function showDemo(ph) {
    const box = $('#iv-demo');
    const name = String(ph.name || '').replace(/\s*(·\s*Bên (trái|phải)|\(bên (trái|phải)\))$/, '');
    if (box.dataset.name === name) return;
    box.dataset.name = name;
    const m = ph.pose ? poseMedia(ph.pose) : getMedia(name);
    // Chữ nhắc cách làm: yoga lúc nào cũng có, bài khác thì chỉ khi chưa có hình
    const cue = ph.pose ? [ph.cue || (POSES[ph.pose] || {}).cue, ph.prop && ph.prop.text, (POSES[ph.pose] || {}).caution].filter(Boolean).join(' ') : (m ? '' : ((getInfo(name) || {}).cue || ''));
    $('#iv-cue').textContent = cue; $('#iv-cue').hidden = !cue; $('#iv-cue').classList.toggle('alone', !m); $('#iv-cue').classList.toggle('full', !!(POSES[ph.pose] || {}).caution);
    const still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    box.hidden = !m;
    box.innerHTML = !m ? '' : (m.video && !still
      ? `<video src="${esc(m.video)}" poster="${esc(m.img)}" autoplay loop muted playsinline aria-label="${esc(name)}"></video>`
      : `<img src="${esc(m.img)}" alt="${esc(name)}">`);
    const v = box.querySelector('video');
    if (v) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); }
  }
  function tickInterval() {
    if (!iv.on || iv.paused) return;
    let left = (iv.phaseEnd - Date.now()) / 1000;
    const yo = !!iv.opts.yoga, from = iv.idx;
    while (left <= 0) {
      if (iv.opts.onStep) iv.opts.onStep(iv.plan[iv.idx], iv.skip);
      iv.skip = false;
      iv.idx++;
      if (iv.idx >= iv.plan.length) {
        HLV.seqDone();
        if (yo) beep(396, 1.6, 2, 0.2); else beep(1046, 0.4, 3);
        buzz([400, 150, 400, 150, 400]);
        stopInterval();
        toast(iv.doneMsg);
        if (iv.opts.onDone) iv.opts.onDone();
        return;
      }
      const ph = iv.plan[iv.idx];
      iv.phaseEnd += ph.secs * 1000;
      left = (iv.phaseEnd - Date.now()) / 1000;
      if (left > 0) HLV.seqStep(ph, iv.plan[iv.idx + 1]);
      // Yoga dùng tiếng chuông trầm, đổi bên thì reo hai tiếng để không cần nhìn màn hình
      if (yo) { if (ph.swap) { beep(660, 0.5, 2, 0.2); buzz([150, 100, 150]); } else { beep(ph.kind === 'work' ? 528 : 440, 0.9, 1, 0.18); buzz(120); } }
      else if (ph.kind === 'work') { beep(988, 0.25, 2); buzz(300); } else { beep(660, 0.3); buzz(150); }
    }
    const ph = iv.plan[iv.idx];
    const box = $('#interval');
    box.classList.toggle('rest', ph.kind !== 'work');
    showDemo(ph);
    if (iv.idx === from) HLV.seqTick(left);
    if (yo) { tickYoga(ph, left); return; }
    const ivCv = $('#iv-buddy');
    ivCv.dataset.stage = buddyStats().stage;
    $('#iv-breath').textContent = '';
    const ivAnim = ph.kind === 'work' ? (ph.anim || BUDDY.animFor(ph.name, CATALOG)) : (ph.kind === 'prep' ? 'wave' : 'rest');
    if (ivCv.dataset.buddy !== ivAnim) BUDDY.set(ivCv, ivAnim);
    if (ph.kind !== 'work' && window.BuddyClips) BuddyClips.ready(BUDDY.animFor(ph.name, CATALOG));      // tải sẵn tranh của bài kế tiếp
    $('#iv-phase').textContent = ph.kind === 'work' ? 'TẬP' : (ph.kind === 'prep' ? 'CHUẨN BỊ' : (/^Đổi bên/.test(ph.meta || '') ? 'ĐỔI BÊN' : (ph.secs <= 8 ? 'CHUẨN BỊ' : 'NGHỈ')));
    $('#iv-ex').textContent = ph.kind === 'work' ? ph.name : `Tiếp: ${ph.name}`;
    $('#iv-time').textContent = Math.ceil(left);
    $('#iv-meta').textContent = ph.meta || '';
    $('#iv-next').textContent = '';
    drawRing(left / ph.secs);
    if (Math.ceil(left) <= 3 && ph._last !== Math.ceil(left)) { ph._last = Math.ceil(left); beep(523, 0.08); }
  }
  function drawRing(frac) {
    const ring = $('#iv-ring-fg');
    if (ring) ring.style.strokeDashoffset = (615.8 * (1 - Math.max(0, Math.min(1, frac)))).toFixed(1);
  }

  // ===================== Yoga: dẫn cả buổi theo nhịp thở =====================
  // Dáng của Tin cho từng tư thế. hold: đứng yên ở vị trí này của động tác (0 thấp nhất, 1 cao nhất), nhích nhẹ theo hơi thở.
  const YOGA_ANIMS = [
    [/^em bé$/i, 'stchild'], [/rắn hổ mang|chó ngửa/i, 'stcobra'], [/bồ câu/i, 'stpigeon'], [/plank nghiêng/i, 'sideplank'], [/plank|bốn điểm/i, 'plank'],
    [/ngồi gập|nằm kéo chân/i, 'stham'], [/chó úp|mèo bò/i, 'pike', 1], [/lunge|chiến binh 1/i, 'lunge', .1], [/^ghế|nữ thần/i, 'squat', .12], [/gập người|nâng nửa lưng/i, 'hinge', .1],
    [/châu chấu|cánh cung/i, 'superman', 1], [/cây cầu/i, 'bridge', 1], [/con thuyền/i, 'hollow'], [/thư giãn/i, 'sleep'], [/mặt bò/i, 'stshoulder'],
  ];
  const yogaAnim = pose => { const h = YOGA_ANIMS.find(([re]) => re.test(pose || '')) || []; return { anim: h[1] || 'idle', hold: h[2] === undefined ? null : h[2] }; };
  const durText = secs => (secs < 60 ? `${secs} giây` : `${Math.floor(secs / 60)} phút${secs % 60 ? ` ${secs % 60} giây` : ''}`);
  // Đang hít hay đang thở ra: k chạy 0 -> 1 khi hít vào, 1 -> 0 khi thở ra
  function breathAt(ph, left) {
    const b = ph.breath || { in: 4, out: 4 }, a = Number(b.in) || 4, o = Number(b.out) || 4;
    const u = Math.max(0, ph.secs - left) % (a + o), inhale = u < a;
    const k = inhale ? u / a : 1 - (u - a) / o;
    return { inhale, k: k * k * (3 - 2 * k) };
  }
  function tickYoga(ph, left) {
    const work = ph.kind === 'work', br = work ? breathAt(ph, left) : null;
    const cv = $('#iv-buddy'), y = yogaAnim(ph.pose);
    cv.dataset.stage = buddyStats().stage;
    const state = work ? `${y.anim}|${y.hold === null ? '' : br.inhale}` : 'rest';
    if (state !== iv.posed) {
      iv.posed = state;
      if (work && y.hold !== null) BUDDY.pose(cv, y.anim, br.inhale ? y.hold : Math.abs(y.hold - .12));
      else { BUDDY.free(cv); BUDDY.set(cv, work ? y.anim : (ph.kind === 'prep' ? 'wave' : 'idle')); }
    }
    if (!work && window.BuddyClips) BuddyClips.ready(y.anim);
    $('#iv-phase').textContent = ph.kind === 'prep' ? 'Chuẩn bị' : (ph.swap ? 'Đổi bên' : (work ? `Tư thế ${ph.no}/${ph.of}` : 'Chuyển tư thế'));
    $('#iv-ex').textContent = work || ph.swap ? ph.name : `Tiếp: ${ph.name}`;
    $('#iv-time').textContent = left > 60 ? mmss(left) : Math.ceil(left);
    $('#iv-breath').textContent = br ? (br.inhale ? 'Hít vào' : 'Thở ra') : '';
    $('#iv-lung').style.transform = `scale(${br ? (.5 + .5 * br.k).toFixed(3) : .5})`;
    $('#iv-meta').textContent = ph.meta || '';
    $('#iv-next').textContent = work && ph.next ? `Tiếp: ${ph.next}` : '';
    drawRing(left / ph.secs);
  }
  // Ghép các khối thành một chuỗi. Vài giây đầu của mỗi tư thế dài dành để vào tư thế, nên tổng thời gian không đổi.
  function yogaPlan(parts) {
    const flat = parts.flatMap(({ b, i }) => (b.steps || []).map(s => Object.assign({}, s, { blk: i })));
    const works = flat.filter(s => s.kind !== 'rest');
    if (!works.length) return [];
    const plan = [Object.assign({}, works[0], { kind: 'prep', secs: 8, meta: 'Trải thảm, đứng hoặc ngồi thoải mái' })];
    let prev = null, no = 0;
    const move = (to, secs) => {
      const swap = !!(prev && to.pose === prev.pose && to.side && prev.side && to.side !== prev.side);
      return Object.assign({}, to, { kind: 'rest', secs, swap, meta: (to.kind === 'rest' && to.meta) || (swap ? 'Cùng tư thế, làm bên còn lại' : 'Vào tư thế từ từ') });
    };
    flat.forEach(s => {
      const last = plan[plan.length - 1];
      // Bước chuyển đứng ngay sau phần chuẩn bị thì bỏ, khỏi chờ hai lần
      if (s.kind === 'rest') { const to = works[no]; if (to && s.secs > 0 && last.kind !== 'prep') plan.push(move(Object.assign({}, to, { kind: 'rest', meta: s.meta }), s.secs)); return; }
      const w = Object.assign({}, s, { no: no + 1, of: works.length, next: (works[no + 1] || {}).name || '' });
      if (last.kind === 'work' && s.secs >= 25) { plan.push(move(s, 5)); w.secs -= 5; }
      plan.push(w); prev = s; no++;
    });
    return plan;
  }
  // only: chỉ tập khối này; quick: buổi lẻ ngoài lịch (không ghi vào nhật ký của lịch)
  function startYoga({ date, day, only = null, quick = null }) {
    const log = quick ? null : getLog(date, false);
    const all = day.blocks.map((b, i) => ({ b, i })).filter(x => x.b.type === 'yoga_flow');
    let parts = only !== null ? all.filter(x => x.i === only) : all.filter(x => !(log && log.chk[x.i]));
    if (!parts.length) parts = all;
    const plan = yogaPlan(parts);
    if (!plan.length) { toast('Buổi này chưa có tư thế nào'); return; }
    unlockAudio(); stopRest();
    const run = { did: 0, secs: 0, total: 0, blk: {} };
    plan.forEach(p => { if (p.kind === 'work') { run.total++; const k = run.blk[p.blk] || (run.blk[p.blk] = { n: 0, seen: 0, did: 0 }); k.n++; } });
    const end = finished => {
      if (quick) { endQuickYoga(quick, run); return; }
      const p = sessionProgress(date, day, modeFor(date), getLog(date, false));
      if (finished && p.done === p.total && !(S.logs[date] || {}).done) {
        getLog(date, true).done = true; save(); rerender();
        openSummarySheet(date); BUDDY.confetti();
      } else rerender();
    };
    startGuidedSequence(plan, quick || only === null ? 'Xong buổi yoga!' : 'Xong phần này!', {
      yoga: true,
      onStep(ph, skipped) {
        if (ph.kind !== 'work') return;
        const k = run.blk[ph.blk];
        k.seen++;
        if (!skipped) { k.did++; run.did++; run.secs += ph.secs; }
        // Tập được ít nhất nửa khối thì mới tính là xong khối đó
        if (!quick && k.seen === k.n && k.did * 2 >= k.n) { getLog(date, true).chk[ph.blk] = true; save(); }
      },
      onDone: () => end(true),
      onStop: () => end(false),
    });
  }

  // ---------- Tập yoga ngay: một buổi lẻ, không đụng lịch đang dùng ----------
  const YOGA_MINUTES = [15, 20, 30, 45, 60];
  const YOGA_GOAL_SUB = { flexibility: 'Mở hông, lưng và đùi sau', strength: 'Đứng vững, tay bụng khỏe', relax: 'Nhẹ và chậm, hợp buổi tối', back_care: 'Cho người ngồi nhiều' };
  const PREGNANT_NOTE = 'Đang mang thai thì nên hỏi bác sĩ và tập với giáo viên yoga bầu. App không xếp buổi tập cho giai đoạn này để bạn được an toàn.';
  const minutesSeg = (list, cur, action) => `<div class="seg">${list.map(m => `<button type="button" data-action="${action}" data-val="${m}" aria-pressed="${cur === m}">${m}<span class="seg-unit"> phút</span></button>`).join('')}</div>`;
  const yogaGoalCards = (cur, action) => `<div class="goal-grid">${Object.entries(YDATA.goalLabels).map(([id, lbl]) => `<button type="button" class="goal-card" data-action="${action}" data-val="${id}" aria-pressed="${cur === id}"><b>${esc(lbl)}</b><span>${esc(YOGA_GOAL_SUB[id] || '')}</span></button>`).join('')}</div>`;
  const quick = { minutes: 20, goal: '', level: '', pregnant: false, seed: 1, day: null };
  function buildQuickDay() {
    const prof = S.profile || {}, date = todayISO();
    const raw = {
      kind: 'yoga', name: 'Tập yoga ngay', startDate: date, weeks: 4, minutes: quick.minutes, goal: quick.goal, seed: quick.seed, pregnant: false, cycleCare: false,
      gender: prof.gender === 'female' ? 'female' : 'male', level: quick.level || yogaLevelOf(prof), props: prof.yogaProps || ['mat'], limitations: [...(prof.limitations || [])],
      age: parseNum(prof.age), weightKg: parseNum(prof.weightKg), heightCm: parseNum(prof.heightCm), daysPerWeek: 2, trainingDays: [parseISO(date).getDay(), (parseISO(date).getDay() + 3) % 7],
    };
    if (YOGA && YOGA.quickSession) return completeYogaDay(YOGA.quickSession(raw, YDATA));
    return YOGA ? completeYogaDay(YOGA.buildDay(YOGA.createProgram(raw, YDATA), date, YDATA)) : null;
  }
  function openQuickYoga(fresh) {
    if (fresh) {
      quick.goal = YDATA.goalLabels[quick.goal] ? quick.goal : Object.keys(YDATA.goalLabels)[0];
      quick.level = yogaLevelOf(S.profile); quick.pregnant = false; quick.seed = Date.now() % 1000000;
    }
    quick.day = buildQuickDay();
    const flows = quick.day ? quick.day.blocks.filter(b => b.type === 'yoga_flow') : [];
    const rows = poseRows(flows.flatMap(b => b.steps || []));
    const top = $('#sheet').scrollTop;
    openSheet(`<h3>Tập yoga ngay</h3>
      <div class="muted small">Một buổi lẻ, lịch đang dùng giữ nguyên.</div>
      <div class="wiz-field"><span>Bạn có bao lâu?</span>${minutesSeg(YOGA_MINUTES, quick.minutes, 'quick-min')}</div>
      <div class="wiz-field"><span>Muốn tập kiểu gì?</span>${yogaGoalCards(quick.goal, 'quick-goal')}</div>
      <div class="wiz-field"><span>Mức độ</span><div class="chip-wrap">${YOGA_LEVELS.map(([id, lbl]) => `<button type="button" class="chip" data-action="quick-level" data-val="${id}" aria-pressed="${quick.level === id}">${lbl}</button>`).join('')}</div>${yogaLevelNote(quick.level) ? `<div class="muted small">${yogaLevelNote(quick.level)}</div>` : ''}</div>
      ${S.profile && S.profile.gender === 'female' ? `<div class="chip-wrap"><button type="button" class="chip" data-action="quick-preg" aria-pressed="${quick.pregnant}">Mình đang mang thai</button></div>` : ''}
      ${quick.pregnant ? `<div class="warn-box">${PREGNANT_NOTE}</div>` : `
      <div class="quick-strip" aria-label="Các tư thế trong buổi">${rows.map(r => `<button type="button" data-action="open-pose" data-pose="${esc(r.pose)}"><i class="pic">${poseThumb(r.pose)}</i><span>${esc(r.pose)}</span></button>`).join('')}</div>
      <div class="muted small">${rows.length} tư thế, khoảng ${quick.day ? quick.day.estimatedMinutes : 0} phút.</div>`}
      <div class="actions">
        ${quick.pregnant ? '' : `<button type="button" class="btn primary" data-action="quick-start" ${rows.length ? '' : 'disabled'}>Bắt đầu</button>
        <button type="button" class="btn" data-action="quick-reroll">Đổi bộ tư thế</button>`}
        <button type="button" class="btn ghost" data-action="close-sheet">Để sau</button>
      </div>`);
    $('#sheet').scrollTop = fresh ? 0 : top;
  }
  function endQuickYoga(q, run) {
    const minutes = Math.max(1, Math.round(run.secs / 60));
    if (run.did * 2 < run.total) { toast(run.did ? 'Tập chưa được nửa buổi nên không ghi lại' : 'Đã dừng buổi yoga'); return; }
    addExtra({ kind: 'yoga', minutes, poses: run.did, goal: q.goal });
    extraSummary('Xong buổi yoga!', 'yoga', [[`${minutes} phút`, 'Thời gian tập'], [run.did, 'Lượt giữ tư thế']]);
  }

  // ---------- Tập nhanh 5, 10, 15 phút: xếp bài ở quick.js, chạy bằng đồng hồ dẫn bài ----------
  const QT = window.QUICK, QT_LEVELS = [['beginner', 'Dễ'], ['novice', 'Vừa'], ['intermediate', 'Khó']];
  const qt = { seed: 1, pregnant: false, plan: null };
  function qtOptions() {
    const prof = S.profile || {}, last = Object.keys(S.extras).sort().reverse().flatMap(d => S.extras[d] || []).find(x => x && x.kind === 'quick');
    return Object.assign({ minutes: 10, focus: 'full', equip: 'none', level: prof.level || 'beginner', quiet: false }, S.quick, { seed: qt.seed, age: parseNum(prof.age), limitations: prof.limitations || [], excluded: prof.excluded || [], recent: (last && last.moves) || [] });
  }
  function openQuickTrain(fresh) {
    if (fresh) { qt.seed = Date.now() % 1000000; qt.pregnant = false; }
    const d = qt.plan = QT.build(qtOptions(), CATALOG), sh = QT.SHAPE[d.minutes], top = $('#sheet').scrollTop;
    const chip = (act, on, txt) => `<button type="button" class="chip" data-action="${act}" aria-pressed="${on}">${txt}</button>`;
    openSheet(`<h3>Tập nhanh</h3>
      <div class="muted small">Một buổi lẻ, lịch đang dùng giữ nguyên.</div>
      <div class="wiz-field"><span>Bạn có bao lâu?</span>${minutesSeg(QT.MINUTES, d.minutes, 'qt-min')}</div>
      <div class="wiz-field"><span>Muốn tập vùng nào?</span><div class="goal-grid">${Object.entries(QT.FOCUS).map(([id, f]) => `<button type="button" class="goal-card" data-action="qt-focus" data-val="${id}" aria-pressed="${d.focus === id}"><b>${f.label}</b><span>${f.sub}</span></button>`).join('')}</div></div>
      <div class="wiz-field"><span>Mức độ</span><div class="seg">${QT_LEVELS.map(([id, t]) => `<button type="button" data-action="qt-level" data-val="${id}" aria-pressed="${d.level === id}">${t}</button>`).join('')}</div></div>
      <div class="chip-wrap qt-chips">${chip('qt-equip', d.equip === 'dumbbell', 'Có 1 quả tạ')}${chip('qt-quiet', d.quiet, 'Không nhảy')}${S.profile && S.profile.gender === 'female' ? chip('qt-preg', qt.pregnant, 'Mình đang mang thai') : ''}</div>
      ${qt.pregnant ? '<div class="warn-box">Đang mang thai thì nên hỏi bác sĩ trước khi tập. App không xếp buổi tập nhanh cho giai đoạn này để bạn được an toàn.</div>' : `
      <div class="quick-strip" aria-label="Các động tác trong buổi">${d.moves.map(k => `<button type="button" data-action="open-ex" data-name="${esc(k)}"><i class="pic">${exThumb(k)}</i><span>${esc(k)}</span></button>`).join('')}</div>
      <div class="muted small">Khởi động 1 phút, ${sh.moves} động tác${sh.rounds > 1 ? ` lặp ${sh.rounds} vòng` : ''}${sh.stretch ? `, giãn cơ ${sh.stretch} phút` : ''}. Mỗi lượt tập ${d.work} giây rồi nghỉ.${d.equip === 'dumbbell' ? ' Chọn tạ nhẹ hơn bình thường một chút.' : ''}</div>`}
      <div class="actions">
        ${qt.pregnant ? '' : `<button type="button" class="btn primary" data-action="qt-start" ${d.steps.length ? '' : 'disabled'}>Bắt đầu</button>
        <button type="button" class="btn" data-action="qt-reroll">Đổi bộ động tác</button>`}
        <button type="button" class="btn ghost" data-action="close-sheet">Để sau</button>
      </div>`);
    $('#sheet').scrollTop = fresh ? 0 : top;
  }
  function qtSet(patch) { buzz(10); Object.assign(S.quick, patch); save(); openQuickTrain(); }
  function startQuickTrain() {
    const d = qt.plan;
    if (qt.pregnant || !d || !d.steps.length) return;
    closeSheet(); unlockAudio(); stopRest();
    const all = new Set(d.steps.filter(s => s.kind === 'work').map(s => s.item)), did = new Set(), missed = new Set();
    const end = () => {
      const n = [...did].filter(i => !missed.has(i)).length;
      keepAwake(false);
      if (n * 2 < all.size) { toast(n ? 'Tập chưa được nửa buổi nên không ghi lại' : 'Đã dừng buổi tập nhanh'); rerender(); return; }
      const minutes = Math.max(1, Math.round(d.minutes * n / all.size));
      addExtra({ kind: 'quick', minutes, moves: d.moves, focus: d.focus });
      extraSummary('Xong buổi tập nhanh!', 'full', [[`${minutes} phút`, 'Thời gian tập'], [n, 'Lượt đã làm']]);
    };
    startGuidedSequence(d.steps, 'Xong buổi tập nhanh!', {
      onStep(ph, skipped) { if (ph.kind === 'work') (skipped ? missed : did).add(ph.item); },
      onDone: end, onStop: end,
    });
  }
  function addExtra(x) {
    const date = todayISO();
    (S.extras[date] || (S.extras[date] = [])).push({ ...x, at: Date.now() });
    save(); rerender();
  }
  function extraSummary(title, tone, tiles) {
    const wins = checkWins(true);
    openSheet(`<div class="sum-stage" data-tone="${tone}">${buddyCanvas('cheer,dance,laugh', 'sum-buddy')}</div>
      <h3 class="sum-title">${title}</h3>
      <div class="muted sum-sub">Đã ghi thêm vào hôm nay. Lịch đang dùng không thay đổi.</div>
      <div class="summary-grid">${tiles.map(([v, k]) => `<div class="summary-tile"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
      ${winRows(todayISO(), wins)}
      <div class="actions"><button type="button" class="btn primary" data-action="high-five">Đập tay với ${esc(buddyName())}</button></div>`);
    BUDDY.sync($('.sum-stage')); BUDDY.confetti();
  }

  const extraYoga = date => (S.extras[date] || []).filter(x => x && x.kind === 'yoga');
  const yogaMinutesOn = date => {
    const s = S.logs[date] && S.logs[date].done ? sessionFor(date) : null;
    return extraYoga(date).reduce((t, x) => t + (x.minutes || 0), 0) + (s && s.day && s.day.kind === 'yoga' && !s.rest ? s.day.estimatedMinutes : 0);
  };
  // Buổi lẻ ngoài lịch: tập nhanh hoặc yoga
  function renderExtras(date) {
    const ex = (S.extras[date] || []).filter(Boolean), isToday = date === todayISO();
    if (!isToday && !ex.length) return '';
    const sum = k => ex.filter(x => x.kind === k).reduce((t, x) => t + (x.minutes || 0), 0), q = sum('quick'), y = sum('yoga');
    const did = [q ? `${q} phút tập nhanh` : '', y ? `${y} phút yoga` : ''].filter(Boolean).join(' và ');
    return `<div class="extra-card">
      <b>${did ? `Đã tập thêm ${did}` : (noPlan() ? 'Muốn tập thử trước?' : 'Tập thêm ngoài lịch')}</b>
      ${did ? '' : `<span>${noPlan() ? 'Thử 5 phút cho biết, chưa cần có lịch.' : 'Hôm nào bận, 5 phút cũng tính. Lịch đang dùng giữ nguyên.'}</span>`}
      ${isToday ? `<div class="extra-btns"><button type="button" class="btn" data-action="qt-open">${UI.icon('bolt')} Tập nhanh</button>${YOGA ? `<button type="button" class="btn" data-action="quick-yoga">${UI.icon('lotus')} Yoga</button>` : ''}</div>` : ''}
    </div>`;
  }

  // ===================== Điều hướng =====================
  let tab = 'today';
  let curDate = todayISO();
  let libPlace = null;       // null = theo lịch đang dùng
  let libGroup = 'Tất cả';
  let libEquip = 'Tất cả';
  let libLevel = 'Tất cả';
  let libQuery = '';
  let libMore = false;       // đang mở phần lọc thêm
  let baAngle = 'front';
  let baBefore = '';
  let baAfter = '';
  let calMonth = null;       // 'YYYY-MM' khi xem lịch theo tháng (>8 tuần)
  let calViewProgId = null;  // cho phép xem trước lịch khác trên tab Lịch
  let wizStep = 0;           // 0 = không mở wizard, 1..5 = các bước, 6 = xem trước
  let wizDraft = null;       // thông số đang chỉnh trong wizard
  let wizPreview = null;     // kết quả Generator.createProgram() đang xem trước
  let wizEditName = '';
  const extraMeasureDates = new Set();

  function go(t, date) {
    trainClose();
    tab = t;
    if (t !== 'more') wizStep = 0;
    if (date) curDate = date;
    document.querySelectorAll('.tabbar button').forEach(b => {
      if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    HLV.hush('read');
    render(true);
    window.scrollTo(0, 0);
    if (HELP) HELP.maybe();
  }
  function render(animate = false) {
    revokeObjectUrls();
    if (tab === 'today') { view.innerHTML = renderToday(curDate); hydratePhotoSlots(curDate); }
    else if (tab === 'calendar') view.innerHTML = renderCalendar();
    else if (tab === 'library') view.innerHTML = renderLibrary();
    else if (tab === 'progress') { view.innerHTML = renderProgress(); bindCharts(); hydrateBeforeAfter(); }
    else view.innerHTML = wizStep > 0 ? renderWizard() : renderMore();
    if (animate) {
      view.classList.remove('view-enter');
      void view.offsetWidth;
      view.classList.add('view-enter');
    }
    if (tab === 'today' || tab === 'progress') cirLoad();
    BUDDY.sync(view);
    syncThemeColor();
    POSE.sync();
    if (TRN.on) trainSync();
    if (HELP) HELP.place();
  }
  // Vẽ lại mà giữ nguyên vị trí cuộn
  function rerender() { const y = window.scrollY; render(false); window.scrollTo(0, y); }

  function calcStreak(t = todayISO()) {
    let streak = 0;
    for (let d = t; inPlan(d); d = addDays(d, -1)) {
      const st = dayStatus(d);
      if (st === 'done' || st === 'rest') streak++;
      else if (d === t) continue;
      else break;
    }
    return streak;
  }

  function sessionProgress(date, day, mode, log) {
    let done = 0, total = 0;
    day.blocks.forEach((b, i) => {
      if (b.type === 'rest') return;
      const n = blockCount(i, b, mode, log);
      total += n.total; done += n.done;
    });
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }
  const variantOf = (b, mode) => ER.resolveExerciseVariant(b, { mode, availableEquipment: ER.mapModeToEquipment(mode), gender: (S.profile && S.profile.gender) || 'male' });
  // Đã làm mấy phần trên tổng số phần của một mục trong buổi
  function blockCount(i, b, mode, log) {
    if (b.type === 'exercise') {
      const e = log && log.ex[i], total = variantOf(b, mode).sets;
      return { total, done: e ? Math.min(total, e.sets.filter(x => x.ok).length) : 0 };
    }
    if (b.type === 'circuit') return { total: b.rounds, done: Math.min(b.rounds, (log && log.rounds[i]) || 0) };
    return { total: 1, done: log && log.chk[i] ? 1 : 0 };
  }

  function renderSessionBar(date, day, mode, log) {
    const p = sessionProgress(date, day, mode, log), left = p.total - p.done;
    const txt = !p.done ? `${day.blocks.filter(b => BLOCK_RENDERERS[b.type]).length} phần` : (left <= 0 ? 'Xong hết rồi' : `Xong ${p.pct}%`);
    return `<div class="ses-head" id="session-bar" data-done="${p.done}">
      <h2>Trong buổi này</h2><span>${txt}</span>
      ${p.done ? `<div class="ses-track"><i style="width:${p.pct}%"></i></div>` : ''}
    </div>`;
  }

  // Động tác của mục đang tập dở, để linh thú làm cùng
  function currentAnim(date, day, mode, log, exerciseOnly) {
    for (let i = 0; i < day.blocks.length; i++) {
      const b = day.blocks[i];
      if (b.type === 'exercise') {
        const v = ER.resolveExerciseVariant(b, { mode, availableEquipment: ER.mapModeToEquipment(mode), gender: (S.profile && S.profile.gender) || 'male' });
        const entry = log && log.ex[i];
        if (!entry || entry.sets.filter(x => x.ok).length < v.sets) return BUDDY.animFor(v.name, CATALOG);
      } else if (exerciseOnly || b.type === 'rest') continue;
      else if (b.type === 'circuit') { if (((log && log.rounds[i]) || 0) < b.rounds) return 'jack'; }
      else if (b.type === 'yoga_flow') { if (!(log && log.chk[i])) return yogaAnim(((b.steps || []).find(s => s.pose) || {}).pose).anim; }
      else if (!(log && log.chk[i])) return { warmup: 'jack', abs: 'crunch', cooldown: 'idle' }[b.type] || 'jack';
    }
    return exerciseOnly ? 'squat' : 'cheer';
  }
  // Các động tác chính của buổi, không lặp
  function sessionAnims(day, mode) {
    const out = [];
    day.blocks.forEach(b => {
      let names = [];
      if (b.type === 'exercise') names = [ER.resolveExerciseVariant(b, { mode, availableEquipment: ER.mapModeToEquipment(mode), gender: (S.profile && S.profile.gender) || 'male' }).name];
      else if (b.type === 'circuit') names = (b[mode] || b.one_dumbbell || []).map(x => x.name);
      const list = names.map(n => BUDDY.animFor(n, CATALOG));
      if (b.type === 'yoga_flow') list.push(...(b.steps || []).filter(s => s.pose).map(s => yogaAnim(s.pose).anim).filter(x => x !== 'idle' && x !== 'sleep'));
      if (b.type === 'abs') list.push('crunch');
      if (b.type === 'cardio' || b.type === 'interval') list.push('jack');
      list.forEach(a => { if (!out.includes(a)) out.push(a); });
    });
    return out.length ? out.slice(0, 5) : ['jack'];
  }

  function updateSessionBar(date) {
    const el = document.getElementById('session-bar');
    const s = sessionFor(date);
    if (!el || !s || s.rest || !s.day) return;
    const before = Number(el.dataset.done), log = getLog(date, false);
    el.outerHTML = renderSessionBar(date, s.day, modeFor(date), log);
    if (sessionProgress(date, s.day, modeFor(date), log).done > before) { const cv = $('#trn-stage canvas'); if (cv) BUDDY.react(cv, 'cheer', 1500); }
  }

  const BLOCK_RENDERERS = {
    exercise: (date, i, b, blocks, mode, phase, log, firstWeighted) => renderExercise(date, i, b, blocks[i + 1], mode, phase, log, firstWeighted),
    circuit: (date, i, b, blocks, mode, phase, log) => renderCircuit(date, i, b, mode, log),
    warmup: (date, i, b, blocks, mode, phase, log) => renderSimpleBlock(date, i, b, log),
    cooldown: (date, i, b, blocks, mode, phase, log) => renderSimpleBlock(date, i, b, log),
    abs: (date, i, b, blocks, mode, phase, log) => renderSimpleBlock(date, i, b, log),
    cardio: (date, i, b, blocks, mode, phase, log) => renderSimpleBlock(date, i, b, log),
    yoga_flow: (date, i, b, blocks, mode, phase, log) => renderYogaFlow(date, i, b, log),
  };

  function isFirstWeightedAt(blocks, idx, mode) {
    for (let k = 0; k < idx; k++) {
      if (blocks[k].type === 'exercise') {
        const v = ER.resolveExerciseVariant(blocks[k], { mode, availableEquipment: ER.mapModeToEquipment(mode) });
        if (v && v.reps_mode === 'reps') return false;
      }
    }
    return true;
  }

  // Vẽ lại một mục: hàng của nó ở màn Hôm nay, và cả màn tập nếu đang mở đúng mục đó
  function updateBlock(date, i) {
    const s = sessionFor(date), b = s && s.day && s.day.blocks[i];
    if (!b || !BLOCK_RENDERERS[b.type]) return;
    const row = document.getElementById(`row-${i}`);
    if (row) row.outerHTML = renderRow(date, i, b, modeFor(date), getLog(date, false));
    if (TRN.on && TRN.date === date) trainSync();
  }

  function updateNutriSection(date) {
    redrawRow('d-nutri', nutriRow(date));
  }

  function updateHabitsSection(date) {
    redrawRow('d-habit', habitRow(date));
  }
  function redrawRow(id, html) { const el = document.querySelector(`#day-rows [data-row="${id}"]`); if (el) el.outerHTML = html; }

  // Dưới danh sách bài: mỗi việc trong ngày một hàng, nhìn là biết tới đâu, chạm mới mở ra
  const nutriRow = date => {
    const n = S.nutrition[date] || { protein: 0, water: 0 }, g = goalsFor(date);
    return optRow('d-nutri', 'protein', 'Đạm và nước', `${n.protein}/${g.protein} g, ${fmt(Math.round(n.water / 100) / 10)}/${fmt(Math.round(g.water / 100) / 10)} lít`, renderNutrition(date));
  };
  const habitRow = date => optRow('d-habit', 'check', 'Thói quen trong ngày', `${dayScore(date)}/4`, renderHabits(date));
  function dayRows(date, isToday, isRest) {
    const c = isToday ? challengeNow() : null, feel = RPE_OPTS.find(o => o.key === (S.notes[date] || {}).feel), extra = renderExtras(date);
    return `<h2>Trong ngày</h2><div class="opts" id="day-rows">${nutriRow(date)}${habitRow(date)}
      ${isRest ? '' : optRow('d-note', 'note', 'Cảm giác và ghi chú', feel ? feel.label : ((S.notes[date] || {}).text ? 'Đã ghi' : ''), `<div id="note-section">${renderSessionNote(date)}</div>`)}
      ${c ? optRow('d-chal', 'target', 'Thử thách tuần này', c.done ? 'Xong' : `${fmt(c.have)}/${c.need}`, `<div id="challenge-box">${renderChallenge()}</div>`) : ''}
      ${extra && !isRest ? optRow('d-extra', 'bolt', 'Tập thêm', (S.extras[date] || []).filter(Boolean).length ? 'Đã tập' : '', extra) : ''}</div>`;
  }



  // ===================== Màn Hôm nay =====================
  // Linh thú lớn theo số buổi đã tập: 4 buổi lên một cấp, buổi 8 và 24 được đồ mới.
  const LEVEL_SESSIONS = 4;
  const OUTFITS = [{ at: 0, name: 'Linh thú nhỏ' }, { at: 8, name: 'Sừng phát sáng' }, { at: 24, name: 'Hào quang vàng' }];
  function buddyStats() {
    const n = Object.values(S.logs).filter(l => l && l.done).length + Object.values(S.extras || {}).reduce((t, x) => t + (Array.isArray(x) ? x.length : 0), 0) + challengeWins();
    const stage = OUTFITS.filter(o => n >= o.at).length;
    const into = n % LEVEL_SESSIONS;
    return { n, stage, into, level: 1 + Math.floor(n / LEVEL_SESSIONS), left: LEVEL_SESSIONS - into };
  }
  const buddyName = () => (S.buddy && S.buddy.name) || 'Tin';
  // Linh thú tập cùng, đứng cạnh hình 3D hướng dẫn
  const poseBuddy = name => buddyCanvas(BUDDY.animFor(name, CATALOG), 'pv-buddy');
  const buddyCanvas = (anim, cls, key, stage) => `<canvas class="${cls}" data-buddy="${anim}" data-stage="${stage || buddyStats().stage}"${key ? ` data-key="${key}"` : ''} aria-hidden="true"></canvas>`;
  const levelPips = into => `<span class="pips" aria-hidden="true">${Array.from({ length: LEVEL_SESSIONS }, (_, i) => `<i class="${i < into ? 'on' : ''}"></i>`).join('')}</span>`;
  // Mỗi loại buổi một màu riêng
  function sessionTone(day, isRest) {
    if (isRest || !day) return 'rest';
    if (day.kind === 'yoga') return 'yoga';
    const find = t => (/toàn thân|full/i.test(t) ? 'full' : /cardio/i.test(t) ? 'cardio' : /đẩy|ngực/i.test(t) ? 'push' : /kéo|lưng/i.test(t) ? 'pull' : /chân|mông|dưới/i.test(t) ? 'legs' : /tay|vai|trên/i.test(t) ? 'arms' : '');
    return find(day.session || '') || find(day.title || '') || 'cardio';
  }

  // ---------- Kỷ lục, huy hiệu, thử thách tuần (cách tính ở wins.js) ----------
  const WIN = window.WINS;
  function setRows(before) {
    const rows = [];
    Object.keys(S.logs).forEach(d => {
      const log = S.logs[d];
      if (!log || !log.ex || (before && d >= before)) return;
      const day = getDay(log.src);
      Object.entries(log.ex).forEach(([i, e]) => {
        if (!e || !e.sets) return;
        const b = day && day.blocks ? day.blocks[i] : null;
        e.sets.filter(x => x && x.ok).forEach(x => {
          const v = e.name ? e : (b && b.type === 'exercise' ? b[x.m] : null);
          if (v && v.name) rows.push({ date: d, name: v.name, w: x.w, r: x.r, hold: v.reps_mode === 'hold_sec' });
        });
      });
    });
    return rows;
  }
  const recText = x => (x.kind === 'w' ? `${fmt(x.w)} kg` : `${x.w ? `${fmt(x.w)} kg, ` : ''}${fmt(x.r)} ${x.hold ? 'giây' : 'lần'}`);
  const recGain = x => (x.kind === 'w' ? `hơn ${fmt(Math.round((x.w - x.from.w) * 100) / 100)} kg` : `hơn ${fmt(x.r - x.from.r)} ${x.hold ? 'giây' : 'lần'}`);
  function maxStreak() {
    const r = activeRange(todayISO()), t = todayISO();
    let best = 0, cur = 0, real = 0;
    for (let d = r.start; d <= t && d <= r.end; d = addDays(d, 1)) {
      const st = dayStatus(d);
      if (st === 'done') real++;
      if (st === 'done' || st === 'rest') { cur++; if (real) best = Math.max(best, cur); } else if (d !== t) { cur = 0; real = 0; }
    }
    return best;
  }
  const challengeWins = () => Object.values(S.challenge).filter(x => x && x.done).length;
  function winStats() {
    const ex = Object.values(S.extras).flat().filter(Boolean), done = Object.keys(S.logs).filter(d => S.logs[d] && S.logs[d].done);
    return {
      sessions: done.length + ex.length, streak: maxStreak(), records: WIN.records(setRows()).length, quick: ex.filter(x => x.kind === 'quick').length, challenges: challengeWins(),
      yogaMin: [...new Set([...done, ...Object.keys(S.extras)])].reduce((t, d) => t + yogaMinutesOn(d), 0), volume: Object.keys(S.logs).reduce((t, d) => t + sessionVolume(d).volumeKg, 0),
    };
  }
  const weekCtx = days => ({ place: placeOf(programForDate(todayISO())), planned: days.filter(d => { const s = sessionFor(d); return s && !s.rest; }).length });
  // Thử thách của tuần này. Chốt lại từ lần mở đầu tiên để dời buổi giữa tuần không làm đổi thử thách
  function challengeNow() {
    const mon = mondayOf(todayISO()), days = weekDates(todayISO());
    let c = S.challenge[mon];
    if (!c || !WIN.CHALLENGES[c.id]) { c = S.challenge[mon] = { id: WIN.pickChallenge(mon, weekCtx(days)) }; persist(); }
    const def = WIN.CHALLENGES[c.id], ex = days.flatMap(d => S.extras[d] || []).filter(Boolean);
    const have = {
      sessions: () => days.filter(d => S.logs[d] && S.logs[d].done).length,
      sets: () => days.reduce((t, d) => t + sessionVolume(d).setsDone, 0),
      quick: () => ex.filter(x => x.kind === 'quick').length,
      yoga: () => days.reduce((t, d) => t + yogaMinutesOn(d), 0),
      protein: () => days.filter(d => S.nutrition[d] && S.nutrition[d].protein >= goalsFor(d).protein).length,
      water: () => days.filter(d => S.nutrition[d] && S.nutrition[d].water >= goalsFor(d).water).length,
    }[c.id]();
    return { ...def, id: c.id, mon, done: c.done || 0, have: c.done ? def.need : Math.min(def.need, have) };
  }
  function renderChallenge() {
    const c = challengeNow();
    return `<div class="chal ${c.done ? 'on' : ''}">
      <i class="medal">${UI.icon(c.done ? 'check' : 'target')}</i>
      <div class="chal-t"><span>Thử thách tuần này</span><b>${c.title}</b>
        <div class="chal-bar" role="img" aria-label="${c.have} trên ${c.need} ${c.unit}"><i style="width:${Math.round(c.have / c.need * 100)}%"></i></div>
        <span>${c.done ? `Xong rồi, ${esc(buddyName())} được cộng 1 buổi.` : `${fmt(c.have)}/${c.need} ${c.unit}`}</span></div>
      ${c.done || c.have ? '' : '<button type="button" class="link" data-action="chal-swap">Đổi</button>'}
    </div>`;
  }
  /* Xét xem vừa đạt gì mới. Gọi sau mỗi lần lưu; quiet: nơi gọi tự hiện kết quả nên không bật thông báo. */
  function checkWins(quiet) {
    clearTimeout(winTimer);
    const c = challengeNow(), got = { challenge: null, badges: [] };
    if (!c.done && c.have >= c.need) { S.challenge[c.mon].done = Date.now(); got.challenge = c; }
    WIN.badges(winStats(), S.badges).forEach(b => { if (b.on && !S.badges[b.id]) { S.badges[b.id] = Date.now(); got.badges.push(b); } });
    if (got.challenge || got.badges.length) { persist(); if (ACC) ACC.touch(); }
    cirPublish();
    const box = $('#challenge-box');
    if (box) box.innerHTML = renderChallenge();
    if (!quiet && (got.challenge || got.badges.length)) {
      toast([Date.now() - prSay.at < 3000 ? prSay.txt : '', got.challenge ? 'Xong thử thách tuần!' : '', got.badges.length ? `Huy hiệu mới: ${got.badges.map(b => b.name).join(', ')}` : ''].filter(Boolean).join(' '), 4200);
      if (!iv.on && !TRN.on && !$('#overlay').classList.contains('open')) BUDDY.confetti();
    }
    return got;
  }
  // Mỗi huy hiệu một dáng của linh thú, cắt từ tấm img/badges.webp (4 cột, 3 hàng, đúng thứ tự trong wins.js)
  const medalPic = b => `<i class="medal pet" style="--p:${Math.round(b.have / b.need * 100)}%;--x:${b.n % 4 / 3 * 100}%;--y:${Math.floor(b.n / 4) / 2 * 100}%"></i>`;
  const medal = b => `<div class="badge-cell ${b.on ? 'on' : ''}">${medalPic(b)}<b>${b.name}</b><span>${b.on ? 'Đã có' : `${fmt(Math.floor(b.have))}/${fmt(b.need)}`}</span></div>`;
  // Kỷ lục và phần thưởng vừa đạt, hiện trong bảng chúc mừng
  function winRows(date, got) {
    const rows = WIN.records(setRows()).filter(x => x.date === date).map(x => ['trophy', `Kỷ lục ${esc(x.name)}`, `${recText(x)}, ${recGain(x)} so với trước`]);
    if (got && got.challenge) rows.push(['target', 'Xong thử thách tuần', `${got.challenge.title}. ${esc(buddyName())} được cộng 1 buổi.`]);
    ((got && got.badges) || []).forEach(b => rows.push([b, 'Huy hiệu mới', b.name]));
    return rows.length ? `<div class="win-rows">${rows.map(([ic, t, sub]) => `<div>${ic.name ? medalPic(ic) : `<i class="medal">${UI.icon(ic)}</i>`}<p><b>${t}</b><span>${sub}</span></p></div>`).join('')}</div>` : '';
  }
  let allBadges = false, prSay = { txt: '', at: 0 };       // kỷ lục vừa báo, để thông báo huy hiệu không che mất
  function renderWins() {
    const list = WIN.badges(winStats(), S.badges), on = list.filter(b => b.on).sort((a, b) => b.at - a.at), off = list.filter(b => !b.on).sort((a, b) => b.have / b.need - a.have / a.need);
    const show = allBadges ? [...on, ...off] : [...on.slice(0, 3), ...off].slice(0, 6), recs = WIN.records(setRows()).slice(-3).reverse();
    return `<h2>Thành tích</h2><div id="challenge-box">${renderChallenge()}</div>
      ${recs.length ? `<div class="card win-rows">${recs.map(x => `<div><i class="medal">${UI.icon('trophy')}</i><p><b>${esc(x.name)}</b><span>${recText(x)}, ${recGain(x)} so với trước, ngày ${dm(x.date)}</span></p></div>`).join('')}</div>` : ''}
      <div class="badge-grid">${show.map(medal).join('')}</div>
      <div class="ses-links"><button type="button" class="link" data-action="badges-all" aria-expanded="${allBadges}">${allBadges ? 'Thu gọn' : `Xem cả ${list.length} huy hiệu, đã có ${on.length}`}</button></div>`;
  }

  // ---------- Trò chuyện với linh thú (câu trả lời nằm ở buddy-chat.js, chạy ngay trong máy) ----------
  const CHAT = window.BuddyChat;
  function buddyContext() {
    const date = todayISO(), s = sessionFor(date), cal = getDay(date), b = buddyStats(), log = getLog(date, false);
    const n = S.nutrition[date] || { protein: 0, water: 0 }, g = goalsFor(date);
    const x = { name: buddyName(), call: (S.buddy && S.buddy.call) || '', h: new Date().getHours(), status: 'none', title: '', leftItems: 0, next: '', canGo: false, tet: diffDays(date, TET), water: n.water, waterGoal: g.water, protein: n.protein, proteinGoal: g.protein, n: b.n, level: b.level, left: b.left };
    if (!s || !cal || !s.day) return x;
    if (S.skipped && S.skipped[date] && !logHasProgress(log)) x.status = 'skipped';
    else if (s.rest) x.status = 'rest';
    else {
      const p = sessionProgress(date, s.day, modeFor(date), log);
      x.title = s.day.session || s.day.title; x.leftItems = p.total - p.done;
      x.status = log && log.done ? 'done' : (p.done ? 'progress' : 'todo');
      x.canGo = x.status !== 'done';
    }
    for (let i = 1; i < 8 && x.status === 'rest' && !x.next; i++) { const t = sessionFor(addDays(date, i)); if (t && !t.rest && t.day) x.next = `${wdLong(addDays(date, i)).toLowerCase()}, buổi ${t.day.session || t.day.title}`; }
    return x;
  }
  // Nói một câu trong bong bóng ở màn Hôm nay và làm một trò
  function buddySays(o) {
    const bb = $('#bubble');
    BUDDY.react($('.hs-stage .hs-buddy'), o.anim);
    if (bb) { bb.textContent = o.text; bb.classList.remove('pop'); void bb.offsetWidth; bb.classList.add('pop'); }
  }
  // Lâu lâu tự bắt chuyện khi đang rảnh, không chen vào lúc đang tập
  setInterval(() => {
    if (!CHAT || document.hidden || tab !== 'today' || curDate !== todayISO() || window.scrollY > 260 || $('#overlay').classList.contains('open') || $('#lightbox').classList.contains('open') || iv.on || !$('#timer').hidden) return;
    if (!$('#bubble') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const x = buddyContext();
    if (x.status !== 'progress') buddySays(CHAT.chatter(x));
  }, 14000);

  let chat = null, chatTimer = 0;
  function chatFit() {                                   // bàn phím điện thoại hiện lên thì thu khung cho vừa phần còn thấy
    const v = window.visualViewport, ov = $('#overlay');
    if (!v || !ov.classList.contains('chatting')) return;
    ov.style.top = `${v.offsetTop}px`; ov.style.height = `${v.height}px`; ov.style.bottom = 'auto';
    ov.classList.toggle('typing', v.height < 480);
    const log = $('#chat-log'); if (log) log.scrollTop = log.scrollHeight;
  }
  if (window.visualViewport) { visualViewport.addEventListener('resize', chatFit); visualViewport.addEventListener('scroll', chatFit); }
  function endChat() {
    const ov = $('#overlay');
    clearTimeout(chatTimer); clearTimeout(play.timer); chat = null;
    document.querySelectorAll('.food-fly').forEach(x => x.remove());
    ov.classList.remove('chatting', 'typing'); ov.style.top = ov.style.height = ov.style.bottom = '';
    $('#sheet').innerHTML = '';
    const b = $('#view [data-action="buddy-chat"]'); if (b) b.focus({ preventScroll: true });
  }
  // Khung chơi: màn "play" (chạm, vuốt, cho ăn, dỗ ngủ) và màn "talk" (nhắn tin)
  const FOOD_ART = { banhchung: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="5" y="5" width="38" height="38" rx="6" fill="#2f7d3b"/><path d="M5 17l38-6M5 31l38 5M16 5l-4 38M33 5l3 38" stroke="#3f9a4c" stroke-width="3" opacity=".7"/><path d="M5 18h38M5 30h38M18 5v38M30 5v38" stroke="#f3dfa6" stroke-width="2.4"/></svg>' };
  const play = { fed: 0, fedAt: 0, pokes: [], night: 0, busy: 0, timer: 0 };
  function openChat(view = 'play') {
    if (!CHAT) return;
    const s = sessionFor(todayISO()), nm = esc(buddyName());
    chat = CHAT.create(buddyContext);
    play.pokes = []; play.night = 0; play.busy = 0;
    openSheet(`<div class="chat" id="chat" data-view="${view}" data-tone="${sessionTone(s && s.day, !s || s.rest)}">
      <div class="chat-stage" id="chat-stage">
        <button type="button" class="chat-pet" data-action="chat-poke" aria-label="Chạm vào ${nm} để xem làm trò">${buddyCanvas('idle', 'chat-buddy').replace('<canvas', '<canvas id="chat-buddy" data-sit="1"')}</button>
        <b class="chat-name">${nm}</b>
        <p class="chat-bubble" id="chat-bubble" role="status"></p>
        <button type="button" class="hs-nav chat-x" data-action="chat-close" aria-label="Đóng">${UI.icon('close')}</button>
      </div>
      <div class="play-foods" id="play-foods" hidden>${Object.entries(CHAT.FOODS).map(([k, f]) => `<button type="button" class="food" data-action="play-food" data-food="${k}" aria-label="Cho ăn ${esc(f.name.toLowerCase())}"><span class="food-pic">${FOOD_ART[k] || f.icon}</span><span>${esc(f.name)}</span></button>`).join('')}</div>
      <div class="play-bar">
        <button type="button" data-action="play-feed" id="play-feed" aria-expanded="false" aria-controls="play-foods">${UI.icon('food')}<span>Cho ăn</span></button>
        <button type="button" data-action="play-sleep" id="play-sleep" aria-pressed="false">${UI.icon('moon')}<span>Dỗ ngủ</span></button>
        <button type="button" data-action="play-trick">${UI.icon('spark')}<span>Làm trò</span></button>
        <button type="button" data-action="play-talk">${UI.icon('chat')}<span>Nhắn tin</span></button>
      </div>
      <div class="chat-log" id="chat-log" role="log" aria-label="Cuộc trò chuyện"></div>
      <div class="chips chat-chips" id="chat-chips"></div>
      <form class="chat-form" id="chat-form"><button type="button" class="chat-back" data-action="play-back" aria-label="Quay lại chơi với ${nm}">${UI.icon('chevronLeft')}</button><input type="text" id="chat-in" maxlength="120" placeholder="Nói gì với ${nm} đi" aria-label="Tin nhắn cho ${nm}" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Gửi">${UI.icon('send')}</button></form>
    </div>`);
    $('#overlay').classList.add('chatting');
    chatFit();
    BUDDY.sync($('#sheet'));
    bindPet($('.chat-pet'));
    if (window.BuddyClips) setTimeout(() => BuddyClips.warm(['tickle', 'eat', 'petted', 'sneeze', 'startle', 'shy', 'sleep', 'spicy', 'full', 'dizzy', 'dance']), 600);
    $('#play-foods').querySelectorAll('.food').forEach(bindFood);
    chatReply(chat.open());
    $('.chat-x').focus({ preventScroll: true });
  }
  // Tin nói trong bong bóng ở màn chơi, kèm một động tác
  function petSays(o) {
    const b = $('#chat-bubble'); if (!b) return;
    b.textContent = o.text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if (o.anim) BUDDY.react($('#chat-buddy'), o.anim, o.ms);
  }
  function setNight(on) {
    play.night = on ? 1 : 0; play.pokes = [];
    $('#chat-stage').classList.toggle('night', on); $('#chat-buddy').dataset.night = on ? '1' : '';
    $('#play-sleep').setAttribute('aria-pressed', on);
    $('#play-sleep').querySelector('span').textContent = on ? 'Gọi dậy' : 'Dỗ ngủ';
    clearTimeout(play.timer);
    if (on) { toggleFoods(false); BUDDY.free($('#chat-buddy'), true); BUDDY.set($('#chat-buddy'), 'sleep'); petSays({ text: 'Oáp... ngủ ngon nha.' }); play.timer = setTimeout(() => { if (play.night && $('#chat-buddy')) $('#chat-bubble').textContent = ''; }, 3200); }
    else { BUDDY.set($('#chat-buddy'), 'idle'); petSays({ text: CHAT.line('wake'), anim: 'wake' }); }
  }
  function toggleFoods(on) { $('#play-foods').hidden = !on; $('#play-feed').setAttribute('aria-expanded', on); }
  function petTouch(zone) {
    if (!zone || !$('#chat-buddy')) return;
    buzz(12);
    const now = Date.now();
    play.pokes = play.pokes.filter(t => now - t < 2600).concat(now);
    if (play.night) {
      if (play.pokes.length >= 3) setNight(false);
      else { $('#chat-bubble').textContent = CHAT.line('sleepy'); }
      return;
    }
    if (play.pokes.length >= 6) { play.pokes = []; petSays({ text: CHAT.line('dizzy'), anim: 'dizzy' }); play.busy = now + 3600; return; }
    if (now < play.busy) return;
    petSays(CHAT.touch(zone));
  }
  // Chạm là chọc, kéo qua lại trên đầu hay mặt là vuốt ve
  function bindPet(btn) {
    const cv = btn.querySelector('canvas'); let p = null;
    btn.addEventListener('pointerdown', ev => { p = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, len: 0, zone: BUDDY.zoneAt(cv, ev.clientX, ev.clientY), said: 0 }; try { btn.setPointerCapture(ev.pointerId); } catch (e) { /* bỏ qua */ } });
    btn.addEventListener('pointermove', ev => {
      if (!p) return;
      p.len += Math.hypot(ev.clientX - p.x, ev.clientY - p.y); p.x = ev.clientX; p.y = ev.clientY;
      if (p.len < 46 || play.night) return;
      if (!BUDDY.zoneAt(cv, p.x, p.y)) return;
      BUDDY.keep(cv, 'petted');
      if (!p.said) { p.said = 1; petSays({ text: CHAT.touch('head').text }); }
      const n = Math.floor(p.len / 160); if (n !== p.n) { p.n = n; buzz(6); heartAt(p.x, p.y); }
    });
    const end = ev => { if (p && ev.type === 'pointerup' && p.len < 14) petTouch(p.zone); p = null; };
    btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end);
  }
  function heartAt(x, y) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const h = document.createElement('i'), b = $('#chat-stage').getBoundingClientRect();
    h.className = 'pet-heart'; h.style.left = `${x - b.left}px`; h.style.top = `${y - b.top}px`;
    $('#chat-stage').append(h); setTimeout(() => h.remove(), 1000);
  }
  // Đồ ăn: chạm là tự bay vào miệng, kéo thì Tin há miệng chờ
  const mouthPos = () => { const b = $('#chat-buddy').getBoundingClientRect(); return { x: b.left + b.width * .53, y: b.top + b.height * .575, r: b.width * .2 }; };
  function flyFood(btn, x, y, done) {
    const f = btn.querySelector('.food-pic').cloneNode(true);
    f.classList.add('food-fly'); f.style.left = `${x}px`; f.style.top = `${y}px`;
    document.body.append(f);
    return { el: f, to(px, py, ms, scale) { f.style.transition = `left ${ms}ms var(--ease-out), top ${ms}ms var(--ease-out), transform ${ms}ms var(--ease-out)`; void f.offsetWidth; f.style.left = `${px}px`; f.style.top = `${py}px`; f.style.transform = `translate(-50%,-50%) scale(${scale})`; setTimeout(() => { f.remove(); if (done) done(); }, ms); } };
  }
  function eatFood(id) {
    const cv = $('#chat-buddy'); if (!cv) return;
    BUDDY.mouth(cv, 0);
    const now = Date.now();
    play.fed = Math.max(0, play.fed - Math.floor((now - play.fedAt) / 20000));      // cứ 20 giây tiêu một món
    const r = CHAT.feed(id, play.fed);
    if (r.ate) { play.fed++; play.fedAt = now; }
    buzz(20);
    const ms = r.anim === 'eat' ? 2300 : 0;
    BUDDY.react(cv, r.anim);
    play.busy = now + 3300;
    clearTimeout(play.timer);
    $('#chat-bubble').textContent = r.ate && ms ? 'Nhai nhai...' : r.text;
    if (ms) play.timer = setTimeout(() => { petSays({ text: r.text }); if (r.then) play.timer = setTimeout(() => BUDDY.react($('#chat-buddy'), r.then), 1150); }, ms);
  }
  function bindFood(btn) {
    let d = null;
    btn.addEventListener('pointerdown', ev => { d = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, fly: null }; });
    btn.addEventListener('pointermove', ev => {
      if (!d) return;
      if (!d.fly) {
        if (d.y - ev.clientY < 10 || Math.abs(ev.clientX - d.x) > Math.abs(ev.clientY - d.y) * 1.6) return;      // vuốt ngang để xem thêm món
        d.fly = flyFood(btn, ev.clientX, ev.clientY); try { btn.setPointerCapture(ev.pointerId); } catch (e) { /* bỏ qua */ }
        if (play.night) setNight(false);
      }
      d.fly.el.style.left = `${ev.clientX}px`; d.fly.el.style.top = `${ev.clientY}px`;
      const m = mouthPos(), q = Math.hypot(ev.clientX - m.x, ev.clientY - m.y);
      BUDDY.mouth($('#chat-buddy'), Math.max(0, Math.min(1, 1.7 - q / (m.r * 1.6))));
    });
    const end = ev => {
      if (!d || !d.fly) { d = null; return; }
      const f = d.fly, m = mouthPos(), near = ev.type === 'pointerup' && Math.hypot(ev.clientX - m.x, ev.clientY - m.y) < m.r * 1.7;
      d = null; btn.dataset.dragged = '1'; setTimeout(() => { delete btn.dataset.dragged; }, 60);
      if (near) { f.to(m.x, m.y, 160, .3); setTimeout(() => eatFood(btn.dataset.food), 160); }
      else { BUDDY.mouth($('#chat-buddy'), 0); const b = btn.getBoundingClientRect(); f.to(b.left + b.width / 2, b.top + 30, 260, .8); }
    };
    btn.addEventListener('pointerup', end); btn.addEventListener('pointercancel', end);
  }
  function tapFood(btn) {
    if (btn.dataset.dragged || !$('#chat-buddy')) return;
    if (play.night) setNight(false);
    const b = btn.getBoundingClientRect(), m = mouthPos();
    BUDDY.mouth($('#chat-buddy'), 1);
    flyFood(btn, b.left + b.width / 2, b.top + 30, () => eatFood(btn.dataset.food)).to(m.x, m.y, 460, .35);
  }
  function chatView(v) {
    if (v === 'talk' && play.night) setNight(false);
    toggleFoods(false);
    $('#chat').dataset.view = v;
    const log = $('#chat-log'); log.scrollTop = log.scrollHeight;
  }
  function chatLine(who, text) {
    const log = $('#chat-log'), p = document.createElement('p');
    p.className = `msg ${who}`; p.textContent = text;
    log.append(p);
    while (log.children.length > 60) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
    return p;
  }
  function chatReply(r) {
    if (r.set) { S.buddy = { ...(S.buddy || {}), ...r.set }; save(); }
    clearTimeout(chatTimer);
    document.querySelectorAll('.msg.wait').forEach(x => x.remove());
    const w = chatLine('pet wait', '');
    w.innerHTML = '<i></i><i></i><i></i>';
    $('#chat-chips').innerHTML = r.chips.map(c => `<button type="button" class="chip" data-action="chat-chip" data-v="${esc(c.v)}" data-t="${esc(c.t)}" data-act="${c.act || ''}">${esc(c.t)}</button>`).join('');
    $('#chat-chips').scrollLeft = 0;
    chatTimer = setTimeout(() => {
      if (!chat) return;
      w.remove(); chatLine('pet', r.text);
      if ($('#chat').dataset.view === 'play') petSays(r); else BUDDY.react($('#chat-buddy'), r.anim, r.ms);
    }, Math.min(900, 380 + r.text.length * 5));
  }
  function chatSend(shown, value) {
    if (!chat || !shown.trim()) return;
    // Câu trước còn đang "gõ" mà người dùng đã nhắn tiếp thì bỏ, trả lời câu mới
    chatLine('me', shown.trim());
    chatReply(chat.send(value || shown));
  }
  function chatChip(el) {
    const act = el.dataset.act;
    if (act === 'go') { closeSheet(); go('today', todayISO()); setTimeout(() => { const s = sessionFor(curDate); if (s && !s.rest && s.day.kind !== 'yoga') trainOpen(); }, 340); return; }
    if (act === 'water') {
      const d = todayISO(), n = S.nutrition[d] || (S.nutrition[d] = { protein: 0, water: 0, log: [] });
      n.water += 250; n.log.push({ dp: 0, dw: 250, lbl: '+250 ml' }); save();
      if (tab === 'today' && curDate === d) updateNutriSection(d);
    }
    buzz(10);
    chatSend(el.dataset.t, el.dataset.v);
  }
  document.addEventListener('submit', ev => {
    if (ev.target.id === 'acc-form') { ev.preventDefault(); submitAccForm(ev.target); return; }
    if (ev.target.id !== 'chat-form') return;
    ev.preventDefault();
    const inp = $('#chat-in'), v = inp.value;
    inp.value = '';
    chatSend(v);
  });

  function renderHero(date, o) {
    const [, m, d] = date.split('-').map(Number);
    const wd = wdShort(date) === 'CN' ? 'Chủ nhật' : wdLong(date);
    const strip = weekDates(date).map(x => {
      const lbl = wdShort(x);
      if (!getDay(x)) return `<span class="ws-day none"><i>${lbl}</i><span class="ws-mark">${parseISO(x).getDate()}</span></span>`;
      const st = dayStatus(x);
      const stTxt = { done: 'đã tập', missed: 'chưa tập', partial: 'tập dở', progress: 'đang tập', rest: 'nghỉ', skipped: 'nghỉ chủ động' }[st] || '';
      return `<button type="button" class="ws-day ${st} ${x === todayISO() ? 'today' : ''}" data-action="goto-date" data-date="${x}" ${x === date ? 'aria-current="date"' : ''} aria-label="${wdLong(x)} ${dm(x)}${stTxt ? ', ' + stTxt : ''}"><i>${lbl}</i><span class="ws-mark">${st === 'done' ? UI.icon('check') : parseISO(x).getDate()}</span></button>`;
    }).join('');
    return `<section class="hero" id="hero" data-tone="${o.tone}">
      <header class="hs-top">
        <button type="button" class="hs-nav" data-action="day-prev" aria-label="Ngày trước">${UI.icon('chevronLeft')}</button>
        <div class="hs-date"><b>${o.isToday ? 'Hôm nay' : `${wd} ${d}/${m}`}</b><span>${o.countdown}</span></div>
        <button type="button" class="hs-nav" data-action="day-next" aria-label="Ngày sau">${UI.icon('chevronRight')}</button>
      </header>
      <div class="week-strip">${strip}</div>
      ${o.isToday ? '' : `<div class="hero-back"><button type="button" class="link small" data-action="day-today">Về hôm nay</button></div>`}
      <div class="hs-main">
        <h1>${o.title}</h1>
        <div class="hs-meta">${[o.sub, ...o.meta].filter(Boolean).map(x => `<span>${x}</span>`).join('')}</div>
      </div>
      <div class="room hs-room${o.demo ? '' : ' solo'}">
        ${o.demo ? clipHtml(o.demo.m, o.demo.name) : ''}
        <button type="button" class="hs-stage" data-action="buddy-tap" aria-label="${esc(buddyName())}, bạn tập của bạn. Chạm để chào.">
          ${buddyCanvas(o.anims, 'hs-buddy', 'hero')}
        </button>
        <span class="bubble" id="bubble" aria-live="off">${o.say}</span>
      </div>
      <div class="hs-btns">${o.cta}<button type="button" class="btn hs-chat" data-action="buddy-chat"${o.cta ? ` aria-label="Chơi với ${esc(buddyName())}"` : ''}>${UI.icon('chat')}<span>${o.cta ? 'Chơi' : `Chơi với ${esc(buddyName())}`}</span></button></div>
    </section>`;
  }
  // Người mẫu đứng thẳng trong phòng tập: nền kem của video được nhân vào màu phòng nên không thấy khung
  function clipHtml(m, name) {
    const still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    return m.video && !still ? `<video class="room-clip" src="${esc(m.video)}" poster="${esc(m.img)}" autoplay loop muted playsinline aria-label="${esc(name)}"></video>` : `<img class="room-clip" src="${esc(m.img)}" alt="${esc(name)}">`;
  }
  // Động tác đại diện cho buổi: bài đầu tiên chưa xong có hình
  function heroDemo(day, mode, log) {
    const all = day.blocks.map((b, i) => ({ b, i, list: blockNames(b, mode) })).filter(x => x.list.length);
    const at = all.find(x => { const n = blockCount(x.i, x.b, mode, log); return n.done < n.total; }) || all[0];
    return at ? at.list.map(x => ({ name: x.name, m: x.pose ? poseMedia(x.name) : getMedia(x.name) })).find(x => x.m) : null;
  }
  // Đổi ngày: chữ và linh thú trượt theo cùng hướng.
  function turnPage(delta) {
    curDate = addDays(curDate, delta);
    render(false);
    window.scrollTo(0, 0);
    document.querySelectorAll('.hs-main, .hs-room').forEach(m => m.classList.add(delta > 0 ? 'from-right' : 'from-left'));
  }
  // Chưa chọn lịch: chưa hiện bài tập nào, chỉ cho chọn nơi tập. Đạm nước, thói quen vẫn ghi được
  const placeWays = attr => WIZ_PLACES.map(p => GUIDE.way(attr(p.id), UI.icon(PLACES[p.id].icon), PLACES[p.id].label === 'Tại nhà' ? 'Tập tại nhà' : PLACES[p.id].label, p.sub, UI.icon('chevronRight'))).join('');
  const noPlanWays = () => `<div class="gd-ways">${placeWays(id => `data-action="open-wizard" data-place="${id}"`)}</div>`;
  function renderNoPlan(date, isToday) {
    return `<section class="hero" id="hero">
        <div class="hs-main"><h1>Bạn muốn tập ở đâu?</h1><div class="hs-meta"><span>Chọn một nơi, trả lời vài câu là có lịch tập của riêng bạn.</span></div></div>
        <div class="room hs-room solo"><button type="button" class="hs-stage" data-action="buddy-tap" aria-label="${esc(buddyName())}, bạn tập của bạn. Chạm để chào.">${buddyCanvas('wave,idle', 'hs-buddy', 'hero')}</button>
          <span class="bubble" id="bubble" aria-live="off">Chọn đi rồi mình tập chung nha!</span></div>
      </section>
      <div class="np-ways">${noPlanWays()}</div>
      ${isToday ? renderExtras(date) + (circlesOn ? `<div id="circle-box" data-mini="1">${renderCircle(true)}</div>` : '') + dayRows(date, true, true) : '<div class="ses-links"><button type="button" class="link" data-action="day-today">Về hôm nay</button></div>'}`;
  }
  function renderToday(date) {
    const s = sessionFor(date);
    const isToday = date === todayISO();
    const cal = getDay(date);
    const range = activeRange(date);
    const progAtDate = programForDate(date);
    if (!s && !cal && noPlan()) return renderNoPlan(date, isToday);
    if (!s || !cal) {
      const before = date < range.start;
      let h = `<div class="datenav">
        <button class="navbtn" data-action="day-prev" aria-label="Ngày trước">${UI.icon('chevronLeft')}</button>
        <div class="title">${isToday ? 'Hôm nay, ' : ''}${wdLong(date)} ${dm(date)}</div>
        <button class="navbtn" data-action="day-next" aria-label="Ngày sau">${UI.icon('chevronRight')}</button>
      </div>`;
      if (!isToday) h += `<div style="text-align:center"><button class="link" data-action="day-today">Về hôm nay</button></div>`;
      h += `<div class="card"><h1>${before ? 'Chưa đến lịch mới' : 'Đã hết giáo án'}</h1>
        <p class="muted">${before ? `Lịch bắt đầu từ Thứ 2 ${dm(range.start)}.` : (date >= '2027-02-07' ? 'Chúc mừng năm mới! Bạn đã sẵn sàng cho lịch tập tiếp theo.' : 'Ngày này chưa nằm trong lịch tập nào.')}</p>
        <div style="display:grid;gap:8px;margin-top:10px">
          ${before ? '' : '<button class="btn primary" data-action="chapter-open">Xem tổng kết chặng</button>'}<button class="btn ${before ? 'primary' : ''}" data-action="open-wizard">Tạo lịch tiếp theo</button>
          <button class="btn" data-action="goto-date" data-date="${before ? range.start : range.end}">Xem ngày ${dm(before ? range.start : range.end)}</button>
        </div></div>`;
      return h;
    }

    const place = placeOf(progAtDate);
    const mode = progAtDate && cal.singleMode && place !== 'gym' ? 'one_dumbbell' : modeFor(date);
    const day = s.day;
    const phase = cal.phase;
    const daysLeft = diffDays(date, TET);
    const skippedInfo = S.skipped && S.skipped[date];
    const log = getLog(date, false);
    const isSkippedDay = !!(skippedInfo && !logHasProgress(log));
    const isRestDay = s.rest || isSkippedDay;
    const leftDays = range.isTet ? daysLeft : diffDays(date, range.end);
    const meta = [`Tuần ${cal.week}${range.isTet ? '' : `/${range.weeks}`}`, esc(phaseText(phase))].filter(Boolean);
    if (!isRestDay && progAtDate && day.estimatedMinutes) meta.push(`Khoảng ${day.estimatedMinutes} phút`);
    const prog = isRestDay ? null : sessionProgress(date, day, modeFor(date), log);
    const isDone = !!(log && log.done);
    let h = renderHero(date, {
      isToday, meta,
      tone: sessionTone(day, isRestDay),
      demo: isRestDay ? null : heroDemo(day, mode, log),
      // Đang tập dở thì linh thú tập cùng; ngoài buổi tập thì nó đứng chơi, bày trò
      anims: !isRestDay && !isDone && prog.done ? sessionAnims(day, mode).join(',') : (isDone ? 'cheer,idle' : (isRestDay && (new Date().getHours() >= 22 || new Date().getHours() < 6) ? 'sleep' : 'wave,idle')),
      say: isSkippedDay ? 'Nghỉ khỏe rồi mai tập tiếp nha.'
        : (isRestDay ? 'Nay nghỉ, chơi với mình hông?'
          : (isDone ? 'Xong rồi, tụi mình giỏi ghê!'
            : (isToday ? (prog.done ? `Còn ${prog.total - prog.done} mục nữa thôi!` : 'Tập chung với mình nha!')
              : (date < todayISO() ? 'Buổi này tụi mình lỡ mất rồi.' : 'Buổi này mình tập mấy bài này nè.')))),
      title: isSkippedDay ? 'Nghỉ chủ động' : (s.rest && s.moved ? 'Buổi đã dời' : (s.rest ? 'Ngày nghỉ' : esc(day.session || day.title))),
      sub: isRestDay ? (s.rest && !s.moved ? esc(day.title) : '') : (s.moved ? `Dời từ ${wdShort(s.src)} ${dm(s.src)}` : (day.title !== day.session ? esc(day.title) : '')),
      countdown: range.isTet
        ? (daysLeft > 0 ? `${daysLeft} ngày nữa là Tết` : 'Mùng 1 Tết')
        : (leftDays > 0 ? `Còn ${leftDays} ngày` : 'Ngày cuối lịch'),
      cta: isRestDay ? '' : (isDone
        ? `<button type="button" class="btn primary" data-action="summary-sheet">Xem tổng kết</button>`
        : `<button type="button" class="btn primary" data-action="${day.kind === 'yoga' ? 'yoga-start' : 'train-open'}">${UI.icon('play')} ${prog && prog.done ? 'Tập tiếp' : 'Vào buổi tập'}</button>`),
    });
    if (isToday && date >= '2027-02-07' && !activeProgram()) {
      h += `<div class="missed-banner"><div class="mb-title">Sẵn sàng cho lịch tập tiếp theo?</div>
        <div class="mb-sub">Xem lại 8 tuần vừa rồi, app gợi ý lịch kế tiếp theo kết quả của bạn.</div>
        <div class="mb-actions"><button type="button" class="btn primary sm" data-action="chapter-open">Xem tổng kết</button><button type="button" class="btn primary sm" data-action="open-wizard">Tạo lịch tiếp theo</button></div></div>`;
    }
    // Ghi chú
    const notes = [];
    if (day && day.session !== 'Nghỉ') notes.push(...day.notes);
    if (cal.notes && (!day || cal.date !== day.date)) notes.push(...cal.notes.filter(n => /ảnh|cân/i.test(n)));
    if (s.rest && day) notes.push(...day.notes);
    [...new Set(notes)].forEach(n => { h += `<div class="note">${UI.icon('note')}<span>${esc(n)}</span></div>`; });

    // Số đo & ảnh (theo ngày lịch, không theo buổi)
    if (cal.measure) h += renderMeasureCard(date);
    if (cal.photo) h += renderPhotoCard(date);

    if (!isRestDay) {
      h += renderSessionBar(date, day, mode, log);
      const showModeToggle = place === 'home' && (!progAtDate || !day.singleMode);
      if (showModeToggle) h += `<div class="seg session-tools" role="group" aria-label="Dụng cụ">${Object.entries(MODES).map(([k, v]) => `<button data-action="mode" data-mode="${k}" aria-pressed="${mode === k}">${v}</button>`).join('')}</div>`;
      h += `<div class="session-list">${day.blocks.map((b, i) => (BLOCK_RENDERERS[b.type] ? renderRow(date, i, b, mode, log) : '')).join('')}</div>`;
      const lightBtn = place === 'yoga' && day.canLight && !(log && (log.done || Object.values(log.chk || {}).some(Boolean)))
        ? `<button type="button" class="link" data-action="yoga-light" data-date="${day.date}" aria-pressed="${!!day.light}">${day.light ? 'Về buổi thường' : (date === todayISO() ? 'Hôm nay tập nhẹ' : 'Tập nhẹ ngày này')}</button>` : '';
      const skipBtn = !(log && log.done) ? `<button type="button" class="link quiet" data-action="skip-today-sheet" data-date="${date}">${isToday ? 'Hôm nay không tập được' : 'Không tập buổi này'}</button>` : '';
      const doneBtn = log && log.done ? '<button type="button" class="link quiet" data-action="undone">Bỏ đánh dấu đã tập</button>' : '<button type="button" class="link" data-action="finish">Đã tập xong rồi</button>';
      h += `<div class="ses-links">${doneBtn}${lightBtn}${skipBtn}</div>`;
    } else if (isSkippedDay) {
      const reasonTxt = skippedInfo.reason === 'tired' ? 'Mệt, nghỉ để cơ thể hồi phục.' : 'Bận việc, nghỉ chủ động hôm nay.';
      h += `<div class="card"><div class="blk-title">${UI.icon('bed')} ${esc(reasonTxt)}</div>
        <div class="blk-sub" style="margin-top:4px">Giữ đủ đạm và uống đủ nước. Mai xem lịch tập tiếp bình thường!</div>
        <button type="button" class="link" style="margin-top:6px" data-action="unskip" data-date="${date}">Khôi phục buổi tập hôm nay</button></div>`;
    } else {
      const restText = day && day.blocks[0] && day.blocks[0].text ? day.blocks[0].text : 'Nghỉ ngơi, đi bộ nhẹ nếu muốn.';
      h += `<div class="card"><div class="blk-title">${UI.icon('bed')} ${esc(restText)}</div>
        <div class="blk-sub">Ngủ đủ và ăn đủ đạm cũng là tập.</div></div>`;
    }

    if (isToday) h += renderMissedBanner(date);
    if (isRestDay) h += renderExtras(date);
    if (isToday && circlesOn) h += `<div id="circle-box" data-mini="1">${renderCircle(true)}</div>`;
    h += dayRows(date, isToday, isRestDay);
    return h;
  }

  function renderMissedBanner(date) {
    const missed = missedInWeek(date);
    if (!missed.length) return '';
    const missedNames = missed.map(d => `${wdShort(d)} (${sessionName(sessionFor(d))})`).join(', ');
    const opts = buildRecoveryOptions(missed, date, false);
    const best = opts[0];
    return `<div class="missed-banner">
      <div class="mb-title">Tuần này còn ${missed.length} buổi chưa tập</div>
      <div class="mb-sub">${esc(missedNames)}. Nên: ${esc(best.title.charAt(0).toLowerCase() + best.title.slice(1))}</div>
      <div class="mb-actions">
        <button type="button" class="btn primary sm" data-action="apply-recovery" data-missed="${esc(missed.join(','))}" data-from="${date}" data-mode="${best.mode}">Xếp lại như trên</button>
        <button type="button" class="btn sm" data-action="recovery-sheet" data-missed="${esc(missed.join(','))}" data-from="${date}">Cách khác</button>
      </div>
    </div>`;
  }

  // Cách tập: từng bước, nhóm cơ, lỗi hay gặp. Mở ra thì giữ nguyên khi vẽ lại
  function cueToggle(i, text, name) {
    if (!text) return '';
    const info = name ? getInfo(name) : null, open = TRN.cue;
    const muscles = ((info && info.muscles) || []).map(x => `<span class="mtag">${esc(x)}</span>`).join('');
    return `<button type="button" class="trn-how" data-action="cue" data-target="cue-${i}" aria-expanded="${open}">Cách tập ${UI.icon('chevronDown')}</button>
      <div class="cue-wrap${open ? ' open' : ''}" id="cue-${i}"><div class="cue-inner">${cueList(text)}${info && info.mistakes ? `<div class="mistake">${esc(info.mistakes)}</div>` : ''}${muscles ? `<div class="muscles">${muscles}</div>` : ''}${info ? listenBtn(name) : ''}</div></div>`;
  }

  // Mọi thứ cần biết về một bài trong buổi: biến thể, số hiệp đã ghi, mục tiêu
  function exView(i, b, mode, log) {
    let v = variantOf(b, mode);
    const entry = log && log.ex[i];
    // Ngày đã có log thì luôn hiển thị theo tên bài đã tập trong log
    if (entry && entry.name && entry.name !== v.name && Array.isArray(entry.sets) && entry.sets.some(x => x && (x.ok || x.w || x.r))) {
      const logCat = CATALOG[entry.name] || {};
      v = Object.assign({}, v, {
        name: entry.name,
        reps_min: entry.reps_min ?? v.reps_min,
        reps_max: entry.reps_max ?? v.reps_max,
        reps_mode: entry.reps_mode || v.reps_mode,
        per_side: logCat.per_side !== undefined ? !!logCat.per_side : v.per_side,
      });
    }
    const isHold = v.reps_mode === 'hold_sec', isAmrap = v.reps_mode === 'amrap_leave_in_reserve';
    const sets = Array.from({ length: v.sets }, (_, k) => (entry && entry.sets[k]) || { w: '', r: '', ok: false, m: null });
    const range = v.reps_min === v.reps_max ? String(v.reps_min) : `${v.reps_min}–${v.reps_max}`, side = v.per_side ? '/bên' : '';
    return {
      v, sets, isHold, isAmrap, range,
      isBW: isHold || isAmrap || !!(CATALOG[v.name] && CATALOG[v.name].start_ratio === null),
      doneCount: sets.filter(x => x.ok).length, now: sets.findIndex(x => !x.ok),
      target: isHold ? `${v.sets} hiệp, giữ ${range} giây${side}` : (isAmrap ? `${v.sets} hiệp, tối đa chừa ${esc(b.leave_in_reserve || '1–2')} lần` : `${v.sets}×${range}${side}`),
    };
  }
  // Các động tác có hình trong một mục, để chiếu trong phòng tập và làm ảnh nhỏ
  // Khởi động: động tác chọn theo bài trong buổi, chỗ đang đau và máy có ở phòng gym (warmup.js)
  const warmCache = new WeakMap();
  function warmPlan(b) {
    const day = [TRN.date, curDate].map(d => d && (sessionFor(d) || {}).day).find(d => d && d.blocks.includes(b)), prog = day && programForDate(day.date), pain = (prog ? prog.params.limitations : S.profile.limitations) || [];
    const key = JSON.stringify([b.minutes, b.cue, pain, !!day]), old = warmCache.get(b);
    if (old && old.key === key) return old.plan;
    const pat = day ? day.blocks.filter(x => x.type === 'exercise').map(x => (CATALOG[variantOf(x, modeFor(day.date)).name] || {}).pattern) : [];
    const plan = WARM.build({ minutes: b.minutes || 5, kind: WARM.kindOf(pat), machine: WARM.machineOf(b.cue), gym: placeOf(prog) === 'gym', limitations: pain });
    warmCache.set(b, { key, plan });
    return plan;
  }
  function blockNames(b, mode) {
    if (b.type === 'warmup') return warmPlan(b).moves.map(m => ({ name: m.name, right: `${m.secs >= 120 ? `${Math.round(m.secs / 60)} phút` : `${m.secs} giây`}${m.side ? ' mỗi bên' : ''}` }));
    if (b.type === 'exercise') return [{ name: variantOf(b, mode).name }];
    if (b.type === 'circuit') return (b[mode] || b.one_dumbbell || []).map(x => ({ name: x.name, right: `${x.reps} ${x.unit}${x.per_side ? '/bên' : ''}` }));
    if (b.type === 'abs') return parseAbsItems(b.text).filter(x => x.name).map(x => ({ name: x.name, right: x.raw.slice(x.name.length).trim(), secs: x.secs, side: x.perSide }));
    if (b.type === 'cooldown') return STRETCH_STEPS.map(n => ({ name: n }));
    if (b.type === 'cardio') return (b.name && getInfo(b.name) ? [b.name] : intervalNames(b)).map(n => ({ name: n }));
    if (b.type === 'yoga_flow') return poseRows(b.steps || []).map(r => ({ name: r.pose, pose: true, right: `${r.time}${r.prop && YDATA.propLabels[r.prop.id] ? `, dùng ${YDATA.propLabels[r.prop.id].toLowerCase()}` : ''}` }));
    return [];
  }
  const PART_ICONS = { breath: 'heart', warmup: 'flame', flow: 'lotus', peak: 'target', cooldown: 'moon' };
  const isInterval = b => b.type === 'cardio' && /\d+\s*\/\s*\d+\s*×/.test(b.text || '');
  function blockTitle(b, mode) {
    const n = blockNames(b, mode).length;
    switch (b.type) {
      case 'warmup': return ['Khởi động', `${b.minutes || 5} phút, ${n} động tác`, 'flame'];
      case 'cooldown': return ['Giãn cơ', `${b.minutes || 5} phút, ${n} tư thế`, 'lotus'];
      case 'abs': return ['Bụng', `${(String(b.text).match(/^(\d+ (?:vòng|hiệp))/) || [, '1 lượt'])[1]}, ${n} động tác`, 'target'];
      case 'cardio': return ['Cardio', b.text, 'heart'];
      case 'circuit': return [`Tập xoay vòng`, `${b.rounds} vòng, ${n} bài`, 'flame'];
      default: return [b.title || 'Chuỗi tư thế', `${n} tư thế${b.minutes ? `, ${b.minutes} phút` : ''}`, PART_ICONS[b.part] || 'lotus'];
    }
  }
  // Một hàng trong danh sách của buổi. Chạm vào thì mở màn tập ở đúng mục đó
  function renderRow(date, i, b, mode, log) {
    const n = blockCount(i, b, mode, log), full = n.done >= n.total;
    let title, sub, icon;
    if (b.type === 'exercise') {
      const x = exView(i, b, mode, log), ws = x.sets.map(y => parseNum(y.w)).filter(y => y !== null);
      title = x.v.name; sub = `${x.target}${ws.length && !x.isBW ? `, ${fmt(Math.max(...ws))} kg` : ''}${x.v.superset_with_next ? ', làm liền bài dưới' : ''}`;
    } else [title, sub, icon] = blockTitle(b, mode);
    const first = b.type === 'exercise' ? { name: title } : blockNames(b, mode).find(x => (x.pose ? poseMedia(x.name) : getMedia(x.name)));
    const pic = first ? (first.pose ? poseThumb(first.name) : exThumb(first.name)) : UI.icon(icon);
    return `<button type="button" class="xrow${full ? ' done' : ''}" id="row-${i}" data-action="train-open" data-block="${i}">
      <span class="xr-pic">${pic}</span>
      <span class="xr-t"><b>${esc(title)}</b><span>${esc(sub)}</span></span>
      <span class="xr-n">${full ? `${UI.icon('check')}<span class="sr-only">Đã xong</span>` : (n.done ? `${n.done}/${n.total}` : UI.icon('chevronRight'))}</span>
    </button>`;
  }

  // Một bài tập tạ hoặc tay không: hiệp đang làm phóng to, các hiệp khác thu nhỏ
  function renderExercise(date, i, b, next, mode, phase, log, firstWeighted) {
    const { v, sets, isHold, isAmrap, isBW, range, now, target } = exView(i, b, mode, log);
    const m = getMedia(v.name), rest = v.superset_with_next ? 'làm liền bài sau' : (v.rest ? `nghỉ ${esc(v.rest)}` : '');
    const sug = isHold ? null : suggestion(mode, v, date, phase);
    const gym = isGymDate(date);
    const hint = isBW ? '' : (gym ? (b.start_weight_hint_full_kit || b.start_weight_hint_one_dumbbell) : (mode === 'one_dumbbell' ? b.start_weight_hint_one_dumbbell : ''));
    let sugHtml = '';
    if (sug) sugHtml = `<div class="sugg ${sug.kind}">${esc(sug.text)}</div>`;
    else if (hint) sugHtml = `<div class="sugg">${/^gợi ý/i.test(hint) ? '' : 'Gợi ý khởi điểm: '}${esc(hint)}</div>`;

    const repUnit = isHold ? 'giây' : 'lần';
    let prevW = sug && sug.weight ? fmt(sug.weight) : (hint && parseHintKg(hint) ? fmt(parseHintKg(hint)) : '');
    const rows = sets.map((x, k) => {
      const wPh = prevW, big = k === now;
      if (x.w) prevW = x.w;
      const other = x.ok && x.m && x.m !== mode ? `<div class="othermode">(${MODES[x.m]})</div>` : '';
      // Ô đang làm hiện sẵn đúng con số sẽ được ghi khi bấm Xong hiệp
      const rPh = isAmrap ? 'tối đa' : (big ? String(isHold ? v.reps_max : v.reps_min) : range);
      const input = f => (f === 'w'
        ? `<input inputmode="decimal" enterkeyhint="next" aria-label="Tạ hiệp ${k + 1}" data-field="w" data-block="${i}" data-set="${k}" value="${esc(x.w)}" placeholder="${esc(wPh || (big ? '0' : ''))}">`
        : `<input inputmode="numeric" enterkeyhint="done" aria-label="${isHold ? 'Số giây' : 'Số lần'} hiệp ${k + 1}" data-field="r" data-block="${i}" data-set="${k}" value="${esc(x.r)}" placeholder="${esc(rPh)}">`);
      if (!big) {
        return `<div class="set ${isBW ? 'bw' : ''} ${x.ok ? 'ok' : ''}">
          <div class="lbl">Hiệp ${k + 1}${other}</div>
          ${isBW ? '' : `<div class="field">${input('w')}<span class="unit">kg</span></div>`}
          <div class="field">${input('r')}<span class="unit">${repUnit}</span></div>
          <input type="checkbox" class="check" aria-label="Xong hiệp ${k + 1}" data-action="set-tick" data-block="${i}" data-set="${k}" ${x.ok ? 'checked' : ''}>
        </div>`;
      }
      const num = (f, unit) => `<div class="num"><button type="button" data-action="step" data-f="${f}" data-dir="-1" aria-label="Bớt ${unit}">−</button><label>${input(f)}<span>${unit}</span></label><button type="button" data-action="step" data-f="${f}" data-dir="1" aria-label="Thêm ${unit}">+</button></div>`;
      const lr = Array.isArray(x.lr) ? x.lr : [false, false], curW = parseNum(x.w || wPh);
      return `<div class="set now" data-block="${i}" data-set="${k}">
          <div class="now-h"><b>Hiệp ${k + 1}</b><span>${isAmrap ? 'Làm tối đa' : `Mục tiêu ${range} ${repUnit}${v.per_side ? ' mỗi bên' : ''}`}</span></div>
          <div class="nums${isBW ? ' one' : ''}">${isBW ? '' : num('w', 'kg')}${num('r', repUnit)}</div>
          ${!isBW && mode === 'one_dumbbell' ? `<div class="plates" id="pl-${i}-${k}">${renderPlateSVG(curW) || esc(platesText(curW))}</div>` : ''}
          ${v.per_side ? `<div class="sides" role="group" aria-label="Bên đã làm của hiệp ${k + 1}">${['Bên trái', 'Bên phải'].map((l, sd) => `<button type="button" data-action="set-lr" data-block="${i}" data-set="${k}" data-side="${sd}" aria-pressed="${!!lr[sd]}">${lr[sd] ? UI.icon('check') : ''}${l}</button>`).join('')}</div>` : ''}
        </div>`;
    }).join('');

    let warm = '';
    if (firstWeighted && !isBW && !sets.some(x => x.ok)) {
      const workW = parseNum(sets[0].w) || (sug && sug.weight) || parseHintKg(hint);
      const w50 = nearestStepKg(workW ? workW * 0.5 : null, mode);
      const w75 = nearestStepKg(workW ? workW * 0.75 : null, mode);
      const wu = (log && log.warmup) || [false, false];
      warm = `<div class="warmup-sets" id="wu-${i}">
        <div class="wu-title">Làm nóng trước, tạ nhẹ thôi</div>
        <label class="warmup-row"><input type="checkbox" class="check" data-action="warmup" data-wk="0" ${wu[0] ? 'checked' : ''}> <span>10 lần với <span id="wu-w50-${i}">${w50 ? fmt(w50) + ' kg' : '~50% tạ'}</span></span></label>
        <label class="warmup-row"><input type="checkbox" class="check" data-action="warmup" data-wk="1" ${wu[1] ? 'checked' : ''}> <span>5 lần với <span id="wu-w75-${i}">${w75 ? fmt(w75) + ' kg' : '~75% tạ'}</span></span></label>
      </div>`;
    }
    const dayObj = getDay(date), prog = programForDate(date);
    let more = `${now >= 0 && !isHold ? `<button type="button" class="link quiet" data-action="coach-pace">Nhịp đếm: <span data-pace-lbl>${PACE_LBL[S.coach.pace]}</span></button>` : ''}${sug && sug.kind === 'harder' ? `<button type="button" class="link quiet" data-action="tempo" data-block="${i}">Dẫn nhịp 3-2-1</button>` : ''}`;
    if (prog && dayObj && dayObj.sessionKey && date >= todayISO()) {
      const slot = dayObj.blocks.slice(0, i).filter(x => x.type === 'exercise').length, curWk = currentWeekOf(prog);
      const at = `data-prog="${esc(prog.id)}" data-block-idx="${dayObj.blockIndex}" data-sess="${esc(dayObj.sessionKey)}" data-slot="${slot}"`;
      more += `<button type="button" class="link quiet" data-action="swap-ex-sheet" ${at} data-week="${Math.max(dayObj.week, curWk)}">Đổi bài khác</button>
        <button type="button" class="link quiet" data-action="exclude-ex" data-name="${esc(v.name)}" ${at} data-week="${curWk}">Không tập bài này nữa</button>`;
    }
    return `<h2 class="trn-name">${esc(v.name)}</h2>
        <div class="trn-sub">${target}${rest ? `, ${rest}` : ''}</div>
        ${cueToggle(i, m ? m.cue : (b.cue || (getInfo(v.name) || {}).cue), v.name)}
        ${sugHtml}${warm}
        <div class="sets">${rows}</div>
        ${more ? `<div class="trn-more">${more}</div>` : ''}`;
  }
  // Nấc tạ kế tiếp lên hoặc xuống: phòng gym theo máy, ở nhà theo bánh tạ đang có
  function stepKg(name, cur, dir) {
    const st = weightStepOf(name, cur, curDate);
    if (st) return dir > 0 ? (st.next || cur) : (st.prev || cur);
    if (modeFor(curDate) === 'one_dumbbell' && !isGymDate(curDate)) {
      const all = WEIGHTS.steps.map(x => x.kg).sort((a, b) => a - b);
      return dir > 0 ? (all.find(x => x > cur) || cur) : (all.filter(x => x < cur).pop() || cur);
    }
    const by = ((CATALOG[name] || {}).requires || []).some(x => /barbell/.test(x)) ? 2.5 : 1;
    return Math.max(0, cur + dir * by);
  }
  function onStep(el) {
    const f = el.dataset.f, dir = +el.dataset.dir, inp = el.closest('.num').querySelector('input');
    const { v } = exView(TRN.i, sessionFor(curDate).day.blocks[TRN.i], modeFor(curDate), getLog(curDate, false));
    const cur = parseNum(inp.value || inp.placeholder) || 0;
    inp.value = f === 'w' ? (stepKg(v.name, cur, dir) > 0 ? fmt(stepKg(v.name, cur, dir)) : '') : String(Math.max(0, cur + dir * (v.reps_mode === 'hold_sec' ? 5 : 1)));
    buzz(8);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // ---------- Khối yoga ----------
  // Gộp các lượt của cùng một tư thế thành một dòng
  function poseRows(steps) {
    const map = new Map();
    steps.forEach(s => {
      if (s.kind === 'rest' || !s.pose) return;
      const r = map.get(s.pose) || { pose: s.pose, n: 0, sided: false, total: 0, secs: s.secs, same: true, prop: s.prop };
      r.n++; r.total += s.secs; r.sided = r.sided || !!s.side; r.same = r.same && r.secs === s.secs;
      map.set(s.pose, r);
    });
    return [...map.values()].map(r => {
      const rounds = r.sided ? r.n / 2 : r.n;
      const time = !r.same ? `Tổng ${durText(r.total)}` : `${durText(r.secs)}${r.sided ? ' mỗi bên' : ''}${rounds > 1 ? `, ${Math.round(rounds)} lượt` : ''}`;
      return Object.assign(r, { time });
    });
  }
  // Danh sách động tác trong một mục. Chạm vào dòng nào thì người mẫu ở trên tập động tác đó
  function demoList(b, mode) {
    const list = blockNames(b, mode), sel = TRN.sel || (list[0] || {}).name;
    return `<div class="dm-list">${list.map(x => {
      const info = x.pose ? POSES[x.name] : getInfo(x.name), on = x.name === sel, label = x.name.replace(/\s*\([^)]*\)$/, '').replace(/^./, c => c.toUpperCase());
      return `<div class="dm${on ? ' on' : ''}"><button type="button" class="xrow sm" data-action="train-pic" data-name="${esc(x.name)}" aria-expanded="${on}"><span class="xr-pic">${x.pose ? poseThumb(x.name) : exThumb(x.name)}</span><span class="xr-t"><b>${esc(label)}</b>${x.right ? `<span>${esc(x.right)}</span>` : ''}</span></button>
        ${on && info && info.cue ? `<p>${esc(info.cue)}</p>` : ''}${x.secs ? `<button type="button" class="btn sm" data-action="abs-timer" data-label="${esc(x.name)}" data-secs="${x.secs}" data-side="${x.side ? 1 : 0}">Bấm giờ ${x.secs} giây${x.side ? ', hai bên' : ''}</button>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function renderYogaFlow(date, i, b, log) {
    const [t, sub] = blockTitle(b, modeFor(date));
    return `<h2 class="trn-name">${esc(t)}</h2><div class="trn-sub">${esc(sub)}</div>${demoList(b, modeFor(date))}`;
  }
  function renderCircuit(date, i, b, mode, log) {
    const [t, sub] = blockTitle(b, mode);
    return `<h2 class="trn-name">${t}</h2><div class="trn-sub">${sub}. Làm liền các bài, nghỉ ${esc(b.rest_between_rounds)} giữa các vòng.</div>
      ${demoList(b, mode)}${b.cue ? `<p class="trn-note">${esc(b.cue)}</p>` : ''}`;
  }

  function parseAbsItems(text) {
    if (!text) return [];
    const part = text.includes(':') ? text.split(':', 2)[1] : text;
    return part.split('·').map(seg => {
      const s = seg.trim();
      const name = MEDIA_KEYS_DESC.find(k => s.startsWith(k)) || null;
      const m = s.match(/(\d+)(?:[–-](\d+))?\s*s(\/bên)?/i);
      const secs = m ? Number(m[2] || m[1]) : 0;
      return { raw: s, name, secs, perSide: !!(m && m[3]) };
    });
  }

  function renderSimpleBlock(date, i, b, log) {
    const mode = modeFor(date), [t, sub] = blockTitle(b, mode);
    let body = '';
    if (b.type === 'warmup') {
      body = demoList(b, mode);
    } else {
      body = demoList(b, mode);
      if (b.type === 'cardio' && b.cue && !blockNames(b, mode).length) body = `<p class="trn-note">${esc(b.cue)}</p>`;
    }
    return `<h2 class="trn-name">${t}</h2><div class="trn-sub">${esc(sub)}</div>${body}`;
  }

  // ===================== Màn tập: mỗi lúc một mục, người mẫu và Tin đứng ngay trong phòng =====================
  const TRN = { on: false, date: '', i: 0, pic: '', sel: '', cue: false };
  const trainDay = () => { const s = sessionFor(TRN.date); return s && !s.rest ? s.day : null; };
  const trainDone = i => { const n = blockCount(i, trainDay().blocks[i], modeFor(TRN.date), getLog(TRN.date, false)); return n.done >= n.total; };
  const trainList = () => trainDay().blocks.map((b, i) => (BLOCK_RENDERERS[b.type] ? i : -1)).filter(i => i >= 0);
  // Mục chưa xong kế tiếp, hết phía sau thì quay lại phần còn sót phía trước
  const trainNext = from => { const l = trainList().filter(i => i !== from && !trainDone(i)), a = l.find(i => i > from); return a === undefined ? (l.length ? l[0] : -1) : a; };
  function trainOpen(i) {
    const s = sessionFor(curDate);
    if (!s || s.rest || !s.day) return;
    TRN.date = curDate;
    const start = i === undefined;
    if (start) { const first = trainList().find(x => !trainDone(x)); i = first === undefined ? trainList()[0] : first; }
    unlockAudio();
    if (start) { keepAwake(true); startMusic('train'); }
    if (!TRN.on) { TRN.on = true; document.body.classList.add('training'); $('#train').hidden = false; pushScreen({ trn: 1 }); }
    trainGo(i); syncMusic(); syncCoachButtons();
    if (HELP) HELP.train('train');
  }
  function trainClose(fromBack) {
    if (!TRN.on) return;
    TRN.on = false; TRN.pic = '';
    document.body.classList.remove('training');
    if (VOX) VOX.stopFollow();
    HLV.hush('read');
    $('#train').hidden = true; $('#trn-stage').innerHTML = '';
    if (!fromBack && history.state && history.state.trn) popScreen();
    syncMusic();
  }
  // Nút Back: đang chạy đồng hồ dẫn thì chỉ tắt đồng hồ, không thì đóng màn tập. Lần lùi do chính app gọi (selfBack) thì bỏ qua
  let selfBack = false;
  const pushScreen = st => { try { history.pushState(st, ''); } catch (e) { /* trình duyệt chặn */ } };
  const popScreen = () => { selfBack = true; history.back(); };
  window.addEventListener('popstate', () => {
    if (selfBack) { selfBack = false; if (TRN.on) pushScreen({ trn: 1 }); else if (iv.on) pushScreen({ iv: 1 }); return; }
    if (HELP && HELP.on() === 'tour') { HELP.off(); if (TRN.on) pushScreen({ trn: 1 }); return; }
    if (iv.on) { if (TRN.on) pushScreen({ trn: 1 }); const f = iv.opts.onStop; stopInterval(); if (f) f(); return; }
    trainClose(true);
  });
  function trainGo(i) {
    TRN.i = i; TRN.sel = ''; TRN.cue = false;
    if (VOX) VOX.stopFollow();
    trainSync();
    $('#trn-scroll').scrollTop = 0;
    if (HELP && trainDay().blocks[i].type === 'exercise') HELP.train('set');
  }
  function trainSync() {
    const day = trainDay(), date = TRN.date, mode = modeFor(date), log = getLog(date, false);
    if (!day || !day.blocks[TRN.i] || !BLOCK_RENDERERS[day.blocks[TRN.i].type]) { trainClose(); return; }
    const i = TRN.i, b = day.blocks[i], all = trainList(), at = all.indexOf(i);
    $('#trn-segs').innerHTML = all.map(x => `<button type="button" class="${trainDone(x) ? 'ok' : ''}" data-action="train-go" data-block="${x}" ${x === i ? 'aria-current="step"' : ''} aria-label="${esc(b.type && day.blocks[x].type === 'exercise' ? variantOf(day.blocks[x], mode).name : blockTitle(day.blocks[x], mode)[0])}"></button>`).join('');
    $('#trn-count').textContent = `${at + 1}/${all.length}`;
    $('#trn-prev').disabled = at <= 0; $('#trn-next').disabled = at >= all.length - 1;
    const names = blockNames(b, mode), cur = b.type === 'exercise' ? { name: exView(i, b, mode, log).v.name } : (names.find(x => x.name === TRN.sel) || names[0]);
    trainStage(cur, b.type);
    const firstWeighted = b.type === 'exercise' ? isFirstWeightedAt(day.blocks, i, mode) : false;
    $('#trn-body').innerHTML = BLOCK_RENDERERS[b.type](date, i, b, day.blocks, mode, (getDay(date) || {}).phase, log, firstWeighted);
    $('#trn-foot').innerHTML = trainFoot(i, b, mode, log);
  }
  function trainStage(cur, type) {
    const key = cur ? cur.name : type, box = $('#trn-stage');
    if (TRN.pic === key) return;
    TRN.pic = key;
    const m = cur && (cur.pose ? poseMedia(cur.name) : getMedia(cur.name));
    const anim = !cur ? 'jack' : (cur.pose ? yogaAnim(cur.name).anim : BUDDY.animFor(cur.name, CATALOG));
    box.classList.toggle('solo', !m);
    box.innerHTML = `${m ? clipHtml(m, cur.name) : ''}${buddyCanvas(anim, 'trn-buddy', 'train')}`;
    BUDDY.sync(box);
  }
  function trainFoot(i, b, mode, log) {
    const main = (act, label) => `<button type="button" class="btn primary" data-action="${act}" data-block="${i}">${label}</button>`;
    const side = (act, label, attr = '') => `<button type="button" class="btn" data-action="${act}" data-block="${i}" ${attr}>${label}</button>`;
    if (trainDone(i)) {
      const nx = trainNext(i);
      if (nx >= 0) return main('train-next', nx > i ? 'Bài tiếp theo' : 'Làm nốt phần còn lại');
      return log && log.done ? main('summary-sheet', 'Xem tổng kết') : main('finish', 'Hoàn thành buổi tập');
    }
    if (b.type === 'exercise') {
      const x = exView(i, b, mode, log);
      const help = x.isHold ? side('abs-timer', `Bấm giờ ${Number(x.v.reps_max) || 35}s`, `data-label="${esc(x.v.name)}" data-secs="${Number(x.v.reps_max) || 35}" data-side="${x.v.per_side ? 1 : 0}"`) : side('coach-set-start', `${UI.icon('sound')} Đếm giúp`);
      return help + main('train-set', `Xong hiệp ${x.now + 1}`);
    }
    if (b.type === 'circuit') return main('train-set', `Xong vòng ${((log && log.rounds[i]) || 0) + 1}`);
    if (b.type === 'cooldown') return side('train-set', 'Đã xong') + main('cooldown-timer', 'Dẫn giãn cơ').replace('<button', `<button data-min="${b.minutes || 5}"`);
    if (b.type === 'warmup') return side('train-set', 'Đã xong') + main('warm-timer', `${UI.icon('play')} Dẫn khởi động`);
    if (isInterval(b)) return side('train-set', 'Đã xong') + main('interval', 'Bấm giờ tập');
    if (b.type === 'yoga_flow') return side('train-set', 'Đã xong') + main('yoga-start', 'Dẫn phần này');
    return main('train-set', `Xong ${blockTitle(b, mode)[0].toLowerCase()}`);
  }
  // Nút lớn dưới màn: ghi hiệp, vòng hoặc cả mục, xong mục thì tự sang mục kế
  function trainSet() {
    const i = TRN.i, b = trainDay().blocks[i];
    if (b.type === 'exercise') { const row = $('#trn-body .set.now'); if (row) completeSet(i, +row.dataset.set, row); return; }
    if (b.type === 'circuit') { onRound(i, ((getLog(curDate, true).rounds[i]) || 0) + 1); return; }
    onChk(i, true);
  }
  function trainAdvance(i, to) {
    if (!TRN.on || TRN.i !== i) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    setTimeout(() => { if (!TRN.on || TRN.i !== i) return; const n = to === undefined ? trainNext(i) : to; if (n >= 0) trainGo(n); }, 420);
  }
  // Xong một hiệp: cặp bài làm liền thì qua lại giữa hai bài, không thì hết hiệp mới sang bài kế
  function trainAfterSet(i, v, full) {
    if (!TRN.on) return;
    const blocks = trainDay().blocks, prev = blocks[i - 1];
    if (v.superset_with_next && blocks[i + 1] && !trainDone(i + 1)) trainAdvance(i, i + 1);
    else if (prev && prev.type === 'exercise' && variantOf(prev, modeFor(TRN.date)).superset_with_next && !trainDone(i - 1)) trainAdvance(i, i - 1);
    else if (full) trainAdvance(i);
  }
  // Dẫn hết một mục trong màn tập thì mục đó tự được ghi xong
  const doneBlock = i => ({ onDone: () => { if (TRN.on && TRN.i === i) onChk(i, true); } });
  function onChk(i, on) {
    buzz(15);
    getLog(curDate, true).chk[i] = on;
    save(); updateBlock(curDate, i); updateSessionBar(curDate); updateHabitsSection(curDate);
    if (on) trainAdvance(i);
  }
  function onRound(i, n) {
    unlockAudio(); buzz(15);
    const log = getLog(curDate, true), b = sessionFor(curDate).day.blocks[i];
    log.rounds[i] = n;
    save(); updateBlock(curDate, i); updateSessionBar(curDate);
    if (n < b.rounds) { keepAwake(true); startRest(secondsOf(b.rest_between_rounds), `Nghỉ giữa vòng, tiếp theo vòng ${n + 1}/${b.rounds}`, { round: n + 1, rounds: b.rounds }); }
    else trainAdvance(i);
  }

  function renderSessionNote(date) {
    const n = S.notes[date] || {};
    return `<div class="card">
      <div class="rpe-row">${RPE_OPTS.map(o => `<button type="button" class="rpe-btn" data-action="rpe" data-date="${date}" data-feel="${o.key}" aria-pressed="${n.feel === o.key}">${o.label}</button>`).join('')}</div>
      <textarea class="note-area" data-note-date="${date}" placeholder="Ghi nhanh cảm giác hôm nay (vd: vai hơi mỏi, hít đất gác chân lên ghế...)">${esc(n.text || '')}</textarea>
    </div>`;
  }

  function renderMeasureCard(date) {
    const m = S.measures[date] || {};
    return `<div class="card">
      <div class="blk-title">${UI.icon('scale')} Cân và đo vòng bụng</div>
      <div class="blk-sub">Sau khi đi vệ sinh, trước khi ăn. Thước ngang rốn, thở ra bình thường.</div>
      <div class="inline-inputs">
        <label>Cân nặng (kg)<div class="field"><input inputmode="decimal" data-measure="weight" data-date="${date}" value="${esc(m.weight ?? '')}"><span class="unit">kg</span></div></label>
        <label>Vòng bụng (cm)<div class="field"><input inputmode="decimal" data-measure="waist" data-date="${date}" value="${esc(m.waist ?? '')}"><span class="unit">cm</span></div></label>
      </div></div>`;
  }
  function renderPhotoCard(date) {
    const ok = !!S.photos[date];
    const after = date === '2027-02-05';
    return `<div class="card ${ok ? 'done' : ''}"><div class="blk-head">
      <div class="t"><div class="blk-title">${UI.icon('camera')} Chụp ảnh ${after ? 'kết quả' : 'tiến độ'}</div>
      <div class="blk-sub">3 góc: trước, nghiêng, sau. Lưu riêng trên máy bạn, không gửi lên mạng.</div></div>
      <input type="checkbox" class="check" aria-label="Đã chụp ảnh" data-action="photo" data-date="${date}" ${ok ? 'checked' : ''}>
    </div>
    <div class="photo-slots" id="pslots-${date}">
      ${PHOTO_ANGLES.map(a => `<div class="photo-slot" data-slot="${date}_${a.key}">
        <label style="cursor:pointer;display:block;width:100%"><span class="ps-lbl">+ ${a.label}</span>
          <input type="file" accept="image/*" data-photo-date="${date}" data-photo-angle="${a.key}" hidden>
        </label>
      </div>`).join('')}
    </div></div>`;
  }
  async function hydratePhotoSlots(date) {
    const wrap = document.getElementById(`pslots-${date}`);
    if (!wrap) return;
    try {
      const all = await listPhotoEntries();
      const map = Object.fromEntries(all.filter(x => x.date === date).map(x => [x.angle, x]));
      PHOTO_ANGLES.forEach(a => {
        const slot = wrap.querySelector(`[data-slot="${date}_${a.key}"]`);
        if (!slot) return;
        const item = map[a.key];
        if (item && item.blob) {
          const url = trackUrl(item.blob);
          slot.innerHTML = `<label style="cursor:pointer;display:block;width:100%"><img src="${url}" alt="Ảnh góc ${a.label}"><span class="ps-lbl">${a.label}</span>
              <input type="file" accept="image/*" data-photo-date="${date}" data-photo-angle="${a.key}" hidden>
            </label>
            <button type="button" class="ps-del" data-action="photo-del" data-date="${date}" data-angle="${a.key}" aria-label="Xóa ảnh ${a.label}">✕</button>`;
        }
      });
    } catch (e) { /* trình duyệt không hỗ trợ IndexedDB */ }
  }
  function renderNutrition(date) {
    const n = S.nutrition[date] || { protein: 0, water: 0, log: [] };
    const fg = goalsFor(date);
    const goalP = fg.protein;
    const goalW = fg.water;
    const pctP = Math.min(100, Math.round((n.protein / goalP) * 100));
    const pctW = Math.min(100, Math.round((n.water / goalW) * 100));
    const pDone = n.protein >= goalP;
    const wDone = n.water >= goalW;
    return `<div class="card">
      <div class="nutri-row">
        <div class="nutri-item">
          <div class="nutri-head"><span>Đạm ${pDone ? UI.icon('check') : ''}</span><span class="nv">${n.protein} / ${goalP} g</span></div>
          <div class="pbar pro ${pDone ? 'ok' : ''}"><i style="width:${pctP}%"></i></div>
          <div class="quick-adds">${PROTEIN_PRESETS.map(x => `<button type="button" class="qa-btn" data-action="nutri-add" data-date="${date}" data-p="${x.p}" data-w="0" data-lbl="${esc(x.lbl)}">${esc(x.lbl)}</button>`).join('')}</div>
          ${!pDone && date === todayISO() ? `<button type="button" class="link" data-action="food-open">Còn thiếu ${goalP - n.protein} g, ăn gì cho đủ?</button>` : ''}
        </div>
        <div class="nutri-item">
          <div class="nutri-head"><span>Nước ${wDone ? UI.icon('check') : ''}</span><span class="nv">${n.water} / ${goalW} ml</span></div>
          <div class="pbar wat ${wDone ? 'ok' : ''}"><i style="width:${pctW}%"></i></div>
          <div class="quick-adds">${WATER_PRESETS.map(x => `<button type="button" class="qa-btn" data-action="nutri-add" data-date="${date}" data-p="0" data-w="${x.w}" data-lbl="${esc(x.lbl)}">${esc(x.lbl)}</button>`).join('')}</div>
        </div>
      </div>
      ${n.log && n.log.length ? `<div class="nutri-foot"><button type="button" class="link small" data-action="nutri-undo" data-date="${date}">↩ Hoàn tác (${esc(n.log[n.log.length - 1].lbl)})</button><span class="spacer"></span><button type="button" class="link small" data-action="nutri-reset" data-date="${date}">Đặt lại</button></div>` : ''}
    </div>`;
  }

  // ---------- Gợi ý món ăn đủ đạm (danh sách món ở food.js) ----------
  let foodSeed = 1;
  const eaten = (p, lbl) => `data-action="food-eat" data-date="${todayISO()}" data-p="${p}" data-w="0" data-lbl="${esc(lbl)}"`;
  function foodSheet(fresh) {
    const date = todayISO(), n = S.nutrition[date] || { protein: 0 }, gap = goalsFor(date).protein - n.protein, top = $('#sheet').scrollTop;
    if (fresh) foodSeed = 1;
    const sg = FOOD.suggest(gap, new Date().getHours(), S.food, foodSeed), list = FOOD.allowed(S.food);
    const part = x => `${x.n > 1 || /quả|ly|hũ|chén|muỗng/.test(x.food.serve) ? x.food.serve.replace(/^1 /, `${x.n} `) : x.food.serve}`;
    openSheet(`<h3>${gap > 0 ? `Còn thiếu ${gap} g đạm` : 'Hôm nay đủ đạm rồi'}</h3>
      <div class="muted small">${gap > 0 ? (sg.split ? `Nhiều quá thì chia ra. Bữa này (${sg.label}) khoảng ${sg.aim} g là vừa.` : `Gợi ý cho ${sg.label}, chọn một trong ba.`) : 'Ăn thêm cũng được, nhưng không cần cố.'}</div>
      ${sg.sets.length ? `<div class="food-sets">${sg.sets.map(s => `<div class="food-set"><p>${s.items.map(x => `<b>${x.food.name}</b><span>${part(x)}</span>`).join('')}</p><button type="button" class="btn" ${eaten(s.p, s.items.map(x => x.food.name).join(', '))}>Đã ăn<small>+${s.p} g</small></button></div>`).join('')}</div>
      <div class="ses-links"><button type="button" class="link" data-action="food-more">Gợi ý khác</button></div>` : (gap > 0 ? '<div class="warn-box">Không còn món nào hợp với lựa chọn bên dưới.</div>' : '')}
      <div class="wiz-field"><span>Cần tránh</span><div class="chip-wrap">${Object.entries(FOOD.AVOID).map(([k, a]) => `<button type="button" class="chip" data-action="food-avoid" data-val="${k}" aria-pressed="${!!S.food[k]}">${a.label}</button>`).join('')}</div></div>
      <div class="wiz-field"><span>Ghi nhanh một món</span><div class="food-list">${list.map(f => `<button type="button" ${eaten(f.p, f.name)}><b>${f.name}</b><span>${f.serve}</span><i>+${f.p} g</i></button>`).join('')}</div></div>
      <div class="muted small">Số gam đạm là ước tính. Có bệnh thận hoặc đang ăn theo chỉ định thì hỏi bác sĩ trước khi ăn nhiều đạm.</div>
      <div class="actions"><button type="button" class="btn ghost" data-action="close-sheet">Đóng</button></div>`);
    $('#sheet').scrollTop = fresh ? 0 : top;
  }

  // ---------- Tổng kết chặng và gợi ý lịch kế tiếp ----------
  function chapterStats(r = activeRange(todayISO())) {
    const t = todayISO(), end = t < r.end ? t : r.end, days = [];
    for (let d = r.start; d <= end; d = addDays(d, 1)) days.push(d);
    const plan = days.filter(d => { const s = sessionFor(d); return s && !s.rest || (S.logs[d] && S.logs[d].done); }), done = days.filter(d => S.logs[d] && S.logs[d].done);
    const inR = d => d >= r.start && d <= end, rows = setRows().filter(x => inR(x.date)), vol = days.reduce((a, d) => { const v = sessionVolume(d); return { kg: a.kg + v.volumeKg, sets: a.sets + v.setsDone }; }, { kg: 0, sets: 0 });
    const span = k => { const p = measureSeries(k).filter(x => inR(x.d)); return p.length > 1 ? { from: p[0].y, to: p[p.length - 1].y } : null; };
    const felt = done.map(d => (S.notes[d] || {}).feel).filter(Boolean), extra = days.flatMap(d => S.extras[d] || []).filter(Boolean);
    return { range: r, over: t > r.end, weeks: Math.max(1, days.length / 7), planned: plan.length, done: done.length, vol, rows, weight: span('weight'), waist: span('waist'), streak: maxStreak(), extraMin: extra.reduce((a, x) => a + (x.minutes || 0), 0), hard: felt.length ? felt.filter(f => f === 'hard').length / felt.length : 0, protein: days.filter(d => S.nutrition[d] && S.nutrition[d].protein >= goalsFor(d).protein).length };
  }
  const chapterPlan = c => WIN.nextPlan({ planned: c.planned, done: c.done, weeks: c.weeks, hard: c.hard, level: (S.profile && S.profile.level) || 'beginner', minutes: (c.range.prog && c.range.prog.params.minutes) || 45 });
  const LEVEL_TXT = { beginner: 'Mới tập', novice: 'Đã tập vài tháng', intermediate: 'Tập trên 1 năm' };
  function chapterSheet() {
    const c = chapterStats(), yoga = placeOf(c.range.prog) === 'yoga', up = WIN.gains(c.rows).slice(0, 4), diff = (x, u) => { const v = Math.round((x.to - x.from) * 10) / 10; return v ? `${v > 0 ? 'tăng' : 'giảm'} ${fmt(Math.abs(v))} ${u}` : 'giữ nguyên'; };
    const tiles = [[`${c.done}/${c.planned}`, 'Buổi đã tập'], [`${c.streak} ngày`, 'Chuỗi dài nhất']];
    if (!yoga) tiles.push([fmt(c.vol.sets), 'Hiệp đã xong'], [c.vol.kg >= 1000 ? `${fmt(Math.round(c.vol.kg / 100) / 10)} tấn` : `${fmt(Math.round(c.vol.kg))} kg`, 'Tổng tạ đã nâng']);
    if (c.extraMin) tiles.push([`${c.extraMin} phút`, 'Tập thêm ngoài lịch']);
    if (c.protein) tiles.push([`${c.protein} ngày`, 'Ăn đủ đạm']);
    const p = c.done >= 3 && !yoga ? chapterPlan(c) : null;
    openSheet(`<div class="sum-stage" data-tone="full">${buddyCanvas(c.over ? 'cheer,dance,laugh' : 'idle,cheer', 'sum-buddy')}</div>
      <h3 class="sum-title">${c.over ? 'Tổng kết chặng vừa qua' : 'Chặng này tới hôm nay'}</h3>
      <div class="muted sum-sub">${dm(c.range.start)} đến ${dm(c.over ? c.range.end : todayISO())}</div>
      <div class="summary-grid">${tiles.map(([v, k]) => `<div class="summary-tile"><b>${v}</b><span>${k}</span></div>`).join('')}</div>
      ${up.length || c.weight || c.waist ? `<div class="win-rows">${c.weight ? `<div><i class="medal">${UI.icon('scale')}</i><p><b>Cân nặng ${diff(c.weight, 'kg')}</b><span>${fmt(c.weight.from)} kg, nay ${fmt(c.weight.to)} kg</span></p></div>` : ''}${c.waist ? `<div><i class="medal">${UI.icon('scale')}</i><p><b>Vòng bụng ${diff(c.waist, 'cm')}</b><span>${fmt(c.waist.from)} cm, nay ${fmt(c.waist.to)} cm</span></p></div>` : ''}${up.map(x => { const t = y => (x.kind === 'w' ? `${fmt(y.w)} kg` : `${fmt(y.r)} ${x.hold ? 'giây' : 'lần'}`); return `<div><i class="medal">${UI.icon('trophy')}</i><p><b>${esc(x.name)}</b><span>${t(x.from)}, nay ${t(x.to)}</span></p></div>`; }).join('')}</div>` : ''}
      ${Object.values(S.photos).filter(Boolean).length > 1 ? '<div class="ses-links"><button type="button" class="link" data-action="chapter-photos">So ảnh trước và sau</button></div>' : ''}
      ${p ? `<div class="next-plan"><b>Gợi ý lịch kế tiếp</b><span>${p.days} buổi một tuần, ${p.minutes} phút, mức ${LEVEL_TXT[p.level].toLowerCase()}</span><ul>${p.why.map(w => `<li>${w}</li>`).join('')}</ul></div>` : (yoga ? '' : '<div class="muted small" style="margin-top:12px">Tập thêm vài buổi nữa là app có đủ số liệu để gợi ý lịch kế tiếp.</div>')}
      <div class="actions">${c.over ? `<button type="button" class="btn primary" data-action="chapter-next">${p ? 'Tạo lịch theo gợi ý' : 'Tạo lịch tiếp theo'}</button>` : ''}
        <button type="button" class="btn ${c.over ? 'ghost' : 'primary'}" data-action="close-sheet">Đóng</button></div>`);
    BUDDY.sync($('.sum-stage')); if (c.over) BUDDY.confetti();
  }
  // Mở trình tạo lịch, điền sẵn theo gợi ý; người dùng vẫn sửa được ở từng bước
  function chapterNext() {
    const c = chapterStats(), place = placeOf(c.range.prog), p = c.done >= 3 && place !== 'yoga' ? chapterPlan(c) : null;
    closeSheet(); openWizard(place);
    if (!p || !wizDraft) return;
    Object.assign(wizDraft, { level: p.level, daysPerWeek: p.days, minutes: p.minutes, trainingDays: defaultDaysFor(p.days) });
    render(true); toast('Đã điền sẵn theo gợi ý', 2200);
  }

  // ---------- Nhóm tập cùng bạn bè (circle.js) ----------
  const CIR = window.CIRCLE, circlesOn = !!(window.ACCOUNT_CONFIG && window.ACCOUNT_CONFIG.circles && CIR);
  const cir = { uid: '', code: '', list: null, at: 0, err: '', busy: false, sent: '' };
  let cirApi = null;
  const cirNet = () => cirApi || (cirApi = CIR.create({ rest: ACC.rest, uid: () => ACC.user.uid }));
  const cirReady = () => !!(circlesOn && ACC && ACC.user && ACC.state.status !== 'expired' && S.circle.code);
  const trainedOn = d => !!((S.logs[d] && S.logs[d].done) || (S.extras[d] || []).length);
  const cirCard = () => { const t = todayISO(), ch = S.circle.cheers || {}; return { name: S.circle.name, days: [0, 1, 2, 3, 4, 5, 6].map(k => addDays(t, -k)).filter(trainedOn), level: buddyStats().level, cheers: Object.fromEntries(Object.entries(ch).filter(([, d]) => d >= addDays(t, -1))) }; };
  async function cirPublish() {
    if (!cirReady()) return;
    const card = cirCard(), key = `${ACC.user.uid}|${S.circle.code}|${JSON.stringify(card)}`;
    if (key === cir.sent) return;
    try { await cirNet().publish(S.circle.code, card); cir.sent = key; } catch (e) { /* mất mạng: lần lưu sau gửi lại */ }
  }
  function cirDraw() { const b = $('#circle-box'); if (b) b.innerHTML = renderCircle(b.dataset.mini === '1'); }
  async function cirLoad(force) {
    if (!cirReady()) return;
    const { uid } = ACC.user, { code } = S.circle;
    if (cir.uid !== uid || cir.code !== code) Object.assign(cir, { uid, code, list: null, at: 0, err: '' });
    if (cir.busy || (!force && Date.now() - cir.at < 120000)) return;
    cir.busy = true;
    try { await cirPublish(); const l = await cirNet().list(code); if (S.circle.code === code) { cir.list = l; cir.err = ''; } }
    catch (e) { cir.err = e.code === 'OFFLINE' ? 'Không có mạng nên chưa xem được nhóm.' : 'Chưa tải được nhóm. Thử lại sau ít phút.'; }
    cir.at = Date.now(); cir.busy = false; cirDraw();
  }
  const CIR_PRIVACY = 'Bạn trong nhóm chỉ thấy tên bạn đặt, ngày nào bạn đã tập và cấp của linh thú. Không ai thấy cân nặng, số đo, ảnh, email hay bài tập của bạn.';
  function renderCircle(mini) {
    if (!circlesOn || !ACC) return '';
    const t = todayISO(), me = ACC.user && ACC.user.uid;
    if (!S.circle.code || !me) return mini ? '' : `<h2>Tập cùng bạn bè</h2><div class="card">
      <p class="cir-p">Lập nhóm để thấy nhau đã tập hôm nay chưa và cổ vũ nhau.</p>
      <div class="acc-row">${me ? '<button type="button" class="btn primary" data-action="cir-open" data-mode="make">Tạo nhóm</button><button type="button" class="btn" data-action="cir-open" data-mode="join">Nhập mã</button>' : '<button type="button" class="btn primary" data-action="acc-open" data-mode="up">Đăng ký</button><button type="button" class="btn" data-action="acc-open" data-mode="in">Đăng nhập</button>'}</div>
      ${me ? '' : '<div class="muted small" style="margin-top:10px">Cần có tài khoản để vào nhóm.</div>'}</div>`;
    const list = cir.uid === me && cir.code === S.circle.code ? cir.list : null, fresh = m => m.days.includes(t), from = (list || []).filter(m => m.uid !== me && m.cheers[me] === t).map(m => m.name);
    if (mini) return !list || list.length < 2 ? '' : `<button type="button" class="cir-mini" data-action="cir-go"><span class="cir-avs">${list.slice(0, 4).map(m => `<i class="cir-av ${fresh(m) ? 'on' : ''}">${esc([...m.name][0].toUpperCase())}</i>`).join('')}</span><span><b>${list.filter(fresh).length}/${list.length} bạn đã tập hôm nay</b>${from.length ? `<span>${esc(from.slice(0, 2).join(', '))} vừa cổ vũ bạn</span>` : ''}</span>${UI.icon('chevronRight')}</button>`;
    const wk = weekDates(t), cheers = S.circle.cheers || {};
    return `<h2>Tập cùng bạn bè</h2><div class="card">
      ${from.length ? `<div class="cir-from">${UI.icon('heart')} ${esc(from.join(', '))} vừa cổ vũ bạn</div>` : ''}
      ${list ? [...list].sort((a, b) => (b.uid === me) - (a.uid === me) || b.days.length - a.days.length).map(m => `<div class="cir-row"><i class="cir-av ${fresh(m) ? 'on' : ''}">${esc([...m.name][0].toUpperCase())}</i>
        <div><b>${esc(m.name)}${m.uid === me ? ' (bạn)' : ''}</b><span>${fresh(m) ? 'Đã tập hôm nay' : 'Chưa tập hôm nay'}, linh thú cấp ${m.level}</span>
        <span class="cir-wk" role="img" aria-label="Tuần này đã tập ${wk.filter(d => m.days.includes(d)).length} ngày">${wk.map(d => `<i class="${m.days.includes(d) ? 'on' : ''}"></i>`).join('')}</span></div>
        ${m.uid === me ? '' : (cheers[m.uid] === t ? '<span class="muted small">Đã cổ vũ</span>' : `<button type="button" class="btn sm" data-action="cir-cheer" data-uid="${esc(m.uid)}">Cổ vũ</button>`)}</div>`).join('') : `<p class="cir-p">${cir.err || 'Đang tải nhóm…'}</p>`}
      ${list && list.length < 2 ? '<p class="cir-p">Nhóm mới có mình bạn. Gửi mã cho bạn bè để cùng tập.</p>' : ''}
      <div class="cir-foot"><span>Mã nhóm <b>${CIR.showCode(S.circle.code)}</b></span><button type="button" class="btn sm primary" data-action="cir-share">Mời bạn</button></div>
      <div class="ses-links"><button type="button" class="link" data-action="cir-refresh">Tải lại</button><button type="button" class="link quiet" data-action="cir-leave">Rời nhóm</button></div></div>`;
  }
  function cirSheet(mode, code = '') {
    const join = mode === 'join';
    openSheet(`<h3>${join ? 'Vào nhóm của bạn bè' : 'Tạo nhóm tập'}</h3>
      <label class="cir-field"><span>Tên hiện trong nhóm</span><input id="cir-name" maxlength="${CIR.MAX}" autocomplete="off" placeholder="Biệt danh cũng được" value="${esc(S.circle.name || '')}"></label>
      ${join ? `<label class="cir-field"><span>Mã nhóm</span><input id="cir-code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX" value="${esc(code)}"></label>` : ''}
      <div class="muted small">${CIR_PRIVACY} Ai có mã đều vào được, nên chỉ gửi cho người quen.</div>
      <div class="warn-box" id="cir-err" role="alert" hidden></div>
      <div class="actions"><button type="button" class="btn primary" data-action="cir-do" data-mode="${mode}">${join ? 'Vào nhóm' : 'Tạo nhóm'}</button><button type="button" class="btn ghost" data-action="close-sheet">Để sau</button></div>`);
  }
  async function cirDo(mode, btn) {
    const name = CIR.cleanName($('#cir-name').value), fail = m => { const e = $('#cir-err'); if (e) { e.textContent = m; e.hidden = false; } btn.disabled = false; };
    if (!name) return fail('Bạn chưa đặt tên.');
    btn.disabled = true;
    const who = ACC.user.uid, card = { ...cirCard(), name, cheers: {} };
    try {
      const code = mode === 'join' ? await cirNet().join($('#cir-code').value, card) : await cirNet().make(card);
      if (!ACC.user || ACC.user.uid !== who) return;
      S.circle = { code, name, cheers: {} }; save(); closeSheet(); cir.at = 0; rerender(); cirLoad(true);
      if (mode !== 'join') toast('Đã tạo nhóm. Bấm Mời bạn để gửi mã.', 3600);
    } catch (e) { fail(e.user || e.code === 'OFFLINE' ? e.message : 'Chưa vào được nhóm. Thử lại sau ít phút.'); }
  }
  async function cirShare() {
    const url = `${location.origin}${location.pathname}#nhom=${S.circle.code}`, text = `Tập cùng mình nha! Mã nhóm: ${CIR.showCode(S.circle.code)}`;
    try { if (navigator.share) { await navigator.share({ text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Đã chép lời mời, dán vào tin nhắn là gửi được'); } catch (e) { toast(`Mã nhóm: ${CIR.showCode(S.circle.code)}`, 6000); }
  }
  // Mở app từ lời mời: chỉ điền sẵn mã, người dùng tự bấm vào nhóm
  function cirInvite() {
    const m = /^#nhom=([A-Za-z0-9-]{1,20})$/.exec(location.hash);
    if (!m || !circlesOn || !ACC) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    const code = CIR.cleanCode(m[1]);
    if (!CIR.validCode(code) || S.circle.code === code) return;
    if (S.circle.code) { toast('Bạn đang ở một nhóm khác. Rời nhóm đó trước rồi mở lại lời mời.', 5000); return; }
    if (ACC.user) cirSheet('join', CIR.showCode(code));
    else toast(`Đăng nhập rồi nhập mã ${CIR.showCode(code)} ở tab Tiến độ để vào nhóm`, 7000);
  }

  function renderHabits(date) {
    const cal = getDay(date);
    const names = (cal && cal.habits) || ['Đủ đạm', '8.000 bước', 'Ngủ 7 tiếng'];
    const hv = S.habits[date] || [];
    const sc = dayScore(date);
    return `<div class="card">
      <div class="row"><div class="habits" style="flex:1">
      ${names.map((n, k) => `<label class="habit"><input type="checkbox" class="check" data-action="habit" data-date="${date}" data-k="${k}" ${hv[k] ? 'checked' : ''}> ${esc(n)}</label>`).join('')}
      </div><div style="text-align:center"><div class="score">${sc}/4</div><div class="muted small">Điểm ngày</div></div></div>
      </div>`;
  }
  // Điểm ngày: 3 thói quen + 1 nếu tập xong (ngày nghỉ được tính như đã tập)
  function dayScore(date) {
    const hv = S.habits[date] || [];
    const st = dayStatus(date);
    return hv.filter(Boolean).length + (st === 'done' || st === 'rest' ? 1 : 0);
  }

  function recoverySheet(missedDates, fromDate) {
    const opts = buildRecoveryOptions(missedDates, fromDate, false);
    const missedTxt = missedDates.map(d => `${wdShort(d)} ${dm(d)} (${sessionName(sessionFor(d))})`).join(', ');
    let html = `<h3>Xử lý buổi chưa tập</h3>
      <div class="muted small">Chưa tập: ${esc(missedTxt)}. Chọn cách sắp xếp lại tuần này:</div>`;
    opts.forEach(o => {
      html += `<div class="opt-card ${o.best ? 'best' : ''}">
        <div class="opt-head"><span>${esc(o.title)}</span>${o.badge ? `<span class="badge accent">${esc(o.badge)}</span>` : ''}</div>
        <div class="opt-desc">${esc(o.desc)}</div>
        ${renderWeekPreview(o.plan.preview)}
        <button type="button" class="btn ${o.best ? 'primary' : ''} block sm" style="margin-top:8px" data-action="apply-recovery" data-missed="${esc(missedDates.join(','))}" data-from="${fromDate}" data-mode="${o.mode}">Chọn phương án này</button>
      </div>`;
    });
    if (weekHasMoves(fromDate)) html += `<button type="button" class="btn block" style="margin-top:8px" data-action="reset-week" data-date="${fromDate}">Khôi phục lịch gốc của tuần</button>`;
    html += `<button type="button" class="btn ghost block" style="margin-top:8px" data-action="close-sheet">Đóng</button>`;
    openSheet(html);
  }

  let skipReason = 'busy';
  function skipTodaySheet(date) {
    const s = sessionFor(date);
    const today = todayISO();
    const isToday = date === today;
    const isPast = date < today;
    const sameWeekAsToday = mondayOf(date) === mondayOf(today);
    let fromDate = date;
    let opts;
    if (isPast) {
      if (sameWeekAsToday && inPlanFor(today, today)) {
        fromDate = today;
        opts = buildRecoveryOptions([date], today, false, skipReason);
      } else {
        fromDate = date;
        opts = [{
          mode: 'ignore', best: true, badge: 'Tuần đã qua',
          title: 'Đánh dấu nghỉ chủ động',
          desc: 'Ngày này thuộc tuần đã qua nên chỉ đánh dấu nghỉ chủ động, không đẩy lịch sang tuần sau.',
          plan: buildWeekPlan([date], date, 'ignore', skipReason),
        }];
      }
    } else {
      const nextDate = addDays(date, 1);
      const canNext = inPlanFor(nextDate, date) && mondayOf(date) === mondayOf(nextDate);
      fromDate = canNext ? nextDate : date;
      opts = canNext
        ? buildRecoveryOptions([date], nextDate, true, skipReason)
        : [{
          mode: 'ignore', best: true, badge: 'Cuối tuần',
          title: `Nghỉ chủ động ${isToday ? 'hôm nay' : wdShort(date) + ' ' + dm(date)} · Tuần sau tập tiếp`,
          desc: 'Cuối tuần nên không dời tiếp sang ngày sau được.',
          plan: buildWeekPlan([date], date, 'ignore', skipReason),
        }];
    }
    const headWhen = isToday ? `Hôm nay (${wdShort(date)} ${dm(date)})` : `${wdLong(date)} ${dm(date)}`;
    let html = `<h3>${headWhen} không tập ${esc(sessionName(s))}?</h3>
      <div class="muted small">Chọn lý do để xem phương án sắp xếp lại lịch tuần này:</div>
      <div class="reason-row">
        <button type="button" class="reason-btn" data-action="skip-reason" data-date="${date}" data-reason="busy" aria-pressed="${skipReason === 'busy'}">Bận đột xuất</button>
        <button type="button" class="reason-btn" data-action="skip-reason" data-date="${date}" data-reason="tired" aria-pressed="${skipReason === 'tired'}">Mệt, cần nghỉ</button>
      </div>${isToday && skipReason !== 'tired' ? `<button type="button" class="btn block qt-instead" data-action="qt-open">${UI.icon('bolt')} Có 5 đến 15 phút? Tập nhanh</button>` : ''}`;
    opts.forEach(o => {
      html += `<div class="opt-card ${o.best ? 'best' : ''}">
        <div class="opt-head"><span>${esc(o.title)}</span>${o.badge ? `<span class="badge accent">${esc(o.badge)}</span>` : ''}</div>
        <div class="opt-desc">${esc(o.desc)}</div>
        ${renderWeekPreview(o.plan.preview)}
        <button type="button" class="btn ${o.best ? 'primary' : ''} block sm" style="margin-top:8px" data-action="apply-skip" data-date="${date}" data-from="${fromDate}" data-mode="${o.mode}" data-reason="${skipReason}">Áp dụng phương án này</button>
      </div>`;
    });
    if (weekHasMoves(date)) html += `<button type="button" class="btn block" style="margin-top:8px" data-action="reset-week" data-date="${date}">Khôi phục lịch gốc của tuần</button>`;
    html += `<button type="button" class="btn ghost block" style="margin-top:8px" data-action="close-sheet">Đóng</button>`;
    openSheet(html);
  }

  function shiftSheet(date) { skipTodaySheet(date); }

  // ===================== Màn Lịch =====================
  function monthKeyOf(isoDate) { return String(isoDate || '').slice(0, 7); }
  function shiftMonth(ym, delta) {
    const [y, m] = ym.split('-').map(Number);
    const dt = new Date(y, m - 1 + delta, 1);
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}`;
  }
  const phaseText = p => String(p || '').replace(/^GĐ\s*/, 'Giai đoạn ');
  function calIcons(cal, hasNote, st, moved) {
    return (moved ? UI.icon('moved') : '') + (cal.photo ? UI.icon('camera') : (cal.measure ? UI.icon('scale') : '')) + (hasNote ? UI.icon('note') : '');
  }
  // Ô ngày trong Lịch. Đang xem một lịch không dùng thì ngày sắp tới hiện đúng nội dung của lịch đó
  function calCell(viewProg, cal, d, t) {
    const own = d < t || programForDate(d) === viewProg;
    const s = (own && sessionFor(d)) || { rest: cal.session === 'Nghỉ', moved: false, day: cal };
    const st = own ? dayStatus(d) : (s.rest ? 'rest' : 'future');
    const hasNote = S.notes[d] && (S.notes[d].text || S.notes[d].feel);
    return `<button class="cell ${st} ${d === t ? 'today' : ''} ${s.moved ? 'moved' : ''}" data-action="${own ? 'cal-day' : 'cal-other'}" data-date="${d}" aria-label="${wdLong(d)} ${dm(d)}: ${esc(sessionName(s))}">
        <span class="dnum">${parseISO(d).getDate()}</span>
        <span class="sess">${esc(SHORT[sessionName(s)] || sessionName(s))}</span>
        <span class="icons">${calIcons(cal, hasNote, st, s.moved)}</span></button>`;
  }
  function renderCalendar() {
    const t = todayISO();
    const ap = activeProgram();
    const customList = Object.values((S.programs && S.programs.items) || {});
    let viewProg = null;
    if (calViewProgId === 'tet-2027') viewProg = null;
    else if (calViewProgId && S.programs.items[calViewProgId]) viewProg = S.programs.items[calViewProgId];
    else if (ap && (t >= ap.params.startDate || !tetUsed())) viewProg = ap;

    const range = viewProg ? programRange(viewProg) : tetRange();
    const switchHtml = customList.length ? `<div class="chips" style="margin-bottom:6px">
      ${tetUsed() ? `<button type="button" class="chip" data-action="cal-prog" data-prog="tet-2027" aria-pressed="${!viewProg}">Lịch Tết</button>` : ''}
      ${customList.map(p => `<button type="button" class="chip" data-action="cal-prog" data-prog="${esc(p.id)}" aria-pressed="${!!(viewProg && viewProg.id === p.id)}">${esc(p.name)}</button>`).join('')}
    </div>` : '';

    if (!viewProg && !tetUsed()) return `<h1>Lịch</h1>${switchHtml}<p class="np-note">Chưa có lịch tập. Chọn nơi tập để app xếp lịch cho bạn.</p>${noPlanWays()}`;

    let sessions = 0, done = 0;
    for (let d = range.start; d <= range.end; d = addDays(d, 1)) {
      const trains = viewProg && placeOf(viewProg) === 'yoga' ? yogaTrainsOn(viewProg, d) : (dd => dd && dd.session !== 'Nghỉ')(viewProg ? buildDayCached(viewProg, d) : DAY_BY_DATE[d]);
      if (trains) {
        sessions++;
        const s = S.logs[d] && S.logs[d].done ? sessionFor(d) : null;
        if (s && !s.rest) done++;
      }
    }

    const legend = `<div class="legend cal-legend"><span class="lg-done"><i></i>Đã tập</span><span class="lg-part"><i></i>Tập dở</span><span class="lg-miss"><i></i>Chưa tập</span><span>${UI.icon('scale')}Cân đo</span><span>${UI.icon('camera')}Chụp ảnh</span></div>`;

    if (range.weeks > 8) {
      const minYM = monthKeyOf(range.start);
      const maxYM = monthKeyOf(range.end);
      if (!calMonth || calMonth < minYM || calMonth > maxYM) {
        calMonth = (t >= range.start && t <= range.end) ? monthKeyOf(t) : minYM;
      }
      const [cy, cm] = calMonth.split('-').map(Number);
      const firstOfMonth = `${calMonth}-01`;
      const lastDay = new Date(cy, cm, 0).getDate();
      const lastOfMonth = `${calMonth}-${pad(lastDay)}`;
      const phasesInMonth = [];
      for (let d = firstOfMonth; d <= lastOfMonth; d = addDays(d, 1)) {
        if (d < range.start || d > range.end) continue;
        const dd = viewProg ? buildDayCached(viewProg, d) : DAY_BY_DATE[d];
        if (dd && dd.phase && !phasesInMonth.includes(dd.phase)) phasesInMonth.push(dd.phase);
      }
      let h = `<h1>${esc(viewProg ? viewProg.name : 'Lịch tập')}</h1>
        ${switchHtml}
        <div class="muted small">Đã tập ${done}/${sessions} buổi. Chạm một ngày để mở hoặc dời buổi.</div>
        ${legend}
        <div class="month-nav">
          <button type="button" class="navbtn" data-action="cal-month-prev" ${calMonth <= minYM ? 'disabled' : ''} aria-label="Tháng trước">${UI.icon('chevronLeft')}</button>
          <div class="mtitle">Tháng ${cm}/${cy}</div>
          <button type="button" class="navbtn" data-action="cal-month-next" ${calMonth >= maxYM ? 'disabled' : ''} aria-label="Tháng sau">${UI.icon('chevronRight')}</button>
        </div>
        ${phasesInMonth.length ? `<div class="muted small" style="text-align:center;margin-bottom:8px">${esc(phasesInMonth.map(phaseText).join(', rồi '))}</div>` : ''}
        <div class="card"><div class="grid7">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<div class="wdh">${w}</div>`).join('')}`;
      for (let mon = mondayOf(firstOfMonth); mon <= lastOfMonth; mon = addDays(mon, 7)) {
        weekDates(mon).forEach(d => {
          if (monthKeyOf(d) !== calMonth || d < range.start || d > range.end) {
            h += `<div class="cell empty"></div>`; return;
          }
          const cal = viewProg ? buildDayCached(viewProg, d) : DAY_BY_DATE[d];
          h += calCell(viewProg, cal, d, t);
        });
      }
      h += `</div></div>`;
      return h;
    }

    let h = `<h1>${viewProg ? esc(viewProg.name) : 'Lịch 8 tuần'}</h1>
      ${switchHtml}
      <div class="muted small">Đã tập ${done}/${sessions} buổi. Chạm một ngày để mở hoặc dời buổi.</div>
      ${legend}`;
    for (let mon = mondayOf(range.start); mon <= range.end; mon = addDays(mon, 7)) {
      const getCal = d => (viewProg ? buildDayCached(viewProg, d) : DAY_BY_DATE[d]);
      const first = getCal(mon) || getCal(addDays(mon, 1));
      const phases = [...new Set(weekDates(mon).filter(d => getCal(d)).map(d => phaseText(getCal(d).phase)))].join(', rồi ');
      // Tuần này mở sẵn, các tuần khác gọn lại một hàng có chấm cho từng ngày
      const now = mon === mondayOf(t), id = `cw-${mon}`, dots = [];
      let cells = '', wkAll = 0, wkDone = 0;
      weekDates(mon).forEach(d => {
        const cal = getCal(d);
        if (!cal) { cells += `<div class="cell empty"></div>`; dots.push('<i class="none"></i>'); return; }
        const own = d < t || programForDate(d) === viewProg, rest = own ? sessionFor(d).rest : cal.session === 'Nghỉ', st = own ? dayStatus(d) : (rest ? 'rest' : 'future');
        if (!rest) { wkAll++; if (st === 'done') wkDone++; }
        dots.push(`<i class="${st}"></i>`);
        cells += calCell(viewProg, cal, d, t);
      });
      h += `<details class="week${now ? ' now' : ''}" data-row="${id}" ${now || openRows.has(id) ? 'open' : ''}><summary><div><b><span>Tuần ${first ? first.week : ''}</span>${now ? '<em>Tuần này</em>' : ''}</b><span>${dm(mon)} đến ${dm(addDays(mon, 6))}</span></div>
        <div class="wk-sum"><span>${wkDone ? `${wkDone}/${wkAll} buổi` : `${wkAll} buổi`}</span><div class="wk-dots" aria-hidden="true">${dots.join('')}</div></div>${UI.icon('chevronDown')}</summary>
        <div class="week-b"><div class="week-head"><span class="muted small">${esc(phases)}</span>${weekHasMoves(mon) ? `<span class="spacer"></span><button class="link small" data-action="reset-week" data-date="${mon}">Khôi phục</button>` : ''}</div>
        <div class="grid7">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<div class="wdh">${w}</div>`).join('')}${cells}</div></div></details>`;
    }
    return h;
  }

  function calDaySheet(date) {
    const s = sessionFor(date);
    const st = dayStatus(date);
    const label = { done: 'Đã tập', missed: 'Chưa tập', partial: 'Tập dở', progress: 'Đang tập', rest: 'Nghỉ', skipped: 'Nghỉ chủ động', today: 'Hôm nay', future: 'Sắp tới' }[st] || '';
    const title = s.rest ? (s.moved ? 'Nghỉ (buổi đã dời đi)' : 'Nghỉ') : s.day.title;
    const note = S.notes[date];
    const rpeLabel = note && note.feel ? (RPE_OPTS.find(o => o.key === note.feel) || {}).label : '';
    const noteHtml = note && (note.text || rpeLabel)
      ? `<div class="note">${rpeLabel ? `<b>${esc(rpeLabel)}</b>` : ''}${rpeLabel && note.text ? ': ' : ''}${esc(note.text || '')}</div>` : '';
    let html = `<h3>${wdLong(date)} ${dm(date)}</h3><div class="muted">${esc(title)}</div>
      <div class="head-meta"><span class="badge">${label}</span>${s.moved && !s.rest ? `<span class="badge gold">Dời từ ${wdShort(s.src)} ${dm(s.src)}</span>` : ''}</div>
      ${noteHtml}
      <div class="actions"><button class="btn primary" data-action="goto-date" data-date="${date}">Mở buổi này</button>`;
    if (!s.rest) {
      const log = S.logs[date];
      if (!logHasProgress(log)) html += `<button class="btn" data-action="shift-sheet" data-date="${date}">Dời buổi…</button>`;
      html += log && log.done
        ? `<button class="btn" data-action="undone" data-date="${date}">Bỏ đánh dấu đã tập</button>`
        : `<button class="btn" data-action="finish" data-date="${date}">Đánh dấu đã tập</button>`;
    }
    if (weekHasMoves(date)) html += `<button class="btn" data-action="reset-week" data-date="${date}">Khôi phục lịch gốc của tuần</button>`;
    html += `<button class="btn ghost" data-action="close-sheet">Đóng</button></div>`;
    openSheet(html);
  }

  // ===================== Màn Động tác (Thư viện 3D) =====================
  // Mỗi nơi tập có bộ lọc riêng. groups, equips: [mã, chữ hiện ra]
  const curLibPlace = () => libPlace || placeOf(activeProgram());
  function libItems(place) {
    if (place === 'yoga') return Object.entries(POSES).map(([name, info]) => ({ name, info, pose: true, pic: !!poseMedia(name) }));
    return Object.entries(MEDIA).filter(([n, m]) => m && ((CATALOG[n] || {}).place === 'gym') === (place === 'gym'))
      .map(([name, info]) => ({ name, info, pic: !!getMedia(name) }));
  }
  function libFilters(place) {
    const items = libItems(place), all = ['Tất cả', 'Tất cả'];
    if (place === 'yoga') {
      return {
        groups: [all, ...POSE_GROUPS.map(g => [g, g])],
        levels: [['Tất cả', 'Mọi mức'], ...Object.entries(LEVELS)],
        equips: [all, ['none', 'Không cần dụng cụ'], ...Object.entries(YDATA.propLabels).filter(([id]) => items.some(x => (x.info.props || []).includes(id)))],
      };
    }
    const groups = [all, ...['Đẩy', 'Kéo', 'Chân', 'Mông', 'Tay', 'Bụng', 'Cardio', 'Circuit'].filter(g => items.some(x => x.info.group === g)).map(g => [g, g])];
    if (place === 'home') return { groups, equips: ['Tất cả', 'Tay không', '1 quả tạ', 'Đủ dụng cụ', 'Dây', 'Xà đơn'].map(x => [x, x]) };
    const used = new Set(items.flatMap(x => (CATALOG[x.name] || {}).requires || []));
    return { groups, equips: [all, ...GYM_GEAR.flatMap(g => g.items).filter(it => it.ids.some(id => used.has(id))).map(it => [it.ids.join(','), it.label])] };
  }
  function filterLibraryList() {
    const q = stripAccents(libQuery.trim()), place = curLibPlace();
    return libItems(place).filter(({ name, info: m }) => {
      const cat = CATALOG[name];
      const req = place === 'yoga' ? (m.props || []) : ((cat && cat.requires) || []);
      if (libGroup !== 'Tất cả' && (place === 'yoga' ? poseGroup(m) : m.group) !== libGroup) return false;
      if (place === 'yoga' && libLevel !== 'Tất cả' && String(m.level) !== libLevel) return false;
      if (libEquip !== 'Tất cả') {
        if (libEquip === 'none') { if (req.length) return false; }
        else if (place !== 'home') { if (!libEquip.split(',').some(id => req.includes(id))) return false; }
        else if (libEquip === 'Dây') { if (!req.includes('band')) return false; }
        else if (libEquip === 'Xà đơn') { if (!req.includes('pullup_bar')) return false; }
        else if (m.equipment !== libEquip) return false;
      }
      if (q) {
        const hay = stripAccents(`${name} ${(m.muscles || []).join(' ')} ${m.group || poseGroup(m)} ${m.equipment || ''}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => b.pic - a.pic || (a.pose ? a.info.level - b.info.level : 0));
  }
  function renderLibraryCards() {
    const list = filterLibraryList();
    if (!list.length) return `<div class="card muted small">Không tìm thấy động tác phù hợp. Thử bỏ bớt bộ lọc.</div>`;
    return `<div class="lib-grid">${list.map(({ name, info, pose }) => `<button type="button" class="lib-card" ${pose ? `data-action="open-pose" data-pose="${esc(name)}"` : `data-action="open-ex" data-name="${esc(name)}"`}>
        ${pose ? poseThumb(name) : exThumb(name)}
        <div class="lc-body">
          <div class="lc-name">${esc(name)}${info.isNew ? '<span class="new-pill">Mới</span>' : ''}</div>
          <div class="lc-meta">${pose ? `${esc(poseGroup(info))}, mức ${esc((LEVELS[info.level] || 'Dễ').toLowerCase())}` : `${esc(info.group)} · ${esc(eqText(info.equipment))}`}</div>
        </div>
      </button>`).join('')}</div>`;
  }
  const libCountText = () => `Đang hiện ${filterLibraryList().length} ${curLibPlace() === 'yoga' ? 'tư thế' : 'bài'}`;
  function renderLibrary() {
    const place = curLibPlace(), f = libFilters(place);
    const extra = (libEquip !== 'Tất cả') + (f.levels && libLevel !== 'Tất cả' ? 1 : 0);
    const chips = (list, cur, action) => `<div class="chips">${list.map(([id, lbl]) => `<button type="button" class="chip" data-action="${action}" data-val="${esc(id)}" aria-pressed="${cur === id}">${esc(lbl)}</button>`).join('')}</div>`;
    return `<h1>Động tác</h1>
      <div class="seg place-seg" role="group" aria-label="Nơi tập">${Object.entries(PLACES).map(([id, p]) => `<button type="button" data-action="lib-place" data-val="${id}" aria-pressed="${place === id}">${UI.icon(p.icon)} ${p.label.replace('Phòng gym', 'Gym')}</button>`).join('')}</div>
      <div class="lib-find"><input type="search" class="search-input" data-lib-search="1" value="${esc(libQuery)}" placeholder="${place === 'yoga' ? 'Tìm tư thế (vd: chiến binh, bồ câu)' : 'Tìm bài hoặc nhóm cơ (vd: ngực, xô)'}" aria-label="Tìm động tác"><button type="button" class="lib-filter" data-action="lib-more" aria-expanded="${libMore}" aria-label="Lọc thêm">${UI.icon('sliders')}${extra ? `<b>${extra}</b>` : ''}</button></div>
      ${libMore ? `<div class="lib-more">${f.levels ? `<span>Mức</span>${chips(f.levels, libLevel, 'lib-level')}` : ''}<span>Dụng cụ</span>${chips(f.equips, libEquip, 'lib-equip')}</div>` : ''}
      ${chips(f.groups, libGroup, 'lib-group')}
      <div class="muted small" id="lib-count" style="margin-top:6px">${libCountText()}</div>
      <div id="lib-results">${renderLibraryCards()}</div>`;
  }

  // ===================== Màn Tiến độ =====================
  const MEASURE_OK = { weight: [20, 300, 'Cân nặng', 'kg'], waist: [30, 250, 'Vòng bụng', 'cm'] };
  const measureOk = (key, val) => { const n = parseNum(val), m = MEASURE_OK[key]; return n !== null && n >= m[0] && n <= m[1]; };
  function measureSeries(key) {
    return Object.keys(S.measures).sort()
      .map(d => ({ d, y: parseNum(S.measures[d][key]) }))
      .filter(p => measureOk(key, p.y));
  }
  function lineChart(id, pts, unit, target = null, range = null) {
    const r = range || activeRange(todayISO());
    const endMark = r.isTet ? TET : r.end;
    const midDate = addDays(r.start, Math.floor(diffDays(r.start, endMark) / 2));
    const goalVal = parseNum(target);
    const hasGoal = goalVal !== null && goalVal > 0;
    if (pts.length === 0) return `<div class="muted small">Chưa có số liệu. Nhập vào sáng thứ 2 ở màn Hôm nay hoặc thêm ngày đo bên dưới.${hasGoal ? ` Mục tiêu: <b>${fmt(goalVal)} ${unit}</b>.` : ''}</div>`;
    const W = 340, H = 150, L = 34, R = 10, T = 10, B = 22;
    const x0 = parseISO(r.start).getTime(), x1 = Math.max(x0 + 86400000, parseISO(endMark).getTime());
    const ys = pts.map(p => p.y);
    if (hasGoal) ys.push(goalVal);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const padY = Math.max(0.5, (hi - lo) * 0.2);
    lo = Math.floor((lo - padY) * 2) / 2; hi = Math.ceil((hi + padY) * 2) / 2;
    const X = d => L + (parseISO(d).getTime() - x0) / (x1 - x0) * (W - L - R);
    const Y = y => T + (hi - y) / (hi - lo) * (H - T - B);
    const ticks = [lo, (lo + hi) / 2, hi];
    const grid = ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="axis" x="${L - 4}" y="${Y(v) + 4}" text-anchor="end">${fmt(Math.round(v * 10) / 10)}</text>`).join('');
    const goalLine = hasGoal
      ? `<line class="goal-ln" x1="${L}" x2="${W - R}" y1="${Y(goalVal).toFixed(1)}" y2="${Y(goalVal).toFixed(1)}"/>
         <text class="goal-lbl" x="${W - R - 2}" y="${Math.max(T + 10, Y(goalVal) - 4).toFixed(1)}" text-anchor="end">Mục tiêu ${fmt(goalVal)}</text>`
      : '';
    const xl = [[r.start, 'start'], [r.isTet ? '2027-01-01' : midDate, 'middle'], [endMark, 'end']]
      .map(([d, a]) => `<text class="axis" x="${X(d)}" y="${H - 6}" text-anchor="${a}">${dm(d)}</text>`).join('');
    const path = pts.map((p, k) => `${k ? 'L' : 'M'}${X(p.d).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    const dots = pts.map((p, k) => `<circle class="pt" data-k="${k}" cx="${X(p.d)}" cy="${Y(p.y)}" r="4"/>`).join('');
    const last = pts[pts.length - 1];
    const first = pts[0];
    const delta = pts.length > 1 ? last.y - first.y : null;
    const goalDelta = hasGoal ? Math.round((last.y - goalVal) * 10) / 10 : null;
    const goalTxt = hasGoal
      ? (Math.abs(goalDelta) < 0.05 ? ` · <span style="color:var(--good);font-weight:700">Đạt mục tiêu!</span>` : ` · còn ${goalDelta > 0 ? '-' : '+'}${fmt(Math.abs(goalDelta))} ${unit} tới mục tiêu`)
      : '';
    return `<div class="readout" id="${id}-ro"><b>${fmt(last.y)} ${unit}</b> <span class="muted">${wdShort(last.d)} ${dm(last.d)}${delta !== null ? ` · ${delta > 0 ? '+' : ''}${fmt(Math.round(delta * 10) / 10)} ${unit} so với ${dm(first.d)}` : ''}${goalTxt}</span></div>
      <svg class="chart" id="${id}" viewBox="0 0 ${W} ${H}" data-unit="${unit}" data-pts='${esc(JSON.stringify(pts.map(p => [p.d, p.y, X(p.d), Y(p.y)])))}' role="img" aria-label="Biểu đồ ${unit}">
        ${grid}${goalLine}${xl}<line class="cross" id="${id}-x" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/>
        <path class="ln" d="${path}"/>${dots}</svg>`;
  }
  function bindCharts() {
    document.querySelectorAll('svg.chart').forEach(svg => {
      const pts = JSON.parse(svg.dataset.pts);
      const unit = svg.dataset.unit;
      const ro = document.getElementById(svg.id + '-ro');
      const cross = document.getElementById(svg.id + '-x');
      const pick = ev => {
        const r = svg.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width * 340;
        let best = 0;
        pts.forEach((p, k) => { if (Math.abs(p[2] - x) < Math.abs(pts[best][2] - x)) best = k; });
        const p = pts[best];
        cross.setAttribute('x1', p[2]); cross.setAttribute('x2', p[2]); cross.setAttribute('visibility', 'visible');
        svg.querySelectorAll('.pt').forEach(c => c.setAttribute('r', +c.dataset.k === best ? 6 : 4));
        ro.innerHTML = `<b>${fmt(p[1])} ${unit}</b> <span class="muted">${wdShort(p[0])} ${dm(p[0])}</span>`;
      };
      svg.addEventListener('pointerdown', pick);
      svg.addEventListener('pointermove', pick);
    });
  }

  function renderWeeklyReview(t) {
    const wd = weekDates(t).filter(inPlan);
    const planWorkouts = wd.filter(d => { const s = sessionFor(d); return s && !s.rest && !(S.skipped && S.skipped[d] && !logHasProgress(S.logs[d])); }).length;
    const doneWorkouts = wd.filter(d => S.logs[d] && S.logs[d].done && sessionFor(d) && !sessionFor(d).rest).length;
    const totalVol = Math.round(wd.reduce((sum, d) => sum + sessionVolume(d).volumeKg, 0) * 10) / 10;
    const yogaMin = wd.reduce((sum, d) => sum + yogaMinutesOn(d), 0);
    const quickMin = wd.flatMap(d => S.extras[d] || []).filter(x => x && x.kind === 'quick').reduce((sum, x) => sum + (x.minutes || 0), 0);
    const inYoga = placeOf(programForDate(t)) === 'yoga';
    const nutriDays = wd.map(d => S.nutrition[d]).filter(n => n && (n.protein > 0 || n.water > 0));
    const avgP = nutriDays.length ? Math.round(nutriDays.reduce((s, n) => s + (n.protein || 0), 0) / nutriDays.length) : 0;
    const avgW = nutriDays.length ? Math.round(nutriDays.reduce((s, n) => s + (n.water || 0), 0) / nutriDays.length) : 0;
    const nutriTxt = nutriDays.length ? `${avgP}g / ${avgW >= 1000 ? fmt(Math.round(avgW / 100) / 10) + 'L' : avgW + 'ml'}` : '–';
    return `<h2>Tổng kết tuần này</h2><div class="card">
      <div class="muted small">Tuần ${dm(wd[0] || t)}–${dm(wd[wd.length - 1] || t)}</div>
      <div class="weekly-grid">
        <div class="weekly-item"><b>${doneWorkouts}/${planWorkouts}</b><span>Buổi tập xong</span></div>
        ${inYoga ? (yogaMin ? `<div class="weekly-item"><b>${yogaMin} phút</b><span>Thời gian yoga</span></div>` : '') : (totalVol ? `<div class="weekly-item"><b>${fmt(totalVol)} kg</b><span>Khối lượng tạ</span></div>` : '')}
        ${nutriDays.length ? `<div class="weekly-item"><b>${nutriTxt}</b><span>Đạm / nước mỗi ngày</span></div>` : ''}
      </div>
      ${(!inYoga && yogaMin) || quickMin ? `<div class="muted small" style="margin-top:10px">Tập thêm ${[quickMin ? `${quickMin} phút tập nhanh` : '', !inYoga && yogaMin ? `${yogaMin} phút yoga` : ''].filter(Boolean).join(' và ')}.</div>` : ''}
    </div>`;
  }

  function latestMeasuredWeight() {
    const arr = measureSeries('weight');
    return arr.length ? arr[arr.length - 1].y : (parseNum(S.profile && S.profile.weightKg) || null);
  }

  function renderProgress() {
    const t = todayISO();
    const range = activeRange(t);
    const endTarget = range.isTet ? TET : range.end;
    const daysLeft = Math.max(0, diffDays(t, endTarget));
    const totalSpan = Math.max(1, diffDays(range.start, endTarget));
    const elapsed = Math.max(0, Math.min(totalSpan, totalSpan - daysLeft));
    const pct = Math.round((elapsed / totalSpan) * 100);

    const pastSessions = [];
    for (let d = range.start; d <= (t < range.end ? t : range.end); d = addDays(d, 1)) {
      const s = sessionFor(d);
      if (s && !s.rest) pastSessions.push(d);
    }
    const doneSessions = pastSessions.filter(d => S.logs[d] && S.logs[d].done).length;
    const streak = calcStreak(t);
    const weekScores = weekDates(t).filter(d => inPlan(d) && d <= t).map(dayScore);
    const avg = weekScores.length ? (weekScores.reduce((a, b) => a + b, 0) / weekScores.length) : 0;
    const goals = S.goals || {};
    const curW = latestMeasuredWeight();
    const goalParams = range.prog ? Object.assign({}, range.prog.params, curW ? { weightKg: curW } : {}) : { weightKg: curW, goal: 'fat_loss', weeks: 8 };
    const suggestedGoalW = (GEN && curW) ? GEN.goalWeightTarget(goalParams) : null;
    const weightPh = suggestedGoalW ? `vd: ${fmt(suggestedGoalW)}` : 'nhập cân';
    const paceCheck = (GEN && curW && parseNum(goals.weight)) ? GEN.checkGoalWeightPace(goalParams, parseNum(goals.weight)) : { ok: true, message: '' };

    const plannedPhotoDates = [];
    const plannedMeasureDates = [];
    for (let d = range.start; d <= range.end; d = addDays(d, 1)) {
      const dd = getDay(d);
      if (dd && dd.photo) plannedPhotoDates.push(d);
      if (dd && dd.measure) plannedMeasureDates.push(d);
    }

    const b = buddyStats();
    let h = `<h1>Tiến độ</h1><section class="hero short" data-tone="arms">
        <div class="hs-duo">
          <button type="button" class="hs-pet" data-action="buddy-chat" aria-label="Chơi với ${esc(buddyName())}">${buddyCanvas('idle', 'hs-buddy', 'prog')}</button>
          <div class="hs-big"><span>${esc(buddyName())} đang ở</span><strong>Cấp ${b.level}</strong>${levelPips(b.into)}<span>${b.left} buổi nữa lên cấp ${b.level + 1}</span></div>
        </div>
        ${range.none ? '' : `<div class="span-bar" role="img" aria-label="Đã qua ${pct}% chặng"><i style="width:${pct}%"></i></div>
        <div class="span-ends"><span>${dm(range.start)}</span><b>${range.isTet ? (daysLeft > 0 ? `${daysLeft} ngày nữa là Tết` : 'Chúc mừng năm mới') : `Còn ${daysLeft} ngày`}</b><span>${dm(range.isTet ? TET : range.end)}</span></div>`}
      </section>
      <div class="tiles">${[range.none ? null : [`${doneSessions}/${pastSessions.length}`, 'Buổi đã tập đến hôm nay'],
        streak ? [streak, 'Ngày liên tiếp không bỏ buổi'] : null, avg ? [`${fmt(Math.round(avg * 10) / 10)}/4`, 'Điểm ngày trung bình tuần này'] : null]
        .filter(Boolean).map(([v, k]) => `<div class="tile"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('')}</div>`;

    if (!range.none) h += `<button type="button" class="btn block" style="margin-top:12px" data-action="chapter-open">${t > range.end ? 'Xem tổng kết chặng' : 'Xem cả chặng tới hôm nay'}</button>`;
    h += renderWins();
    if (circlesOn) h += `<div id="circle-box">${renderCircle(false)}</div>`;
    if (!range.none) h += renderWeeklyReview(t);
    const wPts = measureSeries('weight'), bPts = measureSeries('waist');
    if (wPts.length) h += `<h2>Cân nặng</h2><div class="card">${lineChart('ch-w', wPts, 'kg', goals.weight, range)}</div>`;
    if (bPts.length) h += `<h2>Vòng bụng</h2><div class="card">${lineChart('ch-waist', bPts, 'cm', goals.waist, range)}</div>`;
    if (!wPts.length || !bPts.length) h += `<div class="invite"><p><b>${wPts.length ? 'Đo thêm vòng bụng' : (bPts.length ? 'Cân thêm một lần' : 'Cân và đo bụng một lần')}</b><span>Có số đầu tiên là biểu đồ hiện ra ở đây.</span></p><button type="button" class="btn sm" data-action="measure-today">Ghi số đo</button></div>`;

    h += `<h2>Đồ của ${esc(buddyName())}</h2><div class="outfits">${OUTFITS.map((o, i) => `<div class="outfit ${b.n >= o.at ? 'on' : 'locked'}">${buddyCanvas('idle', 'of-buddy', '', i + 1)}<b>${o.name}</b><span>${b.n >= o.at ? 'Đã mở' : `Còn ${o.at - b.n} buổi`}</span></div>`).join('')}</div>`;
    const mDates = [...new Set([...plannedMeasureDates, ...Object.keys(S.measures), ...extraMeasureDates])].sort();
    h += `<h2>Sửa số liệu</h2><div class="opts">${optRow('p-goal', 'target', 'Mục tiêu cân và vòng bụng', goals.weight ? `${esc(goals.weight)} kg` : '', `<div class="muted small">Đặt mục tiêu để hiện đường đứt nét trên biểu đồ.</div>
      <div class="inline-inputs" style="margin-bottom:10px">
        <label>Cân mục tiêu (kg)<div class="field"><input inputmode="decimal" data-goal="weight" placeholder="${esc(weightPh)}" value="${esc(goals.weight ?? '')}"><span class="unit">kg</span></div></label>
        <label>Bụng mục tiêu (cm)<div class="field"><input inputmode="decimal" data-goal="waist" placeholder="nhập cm" value="${esc(goals.waist ?? '')}"><span class="unit">cm</span></div></label>
      </div>
      ${!paceCheck.ok ? `<div class="pace-warn">${esc(paceCheck.message)}</div>` : ''}`)}${optRow('p-list', 'scale', 'Số đo từng ngày', '', `<table class="list"><thead><tr><th>Ngày</th><th>Cân (kg)</th><th>Bụng (cm)</th></tr></thead><tbody>
      ${mDates.map(d => { const m = S.measures[d] || {}; return `<tr><td>${wdShort(d)} ${dm(d)}</td>
        <td><input inputmode="decimal" data-measure="weight" data-date="${d}" value="${esc(m.weight ?? '')}" aria-label="Cân ngày ${dm(d)}"></td>
        <td><input inputmode="decimal" data-measure="waist" data-date="${d}" value="${esc(m.waist ?? '')}" aria-label="Vòng bụng ngày ${dm(d)}"></td></tr>`; }).join('')}
      </tbody></table>
      <div class="measure-tools">
        <button type="button" class="btn sm primary" data-action="measure-today">+ Ghi số đo hôm nay</button>
        <input type="date" class="date-input" id="adhoc-measure-date" value="${t}" aria-label="Chọn ngày đo khác">
        <button type="button" class="btn sm" data-action="add-measure-date">+ Thêm ngày</button>
      </div>`)}</div>`;

    h += `<div class="opts" style="margin-top:12px">${optRow('p-photo', 'camera', 'Ảnh trước và sau', `${Object.keys(S.photos).filter(d => S.photos[d]).length}/${Math.max(1, plannedPhotoDates.length)} lần`, `<div class="card"><div class="habits">
      ${plannedPhotoDates.slice(0, 8).map(d => `<label class="habit"><input type="checkbox" class="check" data-action="photo" data-date="${d}" ${S.photos[d] ? 'checked' : ''}> ${wdShort(d)} ${dm(d)}${d === '2027-02-05' ? ' (ảnh kết quả)' : ''}${d < t && !S.photos[d] ? ' <span class="muted small">(chưa chụp)</span>' : ''}</label>`).join('')}
      </div><div id="ba-container" style="margin-top:12px"><div class="muted small">Đang kiểm tra ảnh lưu trên máy...</div></div></div>`)}</div>`;

    const heatEnd = range.weeks > 13 ? addDays(range.start, 13 * 7 - 1) : range.end;
    let heatSum = 0;
    let heat = `<h2>Điểm ngày</h2><div class="card"><div class="muted small" style="margin-bottom:8px">Mỗi ô là 1 ngày (T2→CN). Đậm hơn = điểm cao hơn (0–4).</div>
      <div class="heat">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<span class="wdh">${w}</span>`).join('')}`;
    for (let d = mondayOf(range.start); d <= heatEnd; d = addDays(d, 1)) {
      if (d < range.start || d > range.end) { heat += `<div style="visibility:hidden"></div>`; continue; }
      const sc = d <= t ? dayScore(d) : 0;
      heatSum += sc;
      heat += `<div class="s${sc} ${d > t ? 'future' : ''} ${d === t ? 'today' : ''}" title="${dm(d)}: ${sc}/4"></div>`;
    }
    heat += `</div><div class="legend" style="margin-top:8px"><span>Ít</span>${[0, 1, 2, 3, 4].map(k => `<span class="heat" style="display:inline-grid;grid-template-columns:14px"><div class="s${k}" style="width:14px"></div></span>`).join('')}<span>Nhiều</span></div></div>`;
    if (heatSum) h += heat;

    const best = {};
    Object.keys(S.logs).sort().forEach(d => {
      const log = S.logs[d]; const day = getDay(log.src);
      Object.entries(log.ex || {}).forEach(([i, e]) => {
        if (!e) return;
        const b = day && day.blocks ? day.blocks[i] : null;
        const eName = e.name;
        e.sets.filter(x => x.ok && (x.m || eName)).forEach(x => {
          const v = eName
            ? { name: eName, reps_mode: e.reps_mode || 'reps' }
            : ((b && b.type === 'exercise' && b[x.m]) ? b[x.m] : null);
          if (!v) return;
          const w = parseNum(x.w);
          const key = `${v.name}${x.m && MODES[x.m] && placeOf(programForDate(d)) !== 'gym' ? ' · ' + MODES[x.m] : ''}`;
          const cur = best[key] || (best[key] = { last: null, lastD: null, max: null, bw: v.reps_mode !== 'reps', reps: 0 });
          if (w !== null) { cur.last = w; cur.lastD = d; cur.max = Math.max(cur.max ?? 0, w); }
          cur.reps = Math.max(cur.reps, parseNum(x.r) ?? 0);
          if (cur.bw) cur.lastD = d;
        });
      });
    });
    const keys = Object.keys(best).sort();
    if (keys.length) h += `<div class="opts" style="margin-top:20px">${optRow('p-best', 'trophy', 'Tạ từng bài', keys.length ? `${keys.length} bài` : '', keys.length ? `<table class="list"><thead><tr><th>Bài</th><th>Gần nhất</th><th>Nặng nhất</th></tr></thead><tbody>
      ${keys.map(k => { const r = best[k]; return `<tr><td>${esc(k)}</td><td class="num">${r.bw ? `${fmt(r.reps)} lần` : (r.last !== null ? fmt(r.last) + ' kg' : '–')}</td><td class="num">${r.bw ? '' : (r.max !== null ? fmt(r.max) + ' kg' : '–')}</td></tr>`; }).join('')}
      </tbody></table>` : '<div class="muted small">Tập xong vài hiệp là bảng này sẽ có số liệu.</div>')}</div>`;
    return h;
  }

  async function hydrateBeforeAfter() {
    const box = document.getElementById('ba-container');
    if (!box) return;
    try {
      const entries = (await listPhotoEntries()).filter(e => e.angle === baAngle).sort((a, b) => a.date.localeCompare(b.date));
      const allDates = [...new Set(entries.map(e => e.date))];
      const angleTabs = `<div class="seg" style="margin-bottom:8px">${PHOTO_ANGLES.map(a => `<button type="button" data-action="ba-angle" data-angle="${a.key}" aria-pressed="${baAngle === a.key}">${a.label}</button>`).join('')}</div>`;
      if (allDates.length < 2) {
        box.innerHTML = `${angleTabs}<div class="muted small">Ảnh lưu riêng trên máy bạn, không gửi lên mạng. Cần ít nhất 2 ngày có ảnh cùng góc để kéo thanh so sánh trước và sau (có thể tải ảnh ở các ngày chụp trên màn Hôm nay).</div>`;
        return;
      }
      if (!allDates.includes(baBefore)) baBefore = allDates[0];
      if (!allDates.includes(baAfter) || baAfter === baBefore) baAfter = allDates[allDates.length - 1];
      const eB = entries.find(e => e.date === baBefore);
      const eA = entries.find(e => e.date === baAfter);
      const uB = trackUrl(eB.blob);
      const uA = trackUrl(eA.blob);
      box.innerHTML = `${angleTabs}
        <div class="ba-controls">
          <label class="small muted">Trước<select data-action="ba-before">${allDates.map(d => `<option value="${d}" ${d === baBefore ? 'selected' : ''}>${dm(d)}</option>`).join('')}</select></label>
          <label class="small muted">Sau<select data-action="ba-after">${allDates.map(d => `<option value="${d}" ${d === baAfter ? 'selected' : ''}>${dm(d)}</option>`).join('')}</select></label>
        </div>
        <div class="ba-wrap">
          <div class="ba-stage" id="ba-stage" style="--pos:50%">
            <img src="${uA}" alt="Ảnh sau ${dm(baAfter)}">
            <img src="${uB}" alt="Ảnh trước ${dm(baBefore)}" class="ba-top">
            <div class="ba-divider"></div>
            <span class="ba-tag l">${dm(baBefore)}</span>
            <span class="ba-tag r">${dm(baAfter)}</span>
          </div>
          <input type="range" class="ba-range" min="0" max="100" value="50" data-action="ba-slide" aria-label="Thanh trượt so sánh trước và sau">
        </div>
        <div class="muted small" style="margin-top:6px">Ảnh lưu riêng trên máy bạn, không gửi lên mạng.</div>`;
    } catch (e) {
      box.innerHTML = '<div class="muted small">Trình duyệt hiện không hỗ trợ lưu ảnh trên máy.</div>';
    }
  }

  // ===================== Màn Thêm, Lịch của tôi & Bộ tạo lịch =====================
  const WIZ_EQUIPMENT = [
    { id: 'bodyweight', label: 'Tay không (luôn có)', locked: true },
    { id: 'mat', label: 'Thảm tập' },
    { id: 'dumbbell', label: '1 quả tạ đơn' },
    { id: 'dumbbell_pair', label: '2 quả tạ đơn' },
    { id: 'barbell', label: 'Tạ đòn' },
    { id: 'bench', label: 'Ghế / sofa chắc' },
    { id: 'band', label: 'Dây kháng lực' },
    { id: 'pullup_bar', label: 'Xà đơn' },
  ];
  const WIZ_GOALS = [
    { id: 'fat_loss', title: 'Giảm mỡ, có cơ bụng', sub: 'Ưu tiên đốt năng lượng, giữ cơ' },
    { id: 'muscle', title: 'Tăng cơ, lên dáng', sub: 'Thêm hiệp nhiều khớp, tăng tạ dần' },
    { id: 'fitness', title: 'Khỏe và giữ dáng', sub: 'Cân bằng sức mạnh, tim mạch, lõi' },
    { id: 'glutes', title: 'Mông đùi săn chắc', sub: 'Tăng tần suất mông & đùi sau' },
  ];
  const WIZ_LIMITS = [
    { id: 'knee', label: 'Gối' },
    { id: 'lower_back', label: 'Lưng dưới' },
    { id: 'shoulder', label: 'Vai' },
    { id: 'wrist', label: 'Cổ tay' },
    { id: 'neck', label: 'Cổ', yogaOnly: true },
  ];
  const WIZ_FOCUS = [
    { id: 'abs', label: 'Bụng' },
    { id: 'chest', label: 'Ngực' },
    { id: 'back', label: 'Lưng' },
    { id: 'shoulders', label: 'Vai' },
    { id: 'arms', label: 'Tay' },
    { id: 'glutes', label: 'Mông' },
    { id: 'legs', label: 'Đùi' },
  ];
  const WIZ_DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const WIZ_DOW_LBL = { 1: 'T2', 2: 'T3', 3: 'T4', 4: 'T5', 5: 'T6', 6: 'T7', 0: 'CN' };

  // Dụng cụ phòng gym xếp theo nhóm. Mã theo docs/HOP_DONG_GYM_YOGA.md; tạ đơn ở phòng gym luôn có đủ cặp.
  const CARDIO_IDS = ['treadmill', 'bike', 'rower', 'elliptical'];
  const FREE_IDS = ['rack', 'adjustable_bench'];
  const GYM_GEAR = [
    { title: 'Tạ tự do', items: [
      { ids: ['dumbbell', 'dumbbell_pair'], label: 'Tạ đơn' }, { ids: ['barbell'], label: 'Thanh đòn' },
      ...FREE_IDS.filter(id => GYM_LABELS[id]).map(id => ({ ids: [id], label: GYM_LABELS[id] })),
      { ids: ['bench'], label: 'Ghế phẳng' }, { ids: ['pullup_bar'], label: 'Xà đơn' }, { ids: ['band'], label: 'Dây kháng lực' }, { ids: ['mat'], label: 'Thảm tập' },
    ] },
    { title: 'Máy và cáp', items: Object.keys(GYM_LABELS).filter(id => !CARDIO_IDS.includes(id) && !FREE_IDS.includes(id)).map(id => ({ ids: [id], label: GYM_LABELS[id] })) },
    { title: 'Máy cardio', items: CARDIO_IDS.filter(id => GYM_LABELS[id]).map(id => ({ ids: [id], label: GYM_LABELS[id] })) },
  ];
  const GYM_ALL = GYM_GEAR.flatMap(g => g.items.flatMap(it => it.ids));
  const FREE_GEAR = GYM_GEAR[0].items.flatMap(it => it.ids);
  const GYM_PRESETS = (Array.isArray(RULES.gymPresets) && RULES.gymPresets.length ? RULES.gymPresets : [
    { id: 'full', label: 'Đủ máy', equipment: GYM_ALL },
    { id: 'small', label: 'Phòng nhỏ', equipment: [...FREE_GEAR, 'cable', 'lat_pulldown', 'leg_press', 'treadmill', 'bike'] },
    { id: 'free', label: 'Chỉ tạ tự do', equipment: FREE_GEAR },
  ]).map(p => ({ id: p.id, label: p.label, equipment: (p.equipment || []).filter(id => GYM_ALL.includes(id)) }));
  const hasItem = (list, it) => it.ids.every(id => list.includes(id));
  const samePreset = (list, p) => GYM_GEAR.every(g => g.items.every(it => hasItem(list, it) === it.ids.some(id => p.equipment.includes(id))));
  // attr: 'data-wiz-eq' trong bộ tạo lịch, 'data-edit-eq' trong tờ đổi dụng cụ
  function gymGearHtml(list, attr) {
    const n = GYM_GEAR.reduce((t, g) => t + g.items.filter(it => hasItem(list, it)).length, 0);
    const total = GYM_GEAR.reduce((t, g) => t + g.items.length, 0);
    return `<div class="wiz-field"><span>Chọn nhanh</span><div class="chip-wrap">${GYM_PRESETS.map(p => `<button type="button" class="chip" data-action="gym-preset" data-val="${esc(p.id)}" aria-pressed="${samePreset(list, p)}">${esc(p.label)}</button>`).join('')}</div></div>
      <div class="muted small" id="gear-count" style="margin-top:8px">Đang chọn ${n}/${total}. Bỏ tick món phòng tập của bạn không có.</div>
      ${GYM_GEAR.map(g => (g.items.length ? `<div class="wiz-field"><span>${g.title}</span><div class="eq-grid two">${g.items.map(it => `<label class="eq-item"><input type="checkbox" ${attr}="${it.ids.join(',')}" ${hasItem(list, it) ? 'checked' : ''}><span>${esc(it.label)}</span></label>`).join('')}</div></div>` : '')).join('')}`;
  }
  const homeGearHtml = (list, attr) => `<div class="eq-grid">${WIZ_EQUIPMENT.map(eq => `<label class="eq-item"><input type="checkbox" ${attr}="${eq.id}" ${list.includes(eq.id) || eq.locked ? 'checked' : ''} ${eq.locked ? 'disabled' : ''}><span>${esc(eq.label)}</span></label>`).join('')}</div>`;
  const propsHtml = (list, attr) => `<div class="eq-grid">${Object.entries(YDATA.propLabels).map(([id, lbl]) => `<label class="eq-item"><input type="checkbox" ${attr}="${id}" ${list.includes(id) ? 'checked' : ''}><span>${esc(lbl)}</span></label>`).join('')}</div>`;

  const WIZ_LAST = 6;      // 1 nơi tập, 2 về bạn, 3 mục tiêu, 4 lịch tuần, 5 dụng cụ, 6 xem trước
  const WIZ_PLACES = [
    { id: 'home', sub: 'Tay không, tạ, ghế, dây ở nhà', anim: 'pushup' },
    { id: 'gym', sub: 'Máy, cáp, tạ đòn. Tự đổi bài khi thiếu máy', anim: 'barcurl' },
    { id: 'yoga', sub: 'Chuỗi tư thế có dẫn nhịp thở', anim: 'stcobra' },
  ];
  const YOGA_DAYS = { 2: [2, 5], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6] };
  const defaultDaysFor = n => [...((wizDraft && wizDraft.place === 'yoga' && YOGA_DAYS[n]) || (RULES.defaultTrainingDays && RULES.defaultTrainingDays[String(n)]) || [1, 3, 5])];

  function openWizard(place = null) {
    const prof = S.profile || {};
    const curW = latestMeasuredWeight();
    const defaultStart = todayISO() > PLAN_END || S.programs.activeId !== 'tet-2027' ? GEN.snapToMonday(todayISO()) : '2027-02-08';
    wizDraft = {
      place: null,
      name: '',
      startWhen: 'now',
      startDate: defaultStart,
      weeks: 13,
      gender: prof.gender === 'female' ? 'female' : 'male',
      weightKg: curW || 65,
      heightCm: parseNum(prof.heightCm) || 168,
      age: prof.age !== null && prof.age !== undefined ? prof.age : '',
      level: prof.level || 'beginner',
      yogaLevel: yogaLevelOf(prof),
      maxDumbbellKg: 14.5,
      limitations: Array.isArray(prof.limitations) ? [...prof.limitations] : [],
      focus: Array.isArray(prof.focus) ? [...prof.focus].slice(0, 2) : [],
      excluded: Array.isArray(prof.excluded) ? [...prof.excluded] : [],
      cycleCare: false,
      pregnant: false,
      seed: Math.floor(Date.now() % 1000000),
    };
    wizPreview = null;
    wizEditName = '';
    wizStep = 1;
    if (PLACES[place]) { setWizPlace(place); wizStep = 2; }
    tab = 'more';
    document.querySelectorAll('.tabbar button').forEach(b => {
      if (b.dataset.tab === 'more') b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    render(true);
    window.scrollTo(0, 0);
  }

  // Đổi nơi tập thì mục tiêu, số buổi và dụng cụ về mặc định của nơi đó; thông tin về bạn giữ nguyên
  function setWizPlace(place) {
    const d = wizDraft, prof = S.profile || {};
    if (!d || d.place === place) return;
    const yoga = place === 'yoga';
    d.place = place;
    wizEditName = ''; wizPreview = null;
    d.goal = yoga ? (Object.keys(YDATA.goalLabels)[0] || 'flexibility') : 'fitness';
    d.weeks = yoga ? 4 : 13;
    d.daysPerWeek = yoga ? 3 : 4;
    d.trainingDays = yoga ? [1, 3, 5] : [1, 2, 4, 5];
    d.minutes = yoga ? 20 : 45;
    const saved = place === 'gym' ? prof.gymEquipment : prof.equipment;
    d.equipment = Array.isArray(saved) && saved.length ? [...new Set([...saved, 'bodyweight'])]
      : ['bodyweight', ...(place === 'gym' ? GYM_PRESETS[0].equipment : ['mat', 'dumbbell', 'bench'])];
    d.props = Array.isArray(prof.yogaProps) ? [...prof.yogaProps] : ['mat'];
  }

  const goalName = (place, goal) => (place === 'yoga' ? YDATA.goalLabels[goal] : (RULES.goalLabels && RULES.goalLabels[goal])) || goal;
  function buildWizardPreview() {
    const d = wizDraft, yoga = d.place === 'yoga';
    const durLbl = d.weeks === 4 ? '1 tháng' : (d.weeks === 13 ? '3 tháng' : (d.weeks === 26 ? '6 tháng' : '1 năm'));
    if (!wizEditName) wizEditName = `${d.place === 'home' ? '' : `${yoga ? 'Yoga' : 'Gym'}: `}${goalName(d.place, d.goal)} · ${durLbl}`;
    const startDate = d.startWhen === 'now' ? startMondayFor(todayISO(), d.trainingDays) : GEN.snapToMonday(d.startDate || '2027-02-08');
    const limitations = d.limitations.filter(id => yoga || !(WIZ_LIMITS.find(l => l.id === id) || {}).yogaOnly);
    if (yoga) {
      const female = d.gender === 'female';
      wizPreview = YOGA.createProgram({
        kind: 'yoga', name: wizEditName, startDate, weeks: d.weeks, gender: d.gender, level: d.yogaLevel, goal: d.goal,
        daysPerWeek: d.daysPerWeek, trainingDays: [...d.trainingDays], minutes: d.minutes, props: [...d.props], limitations,
        cycleCare: female && d.cycleCare, pregnant: female && d.pregnant,
        age: parseNum(d.age), weightKg: d.weightKg, heightCm: d.heightCm, seed: d.seed,
      }, YDATA);
      wizPreview.kind = 'yoga';
    } else {
      const raw = Object.assign({}, d, { name: wizEditName, startDate, limitations, excluded: (S.profile && S.profile.excluded) || [] });
      delete raw.place;
      if (d.place === 'gym') Object.assign(raw, { place: 'gym', maxDumbbellKg: 40 });      // phòng gym có tạ đơn nặng, không giới hạn theo quả tạ ở nhà
      wizPreview = GEN.createProgram(raw, CATALOG, RULES, S.logs, {});
    }
    wizPreview.id = 'preview';
    wizPreview.overrides = {};
    wizStep = WIZ_LAST;
  }
  const previewDay = (p, date) => (placeOf(p) === 'yoga' ? buildYogaDay(p, date) : GEN.buildDay(p, date, CATALOG, RULES, WEIGHTS));

  function renderWizard() {
    const d = wizDraft;
    if (!d) { wizStep = 0; return renderMore(); }
    const yoga = d.place === 'yoga', gym = d.place === 'gym';
    const bar = `<div class="wiz-steps" aria-hidden="true">${Array.from({ length: WIZ_LAST - 1 }, (_, n) => `<i class="wiz-step ${n < wizStep ? 'on' : ''}"></i>`).join('')}</div>`;
    let h = `<div class="row" style="margin-bottom:4px">
      <button type="button" class="link" data-action="wiz-back">‹ ${wizStep === 1 ? 'Quay lại Thêm' : 'Bước trước'}</button>
      <span class="spacer"></span>
      <span class="muted small">${wizStep < WIZ_LAST ? `${d.place && wizStep > 1 ? `${PLACES[d.place].label} · ` : ''}Bước ${wizStep}/${WIZ_LAST - 1}` : 'Xem trước'}</span>
    </div>${bar}`;
    const nav = (action, label, ok = true) => `<div class="wiz-nav"><button type="button" class="btn" data-action="wiz-back">‹ Quay lại</button><button type="button" class="btn primary" data-action="${action}" ${ok ? '' : 'disabled'}>${label} ›</button></div>`;

    if (wizStep === 1) {
      h += `<h1>Bạn tập ở đâu?</h1>
        <div class="place-list">${WIZ_PLACES.filter(p => p.id !== 'yoga' || YOGA).map(p => `<button type="button" class="place-card" data-tone="${PLACES[p.id].tone}" data-action="wiz-place" data-val="${p.id}" aria-pressed="${d.place === p.id}">
          <span class="pc-t"><b>${PLACES[p.id].label === 'Tại nhà' ? 'Tập tại nhà' : PLACES[p.id].label}</b><span>${p.sub}</span></span>${buddyCanvas(p.anim, 'pc-buddy')}</button>`).join('')}</div>`;
    } else if (wizStep === 2) {
      const female = d.gender === 'female';
      const blocked = yoga && female && d.pregnant;
      h += `<h1>Về bạn</h1><div class="card">
        <div class="wiz-field"><span>Giới tính</span>
          <div class="seg"><button type="button" data-action="wiz-gender" data-val="male" aria-pressed="${!female}">Nam</button>
          <button type="button" data-action="wiz-gender" data-val="female" aria-pressed="${female}">Nữ</button></div>
        </div>
        <div class="wiz-row2">
          <label class="wiz-field"><span>Cân nặng (kg)</span><input type="number" step="0.5" min="30" max="200" class="wiz-input" data-wiz="weightKg" value="${esc(d.weightKg)}"></label>
          <label class="wiz-field"><span>Chiều cao (cm)</span><input type="number" min="120" max="230" class="wiz-input" data-wiz="heightCm" value="${esc(d.heightCm)}"></label>
        </div>
        <label class="wiz-field"><span>Tuổi (không bắt buộc)</span><input type="number" min="12" max="95" class="wiz-input" data-wiz="age" placeholder="vd: 28" value="${esc(d.age)}"></label>
        <div class="wiz-field"><span>${yoga ? 'Bạn muốn tập ở mức nào?' : 'Trình độ tập luyện'}</span>
          ${yoga ? `<div class="goal-grid">${YOGA_LEVELS.map(([id, lbl, sub]) => `<button type="button" class="goal-card" data-action="wiz-yoga-level" data-val="${id}" aria-pressed="${d.yogaLevel === id}"><b>${lbl}</b><span>${sub}</span></button>`).join('')}</div>${yogaLevelNote(d.yogaLevel) ? `<div class="muted small" style="margin-top:8px">${yogaLevelNote(d.yogaLevel)}</div>` : ''}` : `<div class="seg">
            <button type="button" data-action="wiz-level" data-val="beginner" aria-pressed="${d.level === 'beginner'}">Mới tập</button>
            <button type="button" data-action="wiz-level" data-val="novice" aria-pressed="${d.level === 'novice'}">&lt; 1 năm</button>
            <button type="button" data-action="wiz-level" data-val="intermediate" aria-pressed="${d.level === 'intermediate'}">&gt; 1 năm</button>
          </div>`}
        </div>
        <div class="wiz-field"><span>Chỗ đang đau (nếu có)</span>
          <div class="chip-wrap">${WIZ_LIMITS.filter(l => yoga || !l.yogaOnly).map(l => `<button type="button" class="chip" data-action="wiz-limit" data-val="${l.id}" aria-pressed="${d.limitations.includes(l.id)}">${esc(l.label)}</button>`).join('')}</div>
        </div>
        ${yoga && female ? `<div class="eq-grid">
          <label class="eq-item"><input type="checkbox" data-wiz-flag="cycleCare" ${d.cycleCare ? 'checked' : ''}><span>Tập nhẹ hơn vào ngày hành kinh<small>Bớt tư thế lộn ngược và siết bụng</small></span></label>
          <label class="eq-item"><input type="checkbox" data-wiz-flag="pregnant" ${d.pregnant ? 'checked' : ''}><span>Mình đang mang thai</span></label>
        </div>` : ''}
        ${blocked ? `<div class="warn-box">${PREGNANT_NOTE}</div>` : ''}
      </div>${nav('wiz-next', 'Tiếp theo', !blocked)}`;
    } else if (wizStep === 3) {
      h += `<h1>Mục tiêu của bạn</h1><div class="card">
        ${yoga ? yogaGoalCards(d.goal, 'wiz-goal') : `<div class="goal-grid">${WIZ_GOALS.map(g => `<button type="button" class="goal-card" data-action="wiz-goal" data-val="${g.id}" aria-pressed="${d.goal === g.id}"><b>${esc(g.title)}</b><span>${esc(g.sub)}</span></button>`).join('')}</div>
        <div class="wiz-field"><span>Vùng muốn ưu tiên (tối đa 2)</span>
          <div class="chip-wrap">${WIZ_FOCUS.map(f => `<button type="button" class="chip" data-action="wiz-focus" data-val="${f.id}" aria-pressed="${d.focus.includes(f.id)}">${esc(f.label)}</button>`).join('')}</div>
        </div>`}
        <div class="wiz-field"><span>Thời lượng lịch</span>
          <div class="seg">${[[4, '1 tháng'], [13, '3 tháng'], [26, '6 tháng'], [52, '1 năm']].map(([w, lbl]) => `<button type="button" data-action="wiz-weeks" data-val="${w}" aria-pressed="${d.weeks === w}">${lbl}</button>`).join('')}</div>
        </div>
        <div class="wiz-field"><span>Bắt đầu</span>
          <div class="seg">${[['now', 'Từ hôm nay'], ['date', todayISO() <= PLAN_END && S.programs.activeId === 'tet-2027' ? 'Sau Tết, chọn ngày' : 'Chọn ngày']].map(([v, lbl]) => `<button type="button" data-action="wiz-when" data-val="${v}" aria-pressed="${d.startWhen === v}">${lbl}</button>`).join('')}</div>
          <div class="muted small" style="margin-top:6px">${d.startWhen === 'now' ? (noPlan() ? 'Bắt đầu từ ngày tập gần nhất bạn chọn.' : 'Thay lịch đang dùng từ hôm nay. Nhật ký cũ vẫn còn, đổi về lúc nào cũng được.') : 'Tự chỉnh về thứ Hai kế tiếp. Tới lúc đó vẫn tập theo lịch đang dùng.'}</div>
        </div>
        ${d.startWhen === 'now' ? '' : `<label class="wiz-field"><span>Ngày bắt đầu</span>
          <input type="date" class="wiz-input" data-wiz="startDate" value="${esc(d.startDate)}">
        </label>`}
      </div>${nav('wiz-next', 'Tiếp theo')}`;
    } else if (wizStep === 4) {
      const consec = GEN.maxConsecutiveDays(d.trainingDays);
      const countOk = d.trainingDays.length === d.daysPerWeek && d.trainingDays.length <= 6;
      const suggestedDays = defaultDaysFor(d.daysPerWeek);
      h += `<h1>Lịch trong tuần</h1><div class="card">
        <div class="wiz-field"><span>Số buổi mỗi tuần (không chọn 7 ngày)</span>
          <div class="seg">${(yoga ? [2, 3, 4, 5, 6] : [3, 4, 5, 6]).map(n => `<button type="button" data-action="wiz-dpw" data-val="${n}" aria-pressed="${d.daysPerWeek === n}">${n}${yoga ? '' : ' buổi'}</button>`).join('')}</div>
        </div>
        <div class="wiz-field"><span>Chọn đúng ${d.daysPerWeek} thứ tập (đang chọn ${d.trainingDays.length})</span>
          <div class="dow-grid">${WIZ_DOW_ORDER.map(dow => `<button type="button" class="dow-btn" data-action="wiz-dow" data-val="${dow}" aria-pressed="${d.trainingDays.includes(dow)}">${WIZ_DOW_LBL[dow]}</button>`).join('')}</div>
        </div>
        ${!yoga && consec >= 3 ? `<div class="warn-box">Bạn đang chọn ${consec} ngày liên tiếp, nên xen ngày nghỉ để cơ hồi phục.
          <div style="margin-top:6px"><button type="button" class="btn sm" data-action="wiz-suggest-days">Gợi ý bộ ngày giãn đều (${suggestedDays.map(x => WIZ_DOW_LBL[x]).join(', ')})</button></div></div>` : ''}
        <div class="wiz-field"><span>Thời lượng mỗi buổi${yoga ? ' (phút)' : ''}</span>
          <div class="seg">${(yoga ? YOGA_MINUTES : [30, 45, 60]).map(m => `<button type="button" data-action="wiz-min" data-val="${m}" aria-pressed="${d.minutes === m}">${m}${yoga ? '' : ' phút'}</button>`).join('')}</div>
        </div>
      </div>${nav('wiz-next', 'Tiếp theo', countOk)}`;
    } else if (wizStep === 5) {
      h += `<h1>${gym ? 'Phòng gym của bạn có gì?' : (yoga ? 'Đồ tập yoga bạn có' : 'Dụng cụ bạn có')}</h1><div class="card">
        ${gym ? gymGearHtml(d.equipment, 'data-wiz-eq') : (yoga ? `<div class="muted small">Không có cũng tập được. Có thêm gạch, dây hay gối thì app nhắc cách dùng để vào tư thế dễ hơn.</div>${propsHtml(d.props, 'data-wiz-prop')}` : `${homeGearHtml(d.equipment, 'data-wiz-eq')}
        <label class="wiz-field"><span>Tạ đơn nặng nhất đang có (kg)</span>
          <input type="number" step="0.5" min="2.5" max="60" class="wiz-input" data-wiz="maxDumbbellKg" value="${esc(d.maxDumbbellKg)}">
        </label>`)}
      </div>${nav('wiz-preview', 'Xem trước')}`;
    } else if (wizPreview) h += yoga ? renderYogaPreview(wizPreview) : renderGymHomePreview(wizPreview);
    return h;
  }

  const previewWarnings = p => (p.warnings && p.warnings.length ? `<div class="warn-box">${p.warnings.map(w => `<div>• ${esc(w)}</div>`).join('')}</div>` : '');
  const previewButtons = `<div style="display:grid;gap:8px;margin-top:14px">
        <button type="button" class="btn primary block" data-action="wiz-commit">Bắt đầu lịch này</button>
        <button type="button" class="btn block" data-action="wiz-reroll">↻ Đổi bài khác</button>
      </div>`;
  function previewWeek(p) {
    const days = [0, 1, 2, 3, 4, 5, 6].map(k => addDays(p.params.startDate, k)).map(d => ({ d, day: previewDay(p, d) }));
    const cells = days.map(({ d, day }) => (!day || day.session === 'Nghỉ' ? { d, label: 'Nghỉ', cls: 'rest' } : { d, label: day.session, cls: 'hi' }));
    return { days, html: `<div style="margin-top:8px"><div class="small" style="font-weight:700">Tuần 1 mẫu</div>${renderWeekPreview(cells)}</div>` };
  }
  const previewHead = (p, place) => `<label class="wiz-field" style="margin-top:0"><span>Tên lịch (sửa được)</span>
          <input type="text" class="wiz-input" data-wiz-name="1" value="${esc(wizEditName)}">
        </label>
        <div class="head-meta" style="margin-top:10px">
          <span class="badge place" data-tone="${PLACES[place].tone}">${PLACES[place].label}</span>
          <span class="badge accent">${p.params.weeks} tuần</span>
          <span class="badge">${p.params.startDate <= todayISO() ? 'Hôm nay' : dm(p.params.startDate)} → ${dm(p.endDate)}</span>
          <span class="badge">${p.params.daysPerWeek} buổi/tuần · ${p.params.minutes}p</span>
        </div>`;

  function renderYogaPreview(p) {
    const wk = previewWeek(p), train = wk.days.filter(x => x.day && x.day.session !== 'Nghỉ');
    if (p.params.pregnant || !train.length) {
      return `<h1>Chưa xếp lịch được</h1><div class="warn-box">${(p.warnings && p.warnings.length ? p.warnings : [PREGNANT_NOTE]).map(esc).join('<br>')}</div>
        <div class="wiz-nav"><button type="button" class="btn" data-action="wiz-back">‹ Quay lại</button></div>`;
    }
    const phases = [];
    for (let w = 0; w < p.params.weeks; w++) {
      const d = previewDay(p, addDays(p.params.startDate, w * 7)), last = phases[phases.length - 1];
      if (!d || !d.phase) continue;
      if (last && last.name === d.phase) last.to = w + 1; else phases.push({ name: d.phase, from: w + 1, to: w + 1 });
    }
    return `<h1>Xem trước lịch yoga</h1>
      <div class="card">${previewHead(p, 'yoga')}
        ${phases.length > 1 && phases.length < 9 ? `<div class="muted small" style="margin-top:6px"><b>Giai đoạn:</b> ${phases.map(x => `${esc(x.name)} (T${x.from}${x.to > x.from ? `–${x.to}` : ''})`).join(' · ')}</div>` : ''}
        ${wk.html}
      </div>${previewWarnings(p)}
      <h2>Các buổi trong tuần 1</h2><div class="prev-sess-list">${train.map(({ d, day }, k) => {
        const rows = poseRows(day.blocks.flatMap(b => b.steps || []));
        return `<details class="prev-sess" ${k ? '' : 'open'}><summary class="prev-sess-head"><span>${wdLong(d)}</span><span class="badge">${rows.length} tư thế, ${day.estimatedMinutes} phút</span></summary>
          ${rows.map(r => `<button type="button" class="prev-ex-row" data-action="open-pose" data-pose="${esc(r.pose)}"><i class="pic">${poseThumb(r.pose)}</i><span class="prev-ex-info"><b>${esc(r.pose)}</b><span>${r.time}</span></span></button>`).join('')}
        </details>`;
      }).join('')}</div>${previewButtons.replace('Đổi bài khác', 'Đổi bộ tư thế')}`;
  }

  function renderGymHomePreview(p) {
    const gym = placeOf(p) === 'gym';
    const phases = (RULES.phases && RULES.phases[String(p.params.weeks)]) || [];
    const wk = previewWeek(p);
    const blk0 = p.blocks[0];
    const sessKeys = Object.keys(blk0.sessions || {});
    return `<h1>Xem trước lịch ${gym ? 'gym' : 'tập'}</h1>
      <div class="card">${previewHead(p, gym ? 'gym' : 'home')}
        <div class="muted small" style="margin-top:6px"><b>Giai đoạn:</b> ${phases.map(ph => `${esc(ph.name)} (T${ph.from}–${ph.to})`).join(' · ')}</div>
        <div class="muted small" style="margin-top:4px"><b>Gợi ý hằng ngày:</b> Đạm <b>${p.nutrition.proteinG}g</b> · Nước <b>${p.nutrition.waterMl}ml</b> · Bước chân <b>${GEN.formatSteps(p.stepsTarget)}</b></div>
        ${p.params.weeks > 4 ? '<div class="muted small" style="margin-top:4px">Tuần 4, 8, 12… là tuần giảm tải; tuần cuối là tuần kiểm tra.</div>' : `<div class="muted small" style="margin-top:4px">Lịch 1 tháng: không giảm tải; tuần 4 là ${p.params.age !== null && p.params.age < 18 ? 'tuần hoàn thiện' : 'tuần kiểm tra'}.</div>`}
        ${wk.html}
      </div>${previewWarnings(p)}
      <h2>Các buổi tập (Khối 1)</h2><div class="prev-sess-list">${sessKeys.map(sk => {
        const slots = GEN.effectiveSlotsForWeek(p, 0, sk, 1, CATALOG).slots;
        const dowMatch = Object.entries(blk0.scheduleByDow).find(([, v]) => v === sk);
        const hit = dowMatch ? wk.days.find(x => parseISO(x.d).getDay() === Number(dowMatch[0])) : wk.days[0];
        return `<div class="prev-sess">
          <div class="prev-sess-head"><span>${esc(sk)}</span><span class="badge">≈ ${hit && hit.day ? hit.day.estimatedMinutes : p.params.minutes} phút</span></div>
          ${slots.map((sl, si) => {
            const cands = GEN.swapCandidates(p, 0, sk, si, CATALOG, RULES, S.profile || {}, 1);
            return `<div class="prev-ex-row"><i class="pic">${exThumb(sl.name)}</i>
              <div class="prev-ex-info"><b>${esc(sl.name)}</b><span>${sl.sets} hiệp · ${sl.reps_mode === 'hold_sec' ? `giữ ${sl.reps_min}–${sl.reps_max} giây` : (sl.reps_mode === 'amrap_leave_in_reserve' ? 'chừa 2 lần' : `${sl.reps_min}–${sl.reps_max} lần`)}</span></div>
              ${cands.length ? `<button type="button" class="link small" data-action="swap-ex-sheet" data-prog="preview" data-block-idx="0" data-sess="${esc(sk)}" data-slot="${si}" data-week="1">Đổi bài</button>` : ''}
            </div>`;
          }).join('')}
        </div>`;
      }).join('')}</div>${previewButtons}`;
  }

  // ===================== Tài khoản =====================
  const accStatus = () => {
    const s = ACC.state;
    if (s.status === 'syncing') return 'Đang đồng bộ…';
    if (s.status === 'offline') return 'Đang không có mạng. Có mạng lại app sẽ tự đồng bộ.';
    if (s.status === 'error' || s.status === 'expired') return s.error || 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để đồng bộ tiếp.';
    if (!s.syncedAt) return 'Chưa đồng bộ lần nào.';
    const m = Math.floor((Date.now() - s.syncedAt) / 60000);
    return `Đã đồng bộ ${m < 1 ? 'vừa xong' : m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : `${Math.floor(m / 1440)} ngày trước`}.`;
  };
  function renderAccount() {
    if (!ACC) return '';
    const u = ACC.user;
    if (!u) {
      return `<h2>Tài khoản</h2><div class="card acc-card">
        <p>Đăng nhập để giữ lịch và nhật ký khi đổi điện thoại. Không có tài khoản vẫn dùng app bình thường.</p>
        <div class="acc-row"><button type="button" class="btn primary" data-action="acc-open" data-mode="up">Đăng ký</button>
        <button type="button" class="btn" data-action="acc-open" data-mode="in">Đăng nhập</button></div>
        <button type="button" class="acc-link" data-action="acc-privacy">App lưu những gì?</button></div>`;
    }
    const dead = ACC.state.status === 'expired';
    return `<h2>Tài khoản</h2><div class="card acc-card">
      <b class="acc-mail">${esc(u.email)}</b>
      <p id="acc-status" role="status">${esc(accStatus())}</p>
      <div class="acc-row">${dead ? '<button type="button" class="btn primary" data-action="acc-open" data-mode="in">Đăng nhập lại</button>' : '<button type="button" class="btn" data-action="acc-sync">Đồng bộ ngay</button>'}
      <button type="button" class="btn" data-action="acc-out">Đăng xuất</button></div>
      <div class="acc-links"><button type="button" class="acc-link" data-action="acc-privacy">App lưu những gì?</button>
      <button type="button" class="acc-link danger" data-action="acc-open" data-mode="del">Xóa tài khoản</button></div></div>`;
  }
  const ACC_FORM = {
    up: { title: 'Đăng ký', btn: 'Đăng ký', note: 'Dùng email thật để lấy lại được mật khẩu khi quên.' },
    in: { title: 'Đăng nhập', btn: 'Đăng nhập', note: '' },
    reset: { title: 'Quên mật khẩu', btn: 'Gửi email đặt lại', note: 'Nhập email đã đăng ký, app gửi cho bạn đường dẫn đặt mật khẩu mới.' },
    del: { title: 'Xóa tài khoản', btn: 'Xóa vĩnh viễn', note: 'Xóa tài khoản cùng toàn bộ lịch, nhật ký và ảnh tiến độ của tài khoản này trên máy. Không lấy lại được. Muốn giữ thì xuất file sao lưu trước.' },
  };
  function openAccForm(mode, mail = '') {
    const f = ACC_FORM[mode], u = ACC.user;
    const re = mode === 'in' && u;                       // hết phiên, đăng nhập lại
    const askGuest = (mode === 'up' || mode === 'in') && !u && ACCOUNT.hasData(S);
    openSheet(`<form id="acc-form" data-mode="${mode}" novalidate>
      <h3>${f.title}</h3>
      ${f.note ? `<p class="acc-note">${f.note}</p>` : ''}
      ${mode === 'del' ? `<input type="email" value="${esc(u.email)}" autocomplete="username" hidden>` : `<label class="acc-field">Email<input type="email" name="mail" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(mail || (re ? u.email : ''))}"></label>`}
      ${mode === 'reset' ? '' : `<label class="acc-field">${mode === 'up' ? 'Mật khẩu (ít nhất 8 ký tự)' : 'Mật khẩu'}<input type="password" name="pw" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}"></label>
      <label class="acc-show"><input type="checkbox" class="check" data-acc-show="1"><span>Hiện mật khẩu</span></label>`}
      ${askGuest ? `<fieldset class="acc-guest"><legend>Máy này đang có lịch và nhật ký tập. Là của bạn phải không?</legend>
        <label><input type="radio" name="guest" value="1"><span>Của mình, đưa vào tài khoản</span></label>
        <label><input type="radio" name="guest" value="0"><span>Không phải, để riêng ra</span></label></fieldset>` : ''}
      <p class="acc-err" id="acc-err" role="alert" hidden></p>
      <div class="actions"><button type="submit" class="btn ${mode === 'del' ? 'danger' : 'primary'} block">${f.btn}</button>
      ${mode === 'in' ? '<button type="button" class="btn ghost block" data-action="acc-open" data-mode="reset">Quên mật khẩu</button>' : ''}
      ${mode === 'in' && !u ? '<button type="button" class="btn ghost block" data-action="acc-open" data-mode="up">Chưa có tài khoản? Đăng ký</button>' : ''}
      ${mode === 'up' ? '<button type="button" class="btn ghost block" data-action="acc-open" data-mode="in">Đã có tài khoản? Đăng nhập</button>' : ''}
      <button type="button" class="btn ghost block" data-action="close-sheet">Đóng</button></div></form>`);
  }
  async function submitAccForm(form) {
    const mode = form.dataset.mode, btn = form.querySelector('[type=submit]'), err = form.querySelector('#acc-err');
    if (btn.disabled) return;
    const val = n => (form.elements[n] ? form.elements[n].value : '');
    const fail = t => { err.textContent = t; err.hidden = false; };
    const guest = form.querySelector('.acc-guest') ? val('guest') : '0';
    err.hidden = true;
    if (guest === '') return fail('Chọn giúp mình: dữ liệu đang có trên máy là của bạn hay của người khác.');
    btn.disabled = true; btn.textContent = 'Đang xử lý…';
    try {
      if (mode === 'reset') {
        await ACC.resetPassword(val('mail'));
        toast('Nếu email này đã đăng ký, thư đặt lại mật khẩu sẽ tới trong vài phút. Nhớ xem cả mục Spam.', 6000);
      } else if (mode === 'del') {
        const uid = await ACC.deleteAccount(val('pw'));
        await clearPhotoStore(photoDbName(uid)).catch(() => {});
        toast('Đã xóa tài khoản và dữ liệu');
      } else {
        await ACC[mode === 'up' ? 'signUp' : 'signIn'](val('mail'), val('pw'), guest === '1');
        toast(ACC.state.status === 'ok' ? (mode === 'up' ? 'Đã tạo tài khoản và đồng bộ' : 'Đã đăng nhập và đồng bộ') : `Đã đăng nhập. ${accStatus()}`, 4000);
      }
      if (form.isConnected) closeSheet();
      rerender();
    } catch (e) {
      fail((e && e.code && e.message) || 'Có trục trặc. Thử lại sau ít phút.');
    } finally { btn.disabled = false; btn.textContent = ACC_FORM[mode].btn; }
  }
  const openPrivacy = () => openSheet(`<h3>App lưu những gì?</h3>
    <div class="acc-priv"><p><b>Khi không có tài khoản:</b> mọi thứ chỉ nằm trên máy này.</p>
    <p><b>Khi có tài khoản, app gửi lên máy chủ:</b> email, lịch tập, nhật ký, cân nặng, chiều cao, số đo, ghi chú, đạm và nước, tên bạn tập. Dùng để bạn mở lại trên máy khác.</p>
    <p><b>Không gửi lên:</b> ảnh tiến độ. Ảnh chỉ nằm trên máy đã chụp.</p>
    <p><b>Nơi lưu:</b> Firebase của Google. Mật khẩu do Google giữ dưới dạng đã mã hóa, app không đọc được. Người dùng khác không xem được dữ liệu của bạn; người quản lý app thì có quyền kỹ thuật để xem.</p>
    <p><b>Muốn xóa:</b> mục Tài khoản, bấm Xóa tài khoản. Dữ liệu trên máy chủ bị xóa ngay.</p></div>
    <div class="actions"><button type="button" class="btn ghost block" data-action="close-sheet">Đóng</button></div>`);

  // Hàng cài đặt: chạm để mở, nhớ hàng đang mở khi vẽ lại
  const openRows = new Set();
  const optRow = (id, icon, title, val, body) => `<details class="opt" data-row="${id}" ${openRows.has(id) ? 'open' : ''}><summary><span class="opt-ic">${UI.icon(icon)}</span><b>${title}</b><span class="opt-v">${val}</span>${UI.icon('chevronDown')}</summary><div class="opt-b">${body}</div></details>`;
  document.addEventListener('toggle', ev => { const r = ev.target.dataset && ev.target.dataset.row; if (r) openRows[ev.target.open ? 'add' : 'delete'](r); }, true);
  function renderMore() {
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const totalDone = Object.keys(S.logs).filter(d => S.logs[d] && S.logs[d].done).length;
    const backupDays = S.lastBackupAt ? Math.floor((Date.now() - new Date(S.lastBackupAt).getTime()) / 86400000) : null;
    const needBackupWarn = totalDone >= 3 && (backupDays === null || backupDays >= 7);
    const backupStatus = S.lastBackupAt
      ? `Sao lưu gần nhất: <b>${backupDays === 0 ? 'hôm nay' : `${backupDays} ngày trước`}</b> (${dm(iso(new Date(S.lastBackupAt)))})`
      : 'Chưa từng xuất file sao lưu trên máy này.';
    const reminderTime = (S.profile && S.profile.reminderTime) || '18:00';
    const activeId = (S.programs && S.programs.activeId) || 'none';
    const customProgs = Object.values((S.programs && S.programs.items) || {});
    const placeBadge = p => { const k = PLACES[placeOf(p)]; return `<span class="badge place" data-tone="${k.tone}">${UI.icon(k.icon)}${k.label}</span>`; };
    const progLine = p => (placeOf(p) === 'yoga' ? `${goalName('yoga', p.params.goal)} · ` : '');
    const ap = activeProgram();
    const range = activeRange(todayISO());
    const icsDesc = ap
      ? `Nhắc tập vào ${ap.params.trainingDays.map(d => WIZ_DOW_LBL[d]).join(', ')} đến ${dm(ap.endDate)} (báo trước 10 phút).`
      : `Tạo lịch lặp hằng ngày đến ${dm(noPlan() ? addDays(todayISO(), 55) : TET)} (báo trước 10 phút) để thêm vào Lịch iPhone hoặc Google Calendar.`;

    const progCard = p => `<div class="prog-card ${activeId === p.id ? 'active' : ''}">
            <div class="prog-card-head">
              <span>${esc(p.name)}</span>
              ${activeId === p.id ? '<span class="badge good">Đang dùng</span>' : ''}
            </div>
            <div>${placeBadge(p)}</div>
            <div class="muted small">${esc(progLine(p))}${p.params.weeks} tuần · ${dm(p.params.startDate)}–${dm(p.endDate || GEN.endDateOf(p.params.startDate, p.params.weeks))} · ${p.params.daysPerWeek} buổi/tuần (${p.params.trainingDays.map(x => WIZ_DOW_LBL[x]).join(', ')}) · ${p.params.minutes}p</div>
            ${activeId === p.id && p.params.startDate > todayISO() ? `<div class="warn-box">Lịch này chưa bắt đầu, nên từ nay đến ${dm(p.params.startDate)} vẫn tập theo lịch cũ.</div>` : ''}
            <div class="prog-actions">
              ${activeId === p.id && p.params.startDate > todayISO() ? `<button type="button" class="btn sm primary" data-action="prog-activate" data-prog="${esc(p.id)}" data-when="now">Dùng từ hôm nay</button>` : ''}
              ${activeId !== p.id ? `<button type="button" class="btn sm primary" data-action="prog-activate" data-prog="${esc(p.id)}">Dùng lịch này</button>` : ''}
              <button type="button" class="btn sm" data-action="prog-rename" data-prog="${esc(p.id)}">Đổi tên</button>
              <button type="button" class="btn sm" data-action="prog-days-sheet" data-prog="${esc(p.id)}">Đổi ngày tập</button>
              <button type="button" class="btn sm" data-action="prog-eq-sheet" data-prog="${esc(p.id)}">${{ home: 'Đổi dụng cụ/ưu tiên', gym: 'Đổi máy/ưu tiên', yoga: 'Đổi thời lượng/dụng cụ' }[placeOf(p)]}</button>
              <button type="button" class="btn sm ghost" style="color:var(--miss)" data-action="prog-delete" data-prog="${esc(p.id)}">Xóa</button>
            </div>
          </div>`;
    const yes = (on, txt) => (on ? txt : 'Tắt');
    return `<h1>Thêm</h1>
      <button type="button" class="help-row" data-action="guide-open">${buddyCanvas('wave,idle', 'help-lan', 'help')}<span><b>Hướng dẫn</b><span>Chỉ lại từng nút, và các câu hay hỏi</span></span>${UI.icon('chevronRight')}</button>
      ${renderAccount()}
      <h2>Lịch của tôi</h2>
      <div class="card">
        <button type="button" class="btn primary block" data-action="open-wizard" style="margin-bottom:10px">+ Tạo lịch tập mới</button>
        <div class="roadmap-list">
          ${noPlan() ? '<p class="np-note">Bạn chưa chọn lịch nào.</p>' : ''}
          ${customProgs.map(progCard).join('')}
          ${tetUsed() || todayISO() <= PLAN_END ? `${tetUsed() ? '' : '<h3 class="np-h">Lịch làm sẵn</h3>'}<div class="prog-card ${activeId === 'tet-2027' ? 'active' : ''}" data-row="tet">
            <div class="prog-card-head">
              <span>Tập đến Tết 2027</span>
              ${activeId === 'tet-2027' ? '<span class="badge good">Đang dùng</span>' : ''}
            </div>
            <div>${placeBadge(null)}</div>
            <div class="muted small">Tập tạ ở nhà, nặng về thân trên, tay và bụng. ${dm(PLAN_START)} đến ${dm(PLAN_END)}, vào giữa chừng cũng được.</div>
            ${activeId !== 'tet-2027' ? `<div class="prog-actions"><button type="button" class="btn sm" data-action="prog-activate" data-prog="tet-2027">Dùng lịch này</button></div>` : ''}
          </div>` : ''}
        </div>
      </div>
      <h2>Khi tập</h2>
      <div class="opts">
        ${optRow('coach', 'sound', 'Giọng huấn luyện viên', yes(S.coach.on, S.coach.lang === 'en' ? 'English' : 'Tiếng Việt'), `<div class="card" id="coach-card">${coachCard()}</div>`)}
        ${optRow('music', 'music', 'Nhạc nền', yes(S.music.calm || S.music.train, { low: 'Nhỏ', mid: 'Vừa', high: 'Lớn' }[S.music.vol]), `<div class="card" id="music-card">${musicCard()}</div>`)}
        ${optRow('remind', 'bell', 'Nhắc giờ tập', esc(reminderTime), `<div class="card">
        <div class="muted small">${esc(icsDesc)}</div>
        <div class="measure-tools">
          <input type="time" class="time-input" data-reminder-time="1" value="${esc(reminderTime)}" aria-label="Giờ tập hằng ngày">
          <button type="button" class="btn primary sm" data-action="export-ics">${UI.icon('bell')} Tải lịch nhắc (.ics)</button>
        </div>
      </div>`)}
        ${optRow('gear', 'today', 'Dụng cụ ở nhà', MODES[S.defaultMode], `<div class="seg">${Object.entries(MODES).map(([k, v]) => `<button data-action="default-mode" data-mode="${k}" aria-pressed="${S.defaultMode === k}">${v}</button>`).join('')}</div>
      <div class="muted small" style="margin-top:6px">Dùng cho lịch tập tại nhà. Mỗi ngày vẫn đổi riêng được ở màn Hôm nay.</div>`)}
        ${optRow('food', 'protein', 'Đạm và nước', `${esc(goalsFor(todayISO()).protein)} g, ${esc(goalsFor(todayISO()).water)} ml`, `<div class="card">
        <div class="muted small">Khi cộng đủ mục tiêu Đạm trong ngày, app tự động tick thói quen <b>Đủ đạm</b>.${programForDate(todayISO()) ? ' (Đang áp dụng cho lịch hiện tại.)' : ''}</div>
        <div class="inline-inputs">
          <label>Đạm mỗi ngày (g)<div class="field"><input inputmode="numeric" data-goal="protein" value="${esc(goalsFor(todayISO()).protein)}"><span class="unit">g</span></div></label>
          <label>Nước mỗi ngày (ml)<div class="field"><input inputmode="numeric" data-goal="water" value="${esc(goalsFor(todayISO()).water)}"><span class="unit">ml</span></div></label>
        </div>
      </div>`)}
        ${optRow('kinds', 'sparkles', 'Tập ở nhà, gym, yoga', '', `<div class="card">
        <div class="roadmap-list">${PROGRAMS.map(p => `<div class="roadmap-card ${p.status === 'active' ? 'active' : ''}">
          <div class="roadmap-head">
            <span>${esc(p.title)}</span>
            <span class="badge ${p.status === 'active' ? 'good' : ''}">${p.status === 'active' ? 'Đang mở' : 'Sắp mở'}</span>
          </div>
          <div class="muted small" style="margin-top:2px">${esc(p.subtitle)}</div>
          <div class="roadmap-eq">${p.equipmentPool.slice(0, 8).map(eq => `<span>${esc(eq.label)}</span>`).join('')}${p.equipmentPool.length > 8 ? `<span>và ${p.equipmentPool.length - 8} món khác</span>` : ''}</div>
          ${p.category !== 'home' ? `<button type="button" class="btn sm" style="margin-top:10px" data-action="open-wizard" data-place="${p.category}">Tạo lịch ${p.category === 'yoga' ? 'yoga' : 'gym'}</button>${p.category === 'yoga' ? ' <button type="button" class="btn sm" data-action="quick-yoga">Tập ngay</button>' : ''}` : ''}
        </div>`).join('')}</div>
      </div>`)}
      </div>
      <h2>Ứng dụng</h2>
      <div class="opts">
        ${optRow('theme', 'sun', 'Giao diện', { auto: 'Theo máy', light: 'Sáng', dark: 'Tối' }[S.theme] || 'Theo máy', `<div class="seg" role="group" aria-label="Giao diện sáng tối">
        <button type="button" data-action="theme" data-theme="auto" aria-pressed="${S.theme === 'auto'}">Theo máy</button>
        <button type="button" data-action="theme" data-theme="light" aria-pressed="${S.theme === 'light'}">Sáng</button>
        <button type="button" data-action="theme" data-theme="dark" aria-pressed="${S.theme === 'dark'}">Tối</button>
      </div>`)}
        ${optRow('buddy', 'heart', 'Bạn tập', esc(buddyName()), `<div class="card buddy-card">
        <button type="button" class="hs-pet" data-action="buddy-chat" aria-label="Chơi với ${esc(buddyName())}">${buddyCanvas('idle', 'bc-buddy', 'more')}</button>
        <label>Tên bạn tập<div class="field"><input type="text" data-buddy-name="1" maxlength="14" placeholder="Tin" value="${esc((S.buddy && S.buddy.name) || '')}" autocomplete="off"></div></label>
      </div>`)}
        ${optRow('backup', 'note', 'Sao lưu dữ liệu', S.lastBackupAt ? (backupDays === 0 ? 'Hôm nay' : `${backupDays} ngày trước`) : (needBackupWarn && !(ACC && ACC.user) ? '<span class="opt-warn">Nên sao lưu</span>' : 'Chưa có'), `<div class="card">
        <div class="muted small">${ACC && ACC.user ? 'Lịch và nhật ký đã có trong tài khoản. File sao lưu giữ thêm cả ảnh tiến độ, vì ảnh chỉ nằm trên máy này.' : 'Dữ liệu chỉ nằm trong trình duyệt của máy này.'} ${backupStatus}</div>
        ${needBackupWarn && !(ACC && ACC.user) ? `<div class="backup-warn">Bạn đã tập ${totalDone} buổi và ${backupDays === null ? 'chưa sao lưu lần nào' : `đã ${backupDays} ngày chưa sao lưu`}. Hãy xuất file sao lưu để giữ an toàn dữ liệu!</div>` : ''}
        <div class="actions" style="display:grid;gap:8px;margin-top:10px">
          <button class="btn primary" id="export-btn" data-action="export">Xuất file sao lưu</button>
          <label class="btn" style="text-align:center">Nhập từ file sao lưu<input type="file" accept="application/json,.json" data-action="import" hidden></label>
        </div>
      </div>`)}
        ${optRow('offline', 'moved', 'Tập khi không có mạng', '', `<div class="card">
        <div class="muted small" id="precache-status">Tải trước toàn bộ ${readyMediaCount()} ảnh bài tập (${S.profile && S.profile.gender === 'female' ? 'ưu tiên bản nữ' : 'bản nam'}) và giọng huấn luyện viên (khoảng 20 MB) để tập kể cả khi tắt mạng.</div>
        <button class="btn block" style="margin-top:10px" data-action="precache-media" id="precache-btn">Tải sẵn ảnh và giọng về máy</button>
      </div>`)}
        ${standalone ? '' : optRow('install', 'calendarPlus', 'Cài lên màn hình chính', '', `<div class="card"><ol class="steps">
        ${isIOS
          ? '<li>Mở trang này bằng <b>Safari</b>.</li><li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên).</li><li>Chọn <b>Thêm vào MH chính</b>.</li>'
          : '<li>Mở trang này bằng <b>Chrome</b>.</li><li>Bấm <b>⋮</b> ở góc trên.</li><li>Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.</li>'}
        </ol><div class="muted small">Sau khi cài, app mở toàn màn hình và dùng được khi không có mạng.</div></div>`)}
      </div>
      <h2>Tra cứu</h2>
      <div class="opts">
        ${optRow('plates', 'scale', 'Bảng ghép tạ 1 quả', '', `<div class="card"><div class="muted small" style="margin-bottom:6px">${esc(WEIGHTS.note)}</div>
        <table class="list"><thead><tr><th>Tổng bánh</th><th>Mỗi đầu lắp</th></tr></thead><tbody>
        ${WEIGHTS.steps.map(s => `<tr><td class="num"><b>${fmt(s.kg)} kg</b></td><td>${renderPlateSVG(s.kg, true) || esc(s.each_end)}</td></tr>`).join('')}
        </tbody></table></div>`)}
        ${optRow('rules', 'progress', 'Quy tắc tăng tạ', '', `<div class="card small">
        <p style="margin-top:0">Mỗi bài có khoảng lần, ví dụ 3×10–12. Khi <b>mọi hiệp</b> đều đạt số lần trên cùng, buổi sau app gợi ý lên mức tạ kế tiếp. Chưa đạt thì giữ tạ và cố thêm lần.</p>
        <p>Tạ đã 14,5 kg hoặc bài tay không: tăng độ khó (hạ chậm 3–4 giây, dừng 2 giây ở điểm khó, hoặc thêm 2–3 lần mỗi hiệp).</p>
        <p style="margin-bottom:0">Số tạ ghi là tổng bánh trên mỗi quả, chưa tính tay đòn. Bài có "/bên" thì ghi số lần của 1 bên.</p>
      </div>`)}
      </div>
      <div style="height:28px"></div>
      <button class="btn block" data-action="reset-all" style="color:var(--miss)">Xóa toàn bộ dữ liệu</button>
      <div class="muted small" style="margin-top:14px;text-align:center">Tập cùng Tin${range.none ? '' : ` · lịch hiện tại ${dm(range.start)}–${dm(range.end)}`}</div>`;
  }

  function currentWeekOf(prog) {
    if (!prog || !prog.params || !prog.params.startDate) return 1;
    if (todayISO() < prog.params.startDate) return 1;
    return Math.max(1, Math.floor(diffDays(prog.params.startDate, todayISO()) / 7) + 1);
  }

  function openSwapSheet(progId, blockIdx, sessKey, slotIdx, week = null) {
    const prog = progId === 'preview' ? wizPreview : (S.programs.items && S.programs.items[progId]);
    if (!prog) return;
    const rawWeek = week !== null && week !== undefined ? Number(week) : (progId === 'preview' ? 1 : (blockIdx * 8 + 1));
    const effWeek = progId === 'preview' ? 1 : Math.max(currentWeekOf(prog), rawWeek);
    const cands = GEN.swapCandidates(prog, blockIdx, sessKey, slotIdx, CATALOG, RULES, S.profile || {}, effWeek);
    const eff = GEN.effectiveSlotsForWeek(prog, blockIdx, sessKey, effWeek, CATALOG);
    const curSlot = eff.rawSlots[slotIdx];
    let html = `<h3>Đổi bài thay cho "${esc(curSlot ? curSlot.name : '')}"</h3>
      <div class="muted small">Chỉ hiện bài cùng kiểu động tác, đủ dụng cụ và hợp chỗ đau. Áp dụng từ tuần ${effWeek} trở đi (tuần đã qua giữ nguyên).</div>`;
    if (!cands.length) {
      html += `<div class="warn-box">Hiện chưa có bài thay thế khác phù hợp với bộ dụng cụ/hạn chế đang chọn.</div>`;
    } else {
      html += `<div class="prev-sess-list">${cands.map(c => {
        const m = getMedia(c.name);
        return `<div class="prev-ex-row">
          <i class="pic">${exThumb(c.name)}</i>
          <div class="prev-ex-info"><b>${esc(c.name)}</b><span>Mức ${c.level} · ${esc(((m || getInfo(c.name)) || {}).equipment || '')}</span></div>
          <button type="button" class="btn sm primary" data-action="apply-swap" data-prog="${esc(progId)}" data-block-idx="${blockIdx}" data-sess="${esc(sessKey)}" data-slot="${slotIdx}" data-week="${effWeek}" data-name="${esc(c.name)}">Chọn</button>
        </div>`;
      }).join('')}</div>`;
    }
    html += `<button type="button" class="btn ghost block" style="margin-top:10px" data-action="close-sheet">Đóng</button>`;
    openSheet(html);
  }

  let editDaysBuf = [];
  function openEditDaysSheet(progId) {
    const prog = S.programs.items && S.programs.items[progId];
    if (!prog) return;
    editDaysBuf = [...prog.params.trainingDays];
    const renderBody = () => {
      const need = prog.params.daysPerWeek;
      const ok = editDaysBuf.length === need;
      openSheet(`<h3>Đổi ngày tập · ${esc(prog.name)}</h3>
        <div class="muted small">Chọn đúng ${need} ngày (áp dụng từ tuần sau, log cũ giữ nguyên).</div>
        <div class="dow-grid">${WIZ_DOW_ORDER.map(dow => `<button type="button" class="dow-btn" data-action="edit-days-toggle" data-prog="${esc(progId)}" data-val="${dow}" aria-pressed="${editDaysBuf.includes(dow)}">${WIZ_DOW_LBL[dow]}</button>`).join('')}</div>
        <div class="wiz-nav">
          <button type="button" class="btn ghost" data-action="close-sheet">Đóng</button>
          <button type="button" class="btn primary" data-action="save-edit-days" data-prog="${esc(progId)}" ${ok ? '' : 'disabled'}>Lưu từ tuần sau</button>
        </div>`);
    };
    renderBody();
  }

  function openEditEqSheet(progId) {
    const prog = S.programs.items && S.programs.items[progId];
    if (!prog) return;
    if (placeOf(prog) === 'yoga') { openEditYogaSheet(progId, prog); return; }
    const eq = prog.params.equipment || ['bodyweight'], gym = placeOf(prog) === 'gym';
    const foc = new Set(prog.params.focus || []);
    const notStarted = todayISO() < prog.params.startDate;
    openSheet(`<h3>Đổi dụng cụ / ưu tiên</h3>
      <div class="muted small">${notStarted ? 'Lịch chưa bắt đầu — thay đổi sẽ dựng lại toàn bộ lịch.' : `Dựng lại từ tuần hiện tại (tuần ${currentWeekOf(prog)}) trở đi; các tuần đã qua giữ nguyên.`}</div>
      ${gym ? gymGearHtml(eq, 'data-edit-eq') : homeGearHtml(eq, 'data-edit-eq')}
      <div class="wiz-field"><span>Vùng ưu tiên (tối đa 2)</span>
        <div class="chip-wrap">${WIZ_FOCUS.map(f => `<button type="button" class="chip" data-action="edit-focus-toggle" data-val="${f.id}" aria-pressed="${foc.has(f.id)}">${esc(f.label)}</button>`).join('')}</div>
      </div>
      <div class="wiz-nav">
        <button type="button" class="btn ghost" data-action="close-sheet">Đóng</button>
        <button type="button" class="btn primary" data-action="save-edit-eq" data-prog="${esc(progId)}">${notStarted ? 'Áp dụng ngay' : 'Áp dụng từ tuần hiện tại'}</button>
      </div>`);
  }

  function openEditYogaSheet(progId, prog) {
    const p = prog.params, notStarted = todayISO() < p.startDate;
    openSheet(`<h3>Đổi thời lượng / dụng cụ</h3>
      <div class="muted small">${notStarted ? 'Lịch chưa bắt đầu, thay đổi áp dụng cho cả lịch.' : 'Áp dụng từ ngày mai. Các buổi đã qua và buổi hôm nay giữ nguyên.'}</div>
      <div class="wiz-field"><span>Thời lượng mỗi buổi (phút)</span>${minutesSeg(YOGA_MINUTES, p.minutes, 'pick-one')}</div>
      <div class="wiz-field"><span>Mục tiêu</span>${yogaGoalCards(p.goal, 'pick-one')}</div>
      <div class="wiz-field"><span>Đồ tập đang có</span>${propsHtml(p.props || [], 'data-edit-prop')}</div>
      <div class="wiz-nav">
        <button type="button" class="btn ghost" data-action="close-sheet">Đóng</button>
        <button type="button" class="btn primary" data-action="save-edit-yoga" data-prog="${esc(progId)}">Lưu thay đổi</button>
      </div>`);
  }

  function sessionVolume(date) {
    const s = sessionFor(date);
    const log = S.logs[date];
    if (!s || !s.day || !log) return { setsDone: 0, volumeKg: 0 };
    let setsDone = 0, volumeKg = 0;
    s.day.blocks.forEach((b, i) => {
      if (b.type === 'exercise') {
        const e = log.ex && log.ex[i];
        if (!e) return;
        e.sets.filter(x => x.ok).forEach(x => {
          setsDone++;
          const m = x.m || modeFor(date);
          const v = b[m] || b.one_dumbbell;
          const w = parseNum(x.w) || 0;
          const r = parseNum(x.r) || 0;
          if (w > 0 && r > 0) volumeKg += w * r * (v && v.per_side ? 2 : 1);
        });
      }
    });
    return { setsDone, volumeKg: Math.round(volumeKg * 10) / 10 };
  }

  function openSummarySheet(date) {
    const got = checkWins(true);
    const s = sessionFor(date);
    const st = sessionVolume(date);
    const streak = calcStreak(todayISO());
    const score = dayScore(date);
    const b = buddyStats();
    const levelUp = b.into === 0 && b.n > 0;
    const newFit = OUTFITS.find(o => o.at && o.at === b.n);
    const yoga = !!(s && s.day && s.day.kind === 'yoga');
    const tiles = yoga
      ? [[`${s.day.estimatedMinutes} phút`, 'Thời gian tập'], [poseRows(s.day.blocks.flatMap(x => x.steps || [])).length, 'Tư thế trong buổi']]
      : [st.setsDone ? [st.setsDone, 'Hiệp đã xong'] : null, st.volumeKg ? [`${fmt(st.volumeKg)} kg`, 'Tổng tạ đã nâng'] : null].filter(Boolean);
    openSheet(`<div class="sum-stage" data-tone="${sessionTone(s && s.day, false)}">${buddyCanvas('cheer,flip,dance,laugh', 'sum-buddy')}</div>
      <h3 class="sum-title">${levelUp ? `${esc(buddyName())} lên cấp ${b.level}!` : 'Xong buổi rồi!'}</h3>
      <div class="muted sum-sub">Buổi ${esc(sessionName(s))} đã xong. ${newFit ? `Mở mới: ${newFit.name}.` : `${b.left} buổi nữa ${esc(buddyName())} lên cấp ${b.level + 1}.`}</div>
      <div class="summary-grid">
        ${tiles.map(([v, k]) => `<div class="summary-tile"><b>${v}</b><span>${k}</span></div>`).join('')}
        <div class="summary-tile"><b>${streak} ngày</b><span>Chuỗi không bỏ buổi</span></div>
        <div class="summary-tile"><b>${score}/4</b><span>Điểm ngày</span></div>
      </div>
      ${winRows(date, got)}
      <div class="actions"><button type="button" class="btn primary" data-action="high-five">Đập tay với ${esc(buddyName())}</button></div>`);
    BUDDY.sync(document.querySelector('.sum-stage'));
  }

  // ===================== Xử lý sự kiện =====================
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') {
      if ($('#lightbox').classList.contains('open')) closeLightbox();
      else if ($('#overlay').classList.contains('open')) closeSheet();
      else trainClose();
    }
  });

  // Vuốt ngang đổi ngày trên màn Hôm nay
  let touchStart = null;
  view.addEventListener('touchstart', ev => {
    if (tab !== 'today' || ev.touches.length !== 1) return;
    if (ev.target.closest('input, textarea, select, button, .chips, .ba-wrap, .chart, .pose-viewer')) return;
    touchStart = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
  }, { passive: true });
  view.addEventListener('touchend', ev => {
    if (!touchStart || tab !== 'today' || ev.changedTouches.length !== 1) { touchStart = null; return; }
    const dx = ev.changedTouches[0].clientX - touchStart.x;
    const dy = ev.changedTouches[0].clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.6) {
      turnPage(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener('click', ev => {
    const tabBtn = ev.target.closest('[data-tab]');
    if (tabBtn) {
      const t = tabBtn.dataset.tab;
      // Bấm "Hôm nay" khi đang ở màn đó thì nhảy về ngày hôm nay
      go(t, t === 'today' && tab === 'today' ? todayISO() : undefined);
      return;
    }
    if (ev.target.id === 'overlay') { closeSheet(); return; }
    if (ev.target.id === 'lightbox') { closeLightbox(); return; }
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const date = el.dataset.date || curDate;
    const bi = el.dataset.block;
    switch (a) {
      case 'day-prev': turnPage(-1); break;
      case 'day-next': turnPage(1); break;
      case 'day-today': go('today', todayISO()); break;
      case 'goto-date': closeSheet(); go('today', date); break;
      case 'mode': S.modeByDate[curDate] = el.dataset.mode; save(); rerender(); break;
      case 'default-mode': S.defaultMode = el.dataset.mode; save(); rerender(); break;
      case 'theme': S.theme = el.dataset.theme; save(); applyTheme(S.theme); rerender(); break;
      case 'pose-mode': {
        const pv = el.closest('.pose-viewer');
        if (!pv) break;
        const next = pv.dataset.poseMode === 'anim' ? 'static' : 'anim';
        POSE.setMode(pv, next);
        el.textContent = next === 'anim' ? '2 tư thế' : '▶ Động';
        break;
      }
      case 'pose-play': {
        const pv = el.closest('.pose-viewer');
        if (pv) POSE.togglePlay(pv);
        break;
      }
      case 'pose-speed': {
        const pv = el.closest('.pose-viewer');
        if (pv) POSE.cycleSpeed(pv);
        break;
      }
      case 'open-ex': unlockAudio(); openExerciseModal(el.dataset.name); autoFollow(el.dataset.name, false); break;
      case 'open-pose': unlockAudio(); openPoseModal(el.dataset.pose); autoFollow(el.dataset.pose, true); break;
      case 'yoga-light': toggleYogaLight(el.dataset.date); break;
      case 'yoga-start': {
        const s = sessionFor(date);
        if (s && s.day) startYoga({ date, day: s.day, only: bi !== undefined ? +bi : null });
        break;
      }
      case 'quick-yoga': openQuickYoga(true); break;
      case 'food-open': foodSheet(true); break;
      case 'food-more': buzz(10); foodSeed++; foodSheet(); break;
      case 'food-avoid': buzz(10); S.food[el.dataset.val] = !S.food[el.dataset.val]; save(); foodSheet(); break;
      case 'chapter-open': chapterSheet(); break;
      case 'chapter-next': chapterNext(); break;
      case 'chapter-photos': closeSheet(); go('progress'); setTimeout(() => { const b = $('#ba-container'); if (b) b.scrollIntoView({ block: 'center' }); }, 300); break;
      case 'cir-open': cirSheet(el.dataset.mode); break;
      case 'cir-do': cirDo(el.dataset.mode, el); break;
      case 'cir-go': go('progress'); setTimeout(() => { const b = $('#circle-box'); if (b) b.scrollIntoView({ block: 'start' }); }, 200); break;
      case 'cir-share': cirShare(); break;
      case 'cir-refresh': cirLoad(true).then(() => toast(cir.err || 'Đã tải lại')); break;
      case 'cir-cheer': buzz([20, 40, 20]); S.circle.cheers = Object.assign({}, S.circle.cheers, { [el.dataset.uid]: todayISO() }); save(); cirDraw(); toast('Đã gửi lời cổ vũ'); break;
      case 'cir-leave': openSheet('<h3>Rời nhóm này?</h3><div class="muted small">Tên và ngày tập của bạn sẽ được xóa khỏi nhóm. Muốn vào lại thì cần mã nhóm.</div><div class="actions"><button type="button" class="btn danger" data-action="cir-leave-do">Rời nhóm</button><button type="button" class="btn ghost" data-action="close-sheet">Ở lại</button></div>'); break;
      case 'cir-leave-do': el.disabled = true; cirNet().leave(S.circle.code).then(() => { S.circle = { name: S.circle.name }; cir.list = null; cir.sent = ''; save(); closeSheet(); rerender(); toast('Đã rời nhóm'); }, () => { el.disabled = false; toast('Chưa rời được nhóm. Kiểm tra mạng rồi thử lại.'); }); break;
      case 'qt-open': openQuickTrain(true); break;
      case 'qt-min': qtSet({ minutes: +el.dataset.val }); break;
      case 'qt-focus': qtSet({ focus: el.dataset.val }); break;
      case 'qt-level': qtSet({ level: el.dataset.val }); break;
      case 'qt-equip': qtSet({ equip: S.quick.equip === 'dumbbell' ? 'none' : 'dumbbell' }); break;
      case 'qt-quiet': qtSet({ quiet: !S.quick.quiet }); break;
      case 'qt-preg': qt.pregnant = !qt.pregnant; openQuickTrain(); break;
      case 'qt-reroll': buzz(10); qt.seed += 137; openQuickTrain(); break;
      case 'qt-start': startQuickTrain(); break;
      case 'chal-swap': { const c = challengeNow(); if (c.done) break; S.challenge[c.mon] = { id: WIN.pickChallenge(c.mon, weekCtx(weekDates(todayISO())), c.id) }; save(); checkWins(); break; }
      case 'badges-all': allBadges = !allBadges; rerender(); break;
      case 'quick-min': quick.minutes = +el.dataset.val; openQuickYoga(); break;
      case 'quick-level': quick.level = el.dataset.val; openQuickYoga(); break;
      case 'quick-goal': quick.goal = el.dataset.val; openQuickYoga(); break;
      case 'quick-preg': quick.pregnant = !quick.pregnant; openQuickYoga(); break;
      case 'quick-reroll': quick.seed += 137; openQuickYoga(); break;
      case 'quick-start':
        if (quick.pregnant || !quick.day) break;
        closeSheet();
        startYoga({ date: todayISO(), day: quick.day, quick: { goal: quick.goal } });
        break;
      case 'pick-one':
        el.parentElement.querySelectorAll('[data-action="pick-one"]').forEach(x => x.setAttribute('aria-pressed', x === el));
        break;
      case 'save-edit-yoga': {
        const p = S.programs.items && S.programs.items[el.dataset.prog];
        if (!p) break;
        const [mins, goal] = [...document.querySelectorAll('#sheet [data-action="pick-one"][aria-pressed="true"]')].map(x => x.dataset.val);
        const props = [...document.querySelectorAll('#sheet [data-edit-prop]:checked')].map(x => x.dataset.editProp);
        patchYogaProgram(p, { minutes: +mins, goal, props }, todayISO() < p.params.startDate ? p.params.startDate : addDays(todayISO(), 1));
        S.profile.yogaProps = props;
        clearDayCache(); save(); closeSheet(); rerender();
        toast('Đã cập nhật lịch yoga');
        break;
      }
      case 'gym-preset': {
        const pre = GYM_PRESETS.find(x => x.id === el.dataset.val);
        if (!pre) break;
        if (el.closest('#sheet')) {
          document.querySelectorAll('#sheet [data-edit-eq]').forEach(x => { x.checked = x.dataset.editEq.split(',').some(id => pre.equipment.includes(id)); });
          syncGearSheet();
        } else if (wizDraft) { wizDraft.equipment = gearOf(pre); rerender(); }
        break;
      }
      case 'close-lightbox': closeLightbox(); break;
      case 'set-lr': onSetLR(el); break;
      case 'measure-today': {
        const d = todayISO();
        extraMeasureDates.add(d); openRows.add('p-list');
        rerender();
        const inp = document.querySelector(`input[data-measure="weight"][data-date="${d}"]`);
        if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
        break;
      }
      case 'add-measure-date': {
        const pick = document.getElementById('adhoc-measure-date');
        const d = pick && pick.value;
        if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) { toast('Vui lòng chọn ngày hợp lệ'); break; }
        extraMeasureDates.add(d); openRows.add('p-list');
        rerender();
        const inp = document.querySelector(`input[data-measure="weight"][data-date="${d}"]`);
        if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
        break;
      }
      case 'export-ics': {
        const tStr = (S.profile && S.profile.reminderTime) || '18:00';
        const ap = activeProgram();
        if (ap) {
          const startD = todayISO() > ap.params.startDate ? todayISO() : ap.params.startDate;
          const endD = ap.endDate || GEN.endDateOf(ap.params.startDate, ap.params.weeks);
          Promise.resolve(ICS.downloadWorkoutICS({
            timeStr: tStr,
            startDate: startD,
            endDate: endD,
            byDays: ap.params.trainingDays,
            minutes: ap.params.minutes,
            title: ap.name,
            filename: 'nhac-tap-lich-moi.ics',
          })).then(ok => { if (ok) toast(`Đã tải lịch nhắc ${tStr} theo thứ tập (.ics)`); });
        } else {
          Promise.resolve(ICS.downloadWorkoutICS({ timeStr: tStr, startDate: noPlan() || todayISO() > PLAN_START ? todayISO() : PLAN_START, endDate: noPlan() ? addDays(todayISO(), 55) : TET }))
            .then(ok => { if (ok) toast(`Đã tải lịch nhắc ${tStr} hằng ngày (.ics)`); });
        }
        break;
      }
      case 'cue': {
        const c = document.getElementById(el.dataset.target);
        if (!c) break;
        TRN.cue = !c.classList.contains('open');
        c.classList.toggle('open', TRN.cue);
        el.setAttribute('aria-expanded', TRN.cue);
        break;
      }
      case 'train-open': trainOpen(bi === undefined ? undefined : +bi); break;
      case 'train-close': trainClose(); break;
      case 'train-go': trainGo(+bi); break;
      case 'train-step': { const l = trainList(), n = l[l.indexOf(TRN.i) + +el.dataset.dir]; if (n !== undefined) trainGo(n); break; }
      case 'train-next': { const n = trainNext(TRN.i); if (n >= 0) trainGo(n); break; }
      case 'train-set': unlockAudio(); buzz(15); trainSet(); break;
      case 'train-pic': TRN.sel = el.dataset.name; trainSync(); break;
      case 'step': onStep(el); break;
      case 'lib-more': libMore = !libMore; rerender(); break;
      case 'music-btn': if (BGM && BGM.kind()) openSheet(`<div id="music-sheet">${musicSheet()}</div>`); else toggleMusic(); break;
      case 'set-tick': onSetTick(el); break;
      case 'warmup': {
        buzz(15);
        const log = getLog(curDate, true);
        const wu = log.warmup || (log.warmup = [false, false]);
        wu[+el.dataset.wk] = el.checked;
        save();
        break;
      }
      case 'tempo': unlockAudio(); startTempo(+bi); break;
      case 'coach-set-start': unlockAudio(); startGuide(+bi); if (TRN.on) $('#trn-scroll').scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); break; // đang đếm thì phải thấy người mẫu
      case 'coach-pace': buzz(10); cyclePace(); break;
      case 'coach-toggle': toggleCoach(); if (BGM) BGM.apply(); break;
      case 'music-toggle': buzz(10); toggleMusic(); break;
      case 'music-open': openSheet(`<div id="music-sheet">${musicSheet()}</div>`); break;
      case 'music-next': BGM.next(); break;
      case 'music-stop': BGM.stop(.8); closeSheet(); break;
      case 'music-set': setMusic(el.dataset.key, el.dataset.val); break;
      case 'music-test': {
        const k = el.dataset.key, me = BGM.trial() && BGM.kind() === k;
        if (me) { BGM.stop(.4); break; }
        unlockAudio(); musicAt = Date.now(); BGM.play(k, { trial: true });
        break;
      }
      case 'coach-read': {
        unlockAudio();
        if (HLV.status() === 'novoice') { closeLightbox(); openVoiceHelp(); break; }
        if (!VOX) HLV.toggleRead(el.dataset.key, !!el.dataset.pose);
        else if (VOX.following()) VOX.stopFollow();
        else startFollow(el.dataset.key, !!el.dataset.pose);
        syncListen();
        break;
      }
      case 'coach-set': {
        const k = el.dataset.key, v = el.dataset.val;
        S.coach[k] = k === 'on' ? v === 'true' : v; save();
        if (!S.coach.on) { HLV.hush(); if (VOX) VOX.stopFollow(); }
        if (k === 'lang') HLV.setLang();
        syncCoachButtons();
        $('#coach-card').innerHTML = coachCard();
        break;
      }
      case 'coach-test': unlockAudio(); if (!HLV.test()) toast('Máy chưa đọc được. Bạn xem mục bên dưới nhé.'); break;
      case 'coach-help': openVoiceHelp(); break;
      case 'coach-recheck': HLV.loadVoices(); $('#coach-card').innerHTML = coachCard(); toast(HLV.voices().length ? `Đã có giọng ${voiceWord()}` : `Chưa thấy giọng ${voiceWord()}. Đóng hẳn app rồi mở lại nhé.`); break;
      case 'abs-timer': unlockAudio(); startAbsHoldTimer(el.dataset.label, +el.dataset.secs, el.dataset.side === '1'); break;
      case 'warm-timer': { unlockAudio(); const wi = +bi; startGuidedSequence(warmPlan(trainDay().blocks[wi]).steps, 'Người ấm rồi, vào bài thôi!', doneBlock(wi)); break; }
      case 'cooldown-timer': unlockAudio(); startCooldownTimer(+el.dataset.min || 5, doneBlock(TRN.i)); break;
      case 'rpe': {
        const n = S.notes[date] || (S.notes[date] = { feel: '', text: '' });
        n.feel = n.feel === el.dataset.feel ? '' : el.dataset.feel;
        if (!n.feel && !n.text) delete S.notes[date];
        save();
        document.querySelectorAll('#note-section .rpe-btn').forEach(btn => {
          btn.setAttribute('aria-pressed', btn.dataset.feel === (n.feel || '') ? 'true' : 'false');
        });
        break;
      }
      case 'lib-place': libPlace = el.dataset.val; libGroup = libEquip = libLevel = 'Tất cả'; rerender(); break;
      case 'lib-level': libLevel = el.dataset.val; rerender(); break;
      case 'lib-group': libGroup = el.dataset.val; rerender(); break;
      case 'lib-equip': libEquip = el.dataset.val; rerender(); break;
      case 'ba-angle': baAngle = el.dataset.angle; hydrateBeforeAfter(); break;
      case 'photo-del':
        deletePhotoBlob(date, el.dataset.angle).then(async () => {
          const left = (await listPhotoEntries()).filter(x => x.date === date);
          if (!left.length) { delete S.photos[date]; save(); }
          rerender(); toast('Đã xóa ảnh');
        }).catch(() => {});
        break;
      case 'precache-media': precacheAllMedia(); break;
      case 'interval': {
        unlockAudio();
        const b = sessionFor(curDate).day.blocks[bi];
        startInterval(b, doneBlock(+bi));
        break;
      }
      case 'iv-pause':
        if (iv.paused) { iv.paused = false; iv.phaseEnd = Date.now() + iv.pausedLeft; el.textContent = 'Tạm dừng'; if (BGM) BGM.hold(false); }
        else { iv.paused = true; iv.pausedLeft = iv.phaseEnd - Date.now(); HLV.hush('seq'); el.textContent = 'Tiếp tục'; if (BGM) BGM.hold(true); }
        break;
      case 'iv-skip': skipIntervalStep(); break;
      case 'iv-stop': { const f = iv.opts.onStop; stopInterval(); if (f) f(); break; }
      case 'timer-add': timer.end += 15000; timer.total += 15; timer.beeped = false; HLV.restAdd(); $('#timer').classList.remove('over'); timerBuddy('rest'); tickTimer(); break;
      case 'timer-stop': stopRest(); break;
      case 'habit': {
        buzz(15);
        const k = +el.dataset.k;
        const hv = S.habits[date] || (S.habits[date] = [false, false, false]);
        hv[k] = el.checked;
        if (k === 0 && S.nutrition[date]) S.nutrition[date].auto = false;
        save();
        updateHabitsSection(date);
        break;
      }
      case 'photo': S.photos[date] = el.checked; save(); rerender(); break;
      case 'finish': {
        const log = getLog(date, true);
        log.done = true;
        save(); closeSheet(); trainClose(); stopRest(); keepAwake(false);
        if (BGM) BGM.stop(4);
        rerender();
        if (tab === 'today') {
          openSummarySheet(date);
          unlockAudio(); HLV.cheerDone();
          BUDDY.confetti();
        }
        break;
      }
      case 'summary-sheet': openSummarySheet(date); break;
      case 'high-five': closeSheet(); buzz([20, 40, 20]); window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => BUDDY.react($('.hs-buddy'), 'highfive'), 380); break;
      case 'buddy-tap': {
        buzz(15);
        // Có lúc phản ứng đúng chỗ được chạm, có lúc nói chuyện trong ngày
        if (CHAT) {
          const zone = ev.detail ? BUDDY.zoneAt($('.hs-stage .hs-buddy'), ev.clientX, ev.clientY) : '';
          buddySays(zone && Math.random() < .7 ? CHAT.touch(zone) : CHAT.chatter(buddyContext()));
        } else BUDDY.tap($('.hs-buddy'));
        break;
      }
      case 'buddy-chat': openChat(); break;
      case 'chat-poke': if (!ev.detail) petTouch(CHAT.ZONES[Math.floor(Math.random() * CHAT.ZONES.length)]); break;      // ngón tay do bindPet lo, đây là bàn phím
      case 'play-feed': if (play.night) setNight(false); toggleFoods($('#play-foods').hidden); break;
      case 'play-food': tapFood(el); break;
      case 'play-sleep': setNight(!play.night); break;
      case 'play-trick': { if (play.night) { setNight(false); break; } const t = chat.send('làm trò'); petSays(t); break; }
      case 'play-talk': chatView('talk'); break;
      case 'play-back': chatView('play'); break;
      case 'chat-chip': chatChip(el); break;
      case 'chat-close': closeSheet(); break;
      case 'undone': { const log = getLog(date, false); if (log) { log.done = false; save(); } closeSheet(); rerender(); break; }
      case 'food-eat':
      case 'nutri-add': {
        const dp = +el.dataset.p || 0, dw = +el.dataset.w || 0;
        const n = S.nutrition[date] || (S.nutrition[date] = { protein: 0, water: 0, log: [] });
        const prevP = n.protein;
        n.protein = Math.max(0, n.protein + dp);
        n.water = Math.max(0, n.water + dw);
        n.log.push({ dp, dw, lbl: el.dataset.lbl || '' });
        const goalP = goalsFor(date).protein;
        if (dp > 0 && prevP < goalP && n.protein >= goalP) {
          const hv = S.habits[date] || (S.habits[date] = [false, false, false]);
          if (!hv[0]) { hv[0] = true; n.auto = true; toast('Đạt mục tiêu đạm! Đã tự tick Đủ đạm 💪'); }
        }
        save();
        updateNutriSection(date);
        updateHabitsSection(date);
        if (el.dataset.action === 'food-eat') { buzz(15); foodSheet(); if (n.protein < goalP || prevP >= goalP) toast(`Đã ghi ${el.dataset.lbl}, +${dp} g đạm`); }
        break;
      }
      case 'nutri-undo': {
        const n = S.nutrition[date];
        if (!n || !n.log || !n.log.length) break;
        const last = n.log.pop();
        n.protein = Math.max(0, n.protein - (last.dp || 0));
        n.water = Math.max(0, n.water - (last.dw || 0));
        const goalP = goalsFor(date).protein;
        if ((last.dp || 0) > 0 && n.protein < goalP && n.auto && S.habits[date] && S.habits[date][0]) {
          S.habits[date][0] = false; n.auto = false;
        }
        if (!n.protein && !n.water && !n.log.length) delete S.nutrition[date];
        save();
        updateNutriSection(date);
        updateHabitsSection(date);
        break;
      }
      case 'nutri-reset': {
        // Chỉ gỡ tick Đủ đạm do app tự bật, tick người dùng tự bấm thì giữ
        if ((S.nutrition[date] || {}).auto && S.habits[date]) S.habits[date][0] = false;
        delete S.nutrition[date];
        save();
        updateNutriSection(date);
        updateHabitsSection(date);
        toast('Đã đặt lại đạm & nước hôm nay');
        break;
      }
      case 'skip-today-sheet': skipTodaySheet(date); break;
      case 'skip-reason': skipReason = el.dataset.reason; skipTodaySheet(date); break;
      case 'recovery-sheet': recoverySheet(el.dataset.missed.split(',').filter(Boolean), el.dataset.from); break;
      case 'apply-recovery': {
        const missed = el.dataset.missed.split(',').filter(Boolean);
        const plan = buildWeekPlan(missed, el.dataset.from, el.dataset.mode, 'ignored');
        S.moves = plan.moves;
        S.skipped = plan.skipped;
        save(); closeSheet(); rerender();
        toast(plan.dropped.length
          ? `Đã xếp lại lịch (cắt ${plan.dropped.map(d => (getDay(d) || {}).session || '').join(', ')})`
          : (plan.mode === 'ignore' ? 'Đã đánh dấu nghỉ chủ động buổi trước' : `Đã xếp bù buổi vào hôm nay (${plan.firstDaySess})`));
        break;
      }
      case 'apply-skip': {
        const plan = buildWeekPlan([date], el.dataset.from, el.dataset.mode, el.dataset.reason || 'busy');
        S.moves = plan.moves;
        S.skipped = plan.skipped;
        save(); closeSheet(); rerender();
        const whenLbl = date === todayISO() ? 'Hôm nay' : `${wdShort(date)} ${dm(date)}`;
        const nextLbl = plan.nextNonRest ? `${wdShort(plan.nextNonRest.date)} tập ${plan.nextNonRest.session}` : 'tuần sau tập tiếp';
        toast(`${whenLbl} nghỉ · ${nextLbl}`);
        break;
      }
      case 'unskip': {
        if (S.skipped) delete S.skipped[date];
        save(); rerender(); toast('Đã khôi phục buổi tập hôm nay');
        break;
      }
      case 'shift-sheet': shiftSheet(date); break;
      case 'do-shift': {
        const sim = simulateShift(date, +el.dataset.steps);
        if (!sim.ok) { toast('Không dời được'); break; }
        S.moves = sim.moves;
        save(); closeSheet(); rerender();
        toast(sim.dropped.length ? `Đã dời lịch. Bỏ buổi ${sim.dropped.map(d => (getDay(d) || {}).session || '').join(', ')} của tuần này.` : 'Đã dời lịch');
        break;
      }
      case 'reset-week': {
        weekDates(date).forEach(d => { delete S.moves[d]; if (S.skipped) delete S.skipped[d]; });
        save(); closeSheet(); rerender(); toast('Đã khôi phục lịch gốc của tuần');
        break;
      }
      case 'cal-prog':
        calViewProgId = el.dataset.prog;
        calMonth = null;
        rerender();
        break;
      case 'cal-month-prev':
        if (calMonth) { calMonth = shiftMonth(calMonth, -1); rerender(); }
        break;
      case 'cal-month-next':
        if (calMonth) { calMonth = shiftMonth(calMonth, 1); rerender(); }
        break;
      case 'open-wizard': closeSheet(); openWizard(el.dataset.place); break;
      case 'wiz-place': if (wizDraft) { setWizPlace(el.dataset.val); wizStep = 2; render(true); window.scrollTo(0, 0); } break;
      case 'wiz-back':
        if (wizStep <= 1) { wizStep = 0; wizDraft = null; wizPreview = null; }
        else wizStep -= 1;
        render(true); window.scrollTo(0, 0);
        break;
      case 'wiz-next':
        if (wizStep === 2 && wizDraft) {
          const bad = [['weightKg', 'Cân nặng', 30, 200, 'kg'], ['heightCm', 'Chiều cao', 120, 230, 'cm'], ['age', 'Tuổi', 12, 95, 'tuổi']]
            .find(([k, , lo, hi]) => { const x = wizDraft[k]; return x === '' || x === null || x === undefined ? k !== 'age' : !(x >= lo && x <= hi); });
          if (bad) {
            toast(wizDraft[bad[0]] === '' ? `Bạn chưa nhập ${bad[1].toLowerCase()}` : `${bad[1]} cần từ ${bad[2]} đến ${bad[3]} ${bad[4]}`);
            const inp = document.querySelector(`[data-wiz="${bad[0]}"]`); if (inp) inp.focus();
            break;
          }
        }
        if (wizStep === 4 && (!wizDraft || wizDraft.trainingDays.length !== wizDraft.daysPerWeek)) {
          toast(`Vui lòng chọn đúng ${wizDraft.daysPerWeek} ngày tập`);
          break;
        }
        if (wizStep < WIZ_LAST - 1) { wizStep += 1; render(true); window.scrollTo(0, 0); }
        break;
      case 'wiz-gender': if (wizDraft) { wizDraft.gender = el.dataset.val; rerender(); } break;
      case 'wiz-yoga-level': if (wizDraft) { wizDraft.yogaLevel = el.dataset.val; rerender(); } break;
      case 'wiz-level': if (wizDraft) { wizDraft.level = el.dataset.val; rerender(); } break;
      case 'wiz-limit':
        if (wizDraft) {
          const val = el.dataset.val;
          if (wizDraft.limitations.includes(val)) wizDraft.limitations = wizDraft.limitations.filter(x => x !== val);
          else wizDraft.limitations.push(val);
          rerender();
        }
        break;
      case 'wiz-goal': if (wizDraft) { wizDraft.goal = el.dataset.val; wizEditName = ''; rerender(); } break;
      case 'wiz-focus':
        if (wizDraft) {
          const val = el.dataset.val;
          if (wizDraft.focus.includes(val)) wizDraft.focus = wizDraft.focus.filter(x => x !== val);
          else if (wizDraft.focus.length < 2) wizDraft.focus.push(val);
          else toast('Chỉ chọn tối đa 2 vùng ưu tiên');
          rerender();
        }
        break;
      case 'wiz-weeks': if (wizDraft) { wizDraft.weeks = +el.dataset.val; wizEditName = ''; rerender(); } break;
      case 'wiz-dpw':
        if (wizDraft) {
          const n = +el.dataset.val;
          wizDraft.daysPerWeek = n;
          wizDraft.trainingDays = defaultDaysFor(n);
          rerender();
        }
        break;
      case 'wiz-dow':
        if (wizDraft) {
          const dow = +el.dataset.val;
          if (wizDraft.trainingDays.includes(dow)) {
            wizDraft.trainingDays = wizDraft.trainingDays.filter(x => x !== dow);
          } else if (wizDraft.trainingDays.length >= 6) {
            toast('Không chọn cả 7 ngày — cần tối thiểu 1 ngày nghỉ mỗi tuần');
          } else if (wizDraft.trainingDays.length >= wizDraft.daysPerWeek) {
            toast(`Bạn đã chọn đủ ${wizDraft.daysPerWeek} ngày — bỏ bớt 1 ngày trước khi chọn ngày mới`);
          } else {
            wizDraft.trainingDays.push(dow);
            wizDraft.trainingDays.sort((a, b) => a - b);
          }
          rerender();
        }
        break;
      case 'wiz-suggest-days':
        if (wizDraft) {
          wizDraft.trainingDays = defaultDaysFor(wizDraft.daysPerWeek);
          rerender();
        }
        break;
      case 'wiz-min': if (wizDraft) { wizDraft.minutes = +el.dataset.val; rerender(); } break;
      case 'wiz-preview':
        if (wizDraft) { buildWizardPreview(); render(true); window.scrollTo(0, 0); }
        break;
      case 'wiz-when': if (wizDraft) { wizDraft.startWhen = el.dataset.val; rerender(); } break;
      case 'wiz-reroll':
        if (wizDraft) {
          wizDraft.seed = (Number(wizDraft.seed) || 1) + 137;
          buildWizardPreview();
          rerender();
          toast(wizDraft.place === 'yoga' ? 'Đã đổi bộ tư thế' : 'Đã đổi tổ hợp bài mới');
        }
        break;
      case 'wiz-commit':
        if (wizPreview && wizDraft && !wizPreview.params.pregnant) {
          const id = `prog_${Date.now()}`;
          const finalName = (wizEditName || wizPreview.params.name || 'Lịch tập mới').trim();
          const savedProg = Object.assign({}, wizPreview, {
            id,
            name: finalName,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            genVersion: 1,
            overrides: wizPreview.overrides || {},
          });
          savedProg.params = Object.assign({}, savedProg.params, { name: finalName });
          S.programs = S.programs || { activeId: 'none', items: {} };
          S.programs.items[id] = savedProg;
          const first = noPlan(), startMsg = switchProgram(id, { fresh: true });
          const kind = placeOf(savedProg), pp = savedProg.params, prof0 = S.profile || {};
          S.profile = Object.assign(prof0, {
            gender: pp.gender,
            weightKg: pp.weightKg,
            heightCm: pp.heightCm,
            [kind === 'yoga' ? 'yogaLevel' : 'level']: pp.level,
            age: pp.age,
            // Lịch tạ không hỏi về cổ nên giữ lại điều đã khai ở lịch yoga
            limitations: [...(pp.limitations || []), ...(kind !== 'yoga' && (prof0.limitations || []).includes('neck') ? ['neck'] : [])],
          }, kind === 'yoga' ? { yogaProps: [...(pp.props || [])] } : {
            focus: [...pp.focus],
            stepsTarget: savedProg.stepsTarget,
            [kind === 'gym' ? 'gymEquipment' : 'equipment']: [...pp.equipment],
          });
          // Không ghi đè S.goals của lịch Tết (mỗi lịch tự tạo có mục tiêu đạm/nước riêng theo goalsFor(date))
          clearDayCache();
          wizStep = 0; wizDraft = null; wizPreview = null; wizEditName = '';
          calViewProgId = null; calMonth = null;
          save();
          // Lịch đầu tiên: về thẳng Hôm nay để thấy buổi tập và được chỉ dẫn
          if (first || (S.guide.hi && !S.guide.today)) go('today', todayISO()); else { render(true); window.scrollTo(0, 0); }
          toast(`Đã tạo lịch. ${startMsg.replace(/^Đã (đổi|chọn) lịch\. /, '')}`);
        }
        break;
      case 'cal-other': toast('Bạn đang xem lịch khác. Muốn tập theo lịch này: vào Thêm, bấm Dùng lịch này.'); break;
      case 'prog-activate': {
        const id = el.dataset.prog, p = S.programs.items[id];
        if (p && p.params.startDate > todayISO() && !el.dataset.when) {
          openSheet(`<h3>Bắt đầu khi nào?</h3><div class="muted">${esc(p.name)}</div>
            <div class="actions"><button type="button" class="btn primary" data-action="prog-activate" data-prog="${esc(id)}" data-when="now">Từ hôm nay</button>
            <button type="button" class="btn" data-action="prog-activate" data-prog="${esc(id)}" data-when="later">Đợi đến ${dm(p.params.startDate)}</button>
            <button type="button" class="btn ghost" data-action="close-sheet">Đóng</button></div>`);
          break;
        }
        const first = noPlan(), msg = switchProgram(id, { now: el.dataset.when === 'now' });
        calViewProgId = null; calMonth = null;
        // Người mới vừa chọn lịch đầu tiên thì về Hôm nay để thấy buổi tập và được chỉ dẫn
        save(); if (first || (S.guide.hi && !S.guide.today)) go('today', todayISO()); else rerender();
        closeSheet(); toast(msg);
        break;
      }
      case 'prog-rename': {
        const p = S.programs.items && S.programs.items[el.dataset.prog];
        if (!p) break;
        const nn = prompt('Tên lịch mới:', p.name);
        if (nn && nn.trim()) { p.name = nn.trim(); p.params.name = p.name; p.updatedAt = Date.now(); clearDayCache(); save(); rerender(); toast('Đã đổi tên lịch'); }
        break;
      }
      case 'prog-delete': {
        const p = S.programs.items && S.programs.items[el.dataset.prog];
        if (!p) break;
        if (confirm(`Xóa lịch "${p.name}"? Các log buổi đã tập và ảnh tiến độ vẫn được giữ nguyên.`)) {
          delete S.programs.items[el.dataset.prog];
          if (S.programs.activeId === el.dataset.prog) {
            const back = tetUsed() ? 'tet-2027' : 'none';
            S.programs.activeId = back;
            if (progMarks().length) S.programs.history = [...progMarks().filter(m => m.id !== el.dataset.prog && m.from < todayISO()), { from: todayISO(), id: back }];
          }
          if (calViewProgId === el.dataset.prog) calViewProgId = null;
          clearDayCache(); save(); rerender();
          toast('Đã xóa lịch (log đã tập vẫn còn nguyên)');
        }
        break;
      }
      case 'prog-days-sheet': openEditDaysSheet(el.dataset.prog); break;
      case 'edit-days-toggle': {
        const p = S.programs.items && S.programs.items[el.dataset.prog];
        if (!p) break;
        const dow = +el.dataset.val;
        if (editDaysBuf.includes(dow)) editDaysBuf = editDaysBuf.filter(x => x !== dow);
        else if (editDaysBuf.length >= 6) { toast('Cần tối thiểu 1 ngày nghỉ mỗi tuần'); break; }
        else if (editDaysBuf.length >= p.params.daysPerWeek) { toast(`Chỉ chọn đúng ${p.params.daysPerWeek} ngày`); break; }
        else editDaysBuf.push(dow);
        editDaysBuf.sort((a, b) => a - b);
        const need = p.params.daysPerWeek;
        openSheet(`<h3>Đổi ngày tập · ${esc(p.name)}</h3>
          <div class="muted small">Chọn đúng ${need} ngày (áp dụng từ tuần sau, log cũ giữ nguyên).</div>
          <div class="dow-grid">${WIZ_DOW_ORDER.map(d2 => `<button type="button" class="dow-btn" data-action="edit-days-toggle" data-prog="${esc(p.id)}" data-val="${d2}" aria-pressed="${editDaysBuf.includes(d2)}">${WIZ_DOW_LBL[d2]}</button>`).join('')}</div>
          <div class="wiz-nav">
            <button type="button" class="btn ghost" data-action="close-sheet">Đóng</button>
            <button type="button" class="btn primary" data-action="save-edit-days" data-prog="${esc(p.id)}" ${editDaysBuf.length === need ? '' : 'disabled'}>Lưu từ tuần sau</button>
          </div>`);
        break;
      }
      case 'save-edit-days': {
        const p = S.programs.items && S.programs.items[el.dataset.prog];
        if (!p || editDaysBuf.length !== p.params.daysPerWeek) break;
        const curWeek = Math.max(1, Math.floor(diffDays(p.params.startDate, todayISO()) / 7) + 1);
        const fromWeek = todayISO() < p.params.startDate ? 1 : curWeek + 1;
        if (placeOf(p) === 'yoga') {
          patchYogaProgram(p, { trainingDays: [...editDaysBuf] }, addDays(p.params.startDate, (fromWeek - 1) * 7));
          clearDayCache(); save(); closeSheet(); rerender();
          toast(`Đã đổi ngày tập, áp dụng từ tuần ${fromWeek}`);
          break;
        }
        const sessKeys = Object.keys(p.blocks[0].sessions || {});
        const sched = GEN.scheduleSessionsToDays(sessKeys, editDaysBuf, p.params.goal, RULES, placeOf(p) === 'gym' ? p.params : null);
        p.params.trainingDays = [...editDaysBuf];
        p.scheduleChange = { fromWeek, scheduleByDow: sched.scheduleByDow };
        p.updatedAt = Date.now();
        clearDayCache(); save(); closeSheet(); rerender();
        toast(`Đã đổi ngày tập, áp dụng từ tuần ${fromWeek}`);
        break;
      }
      case 'prog-eq-sheet': openEditEqSheet(el.dataset.prog); break;
      case 'edit-focus-toggle': {
        const pressed = el.getAttribute('aria-pressed') === 'true';
        if (pressed) el.setAttribute('aria-pressed', 'false');
        else {
          const cnt = document.querySelectorAll('#sheet [data-action="edit-focus-toggle"][aria-pressed="true"]').length;
          if (cnt >= 2) { toast('Chỉ chọn tối đa 2 vùng ưu tiên'); break; }
          el.setAttribute('aria-pressed', 'true');
        }
        break;
      }
      case 'save-edit-eq': {
        const p = S.programs.items && S.programs.items[el.dataset.prog];
        if (!p) break;
        const eq = checkedGear();
        if (placeOf(p) === 'gym') S.profile.gymEquipment = eq;
        const focus = [];
        document.querySelectorAll('#sheet [data-action="edit-focus-toggle"][aria-pressed="true"]').forEach(btn => focus.push(btn.dataset.val));
        const excluded = [...new Set([...(p.params.excluded || []), ...((S.profile && S.profile.excluded) || [])])];
        const fromWeek = currentWeekOf(p);
        GEN.rebuildProgramFromWeek(p, fromWeek, { equipment: eq, focus, excluded }, CATALOG, RULES, S.logs);
        p.updatedAt = Date.now();
        clearDayCache(); save(); closeSheet(); rerender();
        toast(`Đã cập nhật dụng cụ & vùng ưu tiên (từ tuần ${fromWeek})`);
        break;
      }
      case 'swap-ex-sheet':
        openSwapSheet(el.dataset.prog, +el.dataset.blockIdx, el.dataset.sess, +el.dataset.slot, el.dataset.week ? +el.dataset.week : null);
        break;
      case 'apply-swap': {
        const progId = el.dataset.prog;
        const prog = progId === 'preview' ? wizPreview : (S.programs.items && S.programs.items[progId]);
        if (!prog) break;
        const bi2 = +el.dataset.blockIdx;
        const sk = el.dataset.sess;
        const si = +el.dataset.slot;
        const newName = el.dataset.name;
        const rawWeek = el.dataset.week ? +el.dataset.week : (progId === 'preview' ? 1 : (bi2 * 8 + 1));
        const fromWeek = progId === 'preview' ? 1 : Math.max(currentWeekOf(prog), rawWeek);
        const res = GEN.applySwap(prog, bi2, sk, si, newName, CATALOG, RULES, fromWeek);
        if (!res.ok) {
          toast(res.error === 'duplicate-in-session' ? 'Bài này đã có trong buổi tập' : 'Không đổi được bài này');
          break;
        }
        prog.updatedAt = Date.now();
        clearDayCache();
        if (progId !== 'preview') save();
        closeSheet(); rerender();
        toast(`Đã đổi sang "${newName}" từ tuần ${fromWeek} (≈ ${res.estimatedMinutes} phút)`);
        break;
      }
      case 'exclude-ex': {
        const name = el.dataset.name;
        if (!confirm(`Không xếp bài "${name}" nữa từ tuần hiện tại trở đi? (Log các tuần đã qua vẫn giữ nguyên.)`)) break;
        S.profile.excluded = S.profile.excluded || [];
        if (!S.profile.excluded.includes(name)) S.profile.excluded.push(name);
        const prog = S.programs.items && S.programs.items[el.dataset.prog];
        let statTxt = '';
        if (prog) {
          const fromWeek = currentWeekOf(prog);
          const r = GEN.excludeExerciseFromProgram(prog, name, fromWeek, CATALOG, RULES);
          prog.updatedAt = Date.now();
          if (r.replaced || r.removed) statTxt = ` (từ tuần ${fromWeek}: thay ${r.replaced} ô${r.removed ? `, bỏ ${r.removed} ô` : ''})`;
        }
        clearDayCache(); save(); rerender();
        toast(`Đã loại trừ "${name}"${statTxt}`);
        break;
      }
      case 'cal-day': calDaySheet(date); break;
      case 'close-sheet': closeSheet(); break;
      case 'acc-open': { const m = $('#acc-form [name=mail]'); openAccForm(el.dataset.mode, m ? m.value : ''); break; }
      case 'guide-open': HELP.openHelp(); break;
      case 'guide-tour': {
        closeSheet(); go('today', todayISO());
        if (noPlan()) { HELP.welcome(); break; }
        if (el.dataset.tour === 'today') { HELP.start('today'); break; }
        const s = sessionFor(curDate), i = s && !s.rest && s.day && s.day.kind !== 'yoga' ? s.day.blocks.findIndex(b => b.type === 'exercise') : -1;
        if (i < 0) { toast('Hôm nay không có buổi tập tạ. Mở phần này vào ngày có buổi tập nhé.'); break; }
        trainOpen(i); HELP.start('set');
        break;
      }
      case 'guide-go': closeSheet(); helpGo(el.dataset.to, el.dataset.row); break;
      case 'acc-privacy': openPrivacy(); break;
      case 'acc-sync': ACC.sync().then(ok => toast(ok ? 'Đã đồng bộ' : accStatus())); break;
      case 'acc-out': {
        if (!confirm('Đăng xuất khỏi máy này? Lịch và nhật ký vẫn còn trong tài khoản, đăng nhập lại là thấy.')) break;
        el.disabled = true;
        ACC.signOut().then(ok => toast(ok ? 'Đã đăng xuất' : 'Đã đăng xuất. Phần chưa kịp gửi được giữ trên máy này, đăng nhập lại sẽ gửi tiếp.', ok ? 2600 : 6000));
        break;
      }
      case 'export': exportBackup(); break;
      case 'share-backup':
        if (pendingBackup) shareOrDownloadBackup(pendingBackup, true);
        break;
      case 'reset-all':
        if (confirm((ACC && ACC.user ? 'Xóa toàn bộ dữ liệu và ảnh tiến độ, kể cả dữ liệu trong tài khoản và trên các máy khác đang đăng nhập? Việc này' : 'Xóa toàn bộ dữ liệu và ảnh tiến độ đã lưu? Việc này') + ' không hoàn tác được. Nên xuất file sao lưu trước.')) {
          clearPhotoStore().catch(() => {}).finally(() => {
            S = defaultState(); applyTheme(S.theme); save(); rerender(); toast('Đã xóa toàn bộ dữ liệu và ảnh tiến độ');
          });
        }
        break;
      default: break;
    }
  });

  // Dụng cụ đang tick trong tờ "Đổi dụng cụ"
  const gearOf = pre => ['bodyweight', ...GYM_GEAR.flatMap(g => g.items).filter(it => it.ids.some(id => pre.equipment.includes(id))).flatMap(it => it.ids)];
  const checkedGear = () => [...new Set(['bodyweight', ...[...document.querySelectorAll('#sheet [data-edit-eq]:checked')].flatMap(x => x.dataset.editEq.split(','))])];
  function syncGearSheet() {
    const list = checkedGear(), all = document.querySelectorAll('#sheet [data-edit-eq]');
    document.querySelectorAll('#sheet [data-action="gym-preset"]').forEach(b => b.setAttribute('aria-pressed', samePreset(list, GYM_PRESETS.find(p => p.id === b.dataset.val))));
    const n = $('#gear-count');
    if (n) n.textContent = `Đang chọn ${[...all].filter(x => x.checked).length}/${all.length}. Bỏ tick món phòng tập của bạn không có.`;
  }

  function completeSet(i, k, setRowEl) {
    const date = curDate;
    const s = sessionFor(date);
    const b = s.day.blocks[i];
    const mode = modeFor(date);
    const log = getLog(date, true), v = exView(i, b, mode, log).v;
    const entry = log.ex[i] || (log.ex[i] = { sets: [] });
    entry.name = v.name;
    entry.reps_min = v.reps_min;
    entry.reps_max = v.reps_max;
    entry.reps_mode = v.reps_mode;
    while (entry.sets.length < v.sets) entry.sets.push({ w: '', r: '', ok: false, m: null });
    const set = entry.sets[k];
    if (setRowEl) {
      const wIn = setRowEl.querySelector('input[data-field="w"]');
      const rIn = setRowEl.querySelector('input[data-field="r"]');
      if (wIn && !set.w && parseNum(wIn.placeholder) > 0) set.w = wIn.placeholder;
      if (!set.r && v.reps_mode === 'reps') set.r = String(v.reps_min);
      if (rIn && rIn.value) set.r = rIn.value;
    }
    set.ok = true;
    set.m = mode;
    if (v.per_side) set.lr = [true, true];
    save();
    keepAwake(true);
    updateBlock(date, i);
    updateSessionBar(date);
    const doneCount = entry.sets.filter(x => x.ok).length;
    // Kỷ lục vừa lập ở đúng hiệp này (hiệp sau cùng mức thì không báo lại)
    const mine = { date, name: v.name, w: set.w, r: set.r, hold: v.reps_mode === 'hold_sec' }, old = setRows(date).filter(x => x.name === v.name);
    const others = entry.sets.filter((x, n) => x.ok && n !== k).map(x => ({ ...mine, w: x.w, r: x.r }));
    const pr = WIN.records([...old, mine])[0], had = WIN.records([...old, ...others]).some(x => x.date === date);
    const prTxt = pr && pr.date === date && !had ? `Kỷ lục mới: ${recText(pr)}, ${recGain(pr)}!` : '';
    if (prTxt) { prSay = { txt: prTxt, at: Date.now() }; buzz([60, 60, 60, 60, 200]); setTimeout(() => { const cv = $('#trn-stage [data-buddy]'); if (cv && TRN.on) BUDDY.react(cv, 'cheer'); }, 50); }
    trainAfterSet(i, v, doneCount >= v.sets);
    if (v.superset_with_next) {
      const nx = s.day.blocks[i + 1];
      if (nx && nx[mode]) HLV.saySuperset(nx[mode].name);
      toast(`${prTxt ? `${prTxt} ` : ''}Làm liền: ${nx && nx[mode] ? nx[mode].name : 'bài kế'}`, prTxt ? 4200 : 2600);
    } else if (doneCount < v.sets) {
      startRest(secondsOf(v.rest), `Nghỉ · tiếp theo hiệp ${doneCount + 1}/${v.sets} ${v.name}`, { name: v.name, set: doneCount + 1, sets: v.sets, reps: v.reps_mode === 'reps' ? Number(v.reps_max) || 0 : 0 });
    } else {
      const nx = s.day.blocks.slice(i + 1).find(x => x.type === 'exercise' || x.type === 'circuit' || x.type === 'abs');
      const nextName = nx ? (nx.type === 'exercise' ? nx[mode].name : (nx.type === 'abs' ? 'Bụng' : 'Circuit')) : 'giãn cơ';
      startRest(secondsOf(v.rest), `Xong bài! Tiếp theo: ${nextName}`, { done: true, next: nextName });
    }
    if (prTxt && !v.superset_with_next) toast(prTxt, 4200);
  }

  function onSetLR(el) {
    unlockAudio(); buzz(10);
    const i = +el.dataset.block;
    const k = +el.dataset.set;
    const side = +el.dataset.side;
    const date = curDate;
    const s = sessionFor(date);
    const b = s.day.blocks[i];
    const mode = modeFor(date);
    const log = getLog(date, true), v = exView(i, b, mode, log).v;
    const entry = log.ex[i] || (log.ex[i] = { sets: [] });
    entry.name = v.name;
    entry.reps_min = v.reps_min;
    entry.reps_max = v.reps_max;
    entry.reps_mode = v.reps_mode;
    while (entry.sets.length < v.sets) entry.sets.push({ w: '', r: '', ok: false, m: null });
    const set = entry.sets[k];
    const lr = Array.isArray(set.lr) ? [...set.lr] : (set.ok ? [true, true] : [false, false]);
    lr[side] = !lr[side];
    set.lr = lr;
    if (lr[0] && lr[1] && !set.ok) {
      completeSet(i, k, el.closest('.set'));
      return;
    }
    if ((!lr[0] || !lr[1]) && set.ok) set.ok = false;
    save();
    updateBlock(date, i);
    updateSessionBar(date);
  }

  function onSetTick(el) {
    unlockAudio(); buzz(15);
    const i = +el.dataset.block;
    const k = +el.dataset.set;
    const date = curDate;
    const s = sessionFor(date);
    const b = s.day.blocks[i];
    const mode = modeFor(date);
    const log = getLog(date, true), v = exView(i, b, mode, log).v;
    const entry = log.ex[i] || (log.ex[i] = { sets: [] });
    entry.name = v.name;
    entry.reps_min = v.reps_min;
    entry.reps_max = v.reps_max;
    entry.reps_mode = v.reps_mode;
    while (entry.sets.length < v.sets) entry.sets.push({ w: '', r: '', ok: false, m: null });
    const set = entry.sets[k];
    if (!el.checked) {
      set.ok = false;
      if (v.per_side) set.lr = [false, false];
      save();
      updateBlock(date, i);
      updateSessionBar(date);
      return;
    }
    completeSet(i, k, el.closest('.set'));
  }

  // Nhập liệu: lưu ngay, không vẽ lại để không mất bàn phím
  document.addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset.field) {
      const i = +el.dataset.block, k = +el.dataset.set;
      const s = sessionFor(curDate);
      const log = getLog(curDate, true), v = exView(i, s.day.blocks[i], modeFor(curDate), log).v;
      const entry = log.ex[i] || (log.ex[i] = { sets: [] });
      entry.name = v.name;
      entry.reps_min = v.reps_min;
      entry.reps_max = v.reps_max;
      entry.reps_mode = v.reps_mode;
      while (entry.sets.length < v.sets) entry.sets.push({ w: '', r: '', ok: false, m: null });
      entry.sets[k][el.dataset.field] = el.value.trim();
      if (el.dataset.field === 'w') {
        const wVal = parseNum(el.value);
        // cập nhật gợi ý mờ & cách lắp bánh (SVG) cho các hiệp sau
        const pl = document.getElementById(`pl-${i}-${k}`);
        if (pl) pl.innerHTML = renderPlateSVG(wVal) || esc(platesText(wVal));
        const wu50 = document.getElementById(`wu-w50-${i}`);
        const wu75 = document.getElementById(`wu-w75-${i}`);
        if (k === 0 && wu50 && wu75 && wVal) {
          const m50 = nearestStepKg(wVal * 0.5, modeFor(curDate));
          const m75 = nearestStepKg(wVal * 0.75, modeFor(curDate));
          wu50.textContent = m50 ? fmt(m50) + ' kg' : '~50% tạ';
          wu75.textContent = m75 ? fmt(m75) + ' kg' : '~75% tạ';
        }
        for (let j = k + 1; j < v.sets; j++) {
          const nIn = document.querySelector(`input[data-field="w"][data-block="${i}"][data-set="${j}"]`);
          if (nIn && !nIn.value) {
            nIn.placeholder = el.value.trim();
            const p2 = document.getElementById(`pl-${i}-${j}`);
            if (p2) p2.innerHTML = renderPlateSVG(wVal) || esc(platesText(wVal));
          } else break;
        }
      }
      save();
    } else if (el.dataset.measure) {
      const d = el.dataset.date, raw = el.value.trim();
      if (raw && !measureOk(el.dataset.measure, raw)) return;      // đang gõ dở hoặc số vô lý: chưa lưu, gõ xong mới báo
      const m = S.measures[d] || (S.measures[d] = {});
      m[el.dataset.measure] = raw;
      if (!m.weight && !m.waist) delete S.measures[d];
      if (el.dataset.measure === 'weight') {
        const wNum = parseNum(el.value);
        if (wNum && wNum > 0) {
          S.profile.weightKg = wNum;
          clearDayCache();
          if (tab === 'today') {
            updateNutriSection(d);
            updateHabitsSection(d);
          }
        }
      }
      save();
    } else if (el.dataset.wiz && wizDraft) {
      const k = el.dataset.wiz;
      if (k === 'startDate') wizDraft.startDate = el.value || '2027-02-08';
      else if (k === 'age') wizDraft.age = el.value.trim() === '' ? '' : Number(el.value);
      else if (k === 'weightKg' || k === 'heightCm') wizDraft[k] = el.value.trim() === '' ? '' : Number(el.value);
      else wizDraft[k] = parseNum(el.value) || wizDraft[k];
    } else if (el.dataset.wizName) {
      wizEditName = el.value;
    } else if (el.dataset.noteDate) {
      const d = el.dataset.noteDate;
      const n = S.notes[d] || (S.notes[d] = { feel: '', text: '' });
      n.text = el.value;
      if (!n.feel && !n.text.trim()) delete S.notes[d];
      save();
    } else if (el.dataset.libSearch) {
      libQuery = el.value;
      const res = document.getElementById('lib-results');
      const cnt = document.getElementById('lib-count');
      if (res) res.innerHTML = renderLibraryCards();
      if (cnt) cnt.textContent = libCountText();
    } else if (el.dataset.goal) {
      const k = el.dataset.goal;
      S.goals = S.goals || { protein: 100, water: 2000, weight: null, waist: null };
      if (k === 'weight' || k === 'waist') {
        const raw = el.value.trim();
        const n = parseNum(raw);
        S.goals[k] = raw === '' ? null : (n !== null && n > 0 ? Math.round(n * 10) / 10 : S.goals[k]);
        save();
      } else {
        const v = Math.round(parseNum(el.value) || 0);
        if (v > 0) {
          const curProg = programForDate(todayISO());
          if (curProg) {
            curProg.goalOverride = curProg.goalOverride || {};
            curProg.goalOverride[k] = v;
            curProg.updatedAt = Date.now();
          } else {
            S.goals[k] = v;
          }
          save();
        }
      }
    } else if (el.dataset.buddyName) {
      S.buddy = { ...(S.buddy || {}), name: el.value.trim().slice(0, 14) };
      save();
    } else if (el.dataset.reminderTime) {
      S.profile = S.profile || { programId: 'tet-2027', gender: 'male', equipment: null, reminderTime: '18:00' };
      S.profile.reminderTime = el.value || '18:00';
      save();
    } else if (el.classList && el.classList.contains('pose-scrub')) {
      const pv = el.closest('.pose-viewer');
      if (pv) POSE.setScrub(pv, (+el.value) / 100);
    } else if (el.dataset.action === 'ba-slide') {
      const st = document.getElementById('ba-stage');
      if (st) st.style.setProperty('--pos', el.value + '%');
    }
  });
  document.addEventListener('change', ev => {
    if (ev.target.dataset.accShow) { $('#acc-form [name=pw]').type = ev.target.checked ? 'text' : 'password'; return; }
    const el = ev.target;
    if (el.dataset.measure && el.value.trim() && !measureOk(el.dataset.measure, el.value)) {
      const [lo, hi, name, unit] = MEASURE_OK[el.dataset.measure];
      el.value = (S.measures[el.dataset.date] || {})[el.dataset.measure] || '';
      toast(`${name} cần từ ${lo} đến ${hi} ${unit}, số vừa gõ chưa được lưu`);
      return;
    }
    if (el.dataset.wizEq && wizDraft) {
      el.dataset.wizEq.split(',').filter(id => id !== 'bodyweight').forEach(id => {
        wizDraft.equipment = wizDraft.equipment.filter(x => x !== id);
        if (el.checked) wizDraft.equipment.push(id);
      });
      if (wizDraft.place === 'gym') rerender();
    }
    if (el.dataset.wizProp && wizDraft) {
      wizDraft.props = wizDraft.props.filter(x => x !== el.dataset.wizProp);
      if (el.checked) wizDraft.props.push(el.dataset.wizProp);
    }
    if (el.dataset.wizFlag && wizDraft) { wizDraft[el.dataset.wizFlag] = el.checked; rerender(); }
    if (el.dataset.editEq && document.querySelector('#sheet [data-action="gym-preset"]')) syncGearSheet();
    if ((el.dataset.measure || el.dataset.goal === 'weight' || el.dataset.goal === 'waist') && tab === 'progress') rerender();
    if (el.dataset.action === 'import' && el.files && el.files[0]) { importBackup(el.files[0]); el.value = ''; }
    if (el.dataset.action === 'coach-voice') { unlockAudio(); HLV.setVoice(el.value); HLV.test(); }
    if (el.dataset.action === 'ba-before') { baBefore = el.value; hydrateBeforeAfter(); }
    if (el.dataset.action === 'ba-after') { baAfter = el.value; hydrateBeforeAfter(); }
    if (el.dataset.photoDate && el.files && el.files[0]) {
      const d = el.dataset.photoDate, angle = el.dataset.photoAngle, file = el.files[0];
      compressImageFile(file).then(blob => putPhotoBlob(d, angle, blob)).then(() => {
        S.photos[d] = true; save(); rerender(); toast('Đã lưu ảnh trên máy');
      }).catch(() => toast('Không đọc được ảnh này'));
    }
  });

  async function precacheAllMedia() {
    const btn = document.getElementById('precache-btn');
    const status = document.getElementById('precache-status');
    const urls = [...new Set([...Object.keys(MEDIA), ...Object.keys(DEMOS)].map(name => (getMedia(name) || {}).img).concat(Object.keys(POSES).map(name => (poseMedia(name) || {}).img)).filter(Boolean)), ...(window.BuddyClips ? BuddyClips.urls() : []), ...(VOX ? VOX.urls() : [])];
    if (!('caches' in window)) { toast('Trình duyệt không hỗ trợ lưu cache offline'); return; }
    if (btn) btn.disabled = true;
    try {
      const cache = await caches.open(CACHE_NAME);
      let done = 0;
      for (let i = 0; i < urls.length; i += 5) {
        const chunk = urls.slice(i, i + 5);
        await Promise.all(chunk.map(async u => {
          try {
            const res = await fetch(u);
            if (res.ok) await cache.put(u, res.clone());
          } catch (e) { /* bỏ qua ảnh lỗi lẻ */ }
          done++;
          if (status) status.textContent = `Đang lưu ${done}/${urls.length} tệp...`;
        }));
      }
      if (status) status.textContent = `Đã lưu sẵn ${done}/${urls.length} ảnh và giọng để tập khi không có mạng.`;
      toast('Đã tải xong ảnh và giọng!');
    } catch (e) {
      toast('Không tải được, kiểm tra mạng rồi thử lại nhé');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ===================== Sao lưu =====================
  let pendingBackup = null;
  function formatBackupSize(bytes) {
    if (!bytes || bytes < 1024) return `${bytes || 0} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  async function buildBackupFile() {
    const exportedAt = new Date().toISOString();
    let photos = [];
    try {
      const entries = await listPhotoEntries();
      photos = await Promise.all(entries.map(async e => ({
        key: e.key,
        date: e.date,
        angle: e.angle,
        updatedAt: e.updatedAt || Date.now(),
        dataUrl: await blobToDataUrl(e.blob),
      })));
    } catch (e) { photos = []; }
    const json = JSON.stringify({ app: 'tap-luyen-den-tet', exportedAt, state: S, photos }, null, 1);
    const name = `tap-den-tet-saoluu-${todayISO()}.json`;
    const file = new File([json], name, { type: 'application/json' });
    return { file, name, exportedAt, photoCount: photos.length, sizeBytes: file.size };
  }
  function openBackupReadySheet(pack) {
    const info = `File sao lưu đã sẵn sàng (${pack.photoCount} ảnh, ${formatBackupSize(pack.sizeBytes)})`;
    openSheet(`<h3>${esc(info)}</h3>
      <div class="muted small">Bấm nút bên dưới để mở menu Chia sẻ trên máy và lưu file về Tệp / iCloud Drive.</div>
      <div class="actions" style="display:grid;gap:8px;margin-top:12px">
        <button type="button" class="btn primary block" data-action="share-backup">Chia sẻ file sao lưu</button>
        <button type="button" class="btn ghost block" data-action="close-sheet">Đóng</button>
      </div>`);
  }
  function shareOrDownloadBackup(pack, fromSheet = false) {
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [pack.file] }));
    if (canShare && typeof navigator.share === 'function') {
      // Gọi đồng bộ ngay trong click handler để giữ user activation của Safari iOS
      let p;
      try {
        p = navigator.share({ files: [pack.file], title: 'Sao lưu Tập cùng Tin' });
      } catch (e) {
        if (e && e.name === 'AbortError') return false;
        pendingBackup = pack;
        openBackupReadySheet(pack);
        return false;
      }
      Promise.resolve(p).then(() => {
        S.lastBackupAt = pack.exportedAt;
        save();
        pendingBackup = null;
        if (fromSheet) closeSheet();
        if (tab === 'more') rerender();
        toast('Đã xuất file sao lưu');
      }).catch(e => {
        if (e && e.name === 'AbortError') return;
        pendingBackup = pack;
        openBackupReadySheet(pack);
      });
      return true;
    }
    // Máy tính: không có canShare nên tải trực tiếp
    const url = URL.createObjectURL(pack.file);
    const a = document.createElement('a');
    a.href = url; a.download = pack.name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    S.lastBackupAt = pack.exportedAt;
    save();
    pendingBackup = null;
    if (fromSheet) closeSheet();
    if (tab === 'more') rerender();
    return true;
  }
  async function exportBackup() {
    const btn = document.getElementById('export-btn');
    const prevTxt = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Đang chuẩn bị…'; }
    let pack = null;
    try {
      pack = await buildBackupFile();
    } catch (e) {
      toast('Không tạo được file sao lưu');
      return false;
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = prevTxt || 'Xuất file sao lưu'; }
    }
    return shareOrDownloadBackup(pack, false);
  }
  function decodePhotoDataUrl(dataUrl) {
    if (typeof dataUrl !== 'string') throw new Error('invalid-data-url');
    const m = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!m) throw new Error('invalid-data-url');
    const mime = m[1];
    const b64 = m[2].replace(/\s+/g, '');
    if (!b64) throw new Error('empty-base64');
    const bin = atob(b64);
    if (!bin.length) throw new Error('empty-bytes');
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  function importBackup(file) {
    const r = new FileReader();
    r.onload = async () => {
      let obj, st;
      try {
        obj = JSON.parse(r.result);
        st = obj.state || obj;
        if (!st || st.v !== 1 || typeof st.logs !== 'object' || st.logs === null) throw new Error('sai định dạng');
      } catch (e) {
        toast('File không đúng định dạng sao lưu của app');
        return;
      }
      const hasPhotos = Array.isArray(obj.photos);
      const msg = hasPhotos
        ? `Thay toàn bộ dữ liệu và ảnh tiến độ hiện tại bằng file này (gồm ${obj.photos.length} ảnh)?`
        : 'Thay toàn bộ dữ liệu hiện tại bằng dữ liệu trong file này? (File cũ không chứa ảnh nên ảnh hiện có sẽ được giữ nguyên.)';
      if (!confirm(msg)) return;

      const validPhotos = [];
      let skippedPhotos = 0;
      if (hasPhotos) {
        for (const p of obj.photos) {
          try {
            if (!p || !p.dataUrl) throw new Error('missing-dataUrl');
            const key = p.key || (p.date && p.angle ? `${p.date}_${p.angle}` : '');
            if (!key) throw new Error('missing-key');
            const blob = decodePhotoDataUrl(p.dataUrl);
            validPhotos.push({ key, blob, updatedAt: p.updatedAt || Date.now() });
          } catch (e) {
            skippedPhotos++;
          }
        }
        try {
          await clearPhotoStore();
          for (const vp of validPhotos) {
            await putPhotoEntry(vp.key, vp.blob, vp.updatedAt);
          }
        } catch (e) {
          toast('Không ghi được ảnh vào máy');
          return;
        }
      }
      S = normalizeState(st);
      applyTheme(S.theme);
      save(); rerender();
      if (hasPhotos && skippedPhotos > 0) {
        toast(`Đã nhập dữ liệu và ${validPhotos.length} ảnh (bỏ qua ${skippedPhotos} ảnh lỗi)`);
      } else if (hasPhotos) {
        toast(`Đã nhập dữ liệu và ${validPhotos.length} ảnh tiến độ`);
      } else {
        toast('Đã nhập dữ liệu sao lưu');
      }
    };
    r.readAsText(file);
  }

  // ===================== Khởi động =====================
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  // Qua ngày mới khi app vẫn mở: tự nhảy sang hôm nay
  let lastToday = todayISO();
  setInterval(() => {
    const t = todayISO();
    if (t !== lastToday) { if (curDate === lastToday) curDate = t; lastToday = t; if (tab !== 'today' || curDate === t) rerender(); }
  }, 60000);

  if (ACCOUNT) {
    const api = ACCOUNT.create(window.ACCOUNT_CONFIG, {
      getState: () => S,
      defaultState,
      applyState: st => {
        S = normalizeState(Object.assign({ theme: S.theme, lastBackupAt: S.lastBackupAt }, JSON.parse(JSON.stringify(st))));
        clearDayCache(); persist(); applyTheme(S.theme); renderWhenFree();
      },
      onChange: () => {
        const p = $('#acc-status');
        if (p && ACC.user && ACC.state.status !== 'expired') p.textContent = accStatus();
        else if (tab === 'more' && !wizStep) renderWhenFree();
      },
      beforeDelete: async () => { if (S.circle.code && CIR) { await cirNet().leave(S.circle.code); S.circle = {}; } },
      movePhotos: (from, to) => movePhotos(from, to).catch(() => toast('Chưa chuyển được ảnh tiến độ vào tài khoản. Ảnh vẫn còn trên máy, đăng xuất là thấy.', 6000)),
    });
    if (api.enabled) ACC = api;
  }

  // ===================== Hướng dẫn cho người mới (guide.js) =====================
  // Việc mà hướng dẫn nhờ app làm: mở trình tạo lịch, tập nhanh, đăng nhập, hoặc mở đúng hàng ở trang Thêm
  function helpGo(to, row) {
    if (to === 'wizard') { go('more'); openWizard(row); return; }
    if (to === 'quick') { openQuickTrain(true); return; }
    if (to === 'login') { openAccForm('in', ''); return; }
    openRows.add(row); go('more');
    const d = document.querySelector(`#view [data-row="${row}"]`); if (d) d.scrollIntoView({ block: 'start', behavior: 'instant' });
    window.scrollBy(0, -12);
  }
  const installed = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  HELP = GUIDE.create({
    state: () => S, save, esc, icon: n => UI.icon(n), buddy: (anim, cls) => buddyCanvas(anim, cls, cls), sync: box => BUDDY.sync(box), name: buddyName,
    clip: () => { const n = 'Bước nâng gối tại chỗ', m = getMedia(n); return m ? clipHtml(m, n) : ''; },
    hasAccount: !!ACC, places: () => placeWays(id => `data-guide="wizard" data-place="${id}"`),
    idle: () => !noPlan() && tab === 'today' && curDate === todayISO() && !TRN.on && !iv.on && !wizStep && !$('#overlay').classList.contains('open') && !$('#lightbox').classList.contains('open'),
    training: kind => TRN.on && !iv.on && !$('#overlay').classList.contains('open') && (kind !== 'set' || trainDay().blocks[TRN.i].type === 'exercise'),
    sheet: openSheet, toast, act: helpGo, can: (to, row) => (row === 'install' ? !installed() : row !== 'tet' || todayISO() <= PLAN_END),
  });
  // Chỉ chào máy chưa chọn lịch và chưa ghi gì; đã đăng nhập thì thôi
  const isNew = !S.guide.hi && noPlan() && !(ACC && ACC.user) && !Object.values(S.logs).some(logHasProgress) && !Object.keys(S.measures).length && !Object.keys(S.programs.items).length;

  // Huy hiệu đủ điều kiện từ trước khi có mục này thì ghi nhận lặng lẽ, khỏi bật thông báo lúc đang bấm việc khác
  if (!Object.keys(S.badges).length) checkWins(true);
  go('today', todayISO());
  if (isNew && !/^#nhom=/.test(location.hash)) HELP.welcome();
  cirInvite();
  window.addEventListener('hashchange', cirInvite);
  if (ACC) {
    if (ACC.user) ACC.sync();
    window.addEventListener('online', () => ACC.sync());
    // Tab khác vừa đăng nhập hoặc đăng xuất: tải lại để không ghi nhầm dữ liệu của người này sang người kia
    const uidOf = t => { try { return JSON.parse(t).uid || ''; } catch (e) { return ''; } };
    window.addEventListener('storage', e => { if (e.key === 'tlt_account_v1' && uidOf(e.oldValue) !== uidOf(e.newValue)) location.reload(); });
  }
})();
