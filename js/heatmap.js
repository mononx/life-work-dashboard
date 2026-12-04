/* ==========================================================================
   GitHub-Style Activity Heatmap Component (Mobile Touch & Desktop Hover)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  function extractLocalDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    return LWD.utils.formatDateStr(d);
  }

  function buildActivityMap(state) {
    var map = {}; // dateStr -> { habits: n, tasks: n, records: n, total: n }

    function ensure(d) {
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
      if (!map[d]) map[d] = { habits: 0, tasks: 0, records: 0 };
      return map[d];
    }

    (state.habits || []).forEach(function (h) {
      (h.completions || []).forEach(function (d) {
        var bucket = ensure(d);
        if (bucket) bucket.habits += 1;
      });
    });

    (state.tasks || []).forEach(function (t) {
      if (t.status !== 'done') return;
      var d = extractLocalDate(t.completedAt || t.updatedAt);
      var bucket = ensure(d);
      if (bucket) bucket.tasks += 1;
    });

    (state.records || []).forEach(function (r) {
      var bucket = ensure(r.date);
      if (bucket) bucket.records += 1;
    });

    return map;
  }

  function scoreForSource(bucket, source, habitCount) {
    if (!bucket) return 0;
    if (source === 'habits') return bucket.habits;
    if (source === 'work') return bucket.records * 2 + bucket.tasks;
    return bucket.habits + bucket.tasks + bucket.records * 2;
  }

  function levelForScore(score, source, habitCount) {
    if (score <= 0) return 0;
    if (source === 'habits') {
      var denom = Math.max(habitCount || 1, 1);
      var ratio = score / denom;
      if (ratio >= 0.9) return 4;
      if (ratio >= 0.6) return 3;
      if (ratio >= 0.35) return 2;
      return 1;
    }
    if (score >= 6) return 4;
    if (score >= 4) return 3;
    if (score >= 2) return 2;
    return 1;
  }

  function renderHeatmap(mountEl, options) {
    if (!mountEl) return;
    var u = LWD.utils;
    var state = LWD.store.getState();
    var opts = Object.assign({
      months: 12,
      source: 'all', // all | habits | work
      compact: false,
      title: '年度活躍熱力圖',
      showControls: true
    }, options || {});

    var months = opts.months;
    var source = opts.source;
    var today = u.todayStr();
    var activityMap = buildActivityMap(state);
    var habitCount = (state.habits || []).length;

    function draw() {
      var weeksCount = months === 3 ? 14 : (months === 6 ? 26 : 52);
      var todayDate = u.parseDateStr(today);
      var todayDow = todayDate.getDay(); // 0=Sun..6=Sat
      // Align start date to Sunday of the earliest week
      var totalDaysBack = (weeksCount - 1) * 7 + todayDow;
      var startDate = u.addDays(today, -totalDaysBack);

      var cells = [];
      var monthLabels = [];
      var lastMonthSeen = '';
      var activeDays = 0;
      var totalEvents = 0;
      var longestRun = 0;
      var curRun = 0;

      for (var w = 0; w < weeksCount; w++) {
        var weekStart = u.addDays(startDate, w * 7);
        var monthKey = weekStart.slice(0, 7);
        var monthNum = parseInt(weekStart.slice(5, 7), 10);
        if (monthKey !== lastMonthSeen) {
          monthLabels.push({ week: w, label: monthNum + '月' });
          lastMonthSeen = monthKey;
        }
        for (var dow = 0; dow < 7; dow++) {
          var dStr = u.addDays(startDate, w * 7 + dow);
          var isFuture = dStr > today;
          var bucket = activityMap[dStr] || { habits: 0, tasks: 0, records: 0 };
          var score = isFuture ? 0 : scoreForSource(bucket, source, habitCount);
          var lvl = isFuture ? -1 : levelForScore(score, source, habitCount);

          if (!isFuture) {
            if (score > 0) {
              activeDays++;
              totalEvents += (source === 'habits' ? bucket.habits : (source === 'work' ? bucket.tasks + bucket.records : bucket.habits + bucket.tasks + bucket.records));
              curRun++;
              if (curRun > longestRun) longestRun = curRun;
            } else {
              curRun = 0;
            }
          }

          cells.push({
            date: dStr,
            isFuture: isFuture,
            isToday: dStr === today,
            level: lvl,
            bucket: bucket,
            score: score
          });
        }
      }

      var monthColMap = {};
      monthLabels.forEach(function (m) { monthColMap[m.week] = m.label; });

      var todayBucket = activityMap[today] || { habits: 0, tasks: 0, records: 0 };
      function formatDetailText(dStr, b) {
        var wd = u.getWeekdayZh(dStr);
        var parts = [];
        if (b.habits > 0) parts.push('習慣打卡 ' + b.habits + ' 項');
        if (b.tasks > 0) parts.push('完成任務 ' + b.tasks + ' 項');
        if (b.records > 0) parts.push('工作 Record ' + b.records + ' 篇');
        return dStr + '（週' + wd + '）：' + (parts.length ? parts.join('・') : '無活動紀錄');
      }

      mountEl.innerHTML =
        '<section class="surface-panel heatmap-panel">' +
          '<div class="panel-header" style="flex-wrap:wrap;gap:10px;">' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<h2 class="panel-title">' + u.icon('calendar', 15) + ' ' + u.escapeHtml(opts.title) + '</h2>' +
              '<span class="badge badge-neutral tabular">活躍 ' + activeDays + ' 天・累計 ' + totalEvents + ' 次・最長連續 ' + longestRun + ' 天</span>' +
            '</div>' +
            (opts.showControls
              ? '<div class="heatmap-controls">' +
                  '<div class="segmented">' +
                    '<button type="button" class="segmented-btn ' + (source === 'all' ? 'active' : '') + '" data-hm-source="all">綜合</button>' +
                    '<button type="button" class="segmented-btn ' + (source === 'habits' ? 'active' : '') + '" data-hm-source="habits">習慣</button>' +
                    '<button type="button" class="segmented-btn ' + (source === 'work' ? 'active' : '') + '" data-hm-source="work">工作</button>' +
                  '</div>' +
                  '<div class="segmented">' +
                    '<button type="button" class="segmented-btn ' + (months === 3 ? 'active' : '') + '" data-hm-months="3">3 個月</button>' +
                    '<button type="button" class="segmented-btn ' + (months === 6 ? 'active' : '') + '" data-hm-months="6">6 個月</button>' +
                    '<button type="button" class="segmented-btn ' + (months === 12 ? 'active' : '') + '" data-hm-months="12">12 個月</button>' +
                  '</div>' +
                '</div>'
              : (opts.headerActionHtml || '')) +
          '</div>' +
          '<div class="panel-body">' +
            '<div class="heatmap-scroll" id="hm-scroll">' +
              '<div class="heatmap-inner">' +
                '<div class="heatmap-months" style="grid-template-columns: 24px repeat(' + weeksCount + ', 13px);">' +
                  '<span></span>' +
                  Array.from({ length: weeksCount }).map(function (_, w) {
                    return '<span class="heatmap-month-label">' + (monthColMap[w] || '') + '</span>';
                  }).join('') +
                '</div>' +
                '<div class="heatmap-body">' +
                  '<div class="heatmap-weekdays">' +
                    '<span></span><span>一</span><span></span><span>三</span><span></span><span>五</span><span></span>' +
                  '</div>' +
                  '<div class="heatmap-grid" style="grid-template-columns: repeat(' + weeksCount + ', 13px);">' +
                    cells.map(function (c) {
                      if (c.isFuture) {
                        return '<span class="hm-cell hm-future" aria-hidden="true"></span>';
                      }
                      var tip = formatDetailText(c.date, c.bucket);
                      return (
                        '<button type="button" class="hm-cell hm-lvl-' + c.level + (c.isToday ? ' hm-today' : '') + '" ' +
                          'data-hm-date="' + c.date + '" ' +
                          'data-hm-detail="' + u.escapeHtml(tip) + '" ' +
                          'title="' + u.escapeHtml(tip) + '" ' +
                          'aria-label="' + u.escapeHtml(tip) + '"></button>'
                      );
                    }).join('') +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="heatmap-footer">' +
              '<div class="heatmap-detail-text" id="hm-detail-text">' + u.escapeHtml(formatDetailText(today, todayBucket)) + '</div>' +
              '<div class="heatmap-legend" aria-label="活躍強度圖例">' +
                '<span>少</span>' +
                '<span class="hm-cell hm-lvl-0"></span>' +
                '<span class="hm-cell hm-lvl-1"></span>' +
                '<span class="hm-cell hm-lvl-2"></span>' +
                '<span class="hm-cell hm-lvl-3"></span>' +
                '<span class="hm-cell hm-lvl-4"></span>' +
                '<span>多</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>';

      // Auto-scroll horizontally to the rightmost (latest week / today) on narrow screens
      var scroller = mountEl.querySelector('#hm-scroll');
      if (scroller) {
        scroller.scrollLeft = scroller.scrollWidth;
      }

      var detailEl = mountEl.querySelector('#hm-detail-text');
      mountEl.querySelectorAll('.hm-cell[data-hm-detail]').forEach(function (cell) {
        var showDetail = function () {
          if (detailEl) detailEl.textContent = cell.getAttribute('data-hm-detail');
          mountEl.querySelectorAll('.hm-cell.hm-selected').forEach(function (c) { c.classList.remove('hm-selected'); });
          cell.classList.add('hm-selected');
        };
        cell.addEventListener('mouseenter', showDetail);
        cell.addEventListener('click', showDetail);
      });

      mountEl.querySelectorAll('[data-hm-source]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          source = btn.getAttribute('data-hm-source');
          draw();
        });
      });

      mountEl.querySelectorAll('[data-hm-months]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          months = parseInt(btn.getAttribute('data-hm-months'), 10) || 12;
          draw();
        });
      });
    }

    draw();
  }

  LWD.heatmap = {
    render: renderHeatmap
  };
})(window);
