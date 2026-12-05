/* ==========================================================================
   View: Overview Dashboard (總覽首頁)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  function render(container) {
    var u = LWD.utils;
    var store = LWD.store;
    var state = store.getState();
    var today = u.todayStr();
    var monthPrefix = today.slice(0, 7);

    // Metrics
    var activeTasks = state.tasks.filter(function (t) { return t.status !== 'done'; });
    var inProgressCount = state.tasks.filter(function (t) { return t.status === 'in_progress'; }).length;
    var overdueCount = activeTasks.filter(function (t) { return t.dueDate && t.dueDate < today; }).length;

    var habitStats = state.habits.map(function (h) {
      return { habit: h, stats: store.getHabitStats(h) };
    });
    var doneHabitsToday = habitStats.filter(function (item) { return item.stats.doneToday; }).length;
    var maxActiveStreak = habitStats.reduce(function (m, item) { return Math.max(m, item.stats.currentStreak); }, 0);

    var monthRecords = state.records.filter(function (r) { return (r.date || '').indexOf(monthPrefix) === 0; });
    var monthBragCount = monthRecords.filter(function (r) { return r.mode === 'brag'; }).length;
    var monthDailyCount = monthRecords.filter(function (r) { return r.mode === 'daily'; }).length;

    // Reminders / Subscriptions upcoming alerts
    var reminderItems = (state.reminders || [])
      .map(function (r) { return { reminder: r, meta: store.getReminderMeta(r) }; })
      .sort(function (a, b) { return a.meta.daysUntil - b.meta.daysUntil; });
    var alertReminders = reminderItems.filter(function (x) { return x.meta.isWithinAlert; });
    var upcomingPreview = (alertReminders.length > 0 ? alertReminders : reminderItems).slice(0, 4);

    // Focus tasks
    var prioRank = { high: 0, medium: 1, low: 2 };
    var focusTasks = activeTasks
      .slice()
      .sort(function (a, b) {
        var aOver = a.dueDate && a.dueDate < today ? 0 : (a.dueDate === today ? 1 : 2);
        var bOver = b.dueDate && b.dueDate < today ? 0 : (b.dueDate === today ? 1 : 2);
        if (aOver !== bOver) return aOver - bOver;
        if (prioRank[a.priority] !== prioRank[b.priority]) return prioRank[a.priority] - prioRank[b.priority];
        return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
      })
      .slice(0, 6);

    var recentRecords = state.records
      .slice()
      .sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.updatedAt || '').localeCompare(a.updatedAt || ''); })
      .slice(0, 3);

    var previewNotes = state.notes
      .slice()
      .sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || '').localeCompare(a.updatedAt || ''); })
      .slice(0, 3);

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<div class="page-kicker">' + u.escapeHtml(u.formatZhFullDate(today)) + '</div>' +
          '<h1 class="page-title">' + u.escapeHtml(u.getGreetingZh()) + '</h1>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-secondary" id="ov-write-daily">' + u.icon('book-open', 15) + ' 寫今日日誌</button>' +
          '<button type="button" class="btn btn-primary" id="ov-export-report">' + u.icon('file-text', 15) + ' 匯出週報／月報</button>' +
        '</div>' +
      '</div>' +

      '<section class="metrics-strip" aria-label="關鍵指標摘要">' +
        '<button type="button" class="metric-card" data-nav="tasks">' +
          '<span class="metric-label"><span>未完成任務</span>' + u.icon('check-square', 15) + '</span>' +
          '<span class="metric-value">' + activeTasks.length + '</span>' +
          '<span class="metric-sub">' + (overdueCount > 0 ? '<span style="color:var(--accent-rose);">' + overdueCount + ' 項已逾期</span>・' : '') + inProgressCount + ' 項進行中</span>' +
        '</button>' +
        '<button type="button" class="metric-card" data-nav="habits">' +
          '<span class="metric-label"><span>今日習慣打卡</span>' + u.icon('flame', 15) + '</span>' +
          '<span class="metric-value">' + doneHabitsToday + '<span style="font-size:15px;font-weight:500;color:var(--text-tertiary);"> / ' + state.habits.length + '</span></span>' +
          '<span class="metric-sub">最高進行中連續 ' + maxActiveStreak + ' 天</span>' +
        '</button>' +
        '<button type="button" class="metric-card" data-nav="records">' +
          '<span class="metric-label"><span>本月工作 Record</span>' + u.icon('book-open', 15) + '</span>' +
          '<span class="metric-value">' + monthRecords.length + '</span>' +
          '<span class="metric-sub">日誌 ' + monthDailyCount + ' 篇・里程碑 ' + monthBragCount + ' 項</span>' +
        '</button>' +
        '<button type="button" class="metric-card" data-nav="reminders">' +
          '<span class="metric-label"><span>訂閱與倒數提醒</span>' + u.icon('bell', 15) + '</span>' +
          '<span class="metric-value" ' + (alertReminders.length > 0 ? 'style="color:var(--accent-amber);"' : '') + '>' + alertReminders.length + '</span>' +
          '<span class="metric-sub">' + (alertReminders.length > 0 ? '項即將到期提醒' : '共追蹤 ' + reminderItems.length + ' 個項目') + '</span>' +
        '</button>' +
      '</section>' +

      '<div class="overview-grid">' +
        '<div class="overview-col">' +
          // Focus Tasks Panel
          '<section class="surface-panel">' +
            '<div class="panel-header">' +
              '<h2 class="panel-title">焦點待辦任務</h2>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav="tasks">任務與看板 ' + u.icon('arrow-right', 13) + '</button>' +
            '</div>' +
            '<div style="padding:10px 14px;border-bottom:1px solid var(--border-subtle);display:flex;gap:8px;align-items:center;">' +
              '<input type="text" class="input" id="ov-quick-task-input" placeholder="快速新增一筆待辦任務，按 Enter 儲存..." style="height:32px;font-size:13px;">' +
              '<select class="select" id="ov-quick-task-cat" style="width:82px;height:32px;font-size:12.5px;" aria-label="任務分類">' +
                '<option value="work">工作</option>' +
                '<option value="life">生活</option>' +
              '</select>' +
              '<button type="button" class="btn btn-primary btn-sm" id="ov-quick-task-btn" style="height:32px;">新增</button>' +
            '</div>' +
            '<div class="panel-body-flush">' +
              (focusTasks.length === 0
                ? '<div class="empty-state" style="padding:28px 16px;"><p class="empty-state-title">目前沒有待處理的焦點任務</p><p class="empty-state-desc">上方輸入框可直接快速建立任務。</p></div>'
                : '<div class="task-list">' + focusTasks.map(function (t) {
                    var due = u.formatDueInfo(t.dueDate, false);
                    var prioText = t.priority === 'high' ? '高' : (t.priority === 'medium' ? '中' : '低');
                    var subs = Array.isArray(t.subtasks) ? t.subtasks : [];
                    var subDone = subs.filter(function (s) { return s.done; }).length;
                    var recurMap = { daily: '每日', weekly: '每週', monthly: '每月' };
                    return (
                      '<div class="task-row">' +
                        '<button type="button" class="task-check-btn ' + (t.status === 'in_progress' ? 'in-progress' : '') + '" data-ov-toggle-task="' + u.escapeHtml(t.id) + '" title="標記為已完成" aria-label="切換任務狀態">' +
                          (t.status === 'in_progress' ? u.icon('clock', 12) : u.icon('check', 12)) +
                        '</button>' +
                        '<div class="task-main">' +
                          '<div class="task-title-line">' +
                            '<span class="task-title">' + u.escapeHtml(t.title) + '</span>' +
                          '</div>' +
                          '<div class="task-meta">' +
                            '<span class="badge ' + (t.category === 'work' ? 'badge-blue' : 'badge-green') + '">' + (t.category === 'work' ? '工作' : '生活') + '</span>' +
                            '<span class="badge badge-neutral"><span class="priority-dot priority-' + t.priority + '"></span>' + prioText + '</span>' +
                            (t.status === 'in_progress' ? '<span class="badge badge-amber">進行中</span>' : '') +
                            (due ? '<span class="badge ' + due.cls + '">' + u.escapeHtml(due.text) + '</span>' : '') +
                            (t.recurrence && t.recurrence !== 'none' ? '<span class="badge badge-blue">' + u.icon('repeat', 11) + ' ' + recurMap[t.recurrence] + '</span>' : '') +
                            (subs.length > 0 ? '<span class="badge badge-neutral tabular">' + u.icon('list-checks', 11) + ' ' + subDone + '/' + subs.length + '</span>' : '') +
                          '</div>' +
                        '</div>' +
                      '</div>'
                    );
                  }).join('') + '</div>') +
            '</div>' +
          '</section>' +

          // Quarterly OKR Compact Panel
          '<section class="surface-panel">' +
            '<div class="panel-header">' +
              '<h2 class="panel-title">' + u.icon('target', 14) + ' 季度目標 OKR 進度</h2>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav="okr">全部目標 ' + u.icon('arrow-right', 13) + '</button>' +
            '</div>' +
            '<div class="panel-body-flush">' +
              ((state.objectives || []).length === 0
                ? '<div class="empty-state" style="padding:24px 16px;"><p class="empty-state-desc" style="margin:0;">尚未建立季度目標 OKR</p></div>'
                : (state.objectives || []).slice(0, 3).map(function (obj) {
                    var pct = store.getObjectiveProgress(obj);
                    return (
                      '<div class="okr-mini-row" data-nav="okr">' +
                        '<div class="okr-mini-top">' +
                          '<div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
                            '<span class="badge ' + (obj.category === 'work' ? 'badge-blue' : 'badge-green') + '">' + (obj.category === 'work' ? '工作' : '生活') + '</span>' +
                            '<span class="task-title" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + u.escapeHtml(obj.title) + '</span>' +
                          '</div>' +
                          '<span class="mono" style="font-size:12px;font-weight:600;color:var(--text-primary);flex-shrink:0;">' + pct + '%</span>' +
                        '</div>' +
                        '<div class="okr-progress-track" style="margin-top:7px;height:5px;">' +
                          '<div class="okr-progress-fill" style="width:' + pct + '%;"></div>' +
                        '</div>' +
                      '</div>'
                    );
                  }).join('')) +
            '</div>' +
          '</section>' +

          // Recent Work Records Panel
          '<section class="surface-panel">' +
            '<div class="panel-header">' +
              '<h2 class="panel-title">近期工作 Record</h2>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav="records">進入專區 ' + u.icon('arrow-right', 13) + '</button>' +
            '</div>' +
            '<div class="panel-body-flush">' +
              (recentRecords.length === 0
                ? '<div class="empty-state" style="padding:28px 16px;"><p class="empty-state-title">尚未建立任何工作 Record</p><p class="empty-state-desc">記錄 Daily Log 或 Brag Doc 成果里程碑，月底一鍵生成報告。</p></div>'
                : recentRecords.map(function (r) {
                    var summary = r.mode === 'brag'
                      ? (r.fields.impact || r.fields.deliverables || r.fields.context)
                      : (r.fields.done || r.fields.tomorrow || r.fields.blockers);
                    return (
                      '<div class="task-row" style="cursor:pointer;" data-nav="records">' +
                        '<div class="task-main">' +
                          '<div class="task-title-line">' +
                            '<span class="badge ' + (r.mode === 'brag' ? 'badge-amber' : 'badge-blue') + '">' + (r.mode === 'brag' ? 'Brag Doc' : 'Daily Log') + '</span>' +
                            '<span class="record-date">' + u.escapeHtml(r.date) + '</span>' +
                            '<span class="task-title">' + u.escapeHtml(r.title) + '</span>' +
                          '</div>' +
                          (summary ? '<p class="task-desc">' + u.escapeHtml(summary) + '</p>' : '') +
                        '</div>' +
                      '</div>'
                    );
                  }).join('')) +
            '</div>' +
          '</section>' +
        '</div>' +

        '<div class="overview-col">' +
          // Upcoming Subscriptions & Countdown Alerts Panel
          '<section class="surface-panel">' +
            '<div class="panel-header">' +
              '<h2 class="panel-title">' + u.icon('bell', 14) + ' ' + (alertReminders.length > 0 ? '即將到期提醒' : '訂閱與倒數日程') + '</h2>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav="reminders">全部管理 ' + u.icon('arrow-right', 13) + '</button>' +
            '</div>' +
            '<div class="panel-body-flush">' +
              (upcomingPreview.length === 0
                ? '<div class="empty-state" style="padding:22px 16px;"><p class="empty-state-desc" style="margin:0;">尚未設定訂閱續費或重要倒數日期</p></div>'
                : upcomingPreview.map(function (x) {
                    var r = x.reminder;
                    var m = x.meta;
                    return (
                      '<div class="habit-today-row" style="cursor:pointer;" data-nav="reminders">' +
                        '<div style="min-width:0;">' +
                          '<div class="habit-name-text" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + u.escapeHtml(r.title) + '</div>' +
                          '<div class="habit-cat-text mono">' + u.escapeHtml(m.effectiveDate) + (r.type === 'subscription' && r.amount > 0 ? '・' + u.escapeHtml(r.currency) + ' ' + Number(r.amount).toLocaleString() : '・' + u.escapeHtml(r.category)) + '</div>' +
                        '</div>' +
                        '<span class="badge ' + m.badgeCls + ' tabular">' + u.escapeHtml(m.countdownLabel) + '</span>' +
                      '</div>'
                    );
                  }).join('')) +
            '</div>' +
          '</section>' +

          // Today's Habit Check-in Panel
          '<section class="surface-panel">' +
            '<div class="panel-header">' +
              '<h2 class="panel-title">今日習慣打卡</h2>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav="habits">7 天矩陣 ' + u.icon('arrow-right', 13) + '</button>' +
            '</div>' +
            '<div class="panel-body-flush">' +
              (habitStats.length === 0
                ? '<div class="empty-state" style="padding:28px 16px;"><p class="empty-state-title">尚未建立習慣項目</p></div>'
                : habitStats.map(function (item) {
                    var h = item.habit;
                    var st = item.stats;
                    return (
                      '<div class="habit-today-row">' +
                        '<div class="habit-today-left">' +
                          '<button type="button" class="habit-cell-btn ' + (st.doneToday ? 'checked' : '') + '" data-ov-toggle-habit="' + u.escapeHtml(h.id) + '" style="width:28px;height:28px;" aria-label="打卡 ' + u.escapeHtml(h.name) + '">' +
                            u.icon('check', 14) +
                          '</button>' +
                          '<div style="min-width:0;">' +
                            '<div class="habit-name-text" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + u.escapeHtml(h.name) + '</div>' +
                            '<div class="habit-cat-text">' + u.escapeHtml(h.category) + '・近 7 天 ' + st.last7Count + '/7</div>' +
                          '</div>' +
                        '</div>' +
                        '<span class="badge ' + (st.currentStreak > 0 ? 'badge-green' : 'badge-neutral') + ' tabular">' + st.currentStreak + ' 天</span>' +
                      '</div>'
                    );
                  }).join('')) +
            '</div>' +
          '</section>' +

          // Quick Note Capture & Pinned Notes Panel
          '<section class="surface-panel">' +
            '<div class="panel-header">' +
              '<h2 class="panel-title">快速筆記與置頂靈感</h2>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-nav="notes">收集箱 ' + u.icon('arrow-right', 13) + '</button>' +
            '</div>' +
            '<div class="panel-body" style="border-bottom:1px solid var(--border-subtle);">' +
              '<textarea class="textarea" id="ov-quick-note-input" placeholder="記下剛浮現的靈感或備忘..." style="min-height:62px;margin-bottom:8px;"></textarea>' +
              '<div style="display:flex;justify-content:flex-end;">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="ov-quick-note-btn">' + u.icon('plus', 13) + ' 存入收集箱</button>' +
              '</div>' +
            '</div>' +
            '<div class="panel-body-flush">' +
              (previewNotes.length === 0
                ? '<div class="empty-state" style="padding:22px 16px;"><p class="empty-state-desc" style="margin:0;">收集箱目前是空的</p></div>'
                : previewNotes.map(function (n) {
                    return (
                      '<div class="task-row" style="cursor:pointer;" data-nav="notes">' +
                        '<div class="task-main">' +
                          '<div class="task-title-line">' +
                            (n.pinned ? '<span class="badge badge-amber">置頂</span>' : '') +
                            '<span class="task-title">' + u.escapeHtml(n.title || n.content.split('\n')[0].slice(0, 36)) + '</span>' +
                          '</div>' +
                          '<p class="task-desc">' + u.escapeHtml(n.content) + '</p>' +
                        '</div>' +
                      '</div>'
                    );
                  }).join('')) +
            '</div>' +
          '</section>' +
        '</div>' +
      '</div>' +

      '<div id="ov-heatmap-mount" style="margin-top:20px;"></div>';

    // Render compact 6-month Activity Heatmap on Overview
    var ovHm = container.querySelector('#ov-heatmap-mount');
    if (ovHm && LWD.heatmap) {
      LWD.heatmap.render(ovHm, {
        months: 6,
        source: 'all',
        title: '近期活躍熱力圖',
        showControls: true
      });
    }

    // Bind events
    container.querySelectorAll('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function () {
        LWD.app.navigate(el.getAttribute('data-nav'));
      });
    });

    container.querySelector('#ov-export-report').addEventListener('click', function () {
      LWD.modals.openReportModal();
    });

    container.querySelector('#ov-write-daily').addEventListener('click', function () {
      LWD.app.navigate('records');
      setTimeout(function () {
        if (LWD.views.records && LWD.views.records.openEditor) {
          LWD.views.records.openEditor('daily');
        }
      }, 40);
    });

    var quickTaskInput = container.querySelector('#ov-quick-task-input');
    var quickTaskCat = container.querySelector('#ov-quick-task-cat');
    function submitQuickTask() {
      var val = quickTaskInput.value.trim();
      if (!val) return;
      store.addTask({ title: val, category: quickTaskCat.value, priority: 'medium', status: 'todo' });
      u.toast('已新增待辦任務', 'success');
    }
    container.querySelector('#ov-quick-task-btn').addEventListener('click', submitQuickTask);
    quickTaskInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        submitQuickTask();
      }
    });

    container.querySelectorAll('[data-ov-toggle-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-ov-toggle-task');
        var before = store.getState().tasks.find(function (x) { return x.id === id; });
        var wasRecurUnspawned = before && before.status !== 'done' && before.recurrence !== 'none' && !before.recurrenceSpawned;
        store.toggleTaskDone(id);
        if (!wasRecurUnspawned) u.toast('任務已完成', 'success');
      });
    });

    container.querySelectorAll('[data-ov-toggle-habit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-ov-toggle-habit');
        var checked = store.toggleHabitDate(id, today);
        u.toast(checked ? '今日習慣打卡完成！' : '已取消今日打卡', checked ? 'success' : 'info');
      });
    });

    var quickNoteInput = container.querySelector('#ov-quick-note-input');
    container.querySelector('#ov-quick-note-btn').addEventListener('click', function () {
      var text = quickNoteInput.value.trim();
      if (!text) return;
      store.addNote({ content: text });
      u.toast('已存入靈感收集箱', 'success');
    });
  }

  LWD.views = LWD.views || {};
  LWD.views.overview = { render: render };
})(window);
