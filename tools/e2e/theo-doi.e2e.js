// Ghi chép, tiến độ, cài đặt: đạm nước, thói quen, ghi chú, số đo, ảnh, huy hiệu, sao lưu, dữ liệu cũ, thư viện, Tin.
// Mọi số đo trong tệp là số bịa.
const cases = {};
const DAY = '2027-01-04';        // thứ 2, ngày đo và chụp ảnh của lịch Tết
const row = id => `[data-row="${id}"]`;

// ---------- Hàm phụ (run.js chưa có) ----------
const openRow = async (t, id) => { if (!await t.ev(`!!document.querySelector('${row(id)}')?.open`)) await t.click(`${row(id)} > summary`); };
const isOpen = (t, id) => t.ev(`!!document.querySelector('${row(id)}')?.open`);
const rowVal = (t, id) => t.ev(`document.querySelector('${row(id)} .opt-v')?.textContent.trim()`);
const val = (t, sel) => t.ev(`document.querySelector(${JSON.stringify(sel)})?.value`);
const pressed = (t, sel) => t.ev(`document.querySelector(${JSON.stringify(sel)})?.getAttribute('aria-pressed')`);
// Xóa ô bằng phím Backspace như người dùng (t.type với chuỗi rỗng không xóa được)
const clear = async (t, sel) => {
  await t.click(sel); await t.ev('document.activeElement.select()');
  for (const type of ['keyDown', 'keyUp']) await t.cmd('Input.dispatchKeyEvent', { type, key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 });
  await t.ev('document.activeElement.blur()'); await t.sleep(200);
};
// Đưa tệp vào ô chọn tệp: tạo File ngay trong trang rồi bắn sự kiện change
const putFile = (t, sel, makeBlob, name, mime) => t.ev(`(async()=>{const inp=document.querySelector(${JSON.stringify(sel)});if(!inp)throw new Error('không có ô chọn tệp ${name}');const blob=await (${makeBlob});const dt=new DataTransfer();dt.items.add(new File([blob],${JSON.stringify(name)},{type:${JSON.stringify(mime)}}));inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));})()`);
const canvasPhoto = color => `new Promise(r=>{const c=document.createElement('canvas');c.width=300;c.height=400;const g=c.getContext('2d');g.fillStyle='${color}';g.fillRect(0,0,300,400);g.fillStyle='#fff';g.font='60px sans-serif';g.fillText('thử',90,200);c.toBlob(r,'image/png')})`;
const addPhoto = async (t, date, angle, color) => {
  await putFile(t, `input[data-photo-date="${date}"][data-photo-angle="${angle}"]`, canvasPhoto(color), 'anh.png', 'image/png');
  await t.until(`document.querySelector('[data-slot="${date}_${angle}"] img')?.naturalWidth>0`, `ảnh ${date} ${angle} hiện ra`);
};
const photoKeys = t => t.ev(`new Promise((res,rej)=>{const q=indexedDB.open('tlt_photos_v1',1);q.onupgradeneeded=()=>q.result.createObjectStore('photos');q.onsuccess=()=>{const r=q.result.transaction('photos').objectStore('photos').getAllKeys();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}})`);
const importText = (t, text) => putFile(t, 'input[data-action="import"]', `Promise.resolve(new Blob([${JSON.stringify(text)}]))`, 'saoluu.json', 'application/json');
// Bắt tệp xuất qua hộp Chia sẻ để khỏi tải thật vào thư mục Downloads
const catchShare = t => t.ev(`window.__shared=null;Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async d=>{window.__shared=await d.files[0].text()}});1`);

const set = (w, r) => ({ w: String(w), r: String(r), ok: true, m: 'one_dumbbell' });
const floor = (date, w) => ({ src: date, done: true, rounds: {}, chk: {}, warmup: [false, false], ex: { 2: { name: 'Floor press 1 tay', reps_mode: 'reps', sets: [set(w, 8), set(w, 8)] } } });
const LOGS = { '2026-12-14': floor('2026-12-14', 10), '2026-12-21': floor('2026-12-21', 12), '2026-12-28': floor('2026-12-28', 12) };

// ---------- 1. Đạm và nước ----------
cases['đạm nước: cộng, hoàn tác, đặt lại, số trên hàng đổi ngay'] = async t => {
  await t.open({ day: DAY });
  await openRow(t, 'd-nutri');
  await t.click('.qa-btn[data-p="28"]');
  t.ok((await rowVal(t, 'd-nutri')).startsWith('28/100 g, 0/2'), 'hàng hiện 28/100 g: ' + await rowVal(t, 'd-nutri'));
  t.ok(await isOpen(t, 'd-nutri'), 'hàng vẫn mở sau khi cộng');
  await t.click('.qa-btn[data-w="500"]'); await t.click('.qa-btn[data-w="250"]');
  t.eq((await t.state()).nutrition[DAY].water, 750, 'nước đã lưu');
  await t.click('[data-action="nutri-undo"]');
  t.eq((await t.state()).nutrition[DAY].water, 500, 'hoàn tác bỏ 250 ml');
  t.ok(await isOpen(t, 'd-nutri'), 'hàng vẫn mở sau hoàn tác');
  await t.click('[data-action="nutri-reset"]');
  t.eq((await t.state()).nutrition[DAY], undefined, 'đặt lại xóa số của ngày');
  t.ok((await rowVal(t, 'd-nutri')).startsWith('0/100 g, 0/2'), 'hàng về 0');
  t.ok(await isOpen(t, 'd-nutri'), 'hàng vẫn mở sau đặt lại');
};
cases['đạm nước: đủ đạm thì tự tick thói quen, hoàn tác thì bỏ tick'] = async t => {
  await t.open({ day: DAY });
  await openRow(t, 'd-nutri');
  for (let i = 0; i < 4; i++) await t.click('.qa-btn[data-p="28"]');
  t.eq((await t.state()).habits[DAY]?.[0], true, 'Đủ đạm được tick');
  t.eq(await rowVal(t, 'd-habit'), '1/4', 'điểm ngày trên hàng thói quen');
  t.ok((await t.text('#toast')).includes('Đủ đạm'), 'có thông báo tự tick');
  await openRow(t, 'd-habit');
  t.ok(await t.ev(`document.querySelector('[data-action="habit"][data-k="0"]').checked`), 'ô Đủ đạm sáng');
  await t.click('[data-action="nutri-undo"]');
  t.eq((await t.state()).habits[DAY][0], false, 'dưới mục tiêu thì bỏ tick');
  t.eq(await rowVal(t, 'd-habit'), '0/4', 'điểm ngày trở lại');
};
cases['đạm nước: Đặt lại không xóa tick Đủ đạm người dùng tự bấm'] = async t => {
  await t.open({ day: DAY });
  await openRow(t, 'd-habit'); await t.click('[data-action="habit"][data-k="0"]');
  await openRow(t, 'd-nutri'); await t.click('.qa-btn[data-w="250"]'); await t.click('[data-action="nutri-reset"]');
  t.eq((await t.state()).habits[DAY][0], true, 'tick tay vẫn còn (chỉ đặt lại một ly nước)');
};
cases['món ăn: gợi ý, lọc chay và dị ứng, Đã ăn cộng đúng'] = async t => {
  await t.open({ day: DAY, time: '12:00' });
  await openRow(t, 'd-nutri'); await t.click('[data-action="food-open"]');
  t.ok((await t.text('#sheet')).includes('Còn thiếu 100 g đạm'), 'tiêu đề thiếu 100 g');
  t.eq(await t.count('#sheet .food-set'), 3, 'ba gợi ý');
  const names = () => t.ev(`[...document.querySelectorAll('#sheet .food-set b,#sheet .food-list b')].map(b=>b.textContent)`);
  const banned = async ids => { const bad = await t.ev(`FOOD.FOODS.filter(f=>f.tags.some(x=>${JSON.stringify(ids)}.includes(x))).map(f=>f.name)`); return (await names()).filter(n => bad.includes(n)); };
  await t.click('[data-action="food-avoid"][data-val="veg"]');
  t.eq(await banned(['meat', 'sea', 'egg', 'milk']), [], 'ăn chay không còn món động vật');
  await t.click('[data-action="food-avoid"][data-val="veg"]');
  await t.click('[data-action="food-avoid"][data-val="sea"]'); await t.click('[data-action="food-avoid"][data-val="milk"]');
  t.eq(await banned(['sea', 'milk']), [], 'không hải sản, không sữa');
  await t.click('[data-action="food-more"]');
  t.eq(await banned(['sea', 'milk']), [], 'gợi ý khác vẫn lọc');
  const p = await t.ev(`+document.querySelector('#sheet .food-set button').dataset.p`);
  await t.click('#sheet .food-set button');
  t.eq((await t.state()).nutrition[DAY].protein, p, 'cộng đúng số gam của bữa');
  t.ok((await t.text('#sheet')).includes(`Còn thiếu ${100 - p} g`), 'bảng cập nhật số còn thiếu');
  t.ok((await rowVal(t, 'd-nutri')).startsWith(`${p}/100 g`), 'hàng dưới bảng đổi ngay');
  const q = await t.ev(`+document.querySelector('#sheet .food-list button').dataset.p`);
  await t.click('#sheet .food-list button');
  t.eq((await t.state()).nutrition[DAY].protein, p + q, 'ghi nhanh một món cộng đúng');
  await t.click('#sheet [data-action="close-sheet"]');
  t.ok(await isOpen(t, 'd-nutri'), 'đóng bảng, hàng vẫn mở');
  await t.reload();
  t.eq((await t.state()).food, { veg: false, sea: true, milk: true }, 'lựa chọn cần tránh còn sau tải lại');
};

// ---------- 2. Thói quen, điểm ngày, cảm giác, ghi chú ----------
cases['thói quen, cảm giác, ghi chú: hôm nay và hôm trước, tải lại còn'] = async t => {
  await t.open({ day: DAY });
  const note = async (date, text, feel) => {
    await openRow(t, 'd-habit'); await t.click(`[data-action="habit"][data-date="${date}"][data-k="1"]`); await t.click(`[data-action="habit"][data-date="${date}"][data-k="2"]`);
    t.eq(await rowVal(t, 'd-habit'), date === DAY ? '2/4' : '3/4', `điểm ngày ${date}`);       // 03/01 là ngày nghỉ, được cộng 1
    await openRow(t, 'd-note'); await t.click(`[data-action="rpe"][data-feel="${feel}"]`);
    t.eq(await pressed(t, `[data-action="rpe"][data-feel="${feel}"]`), 'true', 'nút cảm giác sáng');
    await t.type(`textarea[data-note-date="${date}"]`, text);
  };
  await note(DAY, 'Vai hơi mỏi, thử "ngoặc" <b>', 'ok');
  await t.reload();
  await openRow(t, 'd-note');
  t.eq(await val(t, `textarea[data-note-date="${DAY}"]`), 'Vai hơi mỏi, thử "ngoặc" <b>', 'ghi chú còn nguyên');
  t.eq(await rowVal(t, 'd-habit'), '2/4', 'thói quen còn');
  t.ok((await rowVal(t, 'd-note')).includes('Vừa sức'), 'hàng ghi chú hiện cảm giác');
  await t.click('[data-action="day-prev"]'); await t.sleep(500);       // Chủ nhật, ngày nghỉ
  await openRow(t, 'd-habit'); await t.click('[data-action="habit"][data-date="2027-01-03"][data-k="1"]');
  t.eq(await rowVal(t, 'd-habit'), '2/4', 'ngày nghỉ: 1 thói quen + 1 điểm nghỉ');
  await t.click('[data-action="day-prev"]'); await t.sleep(500);
  await openRow(t, 'd-habit'); await t.click('[data-action="habit"][data-date="2027-01-02"][data-k="1"]');
  await openRow(t, 'd-note'); await t.type('textarea[data-note-date="2027-01-02"]', 'ghi bù hôm trước');
  await t.reload();
  const s = await t.state();
  t.eq(s.notes['2027-01-02']?.text, 'ghi bù hôm trước', 'ghi chú ngày trước lưu đúng ngày');
  t.eq(s.notes[DAY].feel, 'ok', 'cảm giác hôm nay không bị đè');
  t.eq([s.habits['2027-01-02'][1], s.habits['2027-01-03'][1]], [true, true], 'thói quen các ngày trước');
};

// ---------- 3. Số đo ----------
cases['số đo: chưa có thì mời, nhập dấu phẩy ra biểu đồ, đặt mục tiêu, xóa số'] = async t => {
  await t.open({ day: DAY });
  await t.tab('progress');
  t.eq(await t.count('#view .invite'), 1, 'có lời mời khi chưa có số');
  t.eq(await t.count('#view .goal-ln'), 0, 'chưa có đường mục tiêu');
  await t.tab('today');
  await t.type(`input[data-measure="weight"][data-date="${DAY}"]`, '61,4');
  await t.type(`input[data-measure="waist"][data-date="${DAY}"]`, '77,5');
  await t.reload();
  t.eq(await val(t, `input[data-measure="weight"][data-date="${DAY}"]`), '61,4', 'cân còn sau tải lại');
  await t.tab('progress');
  t.eq(await t.count('#view .invite'), 0, 'hết lời mời');
  let txt = await t.text();
  t.ok(txt.includes('Cân nặng') && txt.includes('Vòng bụng'), 'có hai biểu đồ');
  t.ok(!/NaN|undefined/.test(await t.ev(`document.querySelector('#view').innerHTML`)), 'biểu đồ không có NaN');
  await openRow(t, 'p-goal');
  await t.type('input[data-goal="weight"]', '59,5');
  t.eq((await t.state()).goals.weight, 59.5, 'mục tiêu cân');
  await openRow(t, 'p-goal'); await t.type('input[data-goal="waist"]', '74');
  t.eq((await t.state()).goals.waist, 74, 'mục tiêu bụng');
  t.eq(await t.count('#view .goal-ln'), 2, 'hai đường mục tiêu');
  await openRow(t, 'p-list');
  await clear(t, `${row('p-list')} input[data-measure="weight"][data-date="${DAY}"]`);
  await openRow(t, 'p-list');
  await clear(t, `${row('p-list')} input[data-measure="waist"][data-date="${DAY}"]`);
  t.eq((await t.state()).measures[DAY], undefined, 'xóa cả hai số thì bỏ bản ghi');
  t.eq(await t.count('#view .invite'), 1, 'lời mời quay lại');
};
cases['số đo: nút Ghi số đo và thêm ngày đo khác'] = async t => {
  await t.open({ day: DAY });
  await t.tab('progress');
  await t.click('[data-action="measure-today"]'); await t.sleep(600);
  t.ok(await isOpen(t, 'p-list'), 'bấm Ghi số đo thì hàng Số đo từng ngày phải mở ra');
  t.eq(await t.ev(`document.activeElement?.dataset?.measure||''`), 'weight', 'con trỏ nằm ở ô cân');
  await openRow(t, 'p-list');
  await t.ev(`document.querySelector('#adhoc-measure-date').value='2027-01-02'`);
  await t.click('[data-action="add-measure-date"]');
  await openRow(t, 'p-list');
  await t.type(`${row('p-list')} input[data-measure="weight"][data-date="2027-01-02"]`, '62');
  t.eq((await t.state()).measures['2027-01-02']?.weight, '62', 'ghi được ngày khác');
};
cases['số đo: chữ không phải số không làm hỏng biểu đồ'] = async t => {
  await t.open({ day: DAY, state: { measures: { '2026-12-21': { weight: '62', waist: '' } } } });
  await t.type(`input[data-measure="weight"][data-date="${DAY}"]`, 'abc');
  await t.tab('progress');
  t.ok(!/NaN|undefined/.test(await t.ev(`document.querySelector('#view').innerHTML`)), 'không có NaN');
};
cases['số đo: số vô lý (âm, 9999) không được đưa lên biểu đồ'] = async t => {
  await t.open({ day: DAY, state: { measures: { '2026-12-21': { weight: '62', waist: '78' } } } });
  await t.type(`input[data-measure="weight"][data-date="${DAY}"]`, '9999');
  await t.type(`input[data-measure="waist"][data-date="${DAY}"]`, '-5');
  await t.tab('progress');
  const ax = await t.ev(`[...document.querySelectorAll('#view svg text.axis')].map(x=>x.textContent)`);
  const nums = ax.filter(x => !x.includes('/')).map(x => parseFloat(x.replace(',', '.'))).filter(Number.isFinite);
  t.ok(!nums.some(n => n > 500), 'trục cân không lên tới 9999: ' + nums.join(' '));
  t.ok(!nums.some(n => n < 0), 'trục bụng không âm: ' + nums.join(' '));
};

// ---------- 4. Ảnh tiến độ ----------
cases['ảnh: thêm, so trước sau, tải lại còn, xóa'] = async t => {
  await t.open({ day: DAY });
  await addPhoto(t, DAY, 'front', '#c33');
  t.eq((await t.state()).photos[DAY], true, 'đánh dấu đã chụp');
  await t.open({ day: '2027-01-18', fresh: false });
  await addPhoto(t, '2027-01-18', 'front', '#36c');
  await t.reload();
  await t.until(`document.querySelector('[data-slot="2027-01-18_front"] img')?.naturalWidth>0`, 'ảnh còn sau tải lại');
  t.eq((await photoKeys(t)).sort(), [`${DAY}_front`, '2027-01-18_front'], 'hai ảnh trong máy');
  await t.tab('progress');
  t.eq(await rowVal(t, 'p-photo'), '2/5 lần', 'số lần chụp trên hàng');
  await openRow(t, 'p-photo');
  await t.until(`document.querySelectorAll('#ba-stage img').length===2`, 'khung so sánh');
  t.eq(await t.ev(`[...document.querySelectorAll('#ba-container select')].map(s=>s.value)`), [DAY, '2027-01-18'], 'trước và sau đúng ngày');
  await t.click('#ba-container .ba-range');
  t.ok((await t.ev(`document.querySelector('#ba-stage').style.getPropertyValue('--pos')`)).endsWith('%'), 'thanh trượt chạy');
  await t.click('[data-action="ba-angle"][data-angle="side"]');
  await t.until(`document.querySelector('#ba-container').innerText.includes('Cần ít nhất 2 ngày')`, 'góc chưa đủ ảnh thì giải thích');
  await t.tab('today');
  await t.click(`[data-action="photo-del"][data-date="2027-01-18"]`); await t.sleep(500);
  t.eq(await photoKeys(t), [`${DAY}_front`], 'đã xóa một ảnh');
  t.eq((await t.state()).photos['2027-01-18'], undefined, 'bỏ dấu đã chụp');
};
cases['ảnh: tệp không phải ảnh thì báo, không ghi'] = async t => {
  await t.open({ day: DAY });
  await putFile(t, `input[data-photo-date="${DAY}"][data-photo-angle="front"]`, `Promise.resolve(new Blob(['không phải ảnh']))`, 'x.png', 'image/png');
  await t.until(`document.querySelector('#toast').innerText.includes('Không đọc được ảnh')`, 'thông báo lỗi');
  t.eq(await photoKeys(t), [], 'không lưu gì');
};

// ---------- 5. Kỷ lục, huy hiệu, thử thách, tổng kết ----------
cases['huy hiệu và kỷ lục khớp nhật ký, xem đủ 12'] = async t => {
  await t.open({ day: '2026-12-28', state: { logs: LOGS } });
  await t.tab('progress');
  const txt = await t.text();
  t.ok(txt.includes('Floor press 1 tay') && txt.includes('12 kg, hơn 2 kg so với trước, ngày 21/12'), 'kỷ lục đúng');
  t.eq(await t.count('#view .badge-cell'), 6, 'mặc định 6 ô');
  await t.click('[data-action="badges-all"]');
  t.eq(await t.count('#view .badge-cell'), 12, 'xem đủ 12');
  t.eq(await t.ev(`[...document.querySelectorAll('#view .badge-cell.on b')].map(b=>b.textContent).sort()`), ['Buổi đầu tiên', 'Kỷ lục đầu tiên'], 'huy hiệu sáng');
  t.ok((await t.text('#view .badge-grid')).includes('3/10'), 'tiến độ 10 buổi là 3/10');
  await t.click('[data-action="badges-all"]');
  t.eq(await t.count('#view .badge-cell'), 6, 'thu gọn');
};
cases['thử thách tuần: đổi được, đủ thì hoàn thành và cộng buổi'] = async t => {
  await t.open({ day: '2027-01-02' });
  await openRow(t, 'd-chal');
  const a = (await t.state()).challenge['2026-12-28'].id;
  await t.click('#challenge-box [data-action="chal-swap"]');
  t.ok((await t.state()).challenge['2026-12-28'].id !== a, 'đổi sang thử thách khác');
  const w = { protein: 0, water: 2000, log: [] }, nutrition = {};
  ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31'].forEach(d => { nutrition[d] = w; });
  await t.open({ day: '2027-01-02', state: { nutrition, challenge: { '2026-12-28': { id: 'water' } } } });
  await openRow(t, 'd-chal');
  t.eq(await rowVal(t, 'd-chal'), '4/5', 'đã được 4 ngày');
  await openRow(t, 'd-nutri');
  for (let i = 0; i < 4; i++) await t.click('.qa-btn[data-w="500"]');
  await t.until(`JSON.parse(localStorage.getItem('tlt_state_v1')).challenge['2026-12-28'].done>0`, 'ghi nhận hoàn thành');
  t.ok((await t.text('#toast')).includes('Xong thử thách tuần'), 'có thông báo');
  await openRow(t, 'd-chal');
  t.ok((await t.text('#challenge-box')).includes('Xong rồi'), 'ô thử thách báo xong');
  await t.reload();
  t.eq(await rowVal(t, 'd-chal'), 'Xong', 'hàng ghi Xong sau tải lại');
};
cases['tổng kết chặng: số liệu khớp nhật ký'] = async t => {
  await t.open({ day: '2026-12-28', state: { logs: LOGS, measures: { '2026-12-14': { weight: '62', waist: '80' }, '2026-12-28': { weight: '61', waist: '78,5' } } } });
  await t.tab('progress');
  const kg = await t.ev(`(()=>{const b=APP_DATA.plan.days.find?APP_DATA.plan.days.find(d=>d.date==='2026-12-14').blocks[2].one_dumbbell:APP_DATA.plan.days['2026-12-14'].blocks[2].one_dumbbell;return (10+12+12)*8*2*(b.per_side?2:1)})()`);
  await t.click('[data-action="chapter-open"]');
  const txt = (await t.text('#sheet')).replace(/\n+/g, ' ');
  t.ok(txt.includes('3/13 Buổi đã tập'), 'số buổi 3/13: ' + txt.slice(0, 200));
  t.ok(txt.includes('6 Hiệp đã xong'), '6 hiệp');
  t.ok(txt.includes(`${String(kg >= 1000 ? Math.round(kg / 100) / 10 : kg).replace('.', ',')} ${kg >= 1000 ? 'tấn' : 'kg'} Tổng tạ đã nâng`), `tổng tạ ${kg} kg`);
  t.ok(txt.includes('Cân nặng giảm 1 kg'), 'cân giảm 1');
  t.ok(txt.includes('Vòng bụng giảm 1,5 cm'), 'bụng giảm 1,5');
  t.ok(txt.includes('10 kg, nay 12 kg'), 'bài tăng tạ');
  await t.click('#sheet .actions [data-action="close-sheet"]');
};

// ---------- 6. Cài đặt ----------
cases['cài đặt: giao diện sáng tối lưu lại'] = async t => {
  await t.open({ day: DAY });
  await t.tab('more'); await openRow(t, 'theme');
  for (const v of ['dark', 'light']) {
    await t.click(`[data-action="theme"][data-theme="${v}"]`);
    t.eq(await t.ev('document.documentElement.dataset.theme'), v, 'giao diện đổi ngay');
    await t.reload();
    t.eq([(await t.state()).theme, await t.ev('document.documentElement.dataset.theme')], [v, v], 'còn sau tải lại');
    await t.tab('more'); await openRow(t, 'theme');
  }
  await t.click('[data-action="theme"][data-theme="auto"]');
  t.eq(await t.ev(`document.documentElement.dataset.theme||null`), null, 'theo máy');
};
cases['cài đặt: giọng, nhạc, mục tiêu đạm nước, dụng cụ, tên Tin'] = async t => {
  await t.open({ day: DAY });
  await t.tab('more');
  await openRow(t, 'coach'); await t.click('[data-action="coach-set"][data-key="on"][data-val="false"]');
  await openRow(t, 'music');
  await t.click('#music-card [data-key="calm"][data-val="false"]'); await t.click('#music-card [data-key="train"][data-val="soft"]'); await t.click('#music-card [data-key="vol"][data-val="low"]');
  await openRow(t, 'food'); await t.type('input[data-goal="protein"]', '123'); await openRow(t, 'food'); await t.type('input[data-goal="water"]', '2500');
  await openRow(t, 'gear'); await t.click('[data-action="default-mode"][data-mode="full_kit"]');
  await openRow(t, 'buddy'); await t.type('input[data-buddy-name]', 'Mít');
  await t.reload();
  const s = await t.state();
  t.eq(s.coach.on, false, 'giọng tắt');
  t.eq([s.music.calm, s.music.train, s.music.style, s.music.vol], [false, true, 'soft', 'low'], 'nhạc');
  t.eq([s.goals.protein, s.goals.water], [123, 2500], 'mục tiêu');
  t.eq(s.defaultMode, 'full_kit', 'dụng cụ');
  t.eq(s.buddy.name, 'Mít', 'tên');
  t.ok((await rowVal(t, 'd-nutri')).startsWith('0/123 g, 0/2,5'), 'trang Hôm nay dùng mục tiêu mới: ' + await rowVal(t, 'd-nutri'));
  t.eq(await pressed(t, '[data-action="mode"][data-mode="full_kit"]'), 'true', 'Hôm nay theo dụng cụ mới');
  await t.tab('progress');
  t.ok((await t.text()).includes('Mít đang ở'), 'tên mới ở Tiến độ');
  await t.tab('more'); await openRow(t, 'coach');
  t.eq(await pressed(t, '[data-action="coach-set"][data-val="false"]'), 'true', 'nút giọng hiện đúng');
  await t.click('[data-action="coach-set"][data-key="on"][data-val="true"]');
  if (await t.count('#coach-card [data-key="lang"]')) { await t.click('[data-action="coach-set"][data-key="lang"][data-val="en"]'); await t.reload(); t.eq((await t.state()).coach.lang, 'en', 'tiếng Anh còn'); }
};
cases['cài đặt: hồ sơ nữ chọn khi tạo lịch, tải lại còn, video bản nữ'] = async t => {
  await t.open({ day: DAY });
  await t.tab('more'); await t.click('[data-action="open-wizard"]');
  if (await t.count('[data-action="wiz-place"][data-val="home"]')) await t.click('[data-action="wiz-place"][data-val="home"]');
  for (let i = 0; i < 10 && !await t.count('[data-action="wiz-commit"]'); i++) {
    if (await t.count('[data-action="wiz-gender"]')) await t.click('[data-action="wiz-gender"][data-val="female"]');
    await t.click('[data-action="wiz-next"],[data-action="wiz-preview"]');
  }
  await t.click('[data-action="wiz-commit"]'); await t.sleep(500);
  await t.reload();
  t.eq((await t.state()).profile.gender, 'female', 'hồ sơ nữ còn');
  await t.tab('library');
  await t.click('.lib-card[data-action="open-ex"]');
  await t.until(`document.querySelector('#lightbox video')`, 'thẻ có video');
  const src = await t.ev(`(v=>v.currentSrc||v.getAttribute('src')||v.innerHTML)(document.querySelector('#lightbox video'))`);
  t.ok(/\/f\//.test(src), 'video bản nữ: ' + src);
};

// ---------- 7. Sao lưu ----------
const RICH = {
  logs: LOGS, habits: { [DAY]: [true, false, true] }, notes: { [DAY]: { feel: 'easy', text: 'thử sao lưu' } }, measures: { [DAY]: { weight: '61,2', waist: '77' } },
  nutrition: { [DAY]: { protein: 40, water: 750, log: [{ dp: 40, dw: 750, lbl: 'thử' }] } }, goals: { protein: 120, water: 2200, weight: 59, waist: 74 }, buddy: { name: 'Mít', call: '' }, defaultMode: 'full_kit',
};
const KEYS = ['logs', 'habits', 'notes', 'measures', 'nutrition', 'goals', 'buddy', 'defaultMode', 'profile', 'photos', 'badges', 'theme', 'coach', 'music'];
const pick = s => Object.fromEntries(KEYS.map(k => [k, s[k]]));
cases['sao lưu: xuất rồi nhập ra đúng dữ liệu và ảnh'] = async t => {
  await t.open({ day: DAY, state: RICH });
  await addPhoto(t, DAY, 'front', '#393');
  await t.sleep(700);       // chờ huy hiệu được ghi
  const before = await t.state();
  await t.tab('more'); await openRow(t, 'backup'); await catchShare(t);
  await t.click('[data-action="export"]'); await t.until('window.__shared', 'có tệp sao lưu');
  const file = await t.ev('window.__shared');
  t.eq(JSON.parse(file).photos.length, 1, 'tệp chứa ảnh');
  t.ok((await t.state()).lastBackupAt, 'ghi nhận ngày sao lưu');
  await t.open({ day: DAY });
  t.eq(await photoKeys(t), [], 'máy sạch');
  await t.tab('more'); await openRow(t, 'backup');
  await importText(t, file);
  await t.until(`document.querySelector('#toast').innerText.includes('Đã nhập')`, 'báo đã nhập');
  await t.sleep(700);
  await t.reload();
  const after = await t.state();
  for (const k of KEYS) t.eq(after[k], before[k], `khôi phục ${k}`);
  t.eq(await photoKeys(t), [`${DAY}_front`], 'khôi phục ảnh');
};
cases['sao lưu: tệp hỏng thì báo lỗi, không mất dữ liệu'] = async t => {
  await t.open({ day: DAY, state: RICH });
  await t.sleep(700);
  const before = pick(await t.state());
  await t.tab('more'); await openRow(t, 'backup');
  for (const [name, text] of [['không phải JSON', '{hỏng'], ['rỗng', ''], ['sai phiên bản', '{"v":9,"logs":{}}'], ['tệp lạ', '{"a":1}'], ['thiếu nhật ký', '{"state":{"v":1,"logs":null}}']]) {
    await t.ev(`document.querySelector('#toast').textContent=''`);
    await importText(t, text); await t.sleep(300);
    t.ok((await t.text('#toast')).includes('không đúng định dạng'), `${name}: có báo lỗi`);
    t.eq(pick(await t.state()), before, `${name}: dữ liệu nguyên`);
  }
};
cases['sao lưu: tệp đúng vỏ nhưng có mục null không làm hỏng app'] = async t => {
  await t.open({ day: DAY, state: RICH });
  await t.tab('more'); await openRow(t, 'backup');
  await importText(t, JSON.stringify({ state: { v: 1, logs: LOGS, measures: null, habits: null, photos: null } }));
  await t.sleep(800);
  await t.tab('progress');
  t.ok((await t.text()).includes('Tiến độ'), 'mở được Tiến độ');
  await t.tab('today');
  t.ok(await t.count('#day-rows'), 'mở được Hôm nay');
};

// ---------- 8. Dữ liệu cũ, hỏng, trống ----------
const tour = async t => { for (const tab of ['progress', 'calendar', 'library', 'more', 'today']) { await t.tab(tab); t.ok((await t.text()).length > 30, `trang ${tab} có nội dung`); } };
cases['dữ liệu: localStorage trống'] = async t => {
  await t.open({ day: DAY, raw: null }); await t.click('[data-guide="skip"]');
  await tour(t);
  t.eq((await t.state())?.v ?? 1, 1, 'phiên bản');
};
cases['dữ liệu: chuỗi hỏng, app vẫn mở'] = async t => {
  for (const raw of ['{"v":1,"logs":', 'null', '[]', '"chữ"']) { await t.open({ day: DAY, raw }); t.ok(await t.count('#day-rows'), `mở được với ${raw}`); }
  await t.click('[data-guide="skip"]');
  await tour(t);
};
cases['dữ liệu: bản cũ thiếu trường, giữ nguyên nhật ký'] = async t => {
  const logs = { '2026-12-14': { src: '2026-12-14', done: true, rounds: {}, chk: {}, ex: { 2: { sets: [{ w: '10', r: '8', ok: true, m: 'one_dumbbell' }] } } } };
  await t.open({ day: DAY, raw: JSON.stringify({ v: 1, logs, measures: { '2026-12-14': { weight: '62' } } }) });
  await tour(t);
  await openRow(t, 'd-nutri'); await t.click('.qa-btn[data-p="6"]');
  const s = await t.state();
  t.eq(s.logs, logs, 'nhật ký nguyên');
  t.eq(s.measures['2026-12-14'].weight, '62', 'số đo nguyên');
  await t.tab('progress');
  t.ok((await t.text()).includes('1/'), 'đếm được buổi cũ');
};
for (const [name, extra] of [['measures null', { measures: null }], ['habits và photos null', { habits: null, photos: null }], ['modeByDate và moves null', { modeByDate: null, moves: null }]]) {
  cases[`dữ liệu: ${name}, app vẫn mở và giữ nhật ký`] = async t => {
    await t.open({ day: DAY, raw: JSON.stringify({ v: 1, logs: LOGS, ...extra }) });
    await tour(t);
    t.eq(Object.keys((await t.state()).logs), Object.keys(LOGS), 'nhật ký còn');
  };
}

// ---------- 9. Thư viện và Tin ----------
const libNames = t => t.ev(`[...document.querySelectorAll('#lib-results .lc-name')].map(x=>x.firstChild.textContent.trim())`);
cases['thư viện: tìm có dấu và không dấu, lọc, thẻ có video'] = async t => {
  await t.open({ day: DAY });
  await t.tab('library');
  const all = (await libNames(t)).length;
  await t.type('[data-lib-search]', 'đẩy vai'); const a = await libNames(t);
  await t.type('[data-lib-search]', 'day vai'); const b = await libNames(t);
  t.ok(a.length > 0 && a.length < all, `tìm ra ${a.length}/${all}`);
  t.eq(b, a, 'không dấu ra như có dấu');
  await t.type('[data-lib-search]', 'zzzz');
  t.ok((await t.text('#lib-results')).includes('Không tìm thấy'), 'không có thì báo');
  await clear(t, '[data-lib-search]');
  t.eq((await libNames(t)).length, all, 'xóa ô tìm thì đủ lại');
  await t.click('[data-action="lib-group"][data-val="Đẩy"]');
  const push = (await libNames(t)).length;
  t.ok(push > 0 && push < all, 'lọc nhóm');
  await t.click('[data-action="lib-more"]'); await t.click('[data-action="lib-equip"][data-val="Tay không"]');
  const both = (await libNames(t)).length;
  t.ok(both > 0 && both < push, 'lọc thêm dụng cụ');
  t.ok((await t.text('#lib-count')).includes(`${both} bài`), 'đếm đúng');
  await t.click('.lib-card');
  await t.until(`document.querySelector('#lightbox.open video')`, 'thẻ có video');
  await t.until(`document.querySelector('#lightbox video').readyState>=2`, 'video tải được');
  await t.click('#lightbox [data-action="close-lightbox"]');
};
cases['thư viện: gym và yoga, thẻ có video'] = async t => {
  await t.open({ day: DAY });
  await t.tab('library');
  for (const place of ['gym', 'yoga']) {
    await t.click(`[data-action="lib-place"][data-val="${place}"]`);
    t.eq(await pressed(t, `[data-action="lib-place"][data-val="${place}"]`), 'true', `đang ở ${place}`);
    t.ok((await libNames(t)).length > 10, `${place} có bài`);
    await t.click('.lib-card');
    await t.until(`document.querySelector('#lightbox.open video')?.readyState>=2`, `${place}: video tải được`);
    await t.click('#lightbox [data-action="close-lightbox"]');
  }
  await t.type('[data-lib-search]', 'chiến binh'); const a = await libNames(t);
  await t.type('[data-lib-search]', 'chien binh');
  t.ok(a.length > 0, 'tìm được chiến binh');
  t.eq(await libNames(t), a, 'yoga: không dấu ra như có dấu');
};
cases['Tin: mở, nhắn một câu, đóng'] = async t => {
  await t.open({ day: DAY });
  await t.click('[data-action="buddy-chat"]');
  await t.until(`document.querySelector('#overlay.open #chat')`, 'mở bảng chơi');
  await t.click('#chat [data-action="play-talk"]');
  await t.type('#chat-in', 'chào bạn');
  const n = await t.count('#chat-log > *');
  await t.click('#chat-form button[type="submit"]');
  await t.until(`document.querySelectorAll('#chat-log > *').length>=${n + 2}`, 'có câu của mình và câu trả lời', 8000);
  t.ok((await t.text('#chat-log')).includes('chào bạn'), 'câu đã gửi hiện ra');
  await t.click('#chat [data-action="chat-close"]');
  t.eq(await t.count('#overlay.open'), 0, 'đã đóng');
};

module.exports = cases;
