/* Bộ tạo lịch Yoga: chỉ hàm thuần, không đụng DOM hay localStorage. Chạy được cả trong Node (tools/test_yoga.js).
 * BẢN KHUNG: trả đúng khuôn dữ liệu để giao diện nối vào. Phần chọn tư thế thật nằm trong phiên làm Yoga.
 * Khuôn dữ liệu: docs/HOP_DONG_GYM_YOGA.md */
(() => {
  'use strict';
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };

  function normalizeParams(raw = {}) {
    return Object.assign({
      kind: 'yoga', name: 'Lịch Yoga', startDate: '2027-02-08', weeks: 4, gender: 'male', level: 'beginner',
      goal: 'flexibility', daysPerWeek: 3, trainingDays: [1, 3, 5], minutes: 20, props: ['mat'], limitations: [],
      cycleCare: false, pregnant: false, age: null, weightKg: null, heightCm: null, seed: 1,
    }, raw, { kind: 'yoga' });
  }
  function createProgram(raw, data) {
    const params = normalizeParams(raw);
    return { kind: 'yoga', params, endDate: addDays(params.startDate, params.weeks * 7 - 1), blocks: [], warnings: [] };
  }
  function buildDay(program, date, data) {
    const p = program.params, end = addDays(p.startDate, p.weeks * 7 - 1);
    if (date < p.startDate || date > end) return null;
    const week = Math.floor(Math.round((parse(date) - parse(p.startDate)) / 864e5) / 7) + 1;
    const base = { date, week, phase: 'Làm quen', kind: 'yoga' };
    if (!p.trainingDays.includes(parse(date).getDay())) return Object.assign(base, { session: 'Nghỉ', title: 'Nghỉ', blocks: [] });
    const steps = [];
    ['Mèo bò', 'Chó úp mặt', 'Lunge thấp', 'Em bé'].forEach(pose => {
      const x = data.poses[pose];
      (x.per_side ? ['left', 'right'] : [null]).forEach(side => steps.push({
        kind: 'work', pose, side, name: side ? `${pose} · Bên ${side === 'left' ? 'trái' : 'phải'}` : pose,
        secs: x.secs, meta: 'Thở đều bằng mũi', cue: x.cue, breath: { in: 4, out: 4 }, prop: null,
      }));
    });
    const minutes = Math.max(1, Math.round(steps.reduce((s, x) => s + x.secs, 0) / 60));
    return Object.assign(base, {
      session: 'Yoga', title: 'Yoga: Dẻo dai hơn',
      blocks: [{ type: 'yoga_flow', part: 'flow', title: 'Chuỗi chính', text: `${steps.length} tư thế`, minutes, steps }],
    });
  }
  window.Yoga = { normalizeParams, createProgram, buildDay };
})();
