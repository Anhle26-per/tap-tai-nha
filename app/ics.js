/* Xuất file lịch nhắc giờ tập (.ics) chuẩn RFC 5545, chạy hoàn toàn offline. */
(() => {
  'use strict';

  const pad = n => String(n).padStart(2, '0');

  function cleanDateCompact(isoStr) {
    return String(isoStr || '').replace(/-/g, '');
  }

  function parseTime(timeStr) {
    const m = String(timeStr || '').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return { hh: 18, mm: 0 };
    const hh = Math.min(23, Math.max(0, Number(m[1])));
    const mm = Math.min(59, Math.max(0, Number(m[2])));
    return { hh, mm };
  }

  function todayCompact() {
    const d = new Date();
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  }

  function escapeICS(s) {
    return String(s || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  const ICS_DOW = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

  function findFirstMatchingDate(startISO, endISO, byDays) {
    if (!Array.isArray(byDays) || !byDays.length) return startISO;
    const set = new Set(byDays.map(Number));
    const [sy, sm, sd] = startISO.split('-').map(Number);
    const [ey, em, ed] = endISO.split('-').map(Number);
    const cur = new Date(sy, sm - 1, sd);
    const end = new Date(ey, em - 1, ed);
    for (let i = 0; i < 7 && cur <= end; i++) {
      if (set.has(cur.getDay())) {
        return `${cur.getFullYear()}-${pad(cur.getMonth() + 1)}-${pad(cur.getDate())}`;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return startISO;
  }

  function buildWorkoutICS(opts = {}) {
    const { hh, mm } = parseTime(opts.timeStr || '18:00');
    const rawStart = opts.startDate || `${new Date().getFullYear()}-${pad(new Date().getMonth() + 1)}-${pad(new Date().getDate())}`;
    const rawEnd = opts.endDate || '2027-02-06';
    const safeStartISO = rawStart > rawEnd ? rawEnd : rawStart;
    const hasByDays = Array.isArray(opts.byDays) && opts.byDays.length > 0;
    const firstISO = hasByDays ? findFirstMatchingDate(safeStartISO, rawEnd, opts.byDays) : safeStartISO;
    const safeStart = cleanDateCompact(firstISO);
    const endCompact = cleanDateCompact(rawEnd);
    const rrule = hasByDays
      ? `RRULE:FREQ=WEEKLY;BYDAY=${[...new Set(opts.byDays.map(Number))].filter(n => n >= 0 && n <= 6).map(n => ICS_DOW[n]).join(',')};UNTIL=${endCompact}T235959`
      : `RRULE:FREQ=DAILY;UNTIL=${endCompact}T235959`;
    const durationMin = Number(opts.minutes) > 0 ? Math.round(Number(opts.minutes)) : 45;
    const title = escapeICS(opts.title || 'Tập cùng Tin 🏋️');
    const desc = escapeICS(opts.description || 'Mở app Tập cùng Tin để xem buổi tập hôm nay, ghi tạ và tích đủ đạm/nước.');
    const now = new Date();
    const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
    const dtStart = `${safeStart}T${pad(hh)}${pad(mm)}00`;
    const uid = `tap-den-tet-${safeStart}-${pad(hh)}${pad(mm)}-${hasByDays ? 'w' : 'd'}@tap-tai-nha`;

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Tap den Tet//Workout Reminder//VI',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${dtStart}`,
      `DURATION:PT${durationMin}M`,
      rrule,
      `SUMMARY:${title}`,
      `DESCRIPTION:${desc}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT10M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${title}`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    return lines.join('\r\n') + '\r\n';
  }

  async function downloadWorkoutICS(opts = {}) {
    const ics = buildWorkoutICS(opts);
    const filename = opts.filename || 'nhac-tap-den-tet.ics';
    const file = new File([ics], filename, { type: 'text/calendar;charset=utf-8' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: opts.title || 'Lịch nhắc Tập cùng Tin' });
        return true;
      }
    } catch (e) {
      if (e && e.name === 'AbortError') return false;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  }

  window.APP_ICS = { buildWorkoutICS, downloadWorkoutICS };
})();
