/* ==========================================================================
   View: Habit Tracker (習慣追蹤打卡 7 天互動矩陣與連續天數統計)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});
  var weekOffset = 0; // 0 = rolling 7 days ending today, -1 = previous 7 days, etc.

  var HABIT_COLORS = [
    { value: '#059669', label: '翡翠綠' },
    { value: '#2563eb', label: '鈷藍色' },
    { value: '#d97706', label: '琥珀橘' },
    { value: '#e11d48', label: '玫瑰紅' },
    { value: '#475569', label: '石墨灰' }
  ];

  function openHabitEditor(existingHabit) {
    var u = LWD.utils;
    var isEdit = Boolean(existingHabit);
    var h = existingHabit || {
      name: '',
      category: '生活',
      color: '#059669'
    };

    LWD.modals.open({
      title: isEdit ? '編輯習慣項目' : '新增習慣追蹤',
      bodyHtml:
        '<form id="habit-editor-form">' +
          '<div class="form-group">' +
            '<label class="form-label" for="hf-name">習慣名稱 *</label>' +
            '<input type="text" class="input" id="hf-name" required placeholder="例如：每日閱讀 30 分鐘、早起喝水" value="' + u.escapeHtml(h.name) + '">' +
          '</div>' +
          '<div class="form-row">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="hf-cat">分類</label>' +
              '<select class="select" id="hf-cat">' +
                ['健康', '工作', '學習', '生活'].map(function (c) {
                  return '<option value="' + c + '" ' + (h.category === c ? 'selected' : '') + '>' + c + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="hf-color">標記色</label>' +
              '<select class="select" id="hf-color">' +
                HABIT_COLORS.map(function (c) {
                  return '<option value="' + c.value + '" ' + (h.color === c.value ? 'selected' : '') + '>' + c.label + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="habit-editor-form" class="btn btn-primary">' + (isEdit ? '儲存變更' : '建立習慣') + '</button>',
      onMount: function (root) {
        root.querySelector('#habit-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var name = root.querySelector('#hf-name').value.trim();
          if (!name) return;
          var payload = {
            name: name,
            category: root.querySelector('#hf-cat').value,
            color: root.querySelector('#hf-color').value
          };
          if (isEdit) {
            LWD.store.updateHabit(existingHabit.id, payload);
            u.toast('已更新習慣項目', 'success');
          } else {
            LWD.store.addHabit(payload);
            u.toast('已建立新習慣', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  function render(container) {
    var u = LWD.utils;
    var store = LWD.store;
    var habits = store.getState().habits;
    var today = u.todayStr();

    // Build 7-day window
    var endDate = u.addDays(today, weekOffset * 7);
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var dStr = u.addDays(endDate, -i);
      days.push({
        date: dStr,
        md: u.formatShortMD(dStr),
        weekday: '週' + u.getWeekdayZh(dStr),
        isToday: dStr === today,
        isFuture: dStr > today
      });
    }

    // Aggregate Stats
    var statsList = habits.map(function (h) {
      return { habit: h, stats: store.getHabitStats(h) };
    });
    var doneTodayCount = statsList.filter(function (s) { return s.stats.doneToday; }).length;
    var maxCurrentStreak = statsList.reduce(function (m, s) { return Math.max(m, s.stats.currentStreak); }, 0);
    var maxBestStreak = statsList.reduce(function (m, s) { return Math.max(m, s.stats.bestStreak); }, 0);

    var totalPossibleWindow = habits.length * 7;
    var totalCheckedWindow = 0;
    habits.forEach(function (h) {
      var set = new Set(h.completions || []);
      days.forEach(function (d) {
        if (set.has(d.date)) totalCheckedWindow++;
      });
    });
    var windowRate = totalPossibleWindow > 0 ? Math.round((totalCheckedWindow / totalPossibleWindow) * 100) : 0;

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">習慣追蹤打卡</h1>' +
          '<p class="page-subtitle">點擊 7 天矩陣方格即可打卡，系統自動追蹤連續天數（Streak）與歷史最佳紀錄。</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-primary" id="habit-new-btn">' + u.icon('plus', 15) + ' 新增習慣</button>' +
        '</div>' +
      '</div>' +

      '<section class="habit-summary-row" aria-label="習慣統計摘要">' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>今日完成進度</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + doneTodayCount + '<span style="font-size:15px;font-weight:500;color:var(--text-tertiary);"> / ' + habits.length + '</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>目前區間達成率</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + windowRate + '<span style="font-size:15px;font-weight:500;color:var(--text-tertiary);">%</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>最長進行中連續</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + maxCurrentStreak + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">天</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>歷史最佳紀錄</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + maxBestStreak + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">天</span></div>' +
        '</div>' +
      '</section>' +

      '<div class="toolbar" style="justify-content:space-between;">' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          '<button type="button" class="btn btn-secondary btn-sm" id="habit-prev-week">' + u.icon('chevron-left', 14) + ' 前 7 天</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="habit-this-week" ' + (weekOffset === 0 ? 'disabled' : '') + '>回到近 7 天</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="habit-next-week" ' + (weekOffset >= 0 ? 'disabled' : '') + '>後 7 天 ' + u.icon('chevron-right', 14) + '</button>' +
        '</div>' +
        '<span class="form-hint mono">' + days[0].date + ' ～ ' + days[6].date + '</span>' +
      '</div>' +

      (habits.length === 0
        ? '<div class="surface-panel"><div class="empty-state">' +
            '<div class="empty-state-icon">' + u.icon('flame', 18) + '</div>' +
            '<p class="empty-state-title">尚未建立任何追蹤習慣</p>' +
            '<p class="empty-state-desc">從 2～4 個每天容易執行的小習慣開始，累積複利效應。</p>' +
            '<button type="button" class="btn btn-primary btn-sm" id="habit-empty-add">' + u.icon('plus', 14) + ' 建立第一個習慣</button>' +
          '</div></div>'
        : '<div class="habit-matrix-wrap">' +
            '<table class="habit-matrix">' +
              '<thead>' +
                '<tr>' +
                  '<th class="col-habit">習慣項目</th>' +
                  days.map(function (d) {
                    return (
                      '<th class="' + (d.isToday ? 'is-today' : '') + '">' +
                        '<div class="day-col-head">' +
                          '<span>' + d.weekday + '</span>' +
                          '<span class="day-col-date">' + d.md + '</span>' +
                          (d.isToday ? '<span class="today-pill">今天</span>' : '') +
                        '</div>' +
                      '</th>'
                    );
                  }).join('') +
                  '<th>連續</th>' +
                  '<th>最佳</th>' +
                  '<th>操作</th>' +
                '</tr>' +
              '</thead>' +
              '<tbody>' +
                statsList.map(function (item) {
                  var h = item.habit;
                  var st = item.stats;
                  var set = new Set(h.completions || []);
                  return (
                    '<tr>' +
                      '<td class="col-habit">' +
                        '<div class="habit-name-cell">' +
                          '<span class="habit-color-dot" style="background:' + u.escapeHtml(h.color) + ';"></span>' +
                          '<div>' +
                            '<div class="habit-name-text">' + u.escapeHtml(h.name) + '</div>' +
                            '<div class="habit-cat-text">' + u.escapeHtml(h.category) + '・累計 ' + st.totalCount + ' 次</div>' +
                          '</div>' +
                        '</div>' +
                      '</td>' +
                      days.map(function (d) {
                        var isChecked = set.has(d.date);
                        return (
                          '<td>' +
                            '<button type="button" class="habit-cell-btn ' + (isChecked ? 'checked' : '') + (d.isFuture ? ' is-future' : '') + '" ' +
                              (d.isFuture ? 'disabled ' : '') +
                              'data-toggle-habit="' + u.escapeHtml(h.id) + '" data-habit-date="' + u.escapeHtml(d.date) + '" ' +
                              'title="' + u.escapeHtml(h.name + ' (' + d.date + ')') + '" ' +
                              'aria-label="' + u.escapeHtml(h.name + ' ' + d.date + (isChecked ? ' 已完成' : ' 未完成')) + '">' +
                              u.icon('check', 15) +
                            '</button>' +
                          '</td>'
                        );
                      }).join('') +
                      '<td><span class="streak-num ' + (st.currentStreak >= 3 ? 'hot' : '') + '">' + st.currentStreak + '天</span></td>' +
                      '<td><span class="streak-num" style="color:var(--text-secondary);">' + st.bestStreak + '天</span></td>' +
                      '<td>' +
                        '<div style="display:inline-flex;gap:2px;">' +
                          '<button type="button" class="icon-btn" data-edit-habit="' + u.escapeHtml(h.id) + '" title="編輯習慣" aria-label="編輯習慣">' + u.icon('edit', 14) + '</button>' +
                          '<button type="button" class="icon-btn danger" data-del-habit="' + u.escapeHtml(h.id) + '" title="刪除習慣" aria-label="刪除習慣">' + u.icon('trash', 14) + '</button>' +
                        '</div>' +
                      '</td>' +
                    '</tr>'
                  );
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>') +
      '<div id="habits-heatmap-mount" style="margin-top:22px;"></div>';

    // Render GitHub-style Annual Activity Heatmap
    var hmMount = container.querySelector('#habits-heatmap-mount');
    if (hmMount && LWD.heatmap) {
      var isNarrow = window.innerWidth <= 640;
      LWD.heatmap.render(hmMount, {
        months: isNarrow ? 6 : 12,
        source: 'all',
        title: '年度活躍熱力圖（習慣・任務・工作 Record）',
        showControls: true
      });
    }

    // Bind events
    container.querySelector('#habit-new-btn').addEventListener('click', function () {
      openHabitEditor(null);
    });
    var emptyAdd = container.querySelector('#habit-empty-add');
    if (emptyAdd) {
      emptyAdd.addEventListener('click', function () { openHabitEditor(null); });
    }

    container.querySelector('#habit-prev-week').addEventListener('click', function () {
      weekOffset -= 1;
      render(container);
    });
    container.querySelector('#habit-this-week').addEventListener('click', function () {
      weekOffset = 0;
      render(container);
    });
    container.querySelector('#habit-next-week').addEventListener('click', function () {
      if (weekOffset < 0) {
        weekOffset += 1;
        render(container);
      }
    });

    container.querySelectorAll('[data-toggle-habit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-toggle-habit');
        var d = btn.getAttribute('data-habit-date');
        store.toggleHabitDate(id, d);
      });
    });

    container.querySelectorAll('[data-edit-habit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-edit-habit');
        var target = store.getState().habits.find(function (x) { return x.id === id; });
        if (target) openHabitEditor(target);
      });
    });

    container.querySelectorAll('[data-del-habit]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-del-habit');
        var target = store.getState().habits.find(function (x) { return x.id === id; });
        if (!target) return;
        var ok = await LWD.modals.confirm({
          title: '刪除習慣項目',
          message: '確定要刪除「' + target.name + '」及其所有歷史打卡紀錄嗎？',
          confirmText: '刪除',
          danger: true
        });
        if (ok) {
          store.deleteHabit(id);
          u.toast('已刪除習慣項目', 'info');
        }
      });
    });
  }

  LWD.views = LWD.views || {};
  LWD.views.habits = {
    render: render
  };
})(window);
