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
  const DAY_BY_DATE = Object.fromEntries(DAYS.map(d => [d.date, d]));
  const PLAN_START = PLAN.meta.start;
  const PLAN_END = PLAN.meta.end;
  const TET = '2027-02-06';
  const STORE_KEY = 'tlt_state_v1';
  const MODES = { one_dumbbell: '1 quả tạ', full_kit: 'Đủ dụng cụ' };
  const SHORT = { 'Đẩy': 'Đẩy', 'Chân': 'Chân', 'Kéo': 'Kéo', 'Cardio': 'Cardio', 'Tay': 'Tay', 'Toàn thân': 'T.thân', 'Nghỉ': 'Nghỉ' };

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
  const inPlan = s => s >= PLAN_START && s <= PLAN_END;

  // ===================== Số & chữ =====================
  const parseNum = v => {
    if (v === null || v === undefined || v === '') return null;
    const n = parseFloat(String(v).replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  };
  const fmt = n => (n === null || n === undefined) ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const secondsOf = txt => {
    if (!txt) return 0;
    const nums = String(txt).match(/\d+/g);
    if (!nums) return 0;
    const n = Math.max(...nums.map(Number));
    return /phút/.test(txt) ? n * 60 : n;
  };
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };

  // ===================== Trạng thái (lưu offline) =====================
  const defaultState = () => ({
    v: 1,
    defaultMode: 'one_dumbbell',
    modeByDate: {},   // date -> mode
    moves: {},        // date -> ngày nguồn trong giáo án, hoặc 'rest'
    logs: {},         // date -> { src, ex: {blockIdx: {sets:[{w,r,ok,m}]}}, rounds: {blockIdx: n}, chk: {blockIdx: true}, done }
    habits: {},       // date -> [bool, bool, bool]
    measures: {},     // date -> { weight, waist }
    photos: {},       // date -> true
  });
  const loadState = () => {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_KEY));
      if (s && s.v === 1) return Object.assign(defaultState(), s);
    } catch (e) { /* bỏ qua */ }
    return defaultState();
  };
  let S = loadState();
  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
    catch (e) { toast('Không lưu được dữ liệu: bộ nhớ trình duyệt bị đầy hoặc bị chặn'); }
  };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  // ===================== Lịch & dời buổi =====================
  const srcOf = (date, moves = S.moves) => {
    if (Object.prototype.hasOwnProperty.call(moves, date)) return moves[date];
    return DAY_BY_DATE[date] ? date : null;
  };
  // Buổi tập được xếp vào một ngày (sau khi đã dời)
  const sessionFor = (date, moves = S.moves) => {
    // Ngày đã có dữ liệu tập thì giữ đúng buổi đã tập, dù lịch có dời sau đó
    const log = S.logs[date];
    const src = log && log.src && logHasProgress(log) ? log.src : srcOf(date, moves);
    if (src === null) return null;
    if (src === 'rest') return { src: null, day: null, rest: true, moved: true };
    const day = DAY_BY_DATE[src];
    return { src, day, rest: day.session === 'Nghỉ', moved: src !== date };
  };
  const sessionName = s => !s ? '' : (s.rest ? 'Nghỉ' : s.day.session);

  // Dời buổi ở `date` lùi 1 ngày. Các buổi phía sau trong tuần đẩy theo,
  // ngày nghỉ gần nhất sẽ "hấp thụ" buổi bị đẩy. Không vượt qua Chủ nhật.
  function shiftOnce(moves, date) {
    const end = (() => { const sun = addDays(mondayOf(date), 6); return sun > PLAN_END ? PLAN_END : sun; })();
    // Bỏ qua những ngày đã có dữ liệu tập: chúng đứng yên, các buổi khác "nhảy qua"
    const dates = [];
    for (let d = date; d <= end; d = addDays(d, 1)) if (d === date || !logHasProgress(S.logs[d])) dates.push(d);
    let j = dates.findIndex((d, i) => i > 0 && sessionFor(d, moves).rest);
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
      if (r.dropped && r.dropped !== 'rest' && DAY_BY_DATE[r.dropped].session !== 'Nghỉ') dropped.push(r.dropped);
      cur = addDays(cur, 1);
    }
    return { ok: true, moves, dropped };
  }
  const weekDates = date => { const m = mondayOf(date); return [0, 1, 2, 3, 4, 5, 6].map(i => addDays(m, i)); };
  const weekHasMoves = date => weekDates(date).some(d => Object.prototype.hasOwnProperty.call(S.moves, d));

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
    Object.values(log.ex || {}).some(e => e.sets.some(x => x.ok)) ||
    Object.values(log.rounds || {}).some(n => n > 0) ||
    Object.values(log.chk || {}).some(Boolean)
  );
  const modeFor = date => S.modeByDate[date] || S.defaultMode;

  function dayStatus(date) {
    const s = sessionFor(date);
    if (!s) return 'none';
    const log = S.logs[date];
    if (log && log.done) return 'done';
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
      const day = DAY_BY_DATE[log.src];
      if (!day) continue;
      for (const [i, e] of Object.entries(log.ex || {})) {
        const b = day.blocks[i];
        if (!b || b.type !== 'exercise' || b[mode].name !== name) continue;
        const sets = e.sets.filter(x => x.ok && x.m === mode);
        if (sets.length) return { date: d, sets, target: b[mode] };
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
  function openSheet(html) { $('#sheet').innerHTML = html; $('#overlay').hidden = false; }
  function closeSheet() { $('#overlay').hidden = true; $('#sheet').innerHTML = ''; }

  // Âm báo & rung
  let audioCtx = null;
  function unlockAudio() {
    if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  function beep(freq = 880, dur = 0.18, times = 1) {
    if (!audioCtx) return;
    for (let i = 0; i < times; i++) {
      const t0 = audioCtx.currentTime + i * (dur + 0.12);
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02);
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
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (wantWake) keepAwake(true);
      tickTimer();
      tickInterval();
    }
  });

  // ===================== Đồng hồ nghỉ =====================
  const timer = { end: 0, total: 0, label: '', running: false, iv: null, beeped: false };
  function startRest(seconds, label) {
    if (!seconds) return;
    timer.end = Date.now() + seconds * 1000;
    timer.total = seconds;
    timer.label = label;
    timer.running = true;
    timer.beeped = false;
    $('#timer').hidden = false;
    $('#timer').classList.remove('over');
    clearInterval(timer.iv);
    timer.iv = setInterval(tickTimer, 250);
    tickTimer();
  }
  function stopRest() {
    timer.running = false;
    clearInterval(timer.iv);
    $('#timer').hidden = true;
  }
  function tickTimer() {
    if (!timer.running) return;
    const left = (timer.end - Date.now()) / 1000;
    const el = $('#timer');
    if (left <= 0) {
      $('#timer-time').textContent = '0:00';
      $('#timer-lbl').textContent = 'Hết giờ nghỉ! Vào hiệp tiếp.';
      $('#timer-bar').style.width = '100%';
      el.classList.add('over');
      if (!timer.beeped) { timer.beeped = true; beep(988, 0.2, 3); buzz([300, 120, 300]); }
      if (left < -8) stopRest();
      return;
    }
    $('#timer-time').textContent = mmss(left);
    $('#timer-lbl').textContent = timer.label;
    $('#timer-bar').style.width = `${100 * (1 - left / timer.total)}%`;
  }

  // ===================== Đồng hồ interval 40/20 =====================
  const iv = { on: false, paused: false, plan: [], idx: 0, phaseEnd: 0, pausedLeft: 0, timer: null };
  function startInterval(block) {
    const m = block.text.match(/(\d+)\s*\/\s*(\d+)\s*×\s*(\d+)\s*bài\s*×\s*(\d+)\s*vòng/);
    if (!m) return;
    const [work, rest, nEx, rounds] = m.slice(1).map(Number);
    const listMatch = (block.cue || '').match(/bài:\s*([^.]+)\./);
    let names = listMatch ? listMatch[1].split('→').map(s => s.trim()) : [];
    if (names.length !== nEx) names = Array.from({ length: nEx }, (_, i) => `Bài ${i + 1}`);
    iv.plan = [{ kind: 'prep', secs: 10, name: names[0], r: 1, e: 1 }];
    for (let r = 1; r <= rounds; r++) {
      for (let e = 1; e <= nEx; e++) {
        iv.plan.push({ kind: 'work', secs: work, name: names[e - 1], r, e });
        const last = r === rounds && e === nEx;
        if (!last) iv.plan.push({ kind: 'rest', secs: rest, name: names[e % nEx], r: e === nEx ? r + 1 : r, e: e % nEx + 1 });
      }
    }
    iv.meta = { rounds, nEx };
    iv.on = true; iv.paused = false; iv.idx = 0;
    iv.phaseEnd = Date.now() + iv.plan[0].secs * 1000;
    $('#interval').hidden = false;
    $('#iv-pause').textContent = 'Tạm dừng';
    keepAwake(true);
    clearInterval(iv.timer);
    iv.timer = setInterval(tickInterval, 200);
    tickInterval();
  }
  function stopInterval() {
    iv.on = false;
    clearInterval(iv.timer);
    $('#interval').hidden = true;
  }
  function tickInterval() {
    if (!iv.on || iv.paused) return;
    let left = (iv.phaseEnd - Date.now()) / 1000;
    while (left <= 0) {
      iv.idx++;
      if (iv.idx >= iv.plan.length) {
        beep(1046, 0.4, 3); buzz([400, 150, 400, 150, 400]);
        stopInterval();
        toast('Xong circuit! 💪');
        return;
      }
      const ph = iv.plan[iv.idx];
      iv.phaseEnd += ph.secs * 1000;
      left = (iv.phaseEnd - Date.now()) / 1000;
      if (ph.kind === 'work') { beep(988, 0.25, 2); buzz(300); } else { beep(660, 0.3); buzz(150); }
    }
    const ph = iv.plan[iv.idx];
    const box = $('#interval');
    box.classList.toggle('rest', ph.kind !== 'work');
    $('#iv-phase').textContent = ph.kind === 'work' ? 'TẬP' : (ph.kind === 'prep' ? 'CHUẨN BỊ' : 'NGHỈ');
    $('#iv-ex').textContent = ph.kind === 'work' ? ph.name : `Tiếp: ${ph.name}`;
    $('#iv-time').textContent = Math.ceil(left);
    $('#iv-meta').textContent = `Vòng ${ph.r}/${iv.meta.rounds} · Bài ${ph.e}/${iv.meta.nEx}`;
    $('#iv-next').textContent = '';
    if (Math.ceil(left) <= 3 && ph._last !== Math.ceil(left)) { ph._last = Math.ceil(left); beep(523, 0.08); }
  }

  // ===================== Điều hướng =====================
  let tab = 'today';
  let curDate = todayISO();
  function go(t, date) {
    tab = t;
    if (date) curDate = date;
    document.querySelectorAll('.tabbar button').forEach(b => {
      if (b.dataset.tab === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    render();
    window.scrollTo(0, 0);
  }
  function render() {
    if (tab === 'today') view.innerHTML = renderToday(curDate);
    else if (tab === 'calendar') view.innerHTML = renderCalendar();
    else if (tab === 'progress') { view.innerHTML = renderProgress(); bindCharts(); }
    else view.innerHTML = renderMore();
  }
  // Vẽ lại mà giữ nguyên vị trí cuộn
  function rerender() { const y = window.scrollY; render(); window.scrollTo(0, y); }

  // ===================== Màn Hôm nay =====================
  function renderToday(date) {
    const s = sessionFor(date);
    const isToday = date === todayISO();
    const cal = DAY_BY_DATE[date];
    let h = `
      <div class="datenav">
        <button class="navbtn" data-action="day-prev" aria-label="Ngày trước">‹</button>
        <div class="title">${isToday ? 'Hôm nay · ' : ''}${wdLong(date)} ${dm(date)}</div>
        <button class="navbtn" data-action="day-next" aria-label="Ngày sau">›</button>
      </div>`;
    if (!isToday) h += `<div style="text-align:center"><button class="link" data-action="day-today">Về hôm nay</button></div>`;

    if (!s) {
      const before = date < PLAN_START;
      h += `<div class="card"><h1>${before ? 'Chưa đến lịch mới' : 'Đã hết giáo án'}</h1>
        <p class="muted">${before ? `Lịch bắt đầu từ Thứ 2 ${dm(PLAN_START)}.` : 'Chúc mừng năm mới! 🎉'}</p>
        <button class="btn primary" data-action="goto-date" data-date="${before ? PLAN_START : PLAN_END}">Xem ngày ${dm(before ? PLAN_START : PLAN_END)}</button></div>`;
      return h;
    }

    const mode = modeFor(date);
    const day = s.day;
    const phase = cal.phase;
    const daysLeft = diffDays(date, TET);
    h += `<div class="head-meta">
        <span class="badge">Tuần ${cal.week}</span>
        <span class="badge accent">${esc(phase)}</span>
        ${daysLeft > 0 ? `<span class="badge gold">Còn ${daysLeft} ngày đến Tết</span>` : `<span class="badge gold">Mùng 1 Tết 🧧</span>`}
      </div>`;
    h += `<h1>${s.rest ? (s.moved ? 'Nghỉ (buổi đã dời)' : esc(day.title)) : esc(day.title)}</h1>`;
    if (s.moved && !s.rest) h += `<div class="muted small">Buổi ${esc(day.session)} dời từ ${wdShort(s.src)} ${dm(s.src)}</div>`;

    // Ghi chú
    const notes = [];
    if (day && day.session !== 'Nghỉ') notes.push(...day.notes);
    if (cal.notes && (!day || cal.date !== day.date)) notes.push(...cal.notes.filter(n => /ảnh/i.test(n)));
    if (s.rest && day) notes.push(...day.notes);
    [...new Set(notes)].forEach(n => { h += `<div class="note">📌 ${esc(n)}</div>`; });

    // Số đo & ảnh (theo ngày lịch, không theo buổi)
    if (cal.measure) h += renderMeasureCard(date);
    if (cal.photo) h += renderPhotoCard(date);

    if (!s.rest) {
      h += `<div class="seg" role="group" aria-label="Dụng cụ" style="margin-top:12px">
          ${Object.entries(MODES).map(([k, v]) => `<button data-action="mode" data-mode="${k}" aria-pressed="${mode === k}">${v}</button>`).join('')}
        </div>`;
      const log = getLog(date, false);
      const blocks = day.blocks;
      let firstWeighted = true;
      blocks.forEach((b, i) => {
        if (b.type === 'exercise') {
          h += renderExercise(date, i, b, blocks[i + 1], mode, phase, log, firstWeighted);
          if (b[mode].reps_mode === 'reps') firstWeighted = false;
        } else if (b.type === 'circuit') h += renderCircuit(date, i, b, mode, log);
        else if (b.type !== 'rest') h += renderSimpleBlock(date, i, b, log);
      });
    } else {
      const restText = day && day.blocks[0] && day.blocks[0].text ? day.blocks[0].text : 'Nghỉ ngơi, đi bộ nhẹ nếu muốn.';
      h += `<div class="card"><div class="blk-title">😴 ${esc(restText)}</div>
        <div class="blk-sub">Ngủ đủ và ăn đủ đạm cũng là tập.</div></div>`;
    }

    h += renderHabits(date);

    if (!s.rest) {
      const log = getLog(date, false);
      if (log && log.done) {
        h += `<div class="card done" style="text-align:center"><div class="blk-title" style="color:var(--good)">✅ Đã xong buổi này</div>
          <button class="link" data-action="undone">Bỏ đánh dấu hoàn thành</button></div>`;
      } else {
        h += `<button class="btn good block" style="margin-top:8px" data-action="finish">Hoàn thành buổi tập</button>`;
      }
      if (date >= todayISO() || !logHasProgress(log)) {
        h += `<button class="btn ghost block" style="margin-top:8px" data-action="shift-sheet" data-date="${date}">Hôm nay bận? Dời buổi này…</button>`;
      }
    }
    return h;
  }

  function cueToggle(id, text) {
    if (!text) return '';
    return `<button class="link small" data-action="cue" data-target="${id}">Hướng dẫn ▾</button>
      <div class="cue" id="${id}" hidden>${esc(text)}</div>`;
  }

  function renderExercise(date, i, b, next, mode, phase, log, firstWeighted) {
    const v = b[mode];
    const isBW = v.reps_mode !== 'reps';
    const entry = log && log.ex[i];
    const sets = Array.from({ length: v.sets }, (_, k) => (entry && entry.sets[k]) || { w: '', r: '', ok: false, m: null });
    const doneCount = sets.filter(x => x.ok).length;
    const perSide = v.per_side ? '/bên' : '';
    let target;
    if (isBW) target = `${v.sets} hiệp · tối đa, chừa ${esc(b.leave_in_reserve || '1–2')} lần`;
    else target = `${v.sets}×${v.reps_min === v.reps_max ? v.reps_min : `${v.reps_min}–${v.reps_max}`}${perSide}`;
    const rest = v.superset_with_next ? 'làm liền bài dưới' : (v.rest ? `nghỉ ${esc(v.rest)}` : '');

    const sug = suggestion(mode, v, date, phase);
    const hint = mode === 'one_dumbbell' ? b.start_weight_hint_one_dumbbell : '';
    let sugHtml = '';
    if (sug) sugHtml = `<div class="sugg ${sug.kind}">${esc(sug.text)}</div>`;
    else if (hint) sugHtml = `<div class="sugg">Gợi ý khởi điểm: ${esc(hint)}</div>`;

    const defaultW = sug && sug.weight ? fmt(sug.weight) : '';
    const repPh = isBW ? 'tối đa' : (v.reps_min === v.reps_max ? String(v.reps_min) : `${v.reps_min}–${v.reps_max}`);
    let prevW = defaultW;
    const rows = sets.map((x, k) => {
      const wPh = prevW;
      if (x.w) prevW = x.w;
      const other = x.ok && x.m && x.m !== mode ? `<div class="othermode">(${MODES[x.m]})</div>` : '';
      const wField = isBW ? '' : `<div class="field"><input inputmode="decimal" enterkeyhint="next" aria-label="Tạ hiệp ${k + 1}" data-field="w" data-block="${i}" data-set="${k}" value="${esc(x.w)}" placeholder="${esc(wPh)}"><span class="unit">kg</span></div>`;
      const plates = !isBW && mode === 'one_dumbbell' && k === 0 ? `<div class="plates" id="pl-${i}-${k}">${esc(platesText(parseNum(x.w || wPh)))}</div>` : '';
      return `<div class="set ${isBW ? 'bw' : ''} ${x.ok ? 'ok' : ''}">
          <div class="lbl">Hiệp ${k + 1}${other}</div>
          ${wField}
          <div class="field"><input inputmode="numeric" enterkeyhint="done" aria-label="Số lần hiệp ${k + 1}" data-field="r" data-block="${i}" data-set="${k}" value="${esc(x.r)}" placeholder="${esc(repPh)}"><span class="unit">lần</span></div>
          <input type="checkbox" class="check" aria-label="Xong hiệp ${k + 1}" data-action="set-tick" data-block="${i}" data-set="${k}" ${x.ok ? 'checked' : ''}>
          ${plates}
        </div>`;
    }).join('');

    const warm = firstWeighted && !isBW && !doneCount
      ? `<div class="muted small" style="margin-top:6px">Bài tạ đầu tiên: làm thêm 1 hiệp 10 lần ~50% tạ và 1 hiệp 5 lần ~75% tạ trước.</div>` : '';
    return `<div class="card ${doneCount === v.sets ? 'done' : ''}" id="blk-${i}">
        ${v.is_superset ? '<div class="superset-tag">Superset</div>' : ''}
        <div class="blk-head"><div class="t">
          <div class="blk-title">${esc(v.name)}</div>
          <div class="blk-sub">${target}${rest ? ' · ' + rest : ''}</div>
        </div><span class="badge ${doneCount === v.sets ? 'good' : ''}">${doneCount}/${v.sets}</span></div>
        ${cueToggle(`cue-${i}`, b.cue)}
        ${sugHtml}${warm}
        <div class="sets">${rows}</div>
      </div>`;
  }

  function renderCircuit(date, i, b, mode, log) {
    const done = (log && log.rounds[i]) || 0;
    const list = b[mode].map(x => `<li>${esc(x.name)} — ${x.reps} ${esc(x.unit)}${x.per_side ? '/bên' : ''}</li>`).join('');
    const rounds = Array.from({ length: b.rounds }, (_, k) =>
      `<button class="round ${k < done ? 'ok' : ''}" data-action="round" data-block="${i}" data-n="${k + 1}">${k < done ? '✓' : `V${k + 1}`}</button>`).join('');
    return `<div class="card ${done >= b.rounds ? 'done' : ''}">
        <div class="blk-head"><div class="t">
          <div class="blk-title">Circuit ${b.rounds} vòng</div>
          <div class="blk-sub">Làm liền các bài, nghỉ ${esc(b.rest_between_rounds)} giữa các vòng</div>
        </div><span class="badge ${done >= b.rounds ? 'good' : ''}">${done}/${b.rounds}</span></div>
        <ol class="circuit-list">${list}</ol>
        ${cueToggle(`cue-${i}`, b.cue)}
        <div class="rounds">${rounds}</div>
      </div>`;
  }

  function renderSimpleBlock(date, i, b, log) {
    const titles = { warmup: `Khởi động ${b.minutes || ''} phút`, cooldown: `Giãn cơ ${b.minutes || ''} phút`, abs: 'Bụng', cardio: 'Cardio' };
    const icons = { warmup: '🔥', cooldown: '🧘', abs: '🎯', cardio: '❤️' };
    const ok = !!(log && log.chk[i]);
    const sub = b.type === 'abs' || b.type === 'cardio' ? b.text : '';
    const body = b.type === 'abs' || b.type === 'cardio' ? b.cue : b.cue;
    const isInterval = b.type === 'cardio' && /\d+\s*\/\s*\d+\s*×/.test(b.text);
    return `<div class="card ${ok ? 'done' : ''}">
        <div class="blk-head">
          <div class="t"><div class="blk-title">${icons[b.type] || ''} ${esc(titles[b.type] || b.type)}</div>
          ${sub ? `<div class="blk-sub">${esc(sub)}</div>` : ''}</div>
          <input type="checkbox" class="check" aria-label="Xong ${esc(titles[b.type])}" data-action="chk" data-block="${i}" ${ok ? 'checked' : ''}>
        </div>
        ${cueToggle(`cue-${i}`, body)}
        ${isInterval ? `<button class="btn primary sm" style="margin-top:8px" data-action="interval" data-block="${i}">▶ Bấm giờ 40/20</button>` : ''}
      </div>`;
  }

  function renderMeasureCard(date) {
    const m = S.measures[date] || {};
    return `<div class="card">
      <div class="blk-title">⚖️ Cân và đo vòng bụng</div>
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
      <div class="t"><div class="blk-title">📷 Chụp ảnh ${after ? '"after"' : 'tiến độ'}</div>
      <div class="blk-sub">3 góc: trước, nghiêng, sau. Cùng chỗ, cùng ánh sáng, buổi sáng.</div></div>
      <input type="checkbox" class="check" aria-label="Đã chụp ảnh" data-action="photo" data-date="${date}" ${ok ? 'checked' : ''}>
    </div></div>`;
  }
  function renderHabits(date) {
    const cal = DAY_BY_DATE[date];
    const names = (cal && cal.habits) || ['Đủ đạm', '8.000 bước', 'Ngủ 7 tiếng'];
    const hv = S.habits[date] || [];
    const sc = dayScore(date);
    return `<h2>Thói quen hôm nay</h2><div class="card">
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

  function shiftSheet(date) {
    const t = todayISO();
    const s = sessionFor(date);
    const one = simulateShift(date, 1);
    let html = `<h3>Dời buổi ${esc(sessionName(s))} (${wdShort(date)} ${dm(date)})</h3>
      <p class="muted small">Các buổi sau trong tuần sẽ lùi theo 1 ngày, dùng ngày nghỉ gần nhất để bù. Giai đoạn và tuần không đổi.</p>
      <div class="actions">`;
    if (one.ok) {
      html += `<button class="btn primary" data-action="do-shift" data-date="${date}" data-steps="1">Dời sang ${wdShort(addDays(date, 1))} ${dm(addDays(date, 1))}${one.dropped.length ? ' (bỏ buổi ' + one.dropped.map(d => DAY_BY_DATE[d].session).join(', ') + ')' : ''}</button>`;
    } else {
      html += `<div class="note">Đây là ngày cuối tuần nên không dời tiếp được. Bỏ qua buổi này cũng không sao, tuần sau tập tiếp.</div>`;
    }
    if (date < t && mondayOf(date) === mondayOf(t)) {
      const k = diffDays(date, t);
      const sim = simulateShift(date, k);
      if (sim.ok) html += `<button class="btn" data-action="do-shift" data-date="${date}" data-steps="${k}">Dời đến hôm nay (${wdShort(t)} ${dm(t)})${sim.dropped.length ? ' · bỏ ' + sim.dropped.map(d => DAY_BY_DATE[d].session).join(', ') : ''}</button>`;
    }
    if (weekHasMoves(date)) html += `<button class="btn" data-action="reset-week" data-date="${date}">Khôi phục lịch gốc của tuần này</button>`;
    html += `<button class="btn ghost" data-action="close-sheet">Đóng</button></div>`;
    openSheet(html);
  }

  // ===================== Màn Lịch =====================
  function renderCalendar() {
    const t = todayISO();
    const sessions = DAYS.filter(d => d.session !== 'Nghỉ').length;
    const done = Object.keys(S.logs).filter(d => S.logs[d].done && sessionFor(d) && !sessionFor(d).rest).length;
    let h = `<h1>Lịch 8 tuần</h1><div class="muted small">Đã tập ${done}/${sessions} buổi · Bấm vào một ngày để mở hoặc dời buổi.</div>
      <div class="legend">
        <span><i style="background:var(--good-soft);border:1px solid var(--good)"></i>Đã tập</span>
        <span><i style="background:var(--warn-soft);border:1px solid var(--warn)"></i>Tập dở</span>
        <span><i style="background:var(--miss-soft);border:1px solid var(--miss)"></i>Bỏ lỡ</span>
        <span>↷ đã dời · ⚖️ đo · 📷 ảnh</span>
      </div>`;
    for (let mon = mondayOf(PLAN_START); mon <= PLAN_END; mon = addDays(mon, 7)) {
      const first = DAY_BY_DATE[mon] || DAY_BY_DATE[addDays(mon, 1)];
      const phases = [...new Set(weekDates(mon).filter(d => DAY_BY_DATE[d]).map(d => DAY_BY_DATE[d].phase))].join(' → ');
      h += `<div class="week"><div class="week-head"><b>Tuần ${first ? first.week : ''}</b><span class="muted small">${dm(mon)}–${dm(addDays(mon, 6))} · ${esc(phases)}</span>
        ${weekHasMoves(mon) ? `<span class="spacer"></span><button class="link small" data-action="reset-week" data-date="${mon}">Khôi phục</button>` : ''}</div>
        <div class="grid7">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<div class="wdh">${w}</div>`).join('')}`;
      weekDates(mon).forEach(d => {
        const cal = DAY_BY_DATE[d];
        if (!cal) { h += `<div class="cell empty"></div>`; return; }
        const s = sessionFor(d);
        const st = dayStatus(d);
        const icons = `${cal.measure ? '⚖️' : ''}${cal.photo ? '📷' : ''}${st === 'done' ? '✓' : ''}`;
        h += `<button class="cell ${st} ${d === t ? 'today' : ''} ${s.moved ? 'moved' : ''}" data-action="cal-day" data-date="${d}" aria-label="${wdLong(d)} ${dm(d)}: ${esc(sessionName(s))}">
            <span class="dnum">${parseISO(d).getDate()}</span>
            <span class="sess">${esc(SHORT[sessionName(s)] || sessionName(s))}</span>
            <span class="icons">${icons}</span></button>`;
      });
      h += `</div></div>`;
    }
    return h;
  }

  function calDaySheet(date) {
    const s = sessionFor(date);
    const st = dayStatus(date);
    const label = { done: 'Đã tập ✅', missed: 'Bỏ lỡ', partial: 'Tập dở', progress: 'Đang tập', rest: 'Nghỉ', today: 'Hôm nay', future: 'Sắp tới' }[st] || '';
    const title = s.rest ? (s.moved ? 'Nghỉ (buổi đã dời đi)' : 'Nghỉ') : s.day.title;
    let html = `<h3>${wdLong(date)} ${dm(date)}</h3><div class="muted">${esc(title)}</div>
      <div class="head-meta"><span class="badge">${label}</span>${s.moved && !s.rest ? `<span class="badge gold">Dời từ ${wdShort(s.src)} ${dm(s.src)}</span>` : ''}</div>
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

  // ===================== Màn Tiến độ =====================
  function measureSeries(key) {
    return Object.keys(S.measures).sort()
      .map(d => ({ d, y: parseNum(S.measures[d][key]) }))
      .filter(p => p.y !== null);
  }
  function lineChart(id, pts, unit) {
    if (pts.length === 0) return `<div class="muted small">Chưa có số liệu. Nhập vào sáng thứ 2 ở màn Hôm nay.</div>`;
    const W = 340, H = 150, L = 34, R = 10, T = 10, B = 22;
    const x0 = parseISO(PLAN_START).getTime(), x1 = parseISO(TET).getTime();
    const ys = pts.map(p => p.y);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    const padY = Math.max(0.5, (hi - lo) * 0.2);
    lo = Math.floor((lo - padY) * 2) / 2; hi = Math.ceil((hi + padY) * 2) / 2;
    const X = d => L + (parseISO(d).getTime() - x0) / (x1 - x0) * (W - L - R);
    const Y = y => T + (hi - y) / (hi - lo) * (H - T - B);
    const ticks = [lo, (lo + hi) / 2, hi];
    const grid = ticks.map(v => `<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="axis" x="${L - 4}" y="${Y(v) + 4}" text-anchor="end">${fmt(Math.round(v * 10) / 10)}</text>`).join('');
    const xl = [[PLAN_START, 'start'], ['2027-01-01', 'middle'], [TET, 'end']]
      .map(([d, a]) => `<text class="axis" x="${X(d)}" y="${H - 6}" text-anchor="${a}">${dm(d)}</text>`).join('');
    const path = pts.map((p, k) => `${k ? 'L' : 'M'}${X(p.d).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
    const dots = pts.map((p, k) => `<circle class="pt" data-k="${k}" cx="${X(p.d)}" cy="${Y(p.y)}" r="4"/>`).join('');
    const last = pts[pts.length - 1];
    const first = pts[0];
    const delta = pts.length > 1 ? last.y - first.y : null;
    return `<div class="readout" id="${id}-ro"><b>${fmt(last.y)} ${unit}</b> <span class="muted">${wdShort(last.d)} ${dm(last.d)}${delta !== null ? ` · ${delta > 0 ? '+' : ''}${fmt(Math.round(delta * 10) / 10)} ${unit} so với ${dm(first.d)}` : ''}</span></div>
      <svg class="chart" id="${id}" viewBox="0 0 ${W} ${H}" data-unit="${unit}" data-pts='${esc(JSON.stringify(pts.map(p => [p.d, p.y, X(p.d), Y(p.y)])))}' role="img" aria-label="Biểu đồ ${unit}">
        ${grid}${xl}<line class="cross" id="${id}-x" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/>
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

  function renderProgress() {
    const t = todayISO();
    const daysLeft = Math.max(0, diffDays(t, TET));
    const pastSessions = DAYS.filter(d => d.date <= t).map(d => d.date).filter(d => { const s = sessionFor(d); return s && !s.rest; });
    const doneSessions = pastSessions.filter(d => S.logs[d] && S.logs[d].done).length;
    // chuỗi ngày không bỏ lỡ (tính lùi từ hôm qua/hôm nay)
    let streak = 0;
    for (let d = t; d >= PLAN_START; d = addDays(d, -1)) {
      const st = dayStatus(d);
      if (st === 'done' || st === 'rest') streak++;
      else if (d === t) continue;
      else break;
    }
    const weekScores = weekDates(t).filter(d => inPlan(d) && d <= t).map(dayScore);
    const avg = weekScores.length ? (weekScores.reduce((a, b) => a + b, 0) / weekScores.length) : 0;

    let h = `<div class="card hero"><div class="num">${daysLeft}</div><div class="muted">ngày nữa đến Mùng 1 Tết (${dm(TET)})</div></div>
      <div class="tiles">
        <div class="tile"><div class="v">${doneSessions}/${pastSessions.length}</div><div class="k">Buổi đã tập (tính đến hôm nay)</div></div>
        <div class="tile"><div class="v">${streak}</div><div class="k">Ngày liên tiếp không bỏ buổi</div></div>
        <div class="tile"><div class="v">${fmt(Math.round(avg * 10) / 10)}/4</div><div class="k">Điểm ngày TB tuần này</div></div>
        <div class="tile"><div class="v">${Object.keys(S.photos).filter(d => S.photos[d]).length}/5</div><div class="k">Lần chụp ảnh</div></div>
      </div>`;

    h += `<h2>Cân nặng</h2><div class="card">${lineChart('ch-w', measureSeries('weight'), 'kg')}</div>`;
    h += `<h2>Vòng bụng</h2><div class="card">${lineChart('ch-waist', measureSeries('waist'), 'cm')}</div>`;

    // Bảng số đo (cũng là bản dạng bảng của biểu đồ)
    const mDates = [...new Set([...DAYS.filter(d => d.measure).map(d => d.date), ...Object.keys(S.measures)])].sort();
    h += `<h2>Bảng số đo</h2><div class="card"><table class="list"><thead><tr><th>Ngày</th><th>Cân (kg)</th><th>Bụng (cm)</th></tr></thead><tbody>
      ${mDates.map(d => { const m = S.measures[d] || {}; return `<tr><td>${wdShort(d)} ${dm(d)}</td>
        <td><input inputmode="decimal" data-measure="weight" data-date="${d}" value="${esc(m.weight ?? '')}" aria-label="Cân ngày ${dm(d)}"></td>
        <td><input inputmode="decimal" data-measure="waist" data-date="${d}" value="${esc(m.waist ?? '')}" aria-label="Vòng bụng ngày ${dm(d)}"></td></tr>`; }).join('')}
      </tbody></table></div>`;

    // Lịch chụp ảnh
    const photoDates = DAYS.filter(d => d.photo).map(d => d.date);
    h += `<h2>Chụp ảnh</h2><div class="card"><div class="habits">
      ${photoDates.map(d => `<label class="habit"><input type="checkbox" class="check" data-action="photo" data-date="${d}" ${S.photos[d] ? 'checked' : ''}> ${wdShort(d)} ${dm(d)}${d === '2027-02-05' ? ' · ảnh "after"' : ''}${d < t && !S.photos[d] ? ' <span class="muted small">(chưa chụp)</span>' : ''}</label>`).join('')}
      </div></div>`;

    // Heatmap điểm ngày
    h += `<h2>Điểm ngày</h2><div class="card"><div class="muted small" style="margin-bottom:8px">Mỗi ô là 1 ngày (T2→CN). Đậm hơn = điểm cao hơn (0–4).</div>
      <div class="heat">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(w => `<span class="wdh">${w}</span>`).join('')}`;
    for (let d = mondayOf(PLAN_START); d <= PLAN_END; d = addDays(d, 1)) {
      if (!inPlan(d)) { h += `<div style="visibility:hidden"></div>`; continue; }
      const sc = d <= t ? dayScore(d) : 0;
      h += `<div class="s${sc} ${d > t ? 'future' : ''} ${d === t ? 'today' : ''}" title="${dm(d)}: ${sc}/4"></div>`;
    }
    h += `</div><div class="legend" style="margin-top:8px"><span>Ít</span>${[0, 1, 2, 3, 4].map(k => `<span class="heat" style="display:inline-grid;grid-template-columns:14px"><div class="s${k}" style="width:14px"></div></span>`).join('')}<span>Nhiều</span></div></div>`;

    // Tạ theo từng bài
    const best = {};
    Object.keys(S.logs).sort().forEach(d => {
      const log = S.logs[d]; const day = DAY_BY_DATE[log.src]; if (!day) return;
      Object.entries(log.ex || {}).forEach(([i, e]) => {
        const b = day.blocks[i]; if (!b || b.type !== 'exercise') return;
        e.sets.filter(x => x.ok && x.m).forEach(x => {
          const v = b[x.m]; const w = parseNum(x.w);
          const key = `${v.name} · ${MODES[x.m]}`;
          const cur = best[key] || (best[key] = { last: null, lastD: null, max: null, bw: v.reps_mode !== 'reps', reps: 0 });
          if (w !== null) { cur.last = w; cur.lastD = d; cur.max = Math.max(cur.max ?? 0, w); }
          cur.reps = Math.max(cur.reps, parseNum(x.r) ?? 0);
          if (cur.bw) cur.lastD = d;
        });
      });
    });
    const keys = Object.keys(best).sort();
    h += `<h2>Tạ từng bài</h2><div class="card">${keys.length ? `<table class="list"><thead><tr><th>Bài</th><th>Gần nhất</th><th>Nặng nhất</th></tr></thead><tbody>
      ${keys.map(k => { const r = best[k]; return `<tr><td>${esc(k)}</td><td class="num">${r.bw ? `${fmt(r.reps)} lần` : (r.last !== null ? fmt(r.last) + ' kg' : '–')}</td><td class="num">${r.bw ? '' : (r.max !== null ? fmt(r.max) + ' kg' : '–')}</td></tr>`; }).join('')}
      </tbody></table>` : '<div class="muted small">Tập xong vài hiệp là bảng này sẽ có số liệu.</div>'}</div>`;
    return h;
  }

  // ===================== Màn Thêm =====================
  function renderMore() {
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    return `<h1>Thêm</h1>
      <h2>Dụng cụ mặc định</h2>
      <div class="seg">${Object.entries(MODES).map(([k, v]) => `<button data-action="default-mode" data-mode="${k}" aria-pressed="${S.defaultMode === k}">${v}</button>`).join('')}</div>
      <div class="muted small" style="margin-top:6px">Mỗi ngày vẫn đổi riêng được ở màn Hôm nay.</div>

      <h2>Sao lưu dữ liệu</h2>
      <div class="card">
        <div class="muted small">Dữ liệu chỉ nằm trong trình duyệt của máy này. Thỉnh thoảng hãy xuất file sao lưu để không bị mất khi đổi máy hoặc xóa trình duyệt.</div>
        <div class="actions" style="display:grid;gap:8px;margin-top:10px">
          <button class="btn primary" data-action="export">Xuất file sao lưu</button>
          <label class="btn" style="text-align:center">Nhập từ file sao lưu<input type="file" accept="application/json,.json" data-action="import" hidden></label>
        </div>
      </div>

      ${standalone ? '' : `<h2>Cài lên màn hình chính</h2><div class="card"><ol class="steps">
        ${isIOS
          ? '<li>Mở trang này bằng <b>Safari</b>.</li><li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên).</li><li>Chọn <b>Thêm vào MH chính</b>.</li>'
          : '<li>Mở trang này bằng <b>Chrome</b>.</li><li>Bấm <b>⋮</b> ở góc trên.</li><li>Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.</li>'}
        </ol><div class="muted small">Sau khi cài, app mở toàn màn hình và dùng được khi không có mạng.</div></div>`}

      <h2>Bảng ghép tạ (1 quả)</h2>
      <div class="card"><div class="muted small" style="margin-bottom:6px">${esc(WEIGHTS.note)}</div>
        <table class="list"><thead><tr><th>Tổng bánh</th><th>Mỗi đầu lắp</th></tr></thead><tbody>
        ${WEIGHTS.steps.map(s => `<tr><td class="num"><b>${fmt(s.kg)} kg</b></td><td>${esc(s.each_end)}</td></tr>`).join('')}
        </tbody></table></div>

      <h2>Quy tắc tăng tạ</h2>
      <div class="card small">
        <p style="margin-top:0">Mỗi bài có khoảng lần, ví dụ 3×10–12. Khi <b>mọi hiệp</b> đều đạt số lần trên cùng, buổi sau app gợi ý lên mức tạ kế tiếp. Chưa đạt thì giữ tạ và cố thêm lần.</p>
        <p>Tạ đã 14,5 kg hoặc bài tay không: tăng độ khó (hạ chậm 3–4 giây, dừng 2 giây ở điểm khó, hoặc thêm 2–3 lần mỗi hiệp).</p>
        <p style="margin-bottom:0">Số tạ ghi là tổng bánh trên mỗi quả, chưa tính tay đòn. Bài có "/bên" thì ghi số lần của 1 bên.</p>
      </div>

      <h2>Khác</h2>
      <button class="btn block" data-action="reset-all" style="color:var(--miss)">Xóa toàn bộ dữ liệu</button>
      <div class="muted small" style="margin-top:14px;text-align:center">Tập đến Tết · giáo án ${dm(PLAN_START)}–${dm(PLAN_END)}</div>`;
  }

  // ===================== Xử lý sự kiện =====================
  document.addEventListener('click', ev => {
    const tabBtn = ev.target.closest('[data-tab]');
    if (tabBtn) {
      const t = tabBtn.dataset.tab;
      // Bấm "Hôm nay" khi đang ở màn đó thì nhảy về ngày hôm nay
      go(t, t === 'today' && tab === 'today' ? todayISO() : undefined);
      return;
    }
    if (ev.target.id === 'overlay') { closeSheet(); return; }
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const date = el.dataset.date || curDate;
    const bi = el.dataset.block;
    switch (a) {
      case 'day-prev': curDate = addDays(curDate, -1); render(); window.scrollTo(0, 0); break;
      case 'day-next': curDate = addDays(curDate, 1); render(); window.scrollTo(0, 0); break;
      case 'day-today': go('today', todayISO()); break;
      case 'goto-date': closeSheet(); go('today', date); break;
      case 'mode': S.modeByDate[curDate] = el.dataset.mode; save(); rerender(); break;
      case 'default-mode': S.defaultMode = el.dataset.mode; save(); rerender(); break;
      case 'cue': {
        const c = document.getElementById(el.dataset.target);
        c.hidden = !c.hidden;
        el.textContent = c.hidden ? 'Hướng dẫn ▾' : 'Ẩn hướng dẫn ▴';
        break;
      }
      case 'set-tick': onSetTick(el); break;
      case 'chk': {
        const log = getLog(curDate, true);
        log.chk[bi] = el.checked;
        save(); rerender();
        break;
      }
      case 'round': {
        unlockAudio();
        const log = getLog(curDate, true);
        const n = +el.dataset.n;
        const cur = log.rounds[bi] || 0;
        log.rounds[bi] = cur >= n ? n - 1 : n;
        save(); rerender();
        const day = sessionFor(curDate).day;
        const b = day.blocks[bi];
        if (log.rounds[bi] > cur && log.rounds[bi] < b.rounds) {
          keepAwake(true);
          startRest(secondsOf(b.rest_between_rounds), `Nghỉ giữa vòng · tiếp theo vòng ${log.rounds[bi] + 1}/${b.rounds}`);
        }
        break;
      }
      case 'interval': {
        unlockAudio();
        const b = sessionFor(curDate).day.blocks[bi];
        startInterval(b);
        break;
      }
      case 'iv-pause':
        if (iv.paused) { iv.paused = false; iv.phaseEnd = Date.now() + iv.pausedLeft; el.textContent = 'Tạm dừng'; }
        else { iv.paused = true; iv.pausedLeft = iv.phaseEnd - Date.now(); el.textContent = 'Tiếp tục'; }
        break;
      case 'iv-stop': stopInterval(); break;
      case 'timer-add': timer.end += 15000; timer.total += 15; timer.beeped = false; $('#timer').classList.remove('over'); tickTimer(); break;
      case 'timer-stop': stopRest(); break;
      case 'habit': {
        const k = +el.dataset.k;
        const hv = S.habits[date] || (S.habits[date] = [false, false, false]);
        hv[k] = el.checked;
        save(); rerender();
        break;
      }
      case 'photo': S.photos[date] = el.checked; save(); rerender(); break;
      case 'finish': {
        const log = getLog(date, true);
        log.done = true;
        save(); closeSheet(); stopRest(); keepAwake(false);
        if (tab === 'today') toast('Xong buổi! Nhớ ăn đủ đạm và ngủ sớm 💪');
        rerender();
        break;
      }
      case 'undone': { const log = getLog(date, false); if (log) { log.done = false; save(); } closeSheet(); rerender(); break; }
      case 'shift-sheet': shiftSheet(date); break;
      case 'do-shift': {
        const sim = simulateShift(date, +el.dataset.steps);
        if (!sim.ok) { toast('Không dời được'); break; }
        S.moves = sim.moves;
        save(); closeSheet(); rerender();
        toast(sim.dropped.length ? `Đã dời lịch. Bỏ buổi ${sim.dropped.map(d => DAY_BY_DATE[d].session).join(', ')} của tuần này.` : 'Đã dời lịch');
        break;
      }
      case 'reset-week': {
        weekDates(date).forEach(d => { delete S.moves[d]; });
        save(); closeSheet(); rerender(); toast('Đã khôi phục lịch gốc của tuần');
        break;
      }
      case 'cal-day': calDaySheet(date); break;
      case 'close-sheet': closeSheet(); break;
      case 'export': exportBackup(); break;
      case 'reset-all':
        if (confirm('Xóa toàn bộ dữ liệu đã nhập? Việc này không hoàn tác được. Nên xuất file sao lưu trước.')) {
          S = defaultState(); save(); rerender(); toast('Đã xóa dữ liệu');
        }
        break;
      default: break;
    }
  });

  function onSetTick(el) {
    unlockAudio();
    const i = +el.dataset.block;
    const k = +el.dataset.set;
    const date = curDate;
    const s = sessionFor(date);
    const b = s.day.blocks[i];
    const mode = modeFor(date);
    const v = b[mode];
    const log = getLog(date, true);
    const entry = log.ex[i] || (log.ex[i] = { sets: [] });
    while (entry.sets.length < v.sets) entry.sets.push({ w: '', r: '', ok: false, m: null });
    const set = entry.sets[k];
    if (!el.checked) { set.ok = false; save(); rerender(); return; }
    // Lấy giá trị đang hiển thị (kể cả gợi ý mờ) nếu người dùng chưa gõ
    const card = el.closest('.set');
    const wIn = card.querySelector('input[data-field="w"]');
    const rIn = card.querySelector('input[data-field="r"]');
    if (wIn && !set.w && wIn.placeholder && parseNum(wIn.placeholder) !== null) set.w = wIn.placeholder;
    if (!set.r && v.reps_mode === 'reps') set.r = String(v.reps_min);
    if (rIn && rIn.value) set.r = rIn.value;
    set.ok = true;
    set.m = mode;
    save();
    keepAwake(true);
    rerender();
    const doneCount = entry.sets.filter(x => x.ok).length;
    if (v.superset_with_next) {
      const nx = s.day.blocks[i + 1];
      toast(`Làm liền: ${nx && nx[mode] ? nx[mode].name : 'bài kế'}`);
    } else if (doneCount < v.sets) {
      startRest(secondsOf(v.rest), `Nghỉ · tiếp theo hiệp ${doneCount + 1}/${v.sets} ${v.name}`);
    } else {
      const nx = s.day.blocks.slice(i + 1).find(x => x.type === 'exercise' || x.type === 'circuit' || x.type === 'abs');
      const nextName = nx ? (nx.type === 'exercise' ? nx[mode].name : (nx.type === 'abs' ? 'Bụng' : 'Circuit')) : 'giãn cơ';
      startRest(secondsOf(v.rest), `Xong bài! Tiếp theo: ${nextName}`);
    }
  }

  // Nhập liệu: lưu ngay, không vẽ lại để không mất bàn phím
  document.addEventListener('input', ev => {
    const el = ev.target;
    if (el.dataset.field) {
      const i = +el.dataset.block, k = +el.dataset.set;
      const s = sessionFor(curDate);
      const v = s.day.blocks[i][modeFor(curDate)];
      const log = getLog(curDate, true);
      const entry = log.ex[i] || (log.ex[i] = { sets: [] });
      while (entry.sets.length < v.sets) entry.sets.push({ w: '', r: '', ok: false, m: null });
      entry.sets[k][el.dataset.field] = el.value.trim();
      if (el.dataset.field === 'w') {
        // cập nhật gợi ý mờ & cách lắp bánh cho các hiệp sau
        const pl = document.getElementById(`pl-${i}-${k}`);
        if (pl) pl.textContent = platesText(parseNum(el.value));
        for (let j = k + 1; j < v.sets; j++) {
          const nIn = document.querySelector(`input[data-field="w"][data-block="${i}"][data-set="${j}"]`);
          if (nIn && !nIn.value) {
            nIn.placeholder = el.value.trim();
            const p2 = document.getElementById(`pl-${i}-${j}`);
            if (p2) p2.textContent = platesText(parseNum(el.value));
          } else break;
        }
      }
      save();
    } else if (el.dataset.measure) {
      const d = el.dataset.date;
      const m = S.measures[d] || (S.measures[d] = {});
      m[el.dataset.measure] = el.value.trim();
      if (!m.weight && !m.waist) delete S.measures[d];
      save();
    }
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset.measure && tab === 'progress') rerender();
    if (el.dataset.action === 'import' && el.files && el.files[0]) importBackup(el.files[0]);
  });

  // ===================== Sao lưu =====================
  async function exportBackup() {
    const json = JSON.stringify({ app: 'tap-luyen-den-tet', exportedAt: new Date().toISOString(), state: S }, null, 1);
    const name = `tap-den-tet-saoluu-${todayISO()}.json`;
    const file = new File([json], name, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Sao lưu Tập đến Tết' });
        return;
      }
    } catch (e) { if (e.name === 'AbortError') return; }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  function importBackup(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const obj = JSON.parse(r.result);
        const st = obj.state || obj;
        if (!st || st.v !== 1 || typeof st.logs !== 'object') throw new Error('sai định dạng');
        if (!confirm('Thay toàn bộ dữ liệu hiện tại bằng dữ liệu trong file này?')) return;
        S = Object.assign(defaultState(), st);
        save(); rerender(); toast('Đã nhập dữ liệu sao lưu');
      } catch (e) { toast('File không đúng định dạng sao lưu của app'); }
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

  go('today', todayISO());
})();
