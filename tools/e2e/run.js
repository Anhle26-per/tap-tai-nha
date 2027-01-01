// Chạy kiểm thử e2e trên Edge ẩn:  node tools/e2e/run.js [tệp,tệp] [--loc "chữ trong tên ca"]
// Mỗi tệp tools/e2e/*.e2e.js xuất { 'tên ca': async t => {...} }. Xem README.md cùng thư mục.
// An toàn: luôn dùng Firebase giả, không bao giờ gọi dự án thật. Cả máy chỉ mở tối đa 2 Edge một lúc (khóa trong thư mục tạm).
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os'), http = require('http'), net = require('net');
const ROOT = path.join(__dirname, '..', '..'), APP = path.join(ROOT, 'app'), OUT = path.join(__dirname, 'out'), MAX = 2;
const EDGE = process.env.EDGE || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(f => fs.existsSync(f));
const sleep = ms => new Promise(r => setTimeout(r, ms)), freePort = () => new Promise(r => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.json': 'application/json' };

// Khóa: giữ một trong MAX chỗ, chỗ của tiến trình đã chết thì được dùng lại
const alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
async function takeSlot() {
  const dir = path.join(os.tmpdir(), 'tap-e2e-slots'); fs.mkdirSync(dir, { recursive: true });
  for (let said = false; ; await sleep(1500)) {
    for (let i = 0; i < MAX; i++) {
      const f = path.join(dir, `slot${i}`);
      try { if (!alive(+fs.readFileSync(f, 'utf8'))) fs.unlinkSync(f); } catch (e) { /* chưa có */ }
      try { fs.writeFileSync(f, String(process.pid), { flag: 'wx' }); return () => { try { fs.unlinkSync(f); } catch (e) { /* đã dọn */ } }; } catch (e) { /* có người giữ */ }
    }
    if (!said) { said = true; console.log('đang chờ tới lượt mở trình duyệt...'); }
  }
}
function serve(state) {
  return new Promise(r => {
    const s = http.createServer((q, a) => {
      if (state.down) { q.socket.destroy(); return; }
      const f = path.join(APP, decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(APP) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; }
      const size = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), from = m ? +m[1] : 0, to = m && m[2] ? +m[2] : size - 1;
      a.writeHead(m ? 206 : 200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream', 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache', ...(m ? { 'Content-Range': `bytes ${from}-${to}/${size}` } : {}) });
      fs.createReadStream(f, { start: from, end: to }).pipe(a);
    }).listen(0, '127.0.0.1', () => r(s));
  });
}

(async () => {
  const args = process.argv.slice(2), li = args.indexOf('--loc'), filter = li >= 0 ? args[li + 1] : '';
  const want = li === 0 || !args[0] ? null : args[0].split(','), files = fs.readdirSync(__dirname).filter(f => f.endsWith('.e2e.js') && (!want || want.includes(f.replace('.e2e.js', ''))));
  if (!files.length) { console.log('không có tệp nào khớp'); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  const release = await takeSlot(), web = { down: false }, srv = await serve(web), base = `http://127.0.0.1:${srv.address().port}`;
  const fbPort = await freePort(), fb = spawn('node', [path.join(ROOT, 'tools/fake_firebase.js'), String(fbPort)], { stdio: 'ignore' }), FB = `http://127.0.0.1:${fbPort}`;
  const dbg = await freePort(), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'tap-e2e-'));
  const edge = spawn(EDGE, ['--headless=new', `--remote-debugging-port=${dbg}`, `--user-data-dir=${prof}`, '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  let ended = false;
  const stop = () => { if (ended) return; ended = true; srv.close(); fb.kill(); spawnSync('taskkill', ['/PID', String(edge.pid), '/T', '/F']); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* Edge còn giữ */ } release(); };
  process.on('SIGINT', () => { stop(); process.exit(1); }); process.on('exit', stop);
  const rows = []; let fails = 0;
  try {
    let page; for (let i = 0; i < 60 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(x => x.type === 'page'); } catch (e) { /* chưa lên */ } if (!page) await sleep(300); }
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
    let id = 0, errs = [], bad = [], checks = 0, inj = null; const wait = {};
    ws.onmessage = m => {
      const d = JSON.parse(m.data);
      if (d.id) { wait[d.id](d); delete wait[d.id]; }
      else if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text);
      else if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(JSON.stringify(d.params.args.map(a => a.value || a.description)));
      else if (d.method === 'Page.javascriptDialogOpening') cmd('Page.handleJavaScriptDialog', { accept: true });
    };
    const cmd = (method, params = {}) => new Promise(r => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
    const ev = async x => { const r = await cmd('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.error) throw new Error(r.error.message); if (r.result.exceptionDetails) throw new Error(`${x.slice(0, 160)} => ${(r.result.exceptionDetails.exception || {}).description}`); return r.result.result.value; };
    await cmd('Page.enable'); await cmd('Runtime.enable'); await cmd('Network.enable');
    const ok = (c, m) => { checks++; if (!c) { bad.push(m); console.log('   LỖI ' + m); } return !!c; };
    const until = async (x, m, ms = 6000) => { for (const end = Date.now() + ms; ;) { try { if (await ev(`!!(${x})`)) return true; } catch (e) { /* trang đang nạp */ } if (Date.now() > end) throw new Error(`chờ quá ${ms} ms: ${m || x}`); await sleep(100); } };
    // Bấm thật bằng chuột ở giữa nút; nút bị che hay nằm ngoài màn hình thì báo lỗi như người dùng gặp
    const click = async (sel, nth = 0) => {
      const find = `[...document.querySelectorAll(${JSON.stringify(sel)})].filter(x=>{const r=x.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(x).visibility!=='hidden'})[${nth}]`;
      await until(find, `thấy nút ${sel}`);
      const p = await ev(`(async()=>{const e=${find};e.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,120));const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y);return {x,y,hit:!!t&&(t===e||e.contains(t)||t.contains(e)),by:t&&(t.id||t.className||t.tagName)+''}})()`);
      if (!p.hit) throw new Error(`nút ${sel} bị che bởi "${p.by}"`);
      for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
      await sleep(250);
    };
    const type = async (sel, text) => { await click(sel); await ev(`(e=>{if(e.select)e.select()})(document.activeElement)`); await cmd('Input.insertText', { text: String(text) }); await ev('document.activeElement.blur()'); await sleep(150); };
    const state = () => ev(`JSON.parse(localStorage.getItem('tlt_state_v1')||'null')`);
    /* Mở app mới tinh. o: { w, h, theme, day: 'YYYY-MM-DD', time: 'HH:MM', state: {...ghép vào trạng thái}, raw: chuỗi ghi thẳng, circles, fresh: false = giữ dữ liệu }
       Trong trang: __jump(ms) tua đồng hồ tới trước, mọi Date sau đó lệch theo. */
    const open = async (o = {}) => {
      web.down = false; if (inj) await cmd('Page.removeScriptToEvaluateOnNewDocument', { identifier: inj });
      await cmd('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
      await cmd('Emulation.setDeviceMetricsOverride', { width: o.w || 390, height: o.h || 844, deviceScaleFactor: o.scale || 1, mobile: true });
      if (o.fresh !== false) {
        await cmd('Page.navigate', { url: 'about:blank' }); await cmd('Storage.clearDataForOrigin', { origin: base, storageTypes: 'all' });
        await cmd('Page.navigate', { url: base + '/manifest.webmanifest' }); await until(`location.origin==='${base}'`, 'mở trang');
        const raw = o.raw !== undefined ? o.raw : JSON.stringify({ v: 1, theme: o.theme || 'light', profile: { gender: 'male' }, guide: { hi: 1, today: 1, train: 1, set: 1 }, ...(o.state || {}) });
        await ev(`localStorage.clear();${raw === null ? '' : `localStorage.setItem('tlt_state_v1',${JSON.stringify(raw)})`}`);
      }
      const src = `window.ACCOUNT_CONFIG0=1;{const c=${JSON.stringify({ apiKey: 'k', projectId: 'p', authUrl: FB, tokenUrl: FB, firestoreUrl: FB, circles: !!o.circles })};Object.defineProperty(window,'ACCOUNT_CONFIG',{get:()=>c,set(){}});}
        {const R=Date;let off=${o.day ? `new R('${o.day}T${o.time || '12:00'}:00').getTime()-R.now()` : 0};window.__jump=ms=>{off+=ms};window.Date=class extends R{constructor(...a){a.length?super(...a):super(R.now()+off)}static now(){return R.now()+off}};}`;
      inj = (await cmd('Page.addScriptToEvaluateOnNewDocument', { source: src })).result.identifier;
      await cmd('Page.navigate', { url: base + '/index.html' + (o.hash || '') }); await until(`document.querySelector('#view')&&document.querySelector('#view').children.length`, 'app hiện ra', 10000); await sleep(300);
    };
    const t = {
      ok, eq: (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), `${m}: được ${JSON.stringify(a)}, cần ${JSON.stringify(b)}`), ev, cmd, until, click, type, state, open, sleep, base, FB,
      tab: async n => { await click(`.tabbar [data-tab="${n}"]`); await sleep(350); }, text: (sel = '#view') => ev(`document.querySelector(${JSON.stringify(sel)})?.innerText||''`), count: sel => ev(`document.querySelectorAll(${JSON.stringify(sel)}).length`),
      reload: async () => { await cmd('Page.reload'); await sleep(400); await until(`document.querySelector('#view')&&document.querySelector('#view').children.length`, 'app hiện lại', 10000); await sleep(300); },
      offline: on => { web.down = on; return cmd('Network.emulateNetworkConditions', { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); },
      fits: async m => ok(await ev('document.documentElement.scrollWidth<=innerWidth'), `${m}: tràn ngang`),
      shot: async n => { const r = await cmd('Page.captureScreenshot', { format: 'png' }), f = path.join(OUT, n + '.png'); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); return f; },
      clearErrors: () => { const e = errs; errs = []; return e; },
    };
    for (const f of files) {
      const cases = require('./' + f), name = f.replace('.e2e.js', ''); console.log(`\n== ${name}`);
      for (const [title, fn] of Object.entries(cases)) {
        if (filter && !title.includes(filter)) continue;
        bad = []; errs = []; checks = 0; const t0 = Date.now(); let crash = '';
        try { await Promise.race([fn(t), sleep(fn.ms || 60000).then(() => { throw new Error('ca này chạy quá lâu'); })]); } catch (e) { crash = e.message; }
        if (errs.length) bad.push('lỗi trong trang: ' + errs.slice(0, 3).join(' || ').slice(0, 600));
        if (crash) bad.push(crash);
        if (bad.length) { fails++; try { await t.shot(`LOI-${name}-${title.replace(/[^\p{L}\d]+/gu, '-')}`); } catch (e) { /* trang chết */ } }
        console.log(`${bad.length ? 'HỎNG' : 'đạt '} ${title} (${checks} kiểm tra, ${((Date.now() - t0) / 1000).toFixed(1)} giây)`); if (crash || errs.length) bad.slice(-2).forEach(b => console.log('   ' + b));
        rows.push(title);
      }
    }
    try { await cmd('Browser.close'); } catch (e) { /* đã đóng */ } ws.close();
  } catch (e) { fails++; console.log('HỎNG bộ chạy: ' + e.message); }
  stop(); console.log(`\n${rows.length} ca, ${fails} hỏng`); process.exit(fails ? 1 : 0);
})();
