// Người mới: chưa có lịch thì chưa hiện bài tập, màn chào, chỉ từng nút, xem lại ở trang Thêm
const DAY = '2027-01-04', REST = '2027-01-10', NEW = { state: { guide: {} }, day: DAY };
const up = t => t.ev(`!document.querySelector('#guide').hidden`);
const head = t => t.ev(`document.querySelector('#gd-t')?.textContent||''`);
// Chọn nơi tập rồi bấm tới khi lưu lịch, như người mới làm
const choose = async (t, place = 'home', from = '[data-guide="wizard"]') => {
  await t.click(`${from}[data-place="${place}"]`); for (let i = 0; i < 3; i++) await t.click('[data-action="wiz-next"]');
  await t.click('[data-action="wiz-preview"]'); await t.click('[data-action="wiz-commit"]');
};
const PLAN = { activeId: 'tet-2027', items: {}, history: [{ from: '0000-00-00', id: 'none' }, { from: DAY, id: 'tet-2027' }] };
const NEXT = '.gd-nav .btn.primary';
const started = (t, title) => t.until(`document.querySelector('#gd-t')?.textContent===${JSON.stringify(title)}`, `chỉ dẫn "${title}" hiện ra`);
// Khung sáng phải ôm đúng chỗ, lời không đè lên chỗ đang chỉ, và cả hai nằm trong màn hình
const walk = async (t, n, name) => {
  for (let i = 1; i <= n; i++) {
    await t.sleep(400);
    const r = await t.ev(`(()=>{const a=document.querySelector('.gd-hole').getBoundingClientRect(),b=document.querySelector('.gd-tip').getBoundingClientRect();return {n:document.querySelector('#gd-n').textContent,over:Math.round(Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)),inn:a.top>=0&&a.bottom<=innerHeight+1&&b.top>=0&&b.bottom<=innerHeight+1&&b.left>=0&&b.right<=innerWidth,w:a.width>20&&a.height>20}})()`);
    t.eq(r.n, `${i}/${n}`, `${name}: số bước`); t.ok(r.over <= 0, `${name} bước ${i}: lời đè lên chỗ đang chỉ ${r.over} px`);
    t.ok(r.inn && r.w, `${name} bước ${i}: nằm ngoài màn hình`);
    await t.click(NEXT);
  }
  t.ok(!await up(t), `${name}: hết bước phải đóng`);
};
const cases = {};
for (const [w, h, theme] of [[390, 844, 'light'], [320, 568, 'dark'], [820, 1180, 'light']]) {
  cases[`người mới đi hết chỉ dẫn, ${w}x${h} ${theme}`] = async t => {
    await t.open({ ...NEW, w, h, theme });
    t.ok(await up(t) && await t.count('#guide.hi'), 'phải có màn chào'); await t.fits('màn chào');
    t.eq(await t.count('#guide .gd-way'), 3, 'ba nơi tập');
    await choose(t); await started(t, 'Bấm đây để tập');
    await walk(t, 5, 'Hôm nay');
    await t.click('.hs-btns .btn.primary'); await started(t, 'Cả buổi nằm ở đây'); await walk(t, 3, 'màn tập');
    await t.click('#trn-next'); await started(t, 'Chưa rõ cách tập?'); await walk(t, 3, 'ghi hiệp');
    await t.click('#trn-next'); await t.sleep(900); t.ok(!await up(t), 'sang bài khác không chỉ lại');
    await t.reload(); await t.sleep(900); t.ok(!await up(t), 'mở lại app không chào nữa');
  };
}
Object.assign(cases, {
  'Bỏ qua thì không hiện lại ở đâu nữa': async t => {
    await t.open(NEW); await choose(t); await started(t, 'Bấm đây để tập');
    await t.click('[data-guide="off"]'); t.ok(!await up(t), 'đóng');
    await t.click('.hs-btns .btn.primary'); await t.sleep(900); t.ok(!await up(t), 'màn tập không chỉ nữa');
  },
  'Để mình tự xem: vào thẳng app': async t => {
    await t.open(NEW); await t.click('[data-guide="skip"]'); await t.sleep(900); t.ok(!await up(t), 'không chỉ dẫn');
    await t.tab('calendar'); await t.tab('today'); await t.sleep(900); t.ok(!await up(t), 'quay lại Hôm nay cũng không');
  },
  'chọn gym: xong thì về Hôm nay và được chỉ dẫn': async t => {
    await t.open(NEW); await choose(t, 'gym');
    await t.until(`!document.querySelector('#guide').hidden`, 'chỉ dẫn sau khi tạo lịch');
    t.ok(await t.count('#hero'), 'đang ở Hôm nay'); t.eq(Object.keys((await t.state()).programs.items).length, 1, 'lịch đã lưu');
  },
  'Tập thử 5 phút: mở tập nhanh, tắt đi thì mời chọn nơi tập': async t => {
    await t.open(NEW); await t.click('[data-guide="quick"]'); await t.sleep(900);
    t.ok((await t.text('#sheet')).includes('Tập nhanh') && !await up(t), 'bảng tập nhanh, chưa chỉ dẫn');
    await t.ev(`document.querySelector('#sheet [data-action="close-sheet"]').click()`); await t.sleep(900);
    t.ok(!await up(t) && (await t.text()).includes('Bạn muốn tập ở đâu?'), 'chưa có lịch thì mời chọn nơi tập, chưa chỉ dẫn');
  },
  'Mình có tài khoản rồi: mở ô đăng nhập': async t => {
    await t.open(NEW); await t.click('[data-guide="login"]'); await t.until(`document.querySelector('#acc-form')`, 'ô đăng nhập'); t.ok(!await up(t), 'màn chào đã đóng');
  },
  'ngày nghỉ cũng chỉ dẫn được': async t => {
    await t.open({ day: REST, state: { guide: { hi: 1 }, programs: PLAN } }); await started(t, 'Hôm nay là ngày nghỉ'); await walk(t, 3, 'ngày nghỉ');
  },
  'nút Back lúc đang chỉ dẫn ở màn tập chỉ tắt chỉ dẫn': async t => {
    await t.open({ day: DAY, state: { guide: { hi: 1, today: 1 } } }); await t.click('.hs-btns .btn.primary'); await started(t, 'Cả buổi nằm ở đây');
    await t.ev('history.back()'); await t.sleep(500); t.ok(!await up(t), 'tắt chỉ dẫn'); t.ok(await t.ev(`!document.querySelector('#train').hidden`), 'màn tập vẫn còn');
  },
  'người đang dùng thì không bị chào': async t => {
    for (const extra of [{ logs: { '2026-12-14': { src: '2026-12-14', ex: {}, rounds: {}, chk: { 0: true }, done: true } } }, { measures: { '2026-12-14': { weight: '61' } } }]) {
      await t.open({ day: DAY, raw: JSON.stringify({ v: 1, logs: {}, ...extra }) }); await t.sleep(900); t.ok(!await up(t), `không chào: ${Object.keys(extra)}`);
    }
    await t.open({ day: DAY, raw: null }); t.ok(await up(t), 'máy trống thì chào');
    await t.open({ day: DAY, raw: JSON.stringify({ v: 1, logs: {}, programs: { activeId: 'tet-2027', items: {} } }) }); t.ok(await up(t), 'bản cũ tự gán lịch Tết mà chưa dùng thì cũng chào');
  },
  'Thêm, Hướng dẫn: xem lại và mở đúng chỗ': async t => {
    await t.open({ day: DAY }); const go = async () => { await t.tab('more'); await t.click('[data-action="guide-open"]'); await t.sleep(350); };
    await go(); await t.click('[data-tour="today"]'); await started(t, 'Bấm đây để tập'); await walk(t, 5, 'xem lại Hôm nay');
    await go(); await t.click('[data-tour="train"]'); await started(t, 'Chưa rõ cách tập?'); await walk(t, 3, 'xem lại lúc tập'); await t.click('[data-action="train-close"]');
    for (const row of ['tet', 'rules', 'coach', 'remind', 'offline', 'backup', 'install']) {
      await go(); await t.ev(`document.querySelectorAll('.gd-q').forEach(d=>{d.open=true})`);
      await t.click(`[data-action="guide-go"][data-row="${row}"]`); await t.sleep(400);
      t.ok(await t.ev(`(d=>!!d&&d.open!==false&&d.getBoundingClientRect().top<innerHeight*.8&&d.getBoundingClientRect().top>=0)(document.querySelector('#view [data-row="${row}"]'))`), `mở và cuộn tới hàng ${row}`);
    }
    await go(); await t.ev(`document.querySelectorAll('.gd-q').forEach(d=>{d.open=true})`); await t.click('[data-action="guide-go"][data-to="wizard"]'); t.ok(await t.count('[data-action="wiz-place"]'), 'mở trình tạo lịch');
  },
});
Object.assign(cases, {
  'chưa chọn lịch: không trang nào hiện bài tập hay nhắc Tết': async t => {
    await t.open({ ...NEW, w: 320, h: 640 }); await t.click('[data-guide="skip"]');
    t.eq((await t.state()).programs.activeId, 'none', 'chưa có lịch');
    for (const tab of ['today', 'calendar', 'progress', 'more']) {
      await t.tab(tab); await t.fits(tab); const x = await t.text();
      t.eq(await t.count('.xrow, .week, .hs-btns .btn.primary'), 0, `${tab}: không có bài tập`);
      t.ok(!/ngày nữa là Tết|undefined|NaN|0\/0/.test(x), `${tab}: chữ lạ hoặc nhắc Tết`);
      if (tab === 'today' || tab === 'calendar') t.eq(await t.count('.gd-way'), 3, `${tab}: mời chọn nơi tập`);
    }
    await t.tab('today'); await t.click('[data-action="day-today"], #day-rows [data-row="d-nutri"] summary'); await t.sleep(300);
    await t.click('#day-rows [data-action="nutri-add"]'); t.ok((await t.state()).nutrition[DAY], 'vẫn ghi được đạm nước'); await t.reload();
    t.eq((await t.state()).programs.activeId, 'none', 'ghi đạm nước xong vẫn chưa có lịch'); t.eq(await t.count('.xrow'), 0, 'tải lại vẫn chưa hiện bài');
    await choose(t, 'yoga', '[data-action="open-wizard"]'); await t.sleep(500); t.eq(await t.ev(`document.querySelector('.tabbar [aria-current]').dataset.tab`), 'today', 'chọn xong thì về Hôm nay'); t.ok(await t.count('.xrow'), 'và hiện bài tập');
  },
  'lịch Tết nằm ở trang Thêm, chọn thì tính từ hôm nay': async t => {
    await t.open(NEW); await t.click('[data-guide="skip"]'); await t.tab('more');
    t.ok((await t.text()).includes('Lịch làm sẵn'), 'có mục lịch làm sẵn');
    await t.click('[data-action="prog-activate"][data-prog="tet-2027"]'); await t.sleep(400); await t.tab('today');
    t.ok(await t.count('.xrow') > 5, 'hiện bài của lịch Tết'); t.eq(await t.count('.missed-banner'), 0, 'không báo lỡ buổi những ngày trước khi chọn');
    await t.tab('progress'); t.ok((await t.text()).includes('0/1'), 'tính buổi từ hôm nay');
    await t.tab('calendar'); t.eq(await t.count('.missed'), 0, 'lịch không có ngày bị coi là bỏ buổi');
  },
  'xóa lịch duy nhất thì về lại chỗ chọn nơi tập': async t => {
    await t.open(NEW); await choose(t); await started(t, 'Bấm đây để tập'); await t.click('[data-guide="off"]');
    await t.tab('more'); await t.click('[data-action="prog-delete"]'); await t.sleep(400);
    t.eq((await t.state()).programs.activeId, 'none', 'không tự nhảy sang lịch Tết'); await t.tab('today'); t.eq(await t.count('.gd-way'), 3, 'mời chọn lại');
    await t.tab('calendar'); t.ok((await t.text()).includes('Chưa có lịch tập'), 'Lịch trống');
  },
});
module.exports = cases;
