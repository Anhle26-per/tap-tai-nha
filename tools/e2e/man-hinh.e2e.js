// 5 trang chính ở nhiều cỡ máy
const TABS = ['today', 'calendar', 'library', 'progress', 'more'], cases = {};
for (const [w, h, theme, gender] of [[320, 640, 'dark', 'female'], [390, 844, 'light', 'male'], [430, 932, 'dark', 'male'], [820, 1180, 'light', 'female']]) {
  cases[`${w}x${h} ${theme} ${gender}`] = async t => {
    await t.open({ w, h, theme, state: { profile: { gender } } });
    for (const tab of TABS) {
      await t.tab(tab); await t.fits(tab);
      await t.ev(`document.querySelectorAll('#view details').forEach(d=>{d.open=true})`); await t.sleep(250); await t.fits(`${tab}, mở hết các hàng`);
      t.eq(await t.ev(`[...document.querySelectorAll('#view button,#view summary,#view a,.tabbar button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&!((b.getAttribute('aria-label')||b.innerText||b.title||'').trim())}).map(b=>b.dataset.action||b.className)`), [], `${tab}: nút không có tên`);
      t.eq(await t.ev(`[...document.querySelectorAll('#view button,.tabbar button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&r.height<30}).map(b=>(b.dataset.action||b.className)+' '+Math.round(b.getBoundingClientRect().height))`), [], `${tab}: nút thấp dưới 30 px`);
      t.eq(await t.ev(`[...document.querySelectorAll('#view img')].filter(i=>i.complete&&!i.naturalWidth&&i.getAttribute('src')).map(i=>i.getAttribute('src'))`), [], `${tab}: ảnh hỏng`);
      t.ok(!/undefined|NaN|\[object|null\b/.test(await t.text()), `${tab}: có chữ lạ`);
    }
  };
}
module.exports = cases;
