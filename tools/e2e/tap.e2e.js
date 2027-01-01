// Buổi tập: khởi động, ghi hiệp, đồng hồ nghỉ, một bên, làm liền, circuit, bụng, giãn cơ, tổng kết, tập nhanh, yoga, giọng và nhạc
// Giáo án Tết: 14/12 Đẩy (1 khởi động, 1-6 bài, 7 bụng, 8 giãn cơ), 15/12 Chân, 19/12 có circuit, 24/12 có 40/20
const DAY = '2026-12-14', LEGS = '2026-12-15';
const q = s => JSON.stringify(s);
const shown = (t, sel) => t.ev(`(e=>!!e&&!e.hidden&&e.getClientRects().length>0)(document.querySelector(${q(sel)}))`);
const txt = (t, sel) => t.ev(`(document.querySelector(${q(sel)})?.textContent||'').trim()`);
const val = (t, sel) => t.ev(`document.querySelector(${q(sel)})?.value`);
const log = async (t, day) => ((await t.state())?.logs || {})[day] || { ex: {}, chk: {}, rounds: {} };
const jump = async (t, ms) => { await t.ev(`__jump(${ms})`); await t.sleep(450); };
const title = t => txt(t, '#trn-body .trn-name');
const atBlock = (t, n) => t.until(`document.querySelector('#trn-segs [aria-current]')?.dataset.block==='${n}'`, `màn tập sang mục ${n}`, 4000);
// Vào màn tập ở đúng mục n từ trang Hôm nay
const openRow = async (t, n) => { await t.click(`#row-${n}`); await atBlock(t, n); };
const NOW = '#trn-body .set.now';
const setBtn = '#trn-foot [data-action="train-set"]';
// Bỏ qua từng bước của đồng hồ dẫn bài tới khi nó đóng, trả về số lần bấm
// Đang nghỉ thì thanh đồng hồ phủ lên nút dưới đáy: bấm Bỏ qua như người dùng rồi mới bấm Xong
const done = async t => { if (await shown(t, '#timer')) await t.click('#timer-stop'); await t.click(setBtn); };
const skipAll = async t => { let n = 0; while (await shown(t, '#interval') && n < 60) { await t.click('#iv-skip, [data-action="iv-skip"]'); n++; } return n; };
const videoState = (t, sel) => t.ev(`(async()=>{const v=document.querySelector(${q(sel)});if(!v)return null;const a=v.currentTime;await new Promise(r=>setTimeout(r,700));return {src:v.getAttribute('src'),paused:v.paused,moved:v.currentTime!==a,err:v.error&&v.error.code,ready:v.readyState}})()`);
const badImages = (t, sel) => t.ev(`(async()=>{const l=[...document.querySelectorAll(${q(sel)})];l.forEach(i=>i.loading='eager');await Promise.all(l.map(i=>i.decode().catch(()=>{})));return l.filter(i=>!i.naturalWidth).map(i=>i.getAttribute('src'))})()`);
const doneSets = (n, name) => ({ name, sets: Array.from({ length: n }, () => ({ w: '', r: '8', ok: true, m: 'one_dumbbell' })) });
const openExtra = async t => { await t.click('#day-rows [data-row="d-extra"] summary, #day-rows [data-row="d-extra"] > button'); };

module.exports = {
  'khởi động: danh sách, dẫn có video, tạm dừng, bỏ qua tới hết': async t => {
    await t.open({ day: DAY });
    await t.click('.hs-btns [data-action="train-open"]');
    await atBlock(t, 0);
    t.eq(await title(t), 'Khởi động', 'mục đầu');
    const rows = await t.ev(`[...document.querySelectorAll('#trn-body .dm')].map(d=>({n:d.querySelector('b')?.textContent.trim(),img:!!d.querySelector('img')}))`);
    t.ok(rows.length >= 5, `danh sách khởi động chỉ có ${rows.length} động tác`);
    t.eq(rows.filter(r => !r.n || !r.img), [], 'động tác thiếu tên hoặc ảnh');
    t.eq(await badImages(t, '#trn-body .dm img'), [], 'ảnh khởi động hỏng');
    await t.click('#trn-foot [data-action="warm-timer"]');
    t.ok(await shown(t, '#interval'), 'đồng hồ dẫn không hiện');
    await t.click('[data-action="iv-skip"]');          // qua bước chuẩn bị
    const v = await videoState(t, '#iv-demo video');
    t.ok(v && !v.paused && v.moved && !v.err, `video dẫn không chạy: ${q(v)}`);
    await t.click('#iv-pause');
    const a = await txt(t, '#iv-time'); await jump(t, 20000);
    t.eq(await txt(t, '#iv-time'), a, 'tạm dừng mà đồng hồ vẫn chạy');
    t.eq(await txt(t, '#iv-pause'), 'Tiếp tục', 'chữ nút lúc dừng');
    await t.click('#iv-pause'); await t.sleep(1300);
    const b = await txt(t, '#iv-time');
    t.ok(+b < +a && +a - +b <= 4, `tiếp tục từ ${a} còn ${b}`);
    await skipAll(t);
    t.ok(!await shown(t, '#interval'), 'bỏ qua hết mà đồng hồ còn');
    await atBlock(t, 1);
    t.eq((await log(t, DAY)).chk['0'], true, 'khởi động chưa đánh dấu xong');
    t.ok(await t.ev(`document.querySelector('#trn-segs [data-block="0"]').classList.contains('ok')`), 'vạch khởi động chưa tô xong');
  },

  'ghi số ký, số lần, đồng hồ nghỉ, đủ hiệp sang bài, tải lại còn nguyên': async t => {
    await t.open({ day: LEGS });
    await openRow(t, 1);
    const w = `${NOW} input[data-field="w"]`, r = `${NOW} input[data-field="r"]`, step = (f, d) => `${NOW} [data-action="step"][data-f="${f}"][data-dir="${d}"]`;
    const num = s => parseFloat(String(s).replace(',', '.'));
    await t.click(step('w', 1)); const w1 = num(await val(t, w));
    await t.click(step('w', 1)); const w2 = num(await val(t, w));
    await t.click(step('w', -1)); const w3 = num(await val(t, w));
    t.ok(w1 > 0 && w2 > w1 && w3 === w1, `nút cộng trừ số ký: ${w1}, ${w2}, ${w3}`);
    await t.click(step('r', 1)); const r1 = num(await val(t, r));
    await t.click(step('r', -1)); t.eq(num(await val(t, r)), r1 - 1, 'nút bớt số lần');
    await t.type(w, '9.5'); await t.type(r, '11');
    await t.click(setBtn);
    let s = (await log(t, LEGS)).ex['1']?.sets || [];
    t.eq([s[0]?.w, s[0]?.r, s[0]?.ok], ['9.5', '11', true], 'hiệp 1 được lưu');
    t.ok(await shown(t, '#timer'), 'đồng hồ nghỉ không hiện');
    const t0 = await txt(t, '#timer-time');
    t.ok(/^\d+:\d\d$/.test(t0) && t0 !== '0:00', `giờ nghỉ hiện "${t0}"`);
    await t.click('#timer-add');
    const t1 = await txt(t, '#timer-time'), sec = x => x.split(':').reduce((m, y) => m * 60 + +y, 0);
    t.ok(sec(t1) >= sec(t0) + 12, `+15s: từ ${t0} thành ${t1}`);
    await jump(t, sec(t1) * 1000 + 500);
    t.ok(/Hết giờ nghỉ/.test(await txt(t, '#timer-lbl')), `hết giờ mà ghi "${await txt(t, '#timer-lbl')}"`);
    await jump(t, 9000);
    t.ok(!await shown(t, '#timer'), 'đồng hồ nghỉ không tự đóng');
    t.eq(await val(t, w), '', 'ô hiệp 2 để trống chờ ghi');
    t.eq(await t.ev(`document.querySelector(${q(w)}).placeholder.replace(',','.')`), '9.5', 'hiệp 2 gợi ý lại số ký vừa nâng');
    await t.reload();
    s = (await log(t, LEGS)).ex['1']?.sets || [];
    t.eq([s[0]?.w, s[0]?.r, s[0]?.ok], ['9.5', '11', true], 'sau tải lại');
    t.ok(/1\/3/.test(await txt(t, '#row-1 .xr-n')), `hàng ngoài ghi "${await txt(t, '#row-1 .xr-n')}"`);
    await openRow(t, 1);
    t.eq([await val(t, '#trn-body input[data-field="w"][data-set="0"]'), await val(t, '#trn-body input[data-field="r"][data-set="0"]')], ['9.5', '11'], 'ô hiệp 1 sau tải lại');
    t.eq(await txt(t, `${NOW} .now-h b`), 'Hiệp 2', 'hiệp đang làm sau tải lại');
    await done(t); await done(t);
    await atBlock(t, 2);
    s = (await log(t, LEGS)).ex['1'].sets;
    t.eq(s.map(x => [x.ok, x.w]), [[true, '9.5'], [true, '9.5'], [true, '9.5']], '3 hiệp sau khi bấm Xong hiệp không gõ');
  },

  'bài một bên và cặp làm liền qua lại': async t => {
    await t.open({ day: DAY });
    await openRow(t, 2);
    const side = n => `${NOW} [data-action="set-lr"][data-side="${n}"]`;
    await t.click(side(0));
    let s = (await log(t, DAY)).ex['2']?.sets[0];
    t.eq([s?.lr, s?.ok], [[true, false], false], 'mới xong bên trái');
    t.eq(await t.ev(`document.querySelector(${q(side(0))}).getAttribute('aria-pressed')`), 'true', 'nút bên trái sáng');
    await t.click(side(1));
    s = (await log(t, DAY)).ex['2'].sets[0];
    t.eq([s.lr, s.ok], [[true, true], true], 'đủ hai bên thì xong hiệp');
    t.ok(await shown(t, '#timer'), 'xong hai bên mà không nghỉ');
    await t.click('#timer-stop');
    await t.click('#trn-segs [data-block="4"]'); await atBlock(t, 4);
    const first = await title(t);
    await t.click(setBtn); await atBlock(t, 5);
    const second = await title(t);
    t.ok(first !== second, 'cặp làm liền không đổi bài');
    t.ok(!await shown(t, '#timer'), 'giữa hai bài làm liền không được nghỉ');
    await t.click(setBtn); await atBlock(t, 4);
    t.ok(await shown(t, '#timer'), 'xong cả cặp phải nghỉ');
    t.eq(await title(t), first, 'quay về bài đầu cặp');
    for (const to of [5, 4, 5]) { await done(t); await atBlock(t, to); }
    await done(t); await atBlock(t, 6);
    const l = await log(t, DAY);
    t.eq([4, 5].map(i => l.ex[i].sets.filter(x => x.ok).length), [3, 3], 'số hiệp của cặp');
  },

  'circuit xoay vòng: ghi từng vòng, nghỉ giữa vòng': async t => {
    await t.open({ day: '2026-12-19' });
    await openRow(t, 1);
    t.eq(await title(t), 'Tập xoay vòng', 'mục circuit');
    t.ok(await t.count('#trn-body .dm') >= 3, 'thiếu danh sách bài');
    for (let n = 1; n <= 3; n++) {
      t.eq(await txt(t, setBtn), `Xong vòng ${n}`, 'nút vòng');
      await done(t);
      t.eq((await log(t, '2026-12-19')).rounds['1'], n, 'vòng được lưu');
      if (n < 3) { t.ok(await shown(t, '#timer'), `vòng ${n} không có nghỉ`); t.ok((await txt(t, '#timer-lbl')).includes(`vòng ${n + 1}/3`), 'chữ nghỉ giữa vòng'); }
    }
    await atBlock(t, 2);
  },

  'circuit 40/20: chạy đủ lượt tập nghỉ rồi đánh dấu được': async t => {
    await t.open({ day: '2026-12-24' });
    await openRow(t, 1);
    await t.click('#trn-foot [data-action="interval"]');
    t.ok(await shown(t, '#interval'), 'không mở đồng hồ');
    await jump(t, 10500);
    t.eq([await txt(t, '#iv-phase'), await txt(t, '#iv-meta')], ['TẬP', 'Vòng 1/4 · Bài 1/5'], 'lượt đầu');
    const v = await videoState(t, '#iv-demo video');
    t.ok(!v || (!v.paused && !v.err), `video lỗi: ${q(v)}`);
    await jump(t, 40000);
    t.eq(await txt(t, '#iv-phase'), 'NGHỈ', 'sau 40 giây');
    await jump(t, 20 * 60000);
    t.ok(!await shown(t, '#interval'), 'chạy hết giờ mà đồng hồ còn');
    const marked = (await log(t, '2026-12-24')).chk['1'];
    if (!marked) { t.eq(await txt(t, setBtn), 'Đã xong', 'nút đánh dấu'); await t.click(setBtn); }
    t.eq((await log(t, '2026-12-24')).chk['1'], true, 'cardio chưa được đánh dấu');
  },

  'bụng: bấm giờ Plank rồi đánh dấu': async t => {
    await t.open({ day: DAY });
    await openRow(t, 7);
    await t.click('#trn-body [data-action="train-pic"][data-name="Plank"]');
    await t.click('#trn-body [data-action="abs-timer"]');
    t.ok(await shown(t, '#interval'), 'không mở đồng hồ Plank');
    await jump(t, 5500);
    t.ok(['30', '29'].includes(await txt(t, '#iv-time')), `giữ 30 giây mà hiện ${await txt(t, '#iv-time')}`);
    await jump(t, 31000);
    t.ok(!await shown(t, '#interval'), 'đồng hồ Plank không đóng');
    await t.click(setBtn); await atBlock(t, 8);
    t.eq((await log(t, DAY)).chk['7'], true, 'bụng được đánh dấu');
  },

  'giãn cơ có dẫn: chạy hết thì được ghi xong': async t => {
    await t.open({ day: DAY });
    await openRow(t, 8);
    await t.click('#trn-foot [data-action="cooldown-timer"]');
    t.ok(await shown(t, '#interval'), 'không mở đồng hồ giãn cơ');
    await t.click('[data-action="iv-skip"]');
    const v = await videoState(t, '#iv-demo video');
    t.ok(!v || (!v.paused && !v.err), `video giãn cơ lỗi: ${q(v)}`);
    await jump(t, 10 * 60000);
    t.ok(!await shown(t, '#interval'), 'giãn cơ hết giờ mà không đóng');
    // Dẫn hết bài giãn cơ thì mục này phải xong, như khởi động có dẫn
    t.eq((await log(t, DAY)).chk['8'], true, 'dẫn giãn cơ xong mà mục giãn cơ chưa được đánh dấu');
  },

  'hoàn thành buổi: chúc mừng, ô tuần đổi, bỏ đánh dấu': async t => {
    const ex = { 1: doneSets(3), 2: doneSets(3), 3: doneSets(3), 4: doneSets(3), 5: doneSets(3), 6: doneSets(2) };
    await t.open({ day: DAY, state: { logs: { [DAY]: { src: DAY, ex, rounds: {}, chk: { 0: true, 7: true }, done: false } } } });
    const cell = `.week-strip [data-date="${DAY}"]`;
    t.ok(!await t.ev(`document.querySelector(${q(cell)}).classList.contains('done')`), 'ô tuần đã xong từ trước');
    await openRow(t, 8);
    await t.click(setBtn);
    await t.click('#trn-foot [data-action="finish"]');
    t.ok(await t.ev(`document.querySelector('#overlay').classList.contains('open')`), 'không có bảng chúc mừng');
    t.ok(/Xong buổi|lên cấp/.test(await txt(t, '#sheet .sum-title')), `tiêu đề "${await txt(t, '#sheet .sum-title')}"`);
    t.ok(!/undefined|NaN|null/.test(await t.text('#sheet')), 'bảng tổng kết có chữ lạ');
    t.ok(!await shown(t, '#train'), 'màn tập chưa đóng');
    t.eq((await log(t, DAY)).done, true, 'done');
    await t.click('#sheet [data-action="high-five"]');
    t.ok(await t.ev(`document.querySelector(${q(cell)}).classList.contains('done')`), 'ô tuần không đổi');
    t.ok((await t.ev(`document.querySelector(${q(cell)}).getAttribute('aria-label')`)).includes('đã tập'), 'nhãn ô tuần');
    await t.click('[data-action="undone"]');
    t.eq((await log(t, DAY)).done, false, 'bỏ đánh dấu');
    t.ok(!await t.ev(`document.querySelector(${q(cell)}).classList.contains('done')`), 'ô tuần vẫn xong sau khi bỏ đánh dấu');
    t.eq(Object.keys((await log(t, DAY)).ex).length, 6, 'bỏ đánh dấu làm mất hiệp');
  },

  'nút Back đóng màn tập, không thoát app': async t => {
    await t.open({ day: DAY });
    const back = async () => { await t.ev('history.back()'); await t.sleep(500); };
    const inApp = () => t.ev(`location.pathname.endsWith('index.html')&&!!document.querySelector('#view')?.children.length`);
    await openRow(t, 1); await back();
    t.ok(!await shown(t, '#train') && await inApp(), 'Back không đóng màn tập hoặc thoát app');
    await openRow(t, 2); await t.click('[data-action="train-close"]'); await t.sleep(300);
    t.ok(!await shown(t, '#train') && await inApp(), 'nút thu màn tập');
    await openRow(t, 3); await t.click('#trn-next'); await t.click('#trn-next'); await back();
    t.ok(!await shown(t, '#train') && await inApp(), 'Back sau khi đổi mục, đóng mở nhiều lần');
  },

  'nút Back lúc đang dẫn khởi động không làm mất kết quả': async t => {
    await t.open({ day: DAY });
    await openRow(t, 0);
    await t.click('#trn-foot [data-action="warm-timer"]');
    await t.ev('history.back()'); await t.sleep(500);
    t.ok(await t.ev(`location.pathname.endsWith('index.html')`), 'Back thoát app');
    if (await shown(t, '#interval')) {
      await jump(t, 20 * 60000);
      t.eq((await log(t, DAY)).chk['0'], true, 'Back đóng màn tập phía sau, đồng hồ dẫn vẫn chạy, tập hết mà khởi động không được ghi');
    } else t.ok(await shown(t, '#train'), 'Back tắt đồng hồ dẫn thì phải còn màn tập');
  },

  'đổi 1 quả tạ và Đủ dụng cụ giữa chừng không mất hiệp': async t => {
    await t.open({ day: LEGS });
    await openRow(t, 2);
    const one = await title(t);
    await t.type(`${NOW} input[data-field="w"]`, '12');
    await t.click(setBtn);
    await t.click('[data-action="train-close"]');
    await t.click('#timer-stop');
    await t.click('[data-action="mode"][data-mode="full_kit"]');
    let e = (await log(t, LEGS)).ex['2'];
    t.eq([e.sets[0].w, e.sets[0].ok, e.sets[0].m], ['12', true, 'one_dumbbell'], 'hiệp đã ghi sau khi đổi');
    t.ok(/1\/3/.test(await txt(t, '#row-2 .xr-n')), 'hàng ngoài mất số hiệp');
    await openRow(t, 2);
    const shownName = await title(t);
    t.eq(await val(t, '#trn-body input[data-field="w"][data-set="0"]'), '12', 'ô hiệp 1');
    await t.click(setBtn);
    e = (await log(t, LEGS)).ex['2'];
    t.eq(e.sets.filter(x => x.ok).length, 2, 'số hiệp sau khi ghi tiếp');
    // Tên bài trên màn hình lúc bấm Xong hiệp phải là tên được ghi, và không tự nhảy sang bài khác
    t.eq([await title(t), e.name], [shownName, shownName], `đang hiện "${shownName}" (trước khi đổi là "${one}"), bấm Xong hiệp 2: [tên trên màn, tên lưu]`);
    t.eq(await val(t, '#trn-body input[data-field="w"][data-set="0"]'), '12', 'hiệp 1 còn trên màn');
  },

  'tập nhanh 5 phút chạy hết và được ghi nhận': async t => {
    await t.open({ day: DAY });
    await openExtra(t);
    await t.click('[data-action="qt-open"]');
    await t.click('#sheet [data-action="qt-min"][data-val="5"]');
    await t.click('#sheet [data-action="qt-start"]');
    t.ok(await shown(t, '#interval'), 'không chạy');
    await t.click('[data-action="iv-stop"]');
    t.eq(((await t.state()).extras || {})[DAY] || [], [], 'dừng ngay mà vẫn ghi');
    if (!await shown(t, '[data-action="qt-open"]')) await openExtra(t);
    await t.click('[data-action="qt-open"]');
    await t.click('#sheet [data-action="qt-start"]');
    await jump(t, 10500);
    t.eq(await txt(t, '#iv-phase'), 'TẬP', 'bước đầu');
    const v = await videoState(t, '#iv-demo video');
    t.ok(v && !v.paused && !v.err, `video tập nhanh: ${q(v)}`);
    await jump(t, 6 * 60000);
    t.ok(!await shown(t, '#interval'), 'hết giờ mà còn đồng hồ');
    const x = ((await t.state()).extras || {})[DAY] || [];
    t.eq(x.map(y => [y.kind, y.minutes]), [['quick', 5]], 'ghi nhận');
    t.ok((await txt(t, '#sheet .sum-title')).includes('Xong buổi tập nhanh'), 'không có bảng chúc mừng');
    await t.click('#sheet [data-action="high-five"]');
    t.eq((await log(t, DAY)).done, undefined, 'tập nhanh không được đánh dấu buổi trong lịch');
  },

  'nút Back lúc đang tập nhanh chỉ tắt bài, không thoát app': async t => {
    await t.open({ day: DAY });
    const inApp = () => t.ev(`location.pathname.endsWith('index.html')&&!!document.querySelector('#view')?.children.length`);
    for (let lan = 1; lan <= 2; lan++) {
      await t.ev(`document.querySelector('[data-action="qt-open"]').click()`); await t.sleep(500);
      await t.ev(`document.querySelector('#sheet [data-action="qt-start"]').click()`); await t.until(`!document.querySelector('#interval').hidden`, 'bài tập nhanh chạy');
      await t.ev('history.back()'); await t.sleep(600);
      t.ok(!await shown(t, '#interval') && await inApp(), `lần ${lan}: Back phải tắt bài tập nhanh và còn ở trong app`);
      await t.ev(`document.querySelector('#overlay').classList.contains('open')&&document.querySelector('#overlay').click()`); await t.sleep(300);
    }
  },

  'yoga nhanh: mở, chuyển tư thế, kết thúc và được ghi': async t => {
    await t.open({ day: DAY });
    await openExtra(t);
    await t.click('[data-action="quick-yoga"]');
    await t.click('#sheet [data-action="quick-min"][data-val="15"]');
    t.ok(await t.count('#sheet .quick-strip button') >= 4, 'thiếu danh sách tư thế');
    await t.click('#sheet [data-action="quick-start"]');
    t.ok(await shown(t, '#interval') && await t.ev(`document.querySelector('#interval').classList.contains('yoga')`), 'không mở đồng hồ yoga');
    const names = new Set([await txt(t, '#iv-ex')]);
    for (let i = 0; i < 4; i++) { await t.click('[data-action="iv-skip"]'); names.add(await txt(t, '#iv-ex')); }
    t.ok(names.size >= 3, `chuyển tư thế: ${[...names].join(' | ')}`);
    await jump(t, 25 * 60000);
    t.ok(!await shown(t, '#interval'), 'không kết thúc');
    const x = ((await t.state()).extras || {})[DAY] || [];
    t.eq(x.map(y => y.kind), ['yoga'], 'ghi nhận');
    t.ok(x[0] && x[0].minutes >= 8 && x[0].minutes <= 17, `số phút ghi: ${x[0] && x[0].minutes}`);
    t.ok((await txt(t, '#sheet .sum-title')).includes('Xong buổi yoga'), 'không có bảng chúc mừng');
  },

  'bật tắt giọng và nhạc, nhớ sau khi tải lại': async t => {
    await t.open({ day: DAY });
    await openRow(t, 0);
    const voice = '#train .coach-toggle', label = s => t.ev(`document.querySelector(${q(s)}).getAttribute('aria-label')`);
    t.eq(await label(voice), 'Tắt giọng huấn luyện viên', 'giọng mặc định bật');
    await t.click(voice);
    t.eq([(await t.state()).coach.on, await label(voice)], [false, 'Bật giọng huấn luyện viên'], 'tắt giọng');
    await t.click('#trn-foot [data-action="warm-timer"]');
    t.eq(await label('#interval .coach-toggle'), 'Bật giọng huấn luyện viên', 'nút giọng ở đồng hồ dẫn khớp');
    await t.click('#interval .coach-toggle');
    t.eq((await t.state()).coach.on, true, 'bật lại giọng');
    const music = '#interval .music-toggle';
    t.eq(await label(music), 'Tắt nhạc nền', 'nhạc mặc định bật lúc tập');
    await t.click(music);
    t.eq(await label(music), 'Bật nhạc nền', 'tắt nhạc');
    const m = (await t.state()).music;
    t.ok(m.train === false || m.calm === false, `tắt nhạc không được lưu: ${q(m)}`);
    await t.click('[data-action="iv-stop"]');
    await t.click(voice);
    await t.reload();
    await openRow(t, 0);
    t.eq(await label(voice), 'Bật giọng huấn luyện viên', 'giọng tắt sau tải lại');
    t.eq(await label('#trn-music'), 'Bật nhạc nền', 'nhạc tắt sau tải lại');
    await t.click('#trn-music');
    t.eq(await label('#trn-music'), 'Chỉnh nhạc nền', 'bật lại nhạc');
    await t.click('#trn-music');
    await t.click('#sheet [data-action="music-stop"]');
    t.eq(await label('#trn-music'), 'Bật nhạc nền', 'dừng nhạc từ bảng nhạc');
  },

  'hồ sơ nữ dùng video bản nữ': async t => {
    for (const gender of ['female', 'male']) {
      await t.open({ day: DAY, state: { profile: { gender } } });
      const right = s => !!s && /\/f\//.test(s) === (gender === 'female');
      const src = sel => t.ev(`document.querySelector(${q(sel)})?.getAttribute('src')`);
      t.ok(right(await src('.hs-room video')), `${gender}, trang Hôm nay: ${await src('.hs-room video')}`);
      for (const i of [0, 1, 2, 7, 8]) {
        if (i === 0) await openRow(t, 0); else { await t.click(`#trn-segs [data-block="${i}"]`); await atBlock(t, i); }
        const v = await videoState(t, '#trn-stage video');
        t.ok(v && right(v.src) && !v.err && v.ready >= 2, `${gender}, mục ${i}: ${q(v)}`);
        t.eq((await t.ev(`[...document.querySelectorAll('#trn-body .dm img')].map(x=>x.getAttribute('src'))`)).filter(s => !right(s)), [], `${gender}, mục ${i}: ảnh nhỏ sai bản`);
      }
      await t.click('#trn-segs [data-block="0"]'); await atBlock(t, 0);
      await t.click('#trn-foot [data-action="warm-timer"]');
      t.ok(right(await src('#iv-demo video')), `${gender}, đồng hồ dẫn: ${await src('#iv-demo video')}`);
    }
  },
};
