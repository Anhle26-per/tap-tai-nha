// Các câu ghép và câu dự phòng trong app/coach.js cần thu thêm: node extra.js <vi|en> -> mảng JSON.
// Câu có tên động tác thì chỉ thu phần đầu, tên đã có trong tệp của từng động tác.
const C = require('../../app/coach.js'), vi = process.argv[2] !== 'en', L = C.PACKS[vi ? 'vi' : 'en'];
const out = [], add = t => { t = String(t || '').replace(/\s*[,:]?\s*\.$/, '.').replace(/\s+/g, ' ').trim(); if (/[\p{L}]/u.test(t) && !t.includes('{') && !t.includes('undefined')) out.push(t.charAt(0).toUpperCase() + t.slice(1)); };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
[L.lines, L.plain, L.calm].forEach(o => Object.values(o).flat().forEach(add));
[L.keep, L.gentle, L.open, L.test].flat().forEach(add);
['breath', 'poseBreath', 'poseExit', 'exerciseDone', 'voiceOn', 'calmDone', 'loopDone', 'toFailure', 'bothSides', 'painStop', 'hold', 'adjusted'].forEach(k => add(L[k] && (/[.!]$/.test(L[k]) ? L[k] : `${L[k]}.`)));
['next', 'restNext', 'prepare', 'superset', 'firstPose', 'nextPose', 'putDown'].forEach(k => add(L[k]('').replace(/[,:]?\s*\.?\s*$/, '.')));
[15, 20, 30, 40, 45, 50, 60, 75, 90, 105, 120, 150, 180].forEach(s => add(L.rest(s)));
range(1, 8).forEach(k => { add(`${L.set(k)}.`); range(Math.max(2, k), 6).forEach(n => { add(vi ? `Hiệp ${L.num(k)} trên ${L.num(n)}.` : `Set ${L.num(k)} of ${L.num(n)}.`); add(vi ? `Vòng ${L.num(k)} trên ${L.num(n)}.` : `Round ${L.num(k)} of ${L.num(n)}.`); }); });
range(1, 30).forEach(k => { add(`${L.reps(k, false)}.`); add(`${L.reps(k, true)}.`); });
range(21, 60).forEach(k => add(`${L.num(k)}.`));
range(1, 8).forEach(k => add(vi ? `Bài ${L.num(k)}.` : `Exercise ${L.num(k)}.`));
['Bên trái', 'Bên phải'].forEach(s => add(`${L.side(s.toLowerCase())}.`));
add(vi ? 'Đủ rồi. Còn sức thì làm tiếp, không thì nghỉ.' : "That's enough. Keep going if you can, or take a rest.");
if (!vi) add('The next move.');
process.stdout.write(JSON.stringify([...new Set(out)]));
