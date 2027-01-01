// Hướng dẫn cho người mới: màn chào, chỉ từng nút ngay trên màn hình thật, và câu hỏi hay gặp.
// Nội dung ở ba bảng dưới đây; app.js chỉ gọi GUIDE.create(env) rồi maybe(), train(), openHelp().
// Trạng thái S.guide = { hi, today, train, set }: lúc đã xem từng phần.
(() => {
  // at: nơi cần chỉ (nhiều chỗ thì khoanh chung). Chỗ nào không có trên màn hình thì bỏ qua bước đó.
  const TOURS = {
    today: [
      { at: ['.hs-btns .btn.primary'], title: 'Bấm đây để tập', text: 'App dẫn bạn từng bài một, có video mẫu và giọng nhắc. Xong bài này tự sang bài kế.' },
      { at: ['.week-strip'], rest: true, title: 'Hôm nay là ngày nghỉ', text: 'Chạm một ngày khác trong tuần để xem buổi tập của ngày đó.' },
      { at: ['.session-list .xrow'], title: 'Các bài của buổi này', text: 'Chạm một bài để xem cách tập, hoặc vào thẳng bài đó.' },
      { at: ['.ses-links'], title: 'Hôm nay bận hay mệt?', text: 'Bấm “Hôm nay không tập được”, app xếp lại buổi này cho bạn.' },
      { at: ['#day-rows [data-row="d-nutri"]', '#day-rows [data-row="d-habit"]'], title: 'Ghi nhanh trong ngày', text: 'Uống nước, ăn đạm, ngủ đủ: chạm một hàng để mở ra và ghi.' },
      { at: ['#tabbar'], title: 'Các trang khác', text: 'Lịch để xem cả tuần, Động tác để tra cách tập, Tiến độ để xem kết quả. Cần xem lại chỉ dẫn này thì vào Thêm.' },
    ],
    train: [
      { at: ['#trn-segs', '#trn-count'], title: 'Cả buổi nằm ở đây', text: 'Mỗi vạch là một mục. Chạm vào vạch để nhảy tới mục đó.' },
      { at: ['#trn-music', '#train .coach-toggle'], title: 'Nhạc và giọng nhắc', text: 'Bật tắt lúc nào cũng được.' },
      { at: ['#trn-foot .btn.primary'], title: 'Cứ nhìn nút lớn này', text: 'Nó luôn là việc cần làm tiếp theo. Không biết bấm gì thì bấm nó.' },
    ],
    set: [
      { at: ['#trn-body .trn-how'], title: 'Chưa rõ cách tập?', text: 'Video chạy ở trên. Bấm đây để đọc từng bước và lỗi hay gặp.' },
      { at: ['#trn-body .set.now .nums'], title: 'Ghi số của hiệp này', text: 'Bấm − hoặc + cho đúng số bạn vừa làm. Để yên thì app ghi theo mức gợi ý.' },
      { at: ['#trn-foot .btn.primary'], title: 'Xong hiệp thì bấm', text: 'Đồng hồ nghỉ tự chạy, hết giờ app gọi bạn tập tiếp.' },
    ],
  };
  // go: [chữ trên nút, việc, hàng cần mở ở trang Thêm]
  const FAQ = [
    { q: 'Hôm nay bận hoặc mệt thì sao?', a: 'Ở Hôm nay, kéo xuống dưới danh sách bài, bấm “Hôm nay không tập được”. App đưa ra vài cách xếp lại để bạn chọn.' },
    { q: 'Nên chọn mức tạ nào?', a: 'App gợi ý sẵn ở từng bài. Chọn mức mà vài lần cuối thấy nặng nhưng vẫn đúng dáng. Khi mọi hiệp đều đạt số lần cao nhất, buổi sau app gợi ý tăng tạ.', go: ['Xem quy tắc tăng tạ', 'row', 'rules'] },
    { q: 'Bài này khó quá hoặc làm tôi đau?', a: 'Thấy đau thì dừng bài đó lại. Với lịch bạn tự tạo, mở bài rồi chọn “Đổi bài khác” hoặc “Không tập bài này nữa”. Lịch Tết có sẵn thì bỏ qua bài đó và sang bài kế.' },
    { q: 'Tôi muốn lịch khác: gym, yoga, ít ngày hơn', a: 'Tạo lịch mới lúc nào cũng được. Nhật ký các buổi đã tập vẫn còn.', go: ['Tạo lịch tập mới', 'wizard'] },
    { q: 'Có lịch làm sẵn không?', a: 'Có lịch Tập đến Tết 2027: tập tạ ở nhà, nặng về thân trên, tay và bụng. Vào giữa chừng cũng được.', go: ['Xem lịch làm sẵn', 'row', 'tet'] },
    { q: 'Chỉnh giọng nhắc và nhạc ở đâu?', a: 'Trong Thêm có hai hàng Giọng huấn luyện viên và Nhạc nền. Lúc đang tập thì bấm hai nút ở góc trên.', go: ['Mở phần giọng', 'row', 'coach'] },
    { q: 'App có nhắc giờ tập không?', a: 'App tạo một tệp lịch nhắc để bạn thêm vào lịch của điện thoại.', go: ['Đặt giờ nhắc', 'row', 'remind'] },
    { q: 'Không có mạng có tập được không?', a: 'Được. Lúc còn mạng, tải sẵn ảnh và giọng về máy. Video thì chỉ xem lại được những bài đã mở.', go: ['Tải sẵn về máy', 'row', 'offline'] },
    { q: 'Đổi điện thoại có mất dữ liệu không?', a: 'Tạo tài khoản thì lịch và nhật ký theo bạn sang máy mới. Không muốn tạo thì xuất file sao lưu rồi nhập vào máy mới. Ảnh tiến độ chỉ có trong file sao lưu.', go: ['Mở phần sao lưu', 'row', 'backup'] },
    { q: 'Mở app như một ứng dụng riêng', a: 'Cài lên màn hình chính, app sẽ mở toàn màn hình.', go: ['Xem cách cài', 'row', 'install'] },
  ];

  const way = (attr, icon, title, sub, arrow) => `<button type="button" class="gd-way" ${attr}><span class="gd-ic">${icon}</span><span class="gd-wt"><b>${title}</b><span>${sub}</span></span>${arrow}</button>`;

  /* env: { state(), save(), esc, icon(tên), buddy(anim, cls), sync(khung), name(), clip(), hasAccount, places(): các nút chọn nơi tập,
            idle(): trang Hôm nay đang rảnh và đã có lịch, sheet(html), closeSheet(), toast(chữ), act(việc, hàng) } */
  function create(env) {
    const root = document.getElementById('guide'), esc = env.esc;
    let mode = '', tour = '', steps = [], at = 0, timer = 0, back = null;
    const seen = k => !!(env.state().guide || {})[k];
    const mark = (...ks) => { const g = env.state().guide || (env.state().guide = {}); ks.forEach(k => { g[k] = Date.now(); }); env.save(); };
    // Trong lúc chỉ dẫn thì phần app phía sau không bấm, không đọc tới được
    const lock = on => { document.body.classList.toggle('guiding', on); ['view', 'tabbar', 'train', 'music-chip'].forEach(id => { const e = document.getElementById(id); if (e) e.inert = on; }); };

    function close() {
      mode = ''; steps = []; root.hidden = true; root.innerHTML = ''; root.className = 'guide'; lock(false);
      if (back && document.contains(back)) back.focus({ preventScroll: true });
      back = null;
    }

    // ---------- Màn chào ----------
    function welcome() {
      mode = 'hi'; lock(true); root.className = 'guide hi'; root.hidden = false;
      root.setAttribute('aria-label', 'Chào bạn mới');
      root.innerHTML = `<div class="gd-page">
        <div class="room gd-room">${env.clip()}${env.buddy('wave,idle', 'gd-hi')}</div>
        <div class="gd-body">
          <h1 tabindex="-1">Chào bạn, mình là ${esc(env.name())}!</h1>
          <p>Chọn nơi tập, trả lời vài câu, app xếp lịch riêng cho bạn. Mỗi bài có video mẫu, giọng nhắc nhịp, và mình tập cùng.</p>
          <h2>Bạn muốn tập ở đâu?</h2>
          <div class="gd-ways">
            ${env.places()}
          </div>
          <div class="gd-links"><button type="button" class="link" data-guide="quick">Tập thử 5 phút</button>${env.hasAccount ? '<button type="button" class="link" data-guide="login">Đã có tài khoản</button>' : ''}<button type="button" class="link quiet" data-guide="skip">Để mình tự xem</button></div>
        </div></div>`;
      env.sync(root);
      root.querySelector('h1').focus({ preventScroll: true });
    }

    // ---------- Chỉ từng nút ----------
    const spot = s => s.at.map(q => document.querySelector(q)).filter(e => e && e.getClientRects().length);
    function start(name) {
      steps = TOURS[name].filter(s => spot(s).length && (!s.rest || !spot(TOURS.today[0]).length));
      if (!steps.length) return false;
      tour = name; mode = 'tour'; at = 0; back = document.activeElement; lock(true);
      root.className = 'guide tour'; root.hidden = false; root.setAttribute('aria-label', 'Chỉ dẫn từng bước');
      root.innerHTML = `<div class="gd-hole" data-guide="next"></div><div class="gd-tip"><div class="gd-pet">${env.buddy('wave,idle', 'gd-lan')}</div>
        <div class="gd-say" aria-live="polite"><b id="gd-t"></b><p id="gd-p"></p></div>
        <div class="gd-nav"><span id="gd-n"></span><button type="button" class="btn ghost" data-guide="off">Bỏ qua</button><button type="button" class="btn primary" data-guide="next"></button></div></div>`;
      env.sync(root); show();
      return true;
    }
    function show() {
      const s = steps[at], last = at === steps.length - 1, q = x => root.querySelector(x);
      q('#gd-t').textContent = s.title; q('#gd-p').textContent = s.text; q('#gd-n').textContent = `${at + 1}/${steps.length}`;
      q('[data-guide="off"]').hidden = last;
      const b = q('.btn[data-guide="next"]'); b.textContent = last ? 'Mình hiểu rồi' : 'Tiếp';
      const el = spot(s)[0]; if (el) el.scrollIntoView({ block: 'center', behavior: 'instant' });
      place(); b.focus({ preventScroll: true });
    }
    // Khoanh chỗ cần chỉ, đặt lời ở phía còn trống
    function place() {
      if (mode !== 'tour') return;
      const els = spot(steps[at]); if (!els.length) { next(); return; }
      const rs = els.map(e => e.getBoundingClientRect()), pad = 6, W = innerWidth, H = innerHeight;
      const l = Math.max(4, Math.min(...rs.map(r => r.left)) - pad), r = Math.min(W - 4, Math.max(...rs.map(x => x.right)) + pad);
      const t = Math.max(4, Math.min(...rs.map(x => x.top)) - pad), b = Math.min(H - 4, Math.max(...rs.map(x => x.bottom)) + pad);
      Object.assign(root.querySelector('.gd-hole').style, { left: `${l}px`, top: `${t}px`, width: `${r - l}px`, height: `${b - t}px` });
      const tip = root.querySelector('.gd-tip'), h = tip.offsetHeight, below = H - b >= t;
      const y = below ? b + 14 : t - h - 14;
      tip.style.top = `${Math.max(8, Math.min(H - h - 8, y))}px`;
    }
    function next() {
      if (at < steps.length - 1) { at++; show(); return; }
      const k = tour; close(); mark(k);
    }
    function off() { close(); mark('hi', 'today', 'train', 'set'); env.toast('Muốn xem lại thì vào Thêm, bấm Hướng dẫn'); }

    function pick(id, place) {
      if (id === 'next') { next(); return; }
      if (id === 'off') { off(); return; }
      close();
      if (id === 'skip') { mark('hi', 'today', 'train', 'set'); env.toast('Cần thì vào Thêm, bấm Hướng dẫn'); return; }
      mark('hi'); env.act(id, place);
    }
    root.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('[data-guide]'); if (b) pick(b.dataset.guide, b.dataset.place); });
    document.addEventListener('keydown', ev => { if (mode && ev.key === 'Escape') { ev.stopPropagation(); if (mode === 'tour') off(); else pick('skip'); } }, true);
    addEventListener('resize', place);

    const fresh = () => !Object.values(env.state().logs || {}).some(l => l && l.done);
    /* Người mới vừa về tới Hôm nay thì chỉ các nút ở đó, một lần. Chờ một nhịp cho màn hình vẽ xong. */
    function maybe() {
      clearTimeout(timer);
      if (mode || !seen('hi') || seen('today') || !fresh()) return;
      timer = setTimeout(() => { if (!mode && !seen('today') && env.idle()) start('today'); }, 500);
    }
    /* Lần đầu mở màn tập, và lần đầu tới một bài có ghi hiệp */
    function train(kind) {
      if (mode || !seen('hi') || seen(kind)) return;
      clearTimeout(timer);
      timer = setTimeout(() => { if (!mode && env.training(kind)) start(kind); }, 450);
    }
    function openHelp() {
      env.sheet(`<h3>Hướng dẫn</h3><div class="gd-help">
        <div class="gd-again"><button type="button" class="btn primary" data-action="guide-tour" data-tour="today">Chỉ mình trang Hôm nay</button>
        <button type="button" class="btn" data-action="guide-tour" data-tour="train">Chỉ mình lúc tập</button></div>
        <h2>Hay hỏi</h2>
        ${FAQ.map(f => `<details class="gd-q"><summary><b>${f.q}</b>${env.icon('chevronDown')}</summary><p>${f.a}</p>${f.go && env.can(f.go[1], f.go[2]) ? `<button type="button" class="btn sm" data-action="guide-go" data-to="${f.go[1]}" data-row="${f.go[2] || ''}">${f.go[0]}</button>` : ''}</details>`).join('')}
        </div><div class="actions"><button type="button" class="btn ghost" data-action="close-sheet">Đóng</button></div>`);
    }
    return { welcome, maybe, train, openHelp, start, close, off, place, on: () => mode };
  }
  window.GUIDE = { create, way, TOURS, FAQ };
})();
