/* Kiểm tra lời nói của huấn luyện viên giọng nói (data/coach.json).
 * Chạy: node tools/test_coach_data.js   (không cần gói npm, không cần build trước)
 */
'use strict';
const fs = require('fs'), path = require('path');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', f), 'utf8'));
const coach = read('coach.json'), media = read('media.json'), catalog = read('catalog.json');
const demos = read('demos.json').items, yoga = read('yoga.json').poses;

let checks = 0; const errors = [];
const ok = (cond, msg) => { checks++; if (!cond) errors.push(msg); };
const words = s => s.trim().split(/\s+/).filter(Boolean).length;
const sentences = s => (s.match(/[.!?](\s|$)/g) || []).length;
const sameKeys = (o, keys, where) => ok(o && typeof o === 'object' && JSON.stringify(Object.keys(o).sort()) === JSON.stringify(keys.slice().sort()), `${where}: sai bộ khóa`);

// Lời nói chỉ gồm chữ cái, khoảng trắng và dấu câu cơ bản để máy đọc trơn tru
const BANNED = /giảm mỡ|đốt mỡ|giảm cân|cân nặng|béo|mập|không đau không|cố chịu đau|(^|[^\p{L}])(squat|plank|crunch|lunge|smith|deadlift|press|curl|burpee|set|rep|reps|core|cardio|kg|km|cm)(?!\p{L})/iu;
function text(s, where, o) {
  ok(typeof s === 'string' && s.length > 0, `${where}: thiếu lời`);
  if (typeof s !== 'string' || !s) return;
  const bare = s.replace(/\{[a-z]+\}/g, 'x');
  const bad = bare.match(o.line ? /[^\p{L}\s.,!?:]/gu : /[^\p{L}\s.,!?]/gu);
  ok(!bad, `${where}: ký tự cấm ${bad && bad.join(' ')} trong "${s}"`);
  ok(s === s.normalize('NFC') && s === s.trim() && !/\s{2,}|\n/.test(s), `${where}: khoảng trắng hoặc mã chữ chưa chuẩn`);
  ok(o.line || !/[{}]/.test(s), `${where}: không được dùng chỗ thay`);
  ok(!BANNED.test(bare), `${where}: có từ cấm hoặc từ tiếng Anh trong "${s}"`);
  ok(o.cmd || /[.!?]$/.test(s), `${where}: thiếu dấu kết câu`);
  ok(/^(\p{Lu}|\{)/u.test(s), `${where}: chưa viết hoa đầu câu`);
  const n = words(s);
  ok(n <= o.max && n >= (o.min || 1), `${where}: ${n} từ, cho phép ${o.min || 1} đến ${o.max}: "${s}"`);
  if (o.sent) ok(sentences(s) <= o.sent, `${where}: quá ${o.sent} câu`);
}
function cueList(list, where, min, max, maxWords) {
  ok(Array.isArray(list) && list.length >= min && list.length <= max, `${where}: cần ${min} đến ${max} câu nhắc`);
  (list || []).forEach((c, i) => text(c, `${where}.cues[${i}]`, { max: maxWords, sent: 1 }));
  ok(new Set((list || []).map(c => c.toLowerCase())).size === (list || []).length, `${where}: câu nhắc bị trùng`);
}
function slugs(have, want, where) {
  want.forEach(s => ok(have[s], `${where}: thiếu ${s}`));
  Object.keys(have).forEach(s => ok(want.includes(s), `${where}: thừa ${s}`));
}

sameKeys(coach, ['version', 'moves', 'poses', 'lines'], 'coach');
ok(coach.version === 1, 'version phải là 1');

// ===== Bài tập =====
const perSide = new Set(Object.keys(media).filter(n => catalog[n] && catalog[n].per_side).map(n => media[n].slug));
Object.values(demos).forEach(d => { if (/Đổi (chân|tay|bên)/i.test(d.cue)) perSide.add(d.slug); });
slugs(coach.moves, [...new Set([...Object.values(media), ...Object.values(demos)].map(x => x.slug))], 'moves');
for (const [slug, m] of Object.entries(coach.moves)) {
  const w = `moves.${slug}`;
  sameKeys(m, ['kind', 'setup', 'cues', 'fix', 'breath', 'down', 'up'], w);
  ok(['reps', 'hold', 'loop'].includes(m.kind), `${w}: kind sai`);
  text(m.setup, `${w}.setup`, { min: 12, max: 28, sent: 2 });
  cueList(m.cues, w, 3, 4, 9);
  text(m.fix, `${w}.fix`, { max: 18, sent: 1 });
  text(m.breath, `${w}.breath`, { max: 12, sent: 1 });
  if (m.kind === 'reps') {
    text(m.down, `${w}.down`, { max: 2, cmd: true });
    text(m.up, `${w}.up`, { max: 2, cmd: true });
    ok(m.down !== m.up, `${w}: down và up trùng nhau`);
  } else ok(m.down === '' && m.up === '', `${w}: ${m.kind} thì down/up để trống`);
  if (perSide.has(slug)) ok(/đổi|lần lượt|luân phiên|từng bên|hai bên|cả hai chiều/i.test([m.setup, ...m.cues].join(' ')), `${w}: bài từng bên phải nhắc đổi bên`);
}

// ===== Yoga =====
const yogaBySlug = Object.fromEntries(Object.values(yoga).map(p => [p.slug, p]));
slugs(coach.poses, Object.keys(yogaBySlug), 'poses');
for (const [slug, p] of Object.entries(coach.poses)) {
  const w = `poses.${slug}`, src = yogaBySlug[slug];
  sameKeys(p, ['setup', 'cues', 'breath', 'exit'], w);
  text(p.setup, `${w}.setup`, { min: 10, max: 30, sent: 2 });
  cueList(p.cues, w, 2, 3, 12);
  text(p.breath, `${w}.breath`, { max: 12, sent: 1 });
  text(p.exit, `${w}.exit`, { max: 16, sent: 1 });
  ok(!/!/.test([p.setup, ...p.cues, p.breath, p.exit].join(' ')), `${w}: lời yoga không dùng dấu chấm than`);
  if (src && (src.caution || src.level >= 4)) ok(/khó chịu|khó thở|chóng mặt/i.test(p.cues.join(' ')) && /dừng/i.test(p.cues.join(' ')), `${w}: phải nhắc dừng khi khó chịu`);
  if (src && src.caution) ok(/^Bỏ qua nếu/.test(p.setup), `${w}: có lưu ý sức khỏe thì phải nói trước khi vào thế`);
}

// ===== Câu dùng chung =====
const LINES = {
  ready: ['name', 'reps', 'sets', 'secs'], go: [], half: [], last3: [], lastRep: [], setDone: ['set', 'sets'],
  rest: ['name', 'secs'], rest10: ['name'], nextSet: ['name', 'set', 'sets', 'reps'], swap: [],
  loopStart: ['name', 'secs'], loopHalf: [], loop10: [], workoutDone: [], yogaStart: ['name'], yogaSwap: [], yogaEnd: [],
};
sameKeys(coach.lines, Object.keys(LINES), 'lines');
for (const [k, allowed] of Object.entries(LINES)) {
  const list = coach.lines[k] || [];
  ok(list.length >= 6 && list.length <= 12, `lines.${k}: có ${list.length} câu, cần 6 đến 12`);
  ok(new Set(list.map(s => s.toLowerCase())).size === list.length, `lines.${k}: câu bị trùng`);
  ok(list.filter(s => !/\{/.test(s)).length >= 2, `lines.${k}: cần ít nhất 2 câu không có chỗ thay`);
  list.forEach((s, i) => {
    text(s, `lines.${k}[${i}]`, { max: 12, line: true });
    const used = (s.match(/\{[^}]*\}?/g) || []);
    used.forEach(t => ok(allowed.includes(t.slice(1, -1)), `lines.${k}[${i}]: chỗ thay ${t} không hợp lệ`));
    ok((s.match(/[{}]/g) || []).length === used.length * 2, `lines.${k}[${i}]: ngoặc nhọn không cân`);
  });
}

errors.forEach(e => console.log('LỖI ' + e));
const kinds = Object.values(coach.moves).reduce((a, m) => (a[m.kind] = (a[m.kind] || 0) + 1, a), {});
console.log(`Bài tập: ${Object.keys(coach.moves).length} (${Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(', ')}) · Yoga: ${Object.keys(coach.poses).length} · Câu chung: ${Object.values(coach.lines).reduce((a, l) => a + l.length, 0)} · Lượt kiểm: ${checks}`);
console.log(`KẾT QUẢ: ${errors.length} lỗi!`);
process.exit(errors.length ? 1 : 0);
