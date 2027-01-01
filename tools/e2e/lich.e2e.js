// Luồng lịch tập: tạo lịch, trang Lịch, dời, bù, bỏ buổi, đổi bài, lịch dài, qua Tết, đổi và xóa lịch.
// Giáo án Tết: 14/12/2026 (thứ Hai) đến 06/02/2027. 30/12/2026 là thứ Tư, 31/12 là thứ Năm (ngày tập của lịch tự tạo mặc định).
const cases = {};
const q = s => JSON.stringify(s);
const norm = s => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();

// ---------- hàm phụ ----------
const pressed = (t, action, val) => t.ev(`document.querySelector('#view [data-action="${action}"][data-val="${val}"]')?.getAttribute('aria-pressed')`);
const sheetClick = async (t, sel, nth) => { await t.sleep(300); await t.click(`#sheet ${sel}`, nth); };
const sheetOpen = t => t.ev(`document.querySelector('#overlay').classList.contains('open')`);
const heroHas = async (t, label, m) => { const txt = norm(await t.text()); t.ok(txt.includes(norm(label)), `${m}: trang Hôm nay không có "${label}" (đầu trang: ${txt.slice(0, 120)})`); };
// Gõ vào ô số; chuỗi rỗng thì xóa bằng phím Delete như người dùng
async function setInput(t, sel, text) {
  await t.click(sel);
  await t.ev(`document.activeElement.select()`);
  if (text === '') {
    for (const type of ['keyDown', 'keyUp']) await t.cmd('Input.dispatchKeyEvent', { type, key: 'Delete', code: 'Delete', windowsVirtualKeyCode: 46 });
  } else await t.cmd('Input.insertText', { text: String(text) });
  await t.ev('document.activeElement.blur()'); await t.sleep(150);
}
async function startWizard(t, place) {
  await t.tab('more');
  await t.click('#view [data-action="open-wizard"]:not([data-place])');
  await t.click(`#view [data-action="wiz-place"][data-val="${place}"]`);
}
const next = t => t.click('#view [data-action="wiz-next"]');
// Đi hết trình tạo lịch tới màn xem trước. o: { place, gender, weeks, when, dpw }
async function toPreview(t, o) {
  await startWizard(t, o.place);
  if (o.gender) await t.click(`#view [data-action="wiz-gender"][data-val="${o.gender}"]`);
  await next(t);
  if (o.weeks) await t.click(`#view [data-action="wiz-weeks"][data-val="${o.weeks}"]`);
  if (o.when) await t.click(`#view [data-action="wiz-when"][data-val="${o.when}"]`);
  await next(t);
  await next(t);
  await t.click('#view [data-action="wiz-preview"]');
}
async function commit(t) {
  await t.click('#view [data-action="wiz-commit"]');
  await t.until(`(JSON.parse(localStorage.getItem('tlt_state_v1')).programs||{}).activeId!=='tet-2027'`, 'lưu lịch mới');
}
const createProg = async (t, o) => { await toPreview(t, o); await commit(t); const s = await t.state(); return s.programs.items[s.programs.activeId]; };
const weekCells = (t, mondayISO) => t.ev(`[...document.querySelectorAll('#view details[data-row="cw-${mondayISO}"] button.cell')].map(c=>({d:c.dataset.date,s:c.querySelector('.sess').textContent.trim()}))`);
const training = cells => cells.filter(c => c.s !== 'Nghỉ').map(c => c.s);
const rows = t => t.ev(`[...document.querySelectorAll('#view .session-list .xrow b')].map(x=>x.textContent.trim())`);
const doneLog = d => ({ src: d, ex: {}, rounds: {}, chk: {}, done: true });

// ---------- 1. Tạo lịch tới cùng ----------
for (const [label, place, gender, when] of [['nhà nam', 'home', 'male', 'date'], ['nhà nữ', 'home', 'female', 'now'], ['gym nam', 'gym', 'male', 'now'], ['gym nữ', 'gym', 'female', 'date'], ['yoga nữ', 'yoga', 'female', 'date']]) {
  cases[`tạo lịch ${label}`] = async t => {
    await t.open({ day: '2026-12-31', state: { profile: { gender: 'male' } } });
    await t.tab('today'); const oldRows = await rows(t);
    const bar = async n => {
      t.eq(await t.count('#view .wiz-step'), 5, `bước ${n}: số vạch`);
      t.eq(await t.count('#view .wiz-step.on'), n, `bước ${n}: vạch sáng`);
      t.ok((await t.text()).includes(`Bước ${n}/5`), `bước ${n}: thiếu chữ Bước ${n}/5`);
      await t.fits(`bước ${n}`);
    };
    await t.tab('more'); await t.click('#view [data-action="open-wizard"]:not([data-place])');
    await bar(1);
    await t.click(`#view [data-action="wiz-place"][data-val="${place}"]`);
    await bar(2);
    await t.click(`#view [data-action="wiz-gender"][data-val="${gender}"]`);
    await setInput(t, '#view [data-wiz="weightKg"]', 61);
    await next(t); await bar(3);
    await t.click('#view [data-action="wiz-weeks"][data-val="4"]');
    await t.click(`#view [data-action="wiz-when"][data-val="${when}"]`);
    // Quay lại rồi đi tiếp: lựa chọn còn nguyên
    await t.click('#view .wiz-nav [data-action="wiz-back"]'); await bar(2);
    t.eq(await pressed(t, 'wiz-gender', gender), 'true', 'giữ giới tính khi quay lại');
    t.eq(await t.ev(`document.querySelector('#view [data-wiz="weightKg"]').value`), '61', 'giữ cân nặng khi quay lại');
    await next(t); await bar(3);
    t.eq(await pressed(t, 'wiz-weeks', 4), 'true', 'giữ thời lượng lịch khi quay lại');
    t.eq(await pressed(t, 'wiz-when', when), 'true', 'giữ ngày bắt đầu khi quay lại');
    await next(t); await bar(4);
    await next(t); await bar(5);
    await t.click('#view [data-action="wiz-preview"]');
    t.ok((await t.text()).includes('Xem trước'), 'không tới màn xem trước'); await t.fits('xem trước');
    const first = await t.ev(`document.querySelector('#view .week-preview .wp-cell span')?.textContent.trim()`);
    t.ok(!!first && first !== 'Nghỉ', `ngày đầu của lịch xem trước: ${first}`);
    await commit(t);
    const s = await t.state(), p = s.programs.items[s.programs.activeId], start = p.params.startDate;
    t.eq([p.params.gender, p.params.weightKg, p.params.weeks], [gender, 61, 4], 'giới tính, cân, số tuần đã lưu');
    t.eq(start, when === 'now' ? '2026-12-28' : '2027-02-08', 'ngày bắt đầu đã lưu');
    await t.tab('today');
    if (when === 'date') {
      t.eq(await rows(t), oldRows, 'trước ngày bắt đầu, Hôm nay vẫn là lịch cũ');
      await t.open({ day: '2027-02-08', fresh: false });
      await heroHas(t, first, 'ngày đầu lịch mới');
      t.ok((await rows(t)).length > 0, 'ngày đầu lịch mới không có bài nào');
    } else {
      const now = await rows(t);
      t.ok(now.length > 0 && q(now) !== q(oldRows), `Hôm nay không đổi theo lịch mới: ${q(now)}`);
    }
  };
}

for (const [label, weightKg, heightCm, age] of [['bỏ trống', '', '', ''], ['vô lý', 5000, 10, 500], ['số âm và số không', -5, 0, -1]]) {
  cases[`số đo ${label}`] = async t => {
    await t.open({ day: '2026-12-30' });
    await startWizard(t, 'home');
    await setInput(t, '#view [data-wiz="weightKg"]', weightKg);
    await setInput(t, '#view [data-wiz="heightCm"]', heightCm);
    await setInput(t, '#view [data-wiz="age"]', age);
    const toastBefore = await t.ev(`document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent`);
    await next(t);
    const txt = await t.text(), stayed = txt.includes('Bước 2/5');
    const warned = !!toastBefore || (await t.ev(`!document.querySelector('#toast').hidden||!!document.querySelector('#view .warn-box')`));
    if (!stayed) { await next(t); await next(t); await t.click('#view [data-action="wiz-preview"]'); await commit(t); }
    const s = await t.state(), p = s.programs && s.programs.items[s.programs.activeId];
    if (p) {
      const { weightKg: w, heightCm: h, age: a } = p.params;
      const sane = w >= 30 && w <= 200 && h >= 120 && h <= 230 && (a === '' || a === null || (a >= 12 && a <= 95));
      if (label === 'bỏ trống') {
        t.ok(sane, `lịch lưu số đo lạ: cân ${w}, cao ${h}, tuổi ${a}`);
        t.ok(warned, `bỏ trống cân và cao mà không báo, app tự lấy cân ${w}, cao ${h}`);
      } else t.ok(warned || sane, `không báo gì mà vẫn lưu cân ${w}, cao ${h}, tuổi ${a}`);
      await t.tab('today');
      t.ok(!/undefined|NaN|Infinity|\[object/.test(await t.text()), 'Hôm nay có chữ lạ');
    } else t.ok(warned, 'không đi tiếp được mà cũng không báo rõ lý do');
  };
}

// ---------- 2. Nam và nữ khác nhau ----------
for (const [label, place] of [['nhà', 'home'], ['gym', 'gym'], ['yoga', 'yoga']]) {
  cases[`nam nữ khác nhau: ${label}`] = async t => {
    const plan = async gender => {
      await t.open({ day: '2026-12-30' });
      await t.ev(`{const n=Date.now();Date.now=()=>n-n%1000000+12345}`);      // cùng hạt ngẫu nhiên để chỉ khác giới tính
      await toPreview(t, { place, gender });
      await t.ev(`document.querySelectorAll('#view details').forEach(d=>{d.open=true})`);
      const txt = await t.ev(`(()=>{const v=document.querySelector('#view').cloneNode(true);v.querySelectorAll('input,canvas').forEach(e=>e.remove());return v.textContent})()`);
      return norm(txt);
    };
    const male = await plan('male'), female = await plan('female');
    t.ok(male.length > 100, 'màn xem trước trống');
    t.ok(male !== female, 'lịch nam và nữ giống hệt nhau');
  };
}

// ---------- 3. Trang Lịch ----------
cases['trang Lịch: mở đóng tuần, mở ngày, dời, khôi phục'] = async t => {
  await t.open({ day: '2026-12-30' });
  await t.tab('calendar');
  t.eq(await t.ev(`[...document.querySelectorAll('#view details.week[open]')].map(d=>d.dataset.row)`), ['cw-2026-12-28'], 'chỉ tuần này mở sẵn');
  await t.fits('lịch');
  const other = 'cw-2027-01-04', isOpen = () => t.ev(`document.querySelector('[data-row="${other}"]').open`);
  await t.click(`#view details[data-row="${other}"] > summary`); t.eq(await isOpen(), true, 'mở tuần khác');
  await t.click(`#view details[data-row="${other}"] > summary`); t.eq(await isOpen(), false, 'đóng tuần khác');
  const before = await weekCells(t, '2026-12-28');
  await t.click('#view [data-action="cal-day"][data-date="2027-01-01"]');
  t.ok(await sheetOpen(t), 'chạm ngày không mở bảng');
  t.ok(/Thứ 6 0?1\/0?1/i.test(await t.text('#sheet')), `bảng không ghi Thứ 6 ngày 1/1: ${(await t.text('#sheet')).slice(0, 60)}`);
  await sheetClick(t, '[data-action="shift-sheet"]');
  await sheetClick(t, '[data-action="apply-skip"]');
  const s = await t.state(), after = await weekCells(t, '2026-12-28');
  t.ok(Object.keys(s.moves).length + Object.keys(s.skipped || {}).length > 0, 'dời xong không lưu gì');
  t.eq(after.find(c => c.d === '2027-01-01').s, 'Nghỉ', 'ngày đã dời đi');
  t.eq(training(after), training(before), 'dời buổi không mất, không đổi thứ tự buổi');
  await t.click('#view details[data-row="cw-2026-12-28"] [data-action="reset-week"]');
  const r = await t.state();
  t.eq([r.moves, r.skipped || {}], [{}, {}], 'khôi phục tuần xóa dời và nghỉ');
  t.eq(await weekCells(t, '2026-12-28'), before, 'lịch tuần trở lại như cũ');
};

// ---------- 4. Lỡ buổi ----------
cases['lỡ 1 buổi: Xếp lại như trên, không mất buổi'] = async t => {
  await t.open({ day: '2026-12-29' });
  await t.tab('calendar'); const before = await weekCells(t, '2026-12-28');
  await t.tab('today');
  t.ok((await t.text('#view .missed-banner')).includes('còn 1 buổi chưa tập'), 'banner nhắc 1 buổi');
  await t.click('#view .missed-banner [data-action="apply-recovery"]');
  t.eq(await t.count('#view .missed-banner'), 0, 'banner hết sau khi xếp');
  await t.reload(); await t.tab('calendar');
  const after = await weekCells(t, '2026-12-28');
  t.eq(after[0].s, 'Nghỉ', 'ngày lỡ thành nghỉ');
  t.eq(training(after), training(before), 'đủ buổi, đúng thứ tự');
};

cases['lỡ 3 buổi: chỉ cắt buổi đã báo trước'] = async t => {
  await t.open({ day: '2026-12-31' });
  await t.tab('calendar'); const before = await weekCells(t, '2026-12-28');
  await t.tab('today');
  const banner = await t.text('#view .missed-banner');
  t.ok(banner.includes('còn 3 buổi chưa tập'), `banner: ${banner}`);
  await t.click('#view .missed-banner [data-action="apply-recovery"]');
  const toast = await t.text('#toast');
  await t.tab('calendar');
  const after = await weekCells(t, '2026-12-28'), kept = training(after);
  t.eq(kept.length, 4, 'Thứ 5 đến CN đều có buổi');
  t.eq(new Set(kept).size, kept.length, 'không lặp buổi');
  t.ok(kept.every(x => training(before).includes(x)), `buổi lạ: ${q(kept)}`);
  t.ok(/cắt/.test(toast), `cắt ${training(before).length - kept.length} buổi mà không báo: "${toast}"`);
};

cases['lỡ buổi: Cách khác, bỏ qua và giữ lịch gốc'] = async t => {
  await t.open({ day: '2026-12-29' });
  await t.tab('calendar'); const before = await weekCells(t, '2026-12-28');
  await t.tab('today');
  await t.click('#view .missed-banner [data-action="recovery-sheet"]');
  t.ok(await t.count('#sheet .opt-card') >= 2, 'có ít nhất 2 phương án');
  await sheetClick(t, '[data-action="apply-recovery"][data-mode="ignore"]');
  const s = await t.state();
  t.eq([s.moves, Object.keys(s.skipped)], [{}, ['2026-12-28']], 'chỉ đánh dấu nghỉ ngày lỡ');
  t.eq(await t.count('#view .missed-banner'), 0, 'banner hết');
  await t.tab('calendar'); t.eq(await weekCells(t, '2026-12-28'), before, 'các buổi giữ nguyên chỗ');
};

// ---------- 5. Không tập được, đã tập ----------
cases['mệt: nghỉ chủ động rồi khôi phục'] = async t => {
  await t.open({ day: '2026-12-30' });
  const orig = await rows(t);
  await t.click('#view [data-action="skip-today-sheet"]');
  await sheetClick(t, '[data-action="skip-reason"][data-reason="tired"]');
  await sheetClick(t, '[data-action="apply-skip"][data-mode="ignore"]');
  t.eq((await t.state()).skipped['2026-12-30']?.reason, 'tired', 'lưu lý do mệt');
  await heroHas(t, 'Nghỉ chủ động', 'sau khi nghỉ'); await heroHas(t, 'Mệt', 'lý do');
  await t.click('#view [data-action="unskip"]');
  t.eq((await t.state()).skipped, {}, 'bỏ đánh dấu nghỉ');
  t.eq(await rows(t), orig, 'buổi tập trở lại');
};

cases['bận: dời sang ngày sau rồi khôi phục ở Lịch'] = async t => {
  await t.open({ day: '2026-12-30' });
  const orig = await rows(t);
  await t.tab('calendar'); const before = await weekCells(t, '2026-12-28');
  await t.tab('today');
  await t.click('#view [data-action="skip-today-sheet"]');
  await sheetClick(t, '[data-action="skip-reason"][data-reason="busy"]');
  await sheetClick(t, '[data-action="apply-skip"]:not([data-mode="ignore"])');
  t.ok((await t.text('#toast')).includes('Hôm nay nghỉ'), 'không có câu báo');
  t.eq(await rows(t), [], 'hôm nay không còn buổi');
  await t.tab('calendar');
  t.eq(training(await weekCells(t, '2026-12-28')), training(before), 'không mất buổi');
  await t.click('#view details[data-row="cw-2026-12-28"] [data-action="reset-week"]');
  await t.tab('today'); t.eq(await rows(t), orig, 'buổi hôm nay trở lại');
};

cases['Đã tập xong rồi và bỏ đánh dấu'] = async t => {
  await t.open({ day: '2026-12-30' });
  await t.click('#view [data-action="finish"]');
  t.eq((await t.state()).logs['2026-12-30']?.done, true, 'lưu đã tập');
  t.ok(await sheetOpen(t), 'có bảng tổng kết');
  await t.sleep(400); await t.ev(`document.querySelector('#overlay').click()`); await t.sleep(300);
  if (await sheetOpen(t)) await sheetClick(t, '[data-action="close-sheet"]');
  await t.reload();
  await t.click('#view [data-action="undone"]');
  t.eq((await t.state()).logs['2026-12-31']?.done || false, false, 'bỏ đánh dấu');
  t.eq(await t.count('#view [data-action="finish"]'), 1, 'nút Đã tập xong rồi trở lại');
  // Ngày đã qua, đánh dấu và bỏ từ trang Lịch
  await t.tab('calendar');
  const cls = () => t.ev(`document.querySelector('#view [data-date="2026-12-28"].cell').className`);
  await t.click('#view [data-action="cal-day"][data-date="2026-12-28"]');
  await sheetClick(t, '[data-action="finish"]');
  t.ok((await cls()).includes('done'), 'ô lịch hiện đã tập');
  await t.click('#view [data-action="cal-day"][data-date="2026-12-28"]');
  await sheetClick(t, '[data-action="undone"]');
  t.ok((await cls()).includes('missed'), 'ô lịch trở lại chưa tập');
};

// ---------- 6. Đổi bài ----------
// Mở bài tạ đầu tiên của ngày đang xem
async function openExercise(t) {
  const n = await t.count('#view .session-list .xrow');
  for (let i = 0; i < n; i++) {
    await t.click('#view .session-list .xrow', i);
    if (await t.count('#trn-scroll .sets')) return;
    await t.click('#train [data-action="train-close"]');
  }
  throw new Error('không tìm thấy bài tạ nào');
}
const trnName = t => t.ev(`document.querySelector('#train .trn-name')?.textContent.trim()`);
async function customOnWeek2(t) {
  await t.open({ day: '2027-02-08' });
  await createProg(t, { place: 'home' });
  await t.tab('today'); const week1 = await rows(t);
  await t.open({ day: '2027-02-15', fresh: false });
  return week1;
}
async function checkPast(t, week1) {
  await t.open({ day: '2027-02-15', fresh: false });
  await t.ev(`document.querySelector('#view [data-action="day-prev"]').click()`);
  for (let i = 0; i < 6; i++) { await t.sleep(80); await t.ev(`document.querySelector('#view [data-action="day-prev"]').click()`); }
  await t.sleep(400);
  t.eq(await rows(t), week1, 'ngày đã qua (08/02) không đổi');
  await openExercise(t);
  t.eq(await t.count('#train [data-action="swap-ex-sheet"], #train [data-action="exclude-ex"]'), 0, 'ngày đã qua không có nút đổi bài');
}

cases['đổi bài khác, ngày đã qua giữ nguyên'] = async t => {
  const week1 = await customOnWeek2(t);
  await openExercise(t);
  const old = await trnName(t);
  await t.click('#train [data-action="swap-ex-sheet"]');
  const picked = await t.ev(`document.querySelector('#sheet [data-action="apply-swap"]')?.dataset.name`);
  t.ok(!!picked, 'không có bài thay thế');
  await sheetClick(t, '[data-action="apply-swap"]');
  t.ok((await t.text('#toast')).includes(picked), 'không báo đã đổi');
  t.eq(await trnName(t), picked, 'màn tập hiện bài mới');
  await t.reload(); const now = await rows(t);
  t.ok(now.includes(picked) && !now.includes(old), `sau khi mở lại: ${q(now)}`);
  await checkPast(t, week1);
};

cases['không tập bài này nữa'] = async t => {
  const week1 = await customOnWeek2(t);
  await openExercise(t);
  const old = await trnName(t);
  await t.click('#train [data-action="exclude-ex"]');
  await t.sleep(400);
  t.ok((await t.state()).profile.excluded.includes(old), 'lưu bài bị loại');
  t.ok(await trnName(t) !== old, 'màn tập vẫn hiện bài đã loại');
  for (const day of ['2027-02-15', '2027-02-16', '2027-02-18', '2027-02-19', '2027-02-22', '2027-03-01']) {
    await t.open({ day, fresh: false });
    t.ok(!(await rows(t)).includes(old), `ngày ${day} vẫn còn "${old}"`);
  }
  await checkPast(t, week1);
};

// ---------- 7. Lịch dài ----------
for (const [weeks, w] of [[13, 390], [52, 320]]) {
  cases[`lịch ${weeks} tuần: chuyển tháng, màn ${w}`] = async t => {
    await t.open({ day: '2026-12-30', w, h: w === 320 ? 640 : 844 });
    const p = await createProg(t, { place: 'home', weeks });
    await t.tab('calendar');
    const title = () => t.text('#view .mtitle'), off = a => t.ev(`document.querySelector('#view [data-action="${a}"]').disabled`);
    t.eq(await title(), 'Tháng 12/2026', 'mở đúng tháng hiện tại');
    t.eq(await off('cal-month-prev'), true, 'tháng đầu khóa nút lùi');
    const seen = [await title()]; let cells = await t.count('#view button.cell');
    for (let i = 0; i < 14 && !await off('cal-month-next'); i++) {
      await t.click('#view [data-action="cal-month-next"]'); await t.fits(await title()); seen.push(await title()); cells += await t.count('#view button.cell');
    }
    const end = p.endDate.split('-');
    t.eq(seen.at(-1), `Tháng ${+end[1]}/${end[0]}`, 'tháng cuối');
    t.eq(new Set(seen).size, seen.length, 'không lặp tháng');
    const days = Math.round((new Date(p.endDate) - new Date('2026-12-30')) / 864e5) + 1;
    t.ok(cells >= days && cells <= days + 2, `số ô ngày ${cells}, từ hôm nay tới hết lịch ${days}`);
    for (let i = 0; i < 14 && !await off('cal-month-prev'); i++) await t.click('#view [data-action="cal-month-prev"]');
    t.eq(await title(), 'Tháng 12/2026', 'lùi về tháng đầu');
  };
}

// ---------- 8. Qua Tết ----------
cases['qua Tết: lời mời, tổng kết, gợi ý điền sẵn'] = async t => {
  const logs = {};
  for (let d = 14; d <= 26; d++) if (d !== 20) logs[`2026-12-${d}`] = doneLog(`2026-12-${d}`);
  await t.open({ day: '2027-02-08', state: { profile: { gender: 'female' }, logs } });
  const txt = await t.text();
  t.ok(txt.includes('Đã hết giáo án') && txt.includes('Tạo lịch tiếp theo'), `lời mời: ${txt.slice(0, 150)}`);
  await t.tab('calendar'); await t.fits('lịch sau Tết'); await t.tab('today');
  await t.click('#view [data-action="chapter-open"]');
  const sum = await t.text('#sheet');
  t.ok(sum.includes('Tổng kết chặng vừa qua'), 'tiêu đề tổng kết');
  t.ok(sum.includes('12/'), `số buổi đã tập: ${sum.slice(0, 200)}`);
  const m = /(\d) buổi một tuần, (\d+) phút, mức (.+)/.exec(sum);
  t.ok(!!m, 'không có gợi ý lịch kế tiếp');
  await sheetClick(t, '[data-action="chapter-next"]');
  t.ok((await t.text()).includes('Bước 2/5'), 'mở trình tạo lịch ở bước 2');
  t.eq(await pressed(t, 'wiz-gender', 'female'), 'true', 'điền sẵn giới tính');
  const levels = { 'mới tập': 'beginner', 'đã tập vài tháng': 'novice', 'tập trên 1 năm': 'intermediate' };
  if (m) t.eq(await pressed(t, 'wiz-level', levels[m[3].trim().toLowerCase()]), 'true', 'điền sẵn trình độ');
  await next(t); await next(t);
  if (m) { t.eq(await pressed(t, 'wiz-dpw', m[1]), 'true', 'điền sẵn số buổi'); t.eq(await pressed(t, 'wiz-min', m[2]), 'true', 'điền sẵn số phút'); }
  await next(t); await t.click('#view [data-action="wiz-preview"]'); await commit(t);
  await t.tab('today');
  t.ok((await rows(t)).length > 0, 'tạo xong (thứ Hai) Hôm nay chưa có buổi tập');
};

// ---------- 9. Đổi qua lại và xóa ----------
cases['đổi qua lại Lịch Tết và lịch tự tạo, xóa lịch'] = async t => {
  await t.open({ day: '2026-12-31' });
  const tet = await rows(t);
  const p = await createProg(t, { place: 'gym' });
  await t.tab('today'); const own = await rows(t);
  t.ok(q(own) !== q(tet), 'đổi sang lịch mới');
  await t.click('#view [data-action="finish"]'); await t.reload();
  await t.tab('calendar');
  await t.until(`document.querySelector('#toast').hidden`, 'câu báo đầu trang tự ẩn');      // câu báo che hàng nút chọn lịch vài giây
  await t.click('#view [data-action="cal-prog"][data-prog="tet-2027"]');
  t.eq(await t.text('#view h1'), 'Lịch 8 tuần', 'xem Lịch Tết');
  await t.click('#view [data-action="cal-other"][data-date="2027-01-01"]');
  t.ok((await t.text('#toast')).includes('lịch khác'), 'chạm ngày của lịch không dùng thì nhắc');
  await t.until(`document.querySelector('#toast').hidden`, 'câu báo tự ẩn');
  await t.click(`#view [data-action="cal-prog"][data-prog="${p.id}"]`);
  t.eq(await t.text('#view h1'), p.name, 'xem lại lịch tự tạo');
  await t.tab('more');
  await t.click('#view [data-action="prog-activate"][data-prog="tet-2027"]');
  t.eq((await t.state()).programs.activeId, 'tet-2027', 'dùng lại Lịch Tết');
  await t.tab('today');
  t.eq((await t.state()).logs['2026-12-31']?.done, true, 'nhật ký hôm nay còn');
  await t.tab('calendar'); await t.click('#view [data-action="cal-day"][data-date="2027-01-01"]'); await sheetClick(t, '[data-action="goto-date"]');
  t.ok((await rows(t)).length > 0, 'ngày mai theo Lịch Tết có buổi');
  await t.tab('more');
  await t.click(`#view [data-action="prog-activate"][data-prog="${p.id}"]`);
  t.eq((await t.state()).programs.activeId, p.id, 'dùng lại lịch tự tạo');
  await t.click(`#view [data-action="prog-delete"][data-prog="${p.id}"]`);
  await t.sleep(300);
  const s = await t.state();
  t.eq([s.programs.activeId, Object.keys(s.programs.items)], ['tet-2027', []], 'xóa xong về Lịch Tết');
  t.eq(s.logs['2026-12-31']?.done, true, 'xóa lịch vẫn giữ nhật ký');
  await t.tab('calendar'); t.eq(await t.count('#view [data-action="cal-prog"]'), 0, 'hết nút chọn lịch');
  t.eq(await t.text('#view h1'), 'Lịch 8 tuần', 'trang Lịch về Lịch Tết');
};

module.exports = cases;
