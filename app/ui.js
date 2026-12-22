/* Thành phần giao diện dùng chung: Icon SVG nét mảnh đồng bộ, Progress Ring & Pháo giấy Tết. */
(() => {
  'use strict';

  const ICONS = {
    today: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    library: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    progress: '<path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-6"/>',
    more: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    flame: '<path d="M12 2c1 4-2 6-2 10a4 4 0 0 0 8 0c0-3-2-5-3-7-1 2-2 2-3-3z"/><path d="M8.5 14.5A3.5 3.5 0 0 0 12 18"/>',
    lotus: '<path d="M12 3c2 3 3 6 3 9a3 3 0 0 1-6 0c0-3 1-6 3-9z"/><path d="M5 10c3 1 5 3 6 6-3 1-6-1-7-4z"/><path d="M19 10c-3 1-5 3-6 6 3 1 6-1 7-4z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    heart: '<path d="M12 21s-7-4.5-9-9a5.2 5.2 0 0 1 9-4.5A5.2 5.2 0 0 1 21 12c-2 4.5-9 9-9 9z"/>',
    scale: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 10a4 4 0 0 1 8 0l-4 3z"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    note: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trophy: '<path d="M6 9H4a2 2 0 0 1-2-2V5h4"/><path d="M18 9h2a2 2 0 0 0 2-2V5h-4"/><path d="M6 4h12v6a6 6 0 0 1-12 0V4z"/><path d="M12 16v5"/><path d="M8 21h8"/>',
    protein: '<path d="M19 5c-2.5-2.5-7-1.5-10 2s-4 7-1.5 9.5 6.5 1.5 9.5-2S21.5 7.5 19 5z"/><circle cx="15" cy="9" r="1.5"/>',
    water: '<path d="M12 2.7C8 8 6 11.3 6 14.5a6 6 0 0 0 12 0c0-3.2-2-6.5-6-11.8z"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
    close: '<path d="M18 6 6 18M6 6l12 12"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>',
    sparkles: '<path d="m12 3 1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M5 17l.9 2.1L8 20l-2.1.9L5 23l-.9-2.1L2 20l2.1-.9z"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    chevronDown: '<polyline points="6 9 12 15 18 9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    playCircle: '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    pauseCircle: '<circle cx="12" cy="12" r="10"/><line x1="10" y1="15" x2="10" y2="9"/><line x1="14" y1="15" x2="14" y2="9"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    calendarPlus: '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4"/>',
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function icon(name, cls = '') {
    const body = ICONS[name] || '';
    return `<svg class="ico-svg ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  function renderProgressRing(pct, opts = {}) {
    const size = opts.size || 104;
    const stroke = opts.stroke || 9;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const clamped = Math.max(0, Math.min(100, pct));
    const offset = c * (1 - clamped / 100);
    const label = opts.label ?? `${Math.round(clamped)}%`;
    const sub = opts.sub || '';
    return `<div class="prog-ring" style="width:${size}px;height:${size}px">
      <svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
        <circle class="pr-bg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}"/>
        <circle class="pr-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>
      </svg>
      <div class="pr-center"><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</div>
    </div>`;
  }

  function launchTetConfetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = document.createElement('canvas');
    cv.className = 'confetti-canvas';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const colors = ['#c8322a', '#e0a84a', '#2f7d4f', '#ff6a5c', '#f6c454'];
    const parts = Array.from({ length: 68 }, () => ({
      x: W * (0.2 + Math.random() * 0.6),
      y: H * 0.58 + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 9,
      vy: -6 - Math.random() * 8,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      c: colors[Math.floor(Math.random() * colors.length)],
    }));
    const start = performance.now();
    function frame(now) {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      const alpha = Math.max(0, 1 - t / 1600);
      ctx.globalAlpha = alpha;
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.28; p.vx *= 0.99; p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (t < 1600) requestAnimationFrame(frame);
      else cv.remove();
    }
    requestAnimationFrame(frame);
  }

  function renderPoseViewer(media, name, opts = {}) {
    if (!media) return '';
    const safeName = esc(name || '');
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const mode = reduced ? 'static' : (opts.defaultMode || 'anim');
    const zoomable = !!opts.zoomable;
    const idAttr = opts.id ? ` id="${esc(opts.id)}"` : '';
    const imgSrc = esc(media.img || '');
    const hasVideo = !!media.video;
    const openAttrs = zoomable ? ` data-action="open-ex" data-name="${safeName}" style="cursor:pointer"` : '';
    const modeLabel = mode === 'anim' ? '2 tư thế' : '▶ Động';
    const firstPhase = hasVideo
      ? 'Video 3D · Veo'
      : ((media.pose && Array.isArray(media.pose.phases) && media.pose.phases[0]) ? media.pose.phases[0] : 'Bắt đầu · Hít vào');
    const stageMedia = hasVideo
      ? `<video class="pose-video" src="${esc(media.video)}" poster="${imgSrc}" autoplay loop muted playsinline preload="metadata" aria-label="${safeName}"></video>`
      : `<canvas class="pose-canvas" width="640" height="528" data-img="${imgSrc}"${media.pose ? ` data-pose='${esc(JSON.stringify(media.pose))}'` : ''} role="img" aria-label="${safeName}"></canvas>`;
    return `<div class="pose-viewer"${idAttr} data-pose-mode="${mode}" data-pose-speed="1" data-pose-kind="${hasVideo ? 'video' : 'canvas'}">
      <div class="pose-anim-stage"${openAttrs}>
        ${stageMedia}
        <div class="pose-badge-live" aria-hidden="true"><i class="pose-live-dot"></i><span class="pose-badge-text">${esc(firstPhase)}</span></div>
      </div>
      <div class="pose-scrub-wrap">
        <span class="ps-end">Đầu</span>
        <input type="range" class="pose-scrub" min="0" max="100" value="0" aria-label="Tua chuyển động ${safeName}">
        <span class="pose-pct">0%</span>
      </div>
      <div class="pose-static-stage"${openAttrs}>
        <img src="${imgSrc}" alt="${safeName}" width="800" height="450" decoding="async" loading="lazy">
        <div class="pose-caps"><span>Trái: Bắt đầu</span><span>Phải: Kết thúc${zoomable ? ' (chạm để phóng to)' : ''}</span></div>
      </div>
      <div class="pose-ctrl">
        <button type="button" class="pose-btn pose-play-btn" data-action="pose-play" aria-label="Phát hoặc tạm dừng">⏸</button>
        <button type="button" class="pose-btn pose-speed-btn" data-action="pose-speed" aria-label="Đổi tốc độ">1×</button>
        <button type="button" class="pose-btn" data-action="pose-mode" aria-label="Đổi chế độ xem">${modeLabel}</button>
        ${zoomable ? `<span class="spacer"></span><button type="button" class="pose-btn ghost" data-action="open-ex" data-name="${safeName}">Phóng to</button>` : ''}
      </div>
    </div>`;
  }

  window.APP_UI = { ICONS, icon, renderProgressRing, renderPoseViewer, launchTetConfetti };
})();
