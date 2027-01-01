/* Khởi động có dẫn: thuần hàm, không đụng giao diện.
 * WARM.build({ minutes, kind, machine, limitations }) trả danh sách động tác và chuỗi bước cho đồng hồ dẫn bài.
 * Tổng thời gian luôn sát số phút ghi trên thẻ. */
(function (root) {
  'use strict';
  const GAP = 5;                                     // giây đổi động tác
  const GYM_EASY = { 'Đi bộ dốc trên máy': 'Đi nhanh vừa, dốc nhẹ', 'Đạp xe tại chỗ': 'Mức nhẹ', 'Máy trượt elip': 'Mức nhẹ', 'Chèo thuyền máy': 'Nhịp chậm, lực cản thấp' };
  // w: phần thời gian so với các động tác khác; min: số giây ít nhất; off: bỏ khi đang đau chỗ này
  const M = {
    step: { name: 'Bước nâng gối tại chỗ', w: 2, min: 30, tip: 'Nhẹ nhàng cho ấm người', soft: { knee: 'Nhấc gối thấp thôi' } },
    neck: { name: 'Nghiêng cổ', w: .8, min: 20, tip: 'Nghiêng chậm từng bên' },
    shoulder: { name: 'Xoay vai', w: 1, min: 20, turn: true, tip: 'Giữa chừng thì đổi chiều', soft: { shoulder: 'Vòng nhỏ, không đau' } },
    hip: { name: 'Xoay hông', w: 1, min: 20, turn: true, tip: 'Giữa chừng thì đổi chiều' },
    joint: { name: 'Xoay cổ tay và cổ chân', w: 1, min: 20, swap: true, tip: 'Giữa chừng thì đổi chân' },
    cat: { name: 'Mèo bò', w: 1, min: 25, tip: 'Theo hơi thở', off: ['wrist', 'knee'] },
    lunge: { name: 'Lunge cao xoay người', w: 1, min: 20, tip: 'Xoay chậm, hít thở đều', side: true, off: ['knee', 'lower_back'] },
    push: { name: 'Hít đất tựa bàn', w: 1, min: 20, tip: 'Chống tay lên mép bàn chắc', off: ['wrist', 'shoulder'] },
    scap: { name: 'Hít đất xương bả vai', w: 1, min: 20, tip: 'Khuỷu thẳng, chỉ bả vai chuyển động', off: ['wrist', 'shoulder'] },
    yt: { name: 'Nằm sấp chữ Y–T', w: 1, min: 20, tip: 'Không cần tạ', off: ['shoulder', 'lower_back'] },
    squat: { name: 'Squat tay không', w: 1.3, min: 25, tip: 'Xuống vừa tầm', off: ['knee'] },
    bridge: { name: 'Cầu mông', w: 1, min: 25, tip: 'Siết mông ở trên' },
    back: { name: 'Lunge lùi', w: 1.2, min: 25, tip: 'Đổi chân liên tục', off: ['knee'] },
    hinge: { name: 'Gập hông tay không', w: 1, min: 25, tip: 'Đẩy hông ra sau, lưng thẳng', off: ['lower_back'] },
  };
  // Thiếu giờ thì bỏ dần từ cuối danh sách drop
  const PLAN = {
    upper: { list: ['step', 'neck', 'shoulder', 'hip', 'joint', 'cat', 'lunge', 'push', 'scap', 'yt'], drop: ['push', 'neck', 'yt', 'lunge', 'hip'] },
    lower: { list: ['step', 'shoulder', 'hip', 'joint', 'cat', 'lunge', 'squat', 'bridge', 'back'], drop: ['back', 'shoulder', 'lunge', 'bridge', 'cat'] },
    full: { list: ['step', 'neck', 'shoulder', 'hip', 'joint', 'cat', 'lunge', 'squat', 'bridge'], drop: ['bridge', 'neck', 'lunge', 'cat'] },
    light: { list: ['step', 'neck', 'shoulder', 'hip', 'joint', 'cat', 'lunge'], drop: ['neck', 'lunge', 'hip'] },
    gym: { list: ['shoulder', 'hip', 'joint'], drop: ['joint'] },
  };
  function build(raw) {
    const o = raw || {}, pain = Array.isArray(o.limitations) ? o.limitations : [], machine = GYM_EASY[o.machine] ? o.machine : '', kind = machine ? 'gym' : (PLAN[o.kind] && o.kind !== 'gym' ? o.kind : 'full');
    const secs = Math.max(3, Math.min(15, Number(o.minutes) || 5)) * 60, cap = kind === 'gym' ? 30 : 75;
    const open = k => !(M[k].off || []).some(x => pain.includes(x));
    let keys = PLAN[kind].list.filter(k => open(k) && !(o.gym && k === 'push'));
    // Đau nhiều chỗ thì còn ít động tác quá, thêm bài không đụng chỗ đau
    if (kind !== 'gym') ['hinge', 'bridge', 'squat'].forEach(k => { if (keys.length < 6 && !keys.includes(k) && open(k)) keys.push(k); });
    const lead = machine ? { name: machine, tag: GYM_EASY[machine] } : null;
    const size = k => (M[k].side ? 2 : 1);
    const need = list => list.reduce((t, k) => t + M[k].min * size(k) + GAP * size(k), 0);
    const room = lead ? Math.min(secs - 60, Math.max(need(keys), 100)) : secs;
    for (const d of PLAN[kind].drop) { if (need(keys) <= room) break; keys = keys.filter(k => k !== d); }
    const n = keys.reduce((t, k) => t + size(k), 0), wsum = keys.reduce((t, k) => t + M[k].w * size(k), 0), free = room - GAP * n;
    const moves = keys.map(k => ({ key: k, name: M[k].name, tag: Object.entries(M[k].soft || {}).filter(([p]) => pain.includes(p)).map(x => x[1])[0] || M[k].tip, side: !!M[k].side, half: M[k].turn ? 'turn' : (M[k].swap ? 'swap' : ''), secs: Math.max(M[k].min, Math.min(k === 'step' ? 90 : cap, Math.round(free * M[k].w / wsum / 5) * 5)) }));
    if (lead) moves.unshift({ key: 'lead', ...lead, side: false, secs: Math.max(60, secs - moves.reduce((t, m) => t + (m.secs + GAP), 0) - GAP) });
    // Còn dư giờ (đau nhiều chỗ nên ít động tác) thì bước tại chỗ lâu hơn, tối đa 3 phút
    const spare = secs - moves.reduce((t, m) => t + (m.secs + GAP) * (m.side ? 2 : 1), 0), walk = moves.find(m => m.key === 'step');
    if (walk && spare > 20) walk.secs = Math.min(180, walk.secs + Math.floor(spare / 5) * 5);
    const steps = [], tag = (m, i) => `Động tác ${i + 1}/${moves.length} · ${m.tag}`;
    moves.forEach((m, i) => {
      const nm = m.side ? `${m.name} · Bên trái` : m.name;
      steps.push({ kind: i ? 'rest' : 'prep', secs: GAP, name: nm, meta: tag(m, i), item: i }, { kind: 'work', secs: m.secs, name: nm, meta: tag(m, i), item: i, half: m.half || '' });
      if (m.side) steps.push({ kind: 'rest', secs: GAP, name: `${m.name} · Bên phải`, meta: 'Đổi bên', item: i }, { kind: 'work', secs: m.secs, name: `${m.name} · Bên phải`, meta: tag(m, i), item: i });
    });
    return { kind, moves, steps, secs: steps.reduce((t, s) => t + s.secs, 0) };
  }
  // Buổi này thiên về thân trên hay thân dưới, đoán từ kiểu chuyển động của các bài chính
  const LOWER = ['squat', 'lunge', 'hinge', 'glute_bridge', 'glute_iso', 'hip_abduction', 'calf', 'knee_ext', 'knee_flex'];
  function kindOf(patterns) {
    const main = (patterns || []).filter(p => p && !/^core|conditioning/.test(p));
    if (!main.length) return 'light';
    const low = main.filter(p => LOWER.includes(p)).length / main.length;
    return low >= .7 ? 'lower' : (low <= .3 ? 'upper' : 'full');
  }
  // Lịch phòng gym ghi sẵn máy làm nóng trong lời dặn
  const MACHINE = [[/máy chạy bộ/i, 'Đi bộ dốc trên máy'], [/đạp xe/i, 'Đạp xe tại chỗ'], [/elip/i, 'Máy trượt elip'], [/chèo thuyền/i, 'Chèo thuyền máy']];
  const machineOf = cue => (MACHINE.find(([re]) => re.test(cue || '')) || [])[1] || '';
  const API = { machineOf, MOVES: M, PLAN, build, kindOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.WARM = API;
})(typeof window !== 'undefined' ? window : globalThis);
