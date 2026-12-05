/* ==========================================================================
   Utility Helpers, Date Logic, SVG Icons & Toast Notifications
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  const WEEKDAYS_ZH = ['日', '一', '二', '三', '四', '五', '六'];

  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/>',
    'check-square': '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m8.5 12 2.4 2.4 4.8-5"/>',
    'book-open': '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v17H4.5A2.5 2.5 0 0 0 2 22V5.5Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v17h7.5a2.5 2.5 0 0 1 2.5 2V5.5Z"/>',
    flame: '<path d="M12 2.5c.8 3.2 4.5 5 4.5 9.2a4.5 4.5 0 0 1-9 0c0-1.6.6-3.1 1.6-4.2.2 1.3 1 2 1.8 2.2-.3-2.5.4-5.2 1.1-7.2Z"/>',
    lightbulb: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.7.5 1.1 1.3 1.2 2.1h4.6c.1-.8.5-1.6 1.2-2.1A6 6 0 0 0 12 3Z"/>',
    'file-text': '<path d="M14.5 2.5H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-5.5-5.5Z"/><path d="M14 2.5V8h5.5"/><path d="M8 13h8"/><path d="M8 17h5"/>',
    cloud: '<path d="M17.5 19H7a4.5 4.5 0 0 1-.8-8.9A6 6 0 0 1 17.8 8.5 3.8 3.8 0 0 1 17.5 19Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11Z"/>',
    plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    pin: '<path d="m15 4 5 5-3.5 3.5.5 4.5-3-3-4.5 4.5L5 20l1.5-4.5L11 11l-3-3 4.5.5L15 4Z"/>',
    'arrow-right': '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    'chevron-left': '<path d="m15 18-6-6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M16 2.5v4"/><path d="M8 2.5v4"/><path d="M3 9.5h18"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 20h16"/>',
    upload: '<path d="M12 15V3"/><path d="m7 8 5-5 5 5"/><path d="M4 20h16"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    sparkles: '<path d="m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8-4.8-1.7 4.8-1.7L12 3Z"/><path d="M5 18l.8 2.2L8 21l-2.2.8L5 24l-.8-2.2L2 21l2.2-.8L5 18Z"/>',
    'external-link': '<path d="M14 3h7v7"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    'eye-off': '<path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.5 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9"/><path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.2 3.2"/><path d="m2 2 20 20"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.3 4.6-4.8"/>',
    'list-plus': '<path d="M11 12H3"/><path d="M16 6H3"/><path d="M16 18H3"/><path d="M18 9v6"/><path d="M21 12h-6"/>',
    award: '<circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5 7 22l5-2.5L17 22l-1.5-8.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    bell: '<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4s2-1.5 2-6.5"/><path d="M10 19.5a2 2 0 0 0 4 0"/>',
    columns: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="11" rx="1.5"/><rect x="16" y="4" width="5" height="14" rx="1.5"/>',
    list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    'credit-card': '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'list-checks': '<path d="m3 7 2 2 4-4"/><path d="m3 17 2 2 4-4"/><path d="M13 7h8"/><path d="M13 12h8"/><path d="M13 17h8"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    shield: '<path d="M12 2.5 4.5 5.5v6c0 5 3.2 8.7 7.5 10 4.3-1.3 7.5-5 7.5-10v-6L12 2.5Z"/><path d="m9 12 2 2 4-4"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
    'wifi-off': '<path d="M2 2l20 20"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.8a15 15 0 0 1 4.2-2.6"/><path d="M10.7 5a15 15 0 0 1 11.3 3.8"/><path d="M5 12.6a10 10 0 0 1 5.2-2.5"/><path d="M12 20h.01"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>'
  };

  function icon(name, size) {
    var s = size || 16;
    var path = ICONS[name] || '';
    return (
      '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" ' +
      'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      path + '</svg>'
    );
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    var rand = Math.random().toString(36).slice(2, 8);
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + rand;
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatDateStr(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function todayStr() {
    return formatDateStr(new Date());
  }

  function parseDateStr(str) {
    if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
    var parts = str.split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function dateStrToDayIndex(str) {
    var parts = str.split('-').map(Number);
    return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
  }

  function addDays(dateStr, delta) {
    var d = parseDateStr(dateStr) || new Date();
    d.setDate(d.getDate() + delta);
    return formatDateStr(d);
  }

  function diffDays(fromStr, toStr) {
    if (!fromStr || !toStr) return null;
    return dateStrToDayIndex(toStr) - dateStrToDayIndex(fromStr);
  }

  function getWeekdayZh(dateStr) {
    var d = parseDateStr(dateStr);
    if (!d) return '';
    return WEEKDAYS_ZH[d.getDay()];
  }

  function formatZhFullDate(dateStr) {
    var d = parseDateStr(dateStr) || new Date();
    return (
      d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日 星期' +
      WEEKDAYS_ZH[d.getDay()]
    );
  }

  function formatShortMD(dateStr) {
    if (!dateStr) return '';
    var parts = dateStr.split('-');
    return parts.length === 3 ? parts[1] + '/' + parts[2] : dateStr;
  }

  function getGreetingZh() {
    var h = new Date().getHours();
    if (h < 6) return '夜深了，注意休息';
    if (h < 12) return '早安，開啟專注的一天';
    if (h < 18) return '午安，保持穩定節奏';
    return '晚安，回顧今日收穫';
  }

  function formatDueInfo(dueDate, isDone) {
    if (!dueDate) return null;
    var diff = diffDays(todayStr(), dueDate);
    if (isDone) {
      return { text: dueDate, cls: 'badge-neutral', isOverdue: false, isToday: false };
    }
    if (diff < 0) {
      return { text: '已逾期 ' + Math.abs(diff) + ' 天 (' + formatShortMD(dueDate) + ')', cls: 'badge-rose', isOverdue: true, isToday: false };
    }
    if (diff === 0) {
      return { text: '今天到期', cls: 'badge-amber', isOverdue: false, isToday: true };
    }
    if (diff === 1) {
      return { text: '明天到期', cls: 'badge-amber', isOverdue: false, isToday: false };
    }
    if (diff <= 3) {
      return { text: diff + ' 天後 (' + formatShortMD(dueDate) + ')', cls: 'badge-blue', isOverdue: false, isToday: false };
    }
    return { text: dueDate, cls: 'badge-neutral', isOverdue: false, isToday: false };
  }

  function getWeekRange(offsetWeeks) {
    var now = new Date();
    var day = now.getDay(); // 0=Sun..6=Sat
    var diffToMon = (day === 0 ? -6 : 1 - day) + (offsetWeeks || 0) * 7;
    var mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
    var sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
    var today = todayStr();
    var endStr = formatDateStr(sun);
    if (!offsetWeeks && endStr > today) {
      endStr = today;
    }
    return { start: formatDateStr(mon), end: endStr };
  }

  function getMonthRange(offsetMonths) {
    var now = new Date();
    var target = new Date(now.getFullYear(), now.getMonth() + (offsetMonths || 0), 1);
    var first = new Date(target.getFullYear(), target.getMonth(), 1);
    var last = new Date(target.getFullYear(), target.getMonth() + 1, 0);
    return { start: formatDateStr(first), end: formatDateStr(last) };
  }

  function formatRelativeTime(iso) {
    if (!iso) return '尚未同步';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
    if (diffSec < 15) return '剛剛';
    if (diffSec < 60) return diffSec + ' 秒前';
    var diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return diffMin + ' 分鐘前';
    var diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return diffHr + ' 小時前';
    return formatDateStr(d) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function parseTags(raw) {
    if (Array.isArray(raw)) {
      return Array.from(new Set(raw.map(function (t) { return String(t).replace(/^#/, '').trim(); }).filter(Boolean)));
    }
    if (!raw) return [];
    return Array.from(
      new Set(
        String(raw)
          .split(/[,，、\s]+/)
          .map(function (t) { return t.replace(/^#/, '').trim(); })
          .filter(Boolean)
      )
    );
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var ctx = this;
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(ctx, args);
      }, wait);
    };
  }

  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  function downloadFile(filename, content, mimeType) {
    var blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
  }

  function toast(message, type, action) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');

    var dot = document.createElement('span');
    dot.className = 'toast-dot';
    el.appendChild(dot);

    var msg = document.createElement('span');
    msg.className = 'toast-msg';
    msg.textContent = message;
    el.appendChild(msg);

    if (action && action.label && typeof action.onClick === 'function') {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toast-action';
      btn.textContent = action.label;
      btn.addEventListener('click', function () {
        action.onClick();
        el.remove();
      });
      el.appendChild(btn);
    }

    container.appendChild(el);
    setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'opacity 160ms ease, transform 160ms ease';
      setTimeout(function () {
        el.remove();
      }, 170);
    }, action ? 4500 : 3000);
  }

  LWD.utils = {
    icon: icon,
    escapeHtml: escapeHtml,
    uid: uid,
    todayStr: todayStr,
    formatDateStr: formatDateStr,
    parseDateStr: parseDateStr,
    dateStrToDayIndex: dateStrToDayIndex,
    addDays: addDays,
    diffDays: diffDays,
    getWeekdayZh: getWeekdayZh,
    formatZhFullDate: formatZhFullDate,
    formatShortMD: formatShortMD,
    getGreetingZh: getGreetingZh,
    formatDueInfo: formatDueInfo,
    getWeekRange: getWeekRange,
    getMonthRange: getMonthRange,
    formatRelativeTime: formatRelativeTime,
    parseTags: parseTags,
    debounce: debounce,
    copyToClipboard: copyToClipboard,
    downloadFile: downloadFile,
    toast: toast
  };
})(window);
