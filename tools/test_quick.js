/* Kiểm buổi tập nhanh, kỷ lục, huy hiệu, thử thách tuần. Chạy: node tools/test_quick.js */
'use strict';
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../app');
const Q = require('../app/quick.js'), W = require('../app/wins.js');
const CAT = require('../data/catalog.json'), DEMO = require('../data/demos.json').items, MEDIA = require('../data/media.json');
let n = 0, bad = 0;
const ok = (c, m) => { n++; if (!c) { bad++; if (bad < 25) console.log('LỖI ' + m); } };
const base = k => k.replace(/ · Bên (trái|phải)$/, ''), LV = { beginner: 1, novice: 2, intermediate: 3 };
const slug = k => (DEMO[k] && DEMO[k].slug) || ((MEDIA.exercises || MEDIA)[k] || {}).slug;
const LIMS = [[], ['knee'], ['wrist'], ['lower_back'], ['shoulder'], ['wrist', 'knee'], ['lower_back', 'shoulder'], ['knee', 'wrist', 'shoulder', 'lower_back']];
const used = new Set();
for (const minutes of Q.MINUTES) for (const focus of Object.keys(Q.FOCUS)) for (const level of Object.keys(LV)) for (const equip of ['none', 'dumbbell']) for (const quiet of [false, true]) for (const limitations of LIMS) for (let seed = 1; seed <= 12; seed++) {
  const t = `${minutes}p ${focus} ${level} ${equip} ${quiet} ${limitations} #${seed}`, d = Q.build({ minutes, focus, level, equip, quiet, limitations, seed }, CAT), sh = Q.SHAPE[minutes];
  ok(d.moves.length === sh.moves, `${t}: thiếu động tác ${d.moves.length}`);
  ok(new Set(d.moves).size === d.moves.length, `${t}: trùng bài`);
  ok(d.secs > minutes * 60 - 35 && d.secs <= minutes * 60 + 10, `${t}: dài ${d.secs} giây`);
  ok(d.steps[0].kind === 'prep' && d.steps[d.steps.length - 1].kind === 'work', `${t}: đầu cuối sai`);
  ok(d.steps.every(s => s.secs >= 5 && Number.isInteger(s.secs)), `${t}: bước lạ`);
  ok(d.stretches.length === sh.stretch, `${t}: thiếu giãn cơ`);
  d.moves.forEach(k => {
    const e = CAT[k]; used.add(k);
    ok(e.level <= LV[level] && e.place !== 'gym' && !e.stress.some(s => limitations.includes(s)) && !(quiet && e.impact !== 'low'), `${t}: ${k} không hợp`);
    ok(e.requires.every(r => r === 'bodyweight' || r === 'mat' || (equip === 'dumbbell' && r === 'dumbbell')), `${t}: ${k} thiếu dụng cụ`);
    const l = d.steps.filter(s => s.name === `${k} · Bên trái` && s.kind === 'work').length, r = d.steps.filter(s => s.name === `${k} · Bên phải` && s.kind === 'work').length;
    ok(l === r && (e.per_side && !Q.ALTERNATE.includes(k) ? l === sh.rounds : l === 0), `${t}: ${k} chia bên sai`);
  });
  d.steps.forEach((s, i) => { ok(s.kind === 'work' || (d.steps[i + 1] && d.steps[i + 1].name === s.name), `${t}: bước nghỉ báo sai bài kế`); used.add(base(s.name)); });
}
used.forEach(k => { const s = slug(k); ok(!!s && ['', 'f/'].every(f => fs.existsSync(path.join(A, 'video/exercises', f, s + '.mp4'))), `${k}: thiếu video nam hoặc nữ`); });
const a = Q.build({ minutes: 15, seed: 7 }, CAT), b = Q.build({ minutes: 15, seed: 7 }, CAT); ok(JSON.stringify(a) === JSON.stringify(b), 'cùng seed phải ra cùng buổi');
let same = 0; for (let s = 1; s <= 200; s++) { const x = Q.build({ minutes: 5, level: 'novice', seed: s }, CAT).moves; same += Q.build({ minutes: 5, level: 'novice', seed: s + 999, recent: x }, CAT).moves.filter(k => x.includes(k)).length; } ok(same / 800 < .35, `lặp bài lần trước ${same / 800}`);
ok(Q.settings({ age: 60, level: 'intermediate' }).quiet && Q.settings({ age: 60, level: 'intermediate' }).level === 'novice', 'từ 55 tuổi thì nhẹ hơn');
ok(!Q.build({ focus: 'abs', excluded: ['Crunch'], minutes: 15, seed: 3 }, CAT).moves.includes('Crunch'), 'bài đã loại');
ok(Q.build({ minutes: 99, focus: 'x', level: 'y' }, CAT).minutes === 10, 'tùy chọn lạ thì về mặc định');

const R = (date, name, w, r, hold) => ({ date, name, w, r, hold });
const pr = rows => W.records(rows).map(x => `${x.date}|${x.name}|${x.kind}|${x.w}|${x.r}`).join(' ; ');
ok(pr([R('1', 'A', '5', '10'), R('1', 'A', '6', '8')]) === '', 'buổi đầu chỉ làm mốc');
ok(pr([R('1', 'A', '5', '10'), R('2', 'A', '5,5', '8'), R('2', 'A', '6', '6')]) === '2|A|w|6|6', 'nặng hơn, mỗi ngày một kỷ lục, số có dấu phẩy');
ok(pr([R('1', 'A', '5', '10'), R('2', 'A', '5', '12')]) === '2|A|r|5|12', 'cùng tạ, nhiều lần hơn');
ok(pr([R('1', 'A', '5', '10'), R('2', 'A', '4', '15'), R('3', 'A', '5', '10')]) === '', 'nhẹ hơn hay bằng cũ thì không tính');
ok(pr([R('2', 'H', '', '12'), R('1', 'H', '', '10')]) === '2|H|r|0|12', 'bài tay không, dữ liệu không theo thứ tự ngày');
ok(pr([R('1', 'A', '5', ''), R('2', 'A', '6', '8')]) === '', 'hiệp thiếu số lần thì bỏ qua');
ok(W.records([R('1', 'A', 5, 10), R('2', 'A', 6, 8)])[0].from.w === 5, 'nhớ mức cũ');

const bs = W.badges({ sessions: 12, streak: 7 }, { q5: 123 }), on = bs.filter(x => x.on).map(x => x.id).join();
ok(on === 's1,s10,st7,q5', 'huy hiệu ' + on); ok(bs.every(x => x.have <= x.need && x.have >= 0), 'tiến độ không vượt'); ok(W.badges({}, null).every(x => !x.on), 'mới bắt đầu thì chưa có huy hiệu');
const icons = fs.readFileSync(path.join(A, 'ui.js'), 'utf8'); W.BADGES.forEach(x => ok(new RegExp(`\\n\\s+${x.icon}: '`).test(icons), 'thiếu biểu tượng ' + x.icon));
for (const ctx of [{ place: 'home', planned: 6 }, { place: 'gym', planned: 3 }, { place: 'yoga', planned: 3 }, { place: 'home', planned: 1 }]) {
  let prev = '', seen = new Set();
  for (let i = 0; i < 60; i++) { const d = new Date(Date.UTC(2026, 11, 28) + i * 6048e5).toISOString().slice(0, 10), id = W.pickChallenge(d, ctx); ok(W.CHALLENGES[id] && W.CHALLENGES[id].when(ctx), 'thử thách hợp lịch'); ok(id !== prev, `hai tuần liền trùng ${id} ${JSON.stringify(ctx)}`); ok(W.pickChallenge(d, ctx, id) !== id, 'đổi thì phải khác'); prev = id; seen.add(id); }
  ok(seen.size === Object.values(W.CHALLENGES).filter(c => c.when(ctx)).length, 'xoay đủ các thử thách');
}
console.log(`${used.size} động tác, ${n} kiểm tra, ${bad} lỗi`); process.exit(bad ? 1 : 0);
