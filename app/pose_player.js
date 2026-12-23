/* Trình phát chuyển động 3D hợp nhất:
 * - Ưu tiên Video 3D thật (MP4 từ Google Flow / Veo 3.1) nếu bài có trường `video`.
 * - Fallback sang HiDPI Canvas 60fps căn trục sàn từng pixel (xóa mũi tên đỏ ở rãnh giữa,
 *   nền phẳng đồng màu tiệp hoàn toàn không lộ viền crop).
 * - Hỗ trợ thanh tua thủ công, tốc độ 0.5× / 1× / 1.5×, và tự dừng khi khuất màn hình.
 */
(() => {
  'use strict';

  const CW = 320;
  const CH = 264;
  const SPEEDS = [0.5, 1, 1.5];

  const IMG_CACHE = new Map();
  const PLAYERS = new Map(); // pvEl -> player state
  let rafId = null;
  let io = null;
  let scratchCv = null;
  let scratchCtx = null;

  function getScratch(w, h) {
    if (!scratchCv) {
      scratchCv = document.createElement('canvas');
      scratchCtx = scratchCv.getContext('2d');
    }
    if (scratchCv.width !== w || scratchCv.height !== h) {
      scratchCv.width = w;
      scratchCv.height = h;
    }
    return { cv: scratchCv, ctx: scratchCtx };
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smootherstep = t => {
    const x = clamp(t, 0, 1);
    return x * x * x * (x * (x * 6 - 15) + 10);
  };

  function getCleanedSource(src, pose) {
    const eraseKey = pose && pose.erase ? JSON.stringify(pose.erase) : '';
    const key = `${src}|${eraseKey}`;
    const hit = IMG_CACHE.get(key);
    if (hit) return hit;

    const entry = { ready: false, source: null, listeners: [] };
    IMG_CACHE.set(key, entry);

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (pose && Array.isArray(pose.erase) && pose.erase.length) {
        const cv = document.createElement('canvas');
        cv.width = img.naturalWidth || 800;
        cv.height = img.naturalHeight || 450;
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0);
        ctx.fillStyle = pose.bg || '#f6f3ef';
        for (const r of pose.erase) {
          ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
        }
        entry.source = cv;
      } else {
        entry.source = img;
      }
      entry.ready = true;
      const list = entry.listeners.splice(0);
      list.forEach(fn => fn());
    };
    img.src = src;
    return entry;
  }

  function defaultPose(src) {
    return {
      split: 400,
      a: [16, 16, 396, 434, 206, 434],
      b: [404, 16, 784, 434, 594, 434],
      bg: '#f6f3ef',
      dx: 0,
      dy: 0,
      kind: 'rep',
      phases: ['Bắt đầu · Hít vào', 'Kết thúc · Thở ra'],
      _src: src,
    };
  }

  function parsePose(canvas) {
    try {
      const raw = canvas.dataset.pose;
      if (raw) {
        const p = JSON.parse(raw);
        if (p && Array.isArray(p.a) && Array.isArray(p.b)) return p;
      }
    } catch (e) { /* dùng mặc định */ }
    return defaultPose(canvas.dataset.img || '');
  }

  function computeLayout(pose) {
    const a = pose.a;
    const b = pose.b;
    const aW = Math.max(1, a[2] - a[0]);
    const aH = Math.max(1, a[3] - a[1]);
    const bW = Math.max(1, b[2] - b[0]);
    const bH = Math.max(1, b[3] - b[1]);
    const aAx = a[4];
    const bAx = b[4];

    const maxL = Math.max(aAx - a[0], bAx - b[0]);
    const maxR = Math.max(a[2] - aAx, b[2] - bAx);
    const totalW = Math.max(1, maxL + maxR);
    const maxH = Math.max(aH, bH);

    const scale = Math.min((CW * 0.88) / totalW, (CH * 0.82) / maxH);
    const floorY = CH - 20;
    const anchorX = CW / 2 + ((maxL - maxR) / 2) * scale;

    return {
      scale,
      floorY,
      anchorX,
      a: { sx: a[0], sy: a[1], sw: aW, sh: aH, dx: anchorX - (aAx - a[0]) * scale, dy: floorY - aH * scale, dw: aW * scale, dh: aH * scale },
      b: { sx: b[0], sy: b[1], sw: bW, sh: bH, dx: anchorX - (bAx - b[0]) * scale, dy: floorY - bH * scale, dw: bW * scale, dh: bH * scale },
      glideX: clamp((pose.dx || 0) * 14, -8, 8) * scale,
      glideY: clamp((pose.dy || 0) * 16, -9, 9) * scale,
      shadowRx: Math.max(42, Math.min(CW * 0.36, totalW * scale * 0.38)),
    };
  }

  function cycleState(u, pose) {
    const phases = Array.isArray(pose.phases) && pose.phases.length === 2
      ? pose.phases
      : ['Bắt đầu · Hít vào', 'Đỉnh siết · Thở ra'];

    if (pose.kind === 'hold') {
      const p = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
      const breathe = 1 + 0.007 * Math.sin(u * Math.PI * 4);
      const label = p < 0.45 ? phases[0] : (p > 0.55 ? phases[1] : 'Đổi góc nhìn · Giữ lõi');
      return { p, blend: smootherstep(p), tension: breathe, label, phaseIdx: p >= 0.5 ? 1 : 0, glow: 0 };
    }

    if (u < 0.15) {
      return { p: 0, blend: 0, tension: 1 + 0.004 * Math.sin((u / 0.15) * Math.PI), label: phases[0], phaseIdx: 0, glow: 0 };
    }
    if (u < 0.44) {
      const t = (u - 0.15) / 0.29;
      const p = smootherstep(t);
      return { p, blend: Math.pow(p, 0.78), tension: 1, label: 'Thực hiện', phaseIdx: p >= 0.5 ? 1 : 0, glow: Math.max(0, (p - 0.65) / 0.35) };
    }
    if (u < 0.62) {
      const t = (u - 0.44) / 0.18;
      return { p: 1, blend: 1, tension: 1 + 0.009 * Math.sin(t * Math.PI), label: phases[1], phaseIdx: 1, glow: 1 };
    }
    const t = (u - 0.62) / 0.38;
    const p = 1 - smootherstep(t);
    const backLbl = /hạ sâu/i.test(phases[1]) ? 'Đẩy lên · Thở ra' : 'Hạ chậm · Kiểm soát';
    return { p, blend: Math.pow(p, 0.78), tension: 1, label: backLbl, phaseIdx: p >= 0.5 ? 1 : 0, glow: Math.max(0, (p - 0.65) / 0.35) };
  }

  function updateHud(player, pct, label, isPeak) {
    const safePct = Math.round(clamp(pct, 0, 100));
    if (player.scrub && !player.scrubbing && Math.abs((+player.scrub.value) - safePct) >= 1) {
      player.scrub.value = String(safePct);
    }
    if (player.pctEl) {
      const txt = `${safePct}%`;
      if (player.pctEl.textContent !== txt) player.pctEl.textContent = txt;
    }
    if (player.badgeEl && label && player.badgeText !== label) {
      player.badgeText = label;
      player.badgeEl.textContent = label;
    }
    if (player.liveDot) player.liveDot.classList.toggle('peak', !!isPeak);
    if (player.pv) player.pv.dataset.posePlaying = player.paused ? '0' : '1';
  }

  function renderCanvasFrame(player, state) {
    const { ctx, canvas, pose, layout, imgEntry } = player;
    const bg = pose.bg || '#f6f3ef';

    ctx.save();
    ctx.setTransform(player.dpr, 0, 0, player.dpr, 0, 0);

    // 1. Nền phẳng đồng màu hoàn toàn với ảnh nguồn để không lộ viền crop
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CW, CH);

    if (imgEntry && imgEntry.ready && imgEntry.source) {
      const src = imgEntry.source;
      const p = state.p;
      const tension = state.tension || 1;
      const a = layout.a;
      const b = layout.b;

      if (state.blend >= 0.995) {
        // Chỉ vẽ Pose B toàn khung (tránh đè/lộ phần đầu Pose A cao hơn)
        ctx.save();
        ctx.translate(layout.anchorX, layout.floorY);
        ctx.scale(1, tension);
        ctx.translate(-layout.anchorX - layout.glideX * (1 - p), -layout.floorY - layout.glideY * (1 - p));
        ctx.drawImage(src, b.sx, b.sy, b.sw, b.sh, b.dx, b.dy, b.dw, b.dh);
        ctx.restore();
      } else {
        // Vẽ Pose A tại đáy (alpha 1) có micro-glide hướng về Pose B
        ctx.save();
        ctx.translate(layout.anchorX, layout.floorY);
        ctx.scale(1, tension);
        ctx.translate(-layout.anchorX + layout.glideX * p, -layout.floorY + layout.glideY * p);
        ctx.drawImage(src, a.sx, a.sy, a.sw, a.sh, a.dx, a.dy, a.dw, a.dh);
        ctx.restore();

        // Dựng Pose B trên buffer toàn khung (CW×CH cùng nền bg) rồi pha tuyến tính toàn khung,
        // tránh tuyệt đối vệt cắt hình chữ nhật ngang thân/đầu khi Pose B thấp hơn Pose A
        if (state.blend > 0.005) {
          const sc = getScratch(canvas.width, canvas.height);
          const sctx = sc.ctx;
          sctx.save();
          sctx.setTransform(player.dpr, 0, 0, player.dpr, 0, 0);
          sctx.fillStyle = bg;
          sctx.fillRect(0, 0, CW, CH);
          sctx.translate(layout.anchorX, layout.floorY);
          sctx.scale(1, tension);
          sctx.translate(-layout.anchorX - layout.glideX * (1 - p), -layout.floorY - layout.glideY * (1 - p));
          sctx.drawImage(src, b.sx, b.sy, b.sw, b.sh, b.dx, b.dy, b.dw, b.dh);
          sctx.restore();

          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = state.blend;
          ctx.drawImage(sc.cv, 0, 0);
          ctx.restore();
        }
      }
    }

    // 2. Bóng tiếp đất mềm vẽ sau cùng (chồng nhẹ tự nhiên dưới thảm/chân)
    const shScale = 0.94 + 0.08 * state.p;
    ctx.save();
    ctx.translate(layout.anchorX, layout.floorY - 1);
    ctx.scale(shScale, 1);
    const sh = ctx.createRadialGradient(0, 0, 4, 0, 0, layout.shadowRx);
    sh.addColorStop(0, `rgba(31,26,23,${(0.08 + 0.025 * state.p).toFixed(3)})`);
    sh.addColorStop(1, 'rgba(31,26,23,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 0, layout.shadowRx, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Thanh tiến trình mỏng tinh tế ngay sát đáy stage
    const barW = CW * clamp(state.p, 0, 1);
    ctx.fillStyle = 'rgba(200,50,42,0.12)';
    ctx.fillRect(0, CH - 3, CW, 3);
    ctx.fillStyle = '#c8322a';
    ctx.fillRect(0, CH - 3, barW, 3);

    ctx.restore();

    updateHud(player, state.p * 100, state.label, state.phaseIdx === 1);
    if (!canvas.dataset.mounted) canvas.dataset.mounted = '1';
  }

  function isRenderable(player) {
    if (!document.body.contains(player.pv)) return false;
    if (player.pv.dataset.poseMode !== 'anim') return false;
    if (document.visibilityState !== 'visible') return false;
    const lb = player.pv.closest('.lightbox');
    if (lb && !lb.classList.contains('open')) return false;
    const cue = player.pv.closest('.cue-wrap');
    if (cue && !cue.classList.contains('open')) return false;
    return true;
  }

  function syncVideoPlayback(player) {
    const v = player.video;
    if (!v) return;
    const shouldPlay = player.inView && isRenderable(player) && !player.paused;
    v.playbackRate = player.speed || 1;
    if (shouldPlay) {
      if (v.paused) v.play().catch(() => {});
    } else {
      if (!v.paused) v.pause();
    }
  }

  function pruneDead() {
    for (const [pv, player] of PLAYERS.entries()) {
      if (!document.body.contains(pv)) {
        if (player.video) player.video.pause();
        if (io) io.unobserve(pv);
        PLAYERS.delete(pv);
      }
    }
  }

  function tick(now) {
    rafId = null;
    let needMore = false;
    for (const [pv, player] of PLAYERS.entries()) {
      if (!document.body.contains(pv)) {
        if (player.video) player.video.pause();
        if (io) io.unobserve(pv);
        PLAYERS.delete(pv);
        continue;
      }
      if (player.kind === 'video') {
        const v = player.video;
        if (!player.inView || !isRenderable(player)) {
          if (v && !v.paused) v.pause();
          continue;
        }
        if (v && v.duration && Number.isFinite(v.duration)) {
          const r = clamp(v.currentTime / v.duration, 0, 1);
          const lbl = player.paused ? `Soi video · ${Math.round(r * 100)}%` : 'Video 3D · Veo';
          updateHud(player, r * 100, lbl, r >= 0.5);
        }
        if (!player.paused) needMore = true;
        continue;
      }
      // Canvas player
      if (!player.inView || !isRenderable(player)) continue;
      if (player.paused) {
        if (player.dirty) {
          renderCanvasFrame(player, player.manualState);
          player.dirty = false;
        }
        continue;
      }
      const dur = (player.pose.kind === 'hold' ? 4600 : 3200) / (player.speed || 1);
      const dt = player.lastTs ? Math.min(100, now - player.lastTs) : 0;
      player.lastTs = now;
      player.u = (player.u + dt / dur) % 1;
      renderCanvasFrame(player, cycleState(player.u, player.pose));
      needMore = true;
    }
    if (needMore) rafId = requestAnimationFrame(tick);
  }

  function ensureLoop() {
    if (rafId !== null) return;
    let any = false;
    for (const p of PLAYERS.values()) {
      if (p.inView && isRenderable(p) && (!p.paused || p.dirty)) { any = true; break; }
    }
    if (any) rafId = requestAnimationFrame(tick);
  }

  function ensureObserver() {
    if (io || !('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(entries => {
      for (const e of entries) {
        const p = PLAYERS.get(e.target);
        if (!p) continue;
        p.inView = e.isIntersecting;
        if (p.kind === 'video') syncVideoPlayback(p);
        else if (p.inView) p.lastTs = performance.now();
      }
      ensureLoop();
    }, { threshold: 0.05 });
  }

  function setupPlayer(pv) {
    if (PLAYERS.has(pv)) {
      const existing = PLAYERS.get(pv);
      existing.lastTs = performance.now();
      existing.dirty = true;
      if (existing.kind === 'video') syncVideoPlayback(existing);
      ensureLoop();
      return existing;
    }
    const video = pv.querySelector('video.pose-video');
    const canvas = pv.querySelector('canvas.pose-canvas');
    if (!video && !canvas) return null;

    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const common = {
      pv,
      scrub: pv.querySelector('.pose-scrub'),
      pctEl: pv.querySelector('.pose-pct'),
      badgeEl: pv.querySelector('.pose-badge-text'),
      liveDot: pv.querySelector('.pose-live-dot'),
      playBtn: pv.querySelector('[data-action="pose-play"]'),
      speedBtn: pv.querySelector('[data-action="pose-speed"]'),
      speed: Number(pv.dataset.poseSpeed) || 1,
      paused: reduced || pv.dataset.poseMode !== 'anim',
      inView: true,
      scrubbing: false,
      dirty: true,
      lastTs: performance.now(),
      badgeText: '',
    };

    let player;
    if (video) {
      player = Object.assign(common, { kind: 'video', video });
      video.addEventListener('timeupdate', () => {
        if (video.duration && Number.isFinite(video.duration)) {
          const r = clamp(video.currentTime / video.duration, 0, 1);
          const lbl = player.paused ? `Soi video · ${Math.round(r * 100)}%` : 'Video 3D · Veo';
          updateHud(player, r * 100, lbl, r >= 0.5);
        }
      });
      video.addEventListener('loadedmetadata', () => {
        if (player.playBtn) player.playBtn.textContent = player.paused ? '▶' : '⏸';
        syncVideoPlayback(player);
      });
      if (common.playBtn) common.playBtn.textContent = common.paused ? '▶' : '⏸';
      PLAYERS.set(pv, player);
      ensureObserver();
      if (io) io.observe(pv);
      syncVideoPlayback(player);
      ensureLoop();
      return player;
    }

    const src = canvas.dataset.img || '';
    const pose = parsePose(canvas);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(CW * dpr);
    canvas.height = Math.round(CH * dpr);
    const ctx = canvas.getContext('2d');
    player = Object.assign(common, {
      kind: 'canvas',
      canvas,
      ctx,
      dpr,
      pose,
      layout: computeLayout(pose),
      imgEntry: null,
      u: 0,
      manualState: cycleState(0, pose),
    });

    const imgEntry = getCleanedSource(src, pose);
    player.imgEntry = imgEntry;
    if (!imgEntry.ready) {
      imgEntry.listeners.push(() => {
        player.dirty = true;
        renderCanvasFrame(player, player.paused ? player.manualState : cycleState(player.u, player.pose));
        ensureLoop();
      });
    }
    if (common.playBtn) common.playBtn.textContent = common.paused ? '▶' : '⏸';
    PLAYERS.set(pv, player);
    ensureObserver();
    if (io) io.observe(pv);
    renderCanvasFrame(player, player.paused ? player.manualState : cycleState(player.u, player.pose));
    ensureLoop();
    return player;
  }

  function mountAll(root = document) {
    pruneDead();
    const list = root.querySelectorAll ? root.querySelectorAll('.pose-viewer') : [];
    list.forEach(pv => {
      if (pv.querySelector('video.pose-video, canvas.pose-canvas')) setupPlayer(pv);
    });
    ensureLoop();
  }

  function sync() {
    pruneDead();
    for (const p of PLAYERS.values()) {
      if (p.kind === 'video') {
        syncVideoPlayback(p);
      } else if (p.pv.dataset.poseMode !== 'anim') {
        p.lastTs = 0;
      } else {
        p.lastTs = performance.now();
        p.dirty = true;
      }
    }
    ensureLoop();
  }

  function setMode(pv, mode) {
    const p = setupPlayer(pv);
    if (!p) return;
    pv.dataset.poseMode = mode;
    if (mode === 'anim') {
      const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      p.paused = reduced;
      p.lastTs = performance.now();
      p.dirty = true;
    } else {
      p.paused = true;
    }
    if (p.playBtn) p.playBtn.textContent = p.paused ? '▶' : '⏸';
    if (p.kind === 'video') syncVideoPlayback(p);
    ensureLoop();
  }

  function togglePlay(pv) {
    const p = setupPlayer(pv);
    if (!p) return;
    p.paused = !p.paused;
    if (p.kind === 'video') {
      syncVideoPlayback(p);
      const r = (p.video.duration && Number.isFinite(p.video.duration)) ? p.video.currentTime / p.video.duration : 0;
      updateHud(p, r * 100, p.paused ? `Tạm dừng · ${Math.round(r * 100)}%` : 'Video 3D · Veo', r >= 0.5);
    } else if (!p.paused) {
      p.scrubbing = false;
      p.lastTs = performance.now();
    } else {
      p.manualState = cycleState(p.u, p.pose);
      p.dirty = true;
    }
    if (p.playBtn) p.playBtn.textContent = p.paused ? '▶' : '⏸';
    ensureLoop();
  }

  function cycleSpeed(pv) {
    const p = setupPlayer(pv);
    if (!p) return;
    const idx = SPEEDS.indexOf(p.speed);
    const next = SPEEDS[(idx + 1) % SPEEDS.length];
    p.speed = next;
    pv.dataset.poseSpeed = String(next);
    if (p.video) p.video.playbackRate = next;
    if (p.speedBtn) p.speedBtn.textContent = `${next}×`;
    return next;
  }

  function setScrub(pv, ratio) {
    const p = setupPlayer(pv);
    if (!p) return;
    const r = clamp(Number(ratio) || 0, 0, 1);
    p.paused = true;
    p.scrubbing = true;
    if (p.playBtn) p.playBtn.textContent = '▶';

    if (p.kind === 'video') {
      syncVideoPlayback(p);
      if (p.video.duration && Number.isFinite(p.video.duration)) {
        p.video.currentTime = r * p.video.duration;
      }
      updateHud(p, r * 100, `Soi video · ${Math.round(r * 100)}%`, r >= 0.5);
      setTimeout(() => { p.scrubbing = false; }, 60);
      return;
    }

    p.u = 0.15 + r * 0.29;
    const pct = Math.round(r * 100);
    const phases = Array.isArray(p.pose.phases) && p.pose.phases.length === 2 ? p.pose.phases : ['Bắt đầu', 'Kết thúc'];
    const lbl = r <= 0.08 ? phases[0] : (r >= 0.92 ? phases[1] : `Soi động tác · ${pct}%`);
    p.manualState = {
      p: r,
      blend: p.pose.kind === 'hold' ? smootherstep(r) : Math.pow(r, 0.78),
      tension: 1,
      label: lbl,
      phaseIdx: r >= 0.5 ? 1 : 0,
      glow: Math.max(0, (r - 0.65) / 0.35),
    };
    renderCanvasFrame(p, p.manualState);
    setTimeout(() => { p.scrubbing = false; }, 60);
  }

  document.addEventListener('visibilitychange', () => {
    for (const p of PLAYERS.values()) {
      if (p.kind === 'video') syncVideoPlayback(p);
      else if (document.visibilityState === 'visible') p.lastTs = performance.now();
    }
    if (document.visibilityState === 'visible') ensureLoop();
  });

  window.APP_POSE = { mountAll, sync, setMode, togglePlay, cycleSpeed, setScrub };
})();
