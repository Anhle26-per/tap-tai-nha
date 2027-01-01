// Kiểm phần khởi động có dẫn (app/warmup.js): đủ giờ, né chỗ đau, động tác nào cũng có ảnh, video nam nữ và lời
const fs = require('fs'), path = require('path'), W = require('../app/warmup.js');
const A = path.join(__dirname, '..', 'app'), D = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8'));
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('LỖI', m); } };
const PAIN = ['knee', 'lower_back', 'shoulder', 'wrist'], KINDS = ['upper', 'lower', 'full', 'light', 'gym', undefined], MACH = ['', 'Đi bộ dốc trên máy', 'Đạp xe tại chỗ', 'Máy trượt elip', 'Chèo thuyền máy', 'Máy lạ'], used = new Set();
for (let min = 3; min <= 15; min++) for (const kind of KINDS) for (const machine of MACH) for (const gym of [false, true]) for (let p = 0; p < 16; p++) {
  const limitations = PAIN.filter((_, i) => p >> i & 1), r = W.build({ minutes: min, kind, machine, gym, limitations }), id = JSON.stringify([min, kind, machine, gym, limitations]);
  ok(r.moves.length >= 2, `${id}: ít động tác quá`);
  // Ít động tác vì đau nhiều chỗ thì được ngắn hơn, không bao giờ dài hơn quá 1 phút
  ok(r.secs <= min * 60 + 60, `${id}: dài ${r.secs}s`);
  if (limitations.length < 2 && min <= 12) ok(r.secs >= min * 60 * .7, `${id}: ngắn ${r.secs}s, ${r.moves.length} động tác`);
  ok(r.secs === r.steps.reduce((t, s) => t + s.secs, 0), `${id}: cộng sai`);
  ok(r.steps[0].kind === 'prep' && r.steps[r.steps.length - 1].kind === 'work', `${id}: thiếu chuẩn bị`);
  ok(new Set(r.moves.map(m => m.name)).size === r.moves.length, `${id}: trùng động tác`);
  r.moves.forEach(m => { used.add(m.name); const M = W.MOVES[m.key]; if (M) ok(!(M.off || []).some(x => limitations.includes(x)), `${id}: ${m.name} đụng chỗ đau`); if (gym) ok(m.key !== 'push', `${id}: hít đất tựa bàn ở phòng gym`); });
  r.steps.forEach((s, i) => { ok(s.secs > 0 && s.name && s.meta, `${id}: bước ${i} thiếu`); if (s.kind === 'work') ok(s.secs >= 20, `${id}: ${s.name} chỉ ${s.secs}s`); });
}
ok(W.kindOf(['squat', 'lunge', 'hinge']) === 'lower' && W.kindOf(['horizontal_push', 'vertical_pull']) === 'upper' && W.kindOf(['squat', 'horizontal_push']) === 'full' && W.kindOf([]) === 'light' && W.kindOf(['core_flex', null]) === 'light', 'kindOf sai');
// Ảnh, video, lời
const load = (f, k) => { const w = {}; new Function('window', fs.readFileSync(path.join(A, f), 'utf8'))(w); return k ? w[k] : w; };
const data = load('data.js'), P = Object.values(data)[0], txt = fs.readFileSync(path.join(A, 'data.js'), 'utf8'), vi = D('coach.json'), en = D('coach_en.json');
for (const name of used) {
  const esc = JSON.stringify(name).slice(1, -1), find = o => { if (!o || typeof o !== 'object') return null; if (o[name] && typeof o[name] === 'object' && (o[name].img || o[name].slug || o[name].video)) return o[name]; for (const k in o) { const r = find(o[k]); if (r) return r; } return null; };
  const m = find(P); ok(m && txt.includes(esc), `${name}: không có trong dữ liệu`); if (!m) continue;
  const slug = m.slug || path.basename(m.img || '', '.webp');
  const dir = ['exercises', 'yoga'].find(d => fs.existsSync(path.join(A, 'video', d, slug + '.mp4')));
  ok(dir, `${name}: chưa có video nam (${slug})`);
  ['', 'f/'].forEach(g => { ok(dir && fs.existsSync(path.join(A, 'video', dir, g, slug + '.mp4')), `${name}: thiếu video ${g || 'nam'}`); ok(dir && fs.existsSync(path.join(A, 'img', dir, g, slug + '.webp')), `${name}: thiếu ảnh ${g || 'nam'}`); });
  [vi, en].forEach((c, i) => ok(JSON.stringify(c).includes(`"${slug}"`) || JSON.stringify(c).includes(`"${esc}"`), `${name}: thiếu lời ${i ? 'Anh' : 'Việt'}`));
}
const plan = JSON.stringify(D('plan.json')); ok(!/stretch|push-up/i.test(plan), 'giáo án còn tên tiếng Anh');
console.log(`${n} phép kiểm, ${used.size} động tác, ${bad} lỗi`); process.exit(bad ? 1 : 0);
