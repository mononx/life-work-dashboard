/* ==========================================================================
   View: Tasks Management (待辦任務：清單 / 看板切換 + 子任務進度清單)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var filters = {
    viewMode: 'list', // list | kanban
    category: 'all', // all | work | life
    status: 'active', // active | all | todo | in_progress | done
    priority: 'all', // all | high | medium | low
    sort: 'smart', // smart | due | priority | newest
    query: ''
  };

  var expandedSubtasks = {}; // taskId -> boolean

  function getSubtaskStats(task) {
    var subs = Array.isArray(task.subtasks) ? task.subtasks : [];
    var total = subs.length;
    var done = subs.filter(function (s) { return s.done; }).length;
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { subs: subs, total: total, done: done, pct: pct };
  }

  function openTaskEditor(existingTask, defaultStatus) {
    var u = LWD.utils;
    var isEdit = Boolean(existingTask);
    var t = existingTask || {
      title: '',
      description: '',
      category: 'work',
      priority: 'medium',
      status: defaultStatus || 'todo',
      dueDate: '',
      recurrence: 'none',
      tags: [],
      subtasks: []
    };

    // Working copy of subtasks inside the modal
    var draftSubtasks = (t.subtasks || []).map(function (s) {
      return { id: s.id, title: s.title, done: Boolean(s.done) };
    });

    LWD.modals.open({
      title: isEdit ? '編輯待辦任務' : '新增待辦任務',
      bodyHtml:
        '<form id="task-editor-form">' +
          '<div class="form-group">' +
            '<label class="form-label" for="tf-title">任務名稱 *</label>' +
            '<input type="text" class="input" id="tf-title" required placeholder="例如：完成 Q4 指標報告" value="' + u.escapeHtml(t.title) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="tf-desc">備註說明</label>' +
            '<textarea class="textarea" id="tf-desc" placeholder="補充執行細節、參考連結或檢核標準...">' + u.escapeHtml(t.description) + '</textarea>' +
          '</div>' +
          '<div class="form-row-3" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-cat">分類</label>' +
              '<select class="select" id="tf-cat">' +
                '<option value="work" ' + (t.category === 'work' ? 'selected' : '') + '>工作</option>' +
                '<option value="life" ' + (t.category === 'life' ? 'selected' : '') + '>生活</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-prio">優先級</label>' +
              '<select class="select" id="tf-prio">' +
                '<option value="high" ' + (t.priority === 'high' ? 'selected' : '') + '>高優先</option>' +
                '<option value="medium" ' + (t.priority === 'medium' ? 'selected' : '') + '>中優先</option>' +
                '<option value="low" ' + (t.priority === 'low' ? 'selected' : '') + '>低優先</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-status">狀態</label>' +
              '<select class="select" id="tf-status">' +
                '<option value="todo" ' + (t.status === 'todo' ? 'selected' : '') + '>待辦</option>' +
                '<option value="in_progress" ' + (t.status === 'in_progress' ? 'selected' : '') + '>進行中</option>' +
                '<option value="done" ' + (t.status === 'done' ? 'selected' : '') + '>已完成</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="form-row-3" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-due">截止日</label>' +
              '<input type="date" class="input" id="tf-due" value="' + u.escapeHtml(t.dueDate) + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-recur">重複週期</label>' +
              '<select class="select" id="tf-recur">' +
                '<option value="none" ' + ((t.recurrence || 'none') === 'none' ? 'selected' : '') + '>不重複</option>' +
                '<option value="daily" ' + (t.recurrence === 'daily' ? 'selected' : '') + '>每日重複</option>' +
                '<option value="weekly" ' + (t.recurrence === 'weekly' ? 'selected' : '') + '>每週重複</option>' +
                '<option value="monthly" ' + (t.recurrence === 'monthly' ? 'selected' : '') + '>每月重複</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-tags">標籤（逗號分隔）</label>' +
              '<input type="text" class="input" id="tf-tags" placeholder="例如：Q4, 前端" value="' + u.escapeHtml((t.tags || []).join(', ')) + '">' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label"><span>子任務清單（Subtasks）</span><span class="form-hint tabular" id="tf-sub-count"></span></label>' +
            '<div class="subtask-modal-list" id="tf-sub-list"></div>' +
            '<div class="input-with-btn" style="margin-top:6px;">' +
              '<input type="text" class="input" id="tf-sub-input" placeholder="輸入子步驟後按 Enter 或點擊加入..." autocomplete="off">' +
              '<button type="button" class="btn btn-secondary" id="tf-sub-add-btn">' + u.icon('plus', 14) + ' 加入</button>' +
            '</div>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="task-editor-form" class="btn btn-primary">' + (isEdit ? '儲存變更' : '建立任務') + '</button>',
      onMount: function (root) {
        var subListEl = root.querySelector('#tf-sub-list');
        var subCountEl = root.querySelector('#tf-sub-count');
        var subInputEl = root.querySelector('#tf-sub-input');

        function renderModalSubtasks() {
          var doneCnt = draftSubtasks.filter(function (s) { return s.done; }).length;
          subCountEl.textContent = draftSubtasks.length > 0 ? (doneCnt + ' / ' + draftSubtasks.length + ' 完成') : '尚未新增步驟';
          if (draftSubtasks.length === 0) {
            subListEl.innerHTML = '';
            return;
          }
          subListEl.innerHTML = draftSubtasks.map(function (s, idx) {
            return (
              '<div class="subtask-edit-row">' +
                '<label class="checkbox-row" style="flex:1;min-width:0;">' +
                  '<input type="checkbox" data-draft-sub-toggle="' + idx + '" ' + (s.done ? 'checked' : '') + '>' +
                  '<span class="' + (s.done ? 'is-done-text' : '') + '" style="word-break:break-word;">' + u.escapeHtml(s.title) + '</span>' +
                '</label>' +
                '<button type="button" class="icon-btn danger" data-draft-sub-del="' + idx + '" title="移除子任務" aria-label="移除子任務">' + u.icon('x', 14) + '</button>' +
              '</div>'
            );
          }).join('');

          subListEl.querySelectorAll('[data-draft-sub-toggle]').forEach(function (cb) {
            cb.addEventListener('change', function () {
              var i = parseInt(cb.getAttribute('data-draft-sub-toggle'), 10);
              if (draftSubtasks[i]) {
                draftSubtasks[i].done = cb.checked;
                renderModalSubtasks();
              }
            });
          });
          subListEl.querySelectorAll('[data-draft-sub-del]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var i = parseInt(btn.getAttribute('data-draft-sub-del'), 10);
              draftSubtasks.splice(i, 1);
              renderModalSubtasks();
            });
          });
        }

        function addDraftSubtask() {
          var text = subInputEl.value.trim();
          if (!text) return;
          draftSubtasks.push({ id: u.uid('sub'), title: text, done: false });
          subInputEl.value = '';
          renderModalSubtasks();
          subInputEl.focus();
        }

        root.querySelector('#tf-sub-add-btn').addEventListener('click', addDraftSubtask);
        subInputEl.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            addDraftSubtask();
          }
        });
        renderModalSubtasks();

        root.querySelector('#task-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var title = root.querySelector('#tf-title').value.trim();
          if (!title) return;
          if (subInputEl.value.trim()) {
            draftSubtasks.push({ id: u.uid('sub'), title: subInputEl.value.trim(), done: false });
          }
          var payload = {
            title: title,
            description: root.querySelector('#tf-desc').value.trim(),
            category: root.querySelector('#tf-cat').value,
            priority: root.querySelector('#tf-prio').value,
            status: root.querySelector('#tf-status').value,
            dueDate: root.querySelector('#tf-due').value,
            recurrence: root.querySelector('#tf-recur').value,
            tags: u.parseTags(root.querySelector('#tf-tags').value),
            subtasks: draftSubtasks
          };
          if (isEdit) {
            LWD.store.updateTask(existingTask.id, payload);
            u.toast('任務已更新', 'success');
          } else {
            LWD.store.addTask(payload);
            u.toast('已建立新任務', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  function getFilteredTasks(tasks, ignoreStatusFilter) {
    var q = filters.query.trim().toLowerCase();
    var prioRank = { high: 0, medium: 1, low: 2 };
    var statusRank = { in_progress: 0, todo: 1, done: 2 };

    return tasks
      .filter(function (t) {
        if (filters.category !== 'all' && t.category !== filters.category) return false;
        if (!ignoreStatusFilter) {
          if (filters.status === 'active' && t.status === 'done') return false;
          if (filters.status !== 'all' && filters.status !== 'active' && t.status !== filters.status) return false;
        }
        if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
        if (q) {
          var subText = (t.subtasks || []).map(function (s) { return s.title; }).join(' ');
          var hay = (t.title + ' ' + t.description + ' ' + (t.tags || []).join(' ') + ' ' + subText).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      })
      .sort(function (a, b) {
        if (filters.sort === 'due') {
          return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
        }
        if (filters.sort === 'priority') {
          if (prioRank[a.priority] !== prioRank[b.priority]) return prioRank[a.priority] - prioRank[b.priority];
          return (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99');
        }
        if (filters.sort === 'newest') {
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        }
        if (statusRank[a.status] !== statusRank[b.status]) return statusRank[a.status] - statusRank[b.status];
        var da = a.dueDate || '9999-99-99';
        var db = b.dueDate || '9999-99-99';
        if (da !== db) return da.localeCompare(db);
        if (prioRank[a.priority] !== prioRank[b.priority]) return prioRank[a.priority] - prioRank[b.priority];
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }

  function renderSubtaskSummaryHtml(t) {
    var u = LWD.utils;
    var st = getSubtaskStats(t);
    if (st.total === 0) return '';
    var isOpen = Boolean(expandedSubtasks[t.id]);

    return (
      '<div class="subtask-progress-row">' +
        '<button type="button" class="subtask-toggle-btn" data-expand-subs="' + u.escapeHtml(t.id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
          u.icon('list-checks', 12) +
          '<span class="tabular">' + st.done + '/' + st.total + ' 步驟</span>' +
          '<span class="subtask-mini-bar"><span class="subtask-mini-fill" style="width:' + st.pct + '%;"></span></span>' +
          '<span class="subtask-chevron ' + (isOpen ? 'open' : '') + '">' + u.icon('chevron-down', 12) + '</span>' +
        '</button>' +
      '</div>' +
      (isOpen ? renderInlineSubtasksHtml(t, st.subs) : '')
    );
  }

  function renderInlineSubtasksHtml(t, subs) {
    var u = LWD.utils;
    return (
      '<div class="subtask-inline-panel">' +
        subs.map(function (s) {
          return (
            '<div class="subtask-inline-item">' +
              '<label class="checkbox-row" style="flex:1;min-width:0;font-size:12.5px;">' +
                '<input type="checkbox" data-inline-sub-toggle="' + u.escapeHtml(t.id) + '" data-sub-id="' + u.escapeHtml(s.id) + '" ' + (s.done ? 'checked' : '') + '>' +
                '<span class="' + (s.done ? 'is-done-text' : '') + '">' + u.escapeHtml(s.title) + '</span>' +
              '</label>' +
              '<button type="button" class="icon-btn danger" style="width:22px;height:22px;" data-inline-sub-del="' + u.escapeHtml(t.id) + '" data-sub-id="' + u.escapeHtml(s.id) + '" title="移除步驟" aria-label="移除步驟">' + u.icon('x', 12) + '</button>' +
            '</div>'
          );
        }).join('') +
        '<div class="subtask-inline-add">' +
          '<input type="text" class="input" data-inline-sub-input="' + u.escapeHtml(t.id) + '" placeholder="+ 新增子步驟，按 Enter..." style="height:28px;font-size:12px;">' +
        '</div>' +
      '</div>'
    );
  }

  function renderListViewHtml(list) {
    var u = LWD.utils;
    if (list.length === 0) {
      return (
        '<section class="surface-panel"><div class="empty-state">' +
          '<div class="empty-state-icon">' + u.icon('check-square', 18) + '</div>' +
          '<p class="empty-state-title">沒有符合條件的待辦任務</p>' +
          '<p class="empty-state-desc">使用上方快速新增列建立任務，或調整篩選條件。</p>' +
        '</div></section>'
      );
    }

    var prioLabel = { high: '高', medium: '中', low: '低' };
    var recurLabel = { daily: '每日', weekly: '每週', monthly: '每月' };

    return (
      '<section class="surface-panel"><div class="task-list">' +
      list.map(function (t) {
        var isDone = t.status === 'done';
        var due = u.formatDueInfo(t.dueDate, isDone);
        var checkCls = isDone ? 'done' : (t.status === 'in_progress' ? 'in-progress' : '');

        return (
          '<div class="task-row ' + (isDone ? 'is-done' : '') + '">' +
            '<button type="button" class="task-check-btn ' + checkCls + '" data-toggle-task="' + u.escapeHtml(t.id) + '" title="' + (isDone ? '標記為待辦' : '標記為已完成') + '" aria-label="切換完成狀態">' +
              (t.status === 'in_progress' ? u.icon('clock', 12) : u.icon('check', 12)) +
            '</button>' +
            '<div class="task-main">' +
              '<div class="task-title-line">' +
                '<span class="task-title">' + u.escapeHtml(t.title) + '</span>' +
              '</div>' +
              (t.description ? '<p class="task-desc">' + u.escapeHtml(t.description) + '</p>' : '') +
              '<div class="task-meta">' +
                '<span class="badge ' + (t.category === 'work' ? 'badge-blue' : 'badge-green') + '">' + (t.category === 'work' ? '工作' : '生活') + '</span>' +
                '<span class="badge badge-neutral"><span class="priority-dot priority-' + t.priority + '"></span>' + prioLabel[t.priority] + '優先</span>' +
                (due ? '<span class="badge ' + due.cls + '">' + u.icon('calendar', 11) + ' ' + u.escapeHtml(due.text) + '</span>' : '') +
                (t.recurrence && t.recurrence !== 'none' ? '<span class="badge badge-blue">' + u.icon('repeat', 11) + ' ' + recurLabel[t.recurrence] + '</span>' : '') +
                (t.tags || []).map(function (tag) {
                  return '<span class="badge badge-neutral">#' + u.escapeHtml(tag) + '</span>';
                }).join('') +
              '</div>' +
              renderSubtaskSummaryHtml(t) +
            '</div>' +
            '<div class="task-actions">' +
              '<select class="status-select-inline" data-status-task="' + u.escapeHtml(t.id) + '" aria-label="變更狀態">' +
                '<option value="todo" ' + (t.status === 'todo' ? 'selected' : '') + '>待辦</option>' +
                '<option value="in_progress" ' + (t.status === 'in_progress' ? 'selected' : '') + '>進行中</option>' +
                '<option value="done" ' + (t.status === 'done' ? 'selected' : '') + '>已完成</option>' +
              '</select>' +
              '<button type="button" class="icon-btn" data-edit-task="' + u.escapeHtml(t.id) + '" title="編輯任務與子步驟" aria-label="編輯任務">' + u.icon('edit', 15) + '</button>' +
              '<button type="button" class="icon-btn danger" data-del-task="' + u.escapeHtml(t.id) + '" title="刪除任務" aria-label="刪除任務">' + u.icon('trash', 15) + '</button>' +
            '</div>' +
          '</div>'
        );
      }).join('') +
      '</div></section>'
    );
  }

  function renderKanbanViewHtml(list) {
    var u = LWD.utils;
    var prioLabel = { high: '高', medium: '中', low: '低' };
    var recurLabel = { daily: '每日', weekly: '每週', monthly: '每月' };
    var columns = [
      { key: 'todo', label: '待辦', dotCls: 'status-todo' },
      { key: 'in_progress', label: '進行中', dotCls: 'status-in-progress' },
      { key: 'done', label: '已完成', dotCls: 'status-done' }
    ];

    return (
      '<div class="kanban-hint">桌機版可直接拖曳卡片跨欄切換狀態；手機版可左右滑動欄位或點擊卡片下方狀態選單一鍵移動。</div>' +
      '<div class="kanban-board">' +
      columns.map(function (col) {
        var colTasks = list.filter(function (t) { return t.status === col.key; });
        return (
          '<section class="kanban-col" data-kanban-col="' + col.key + '">' +
            '<header class="kanban-col-header">' +
              '<div class="kanban-col-title">' +
                '<span class="kanban-col-dot ' + col.dotCls + '"></span>' +
                '<span>' + col.label + '</span>' +
                '<span class="nav-badge">' + colTasks.length + '</span>' +
              '</div>' +
              '<button type="button" class="icon-btn" data-kanban-add="' + col.key + '" title="在此欄新增任務" aria-label="在' + col.label + '新增任務">' + u.icon('plus', 15) + '</button>' +
            '</header>' +
            '<div class="kanban-col-body" data-kanban-dropzone="' + col.key + '">' +
              (colTasks.length === 0
                ? '<div class="kanban-empty">拖曳任務至此或點右上角 + 新增</div>'
                : colTasks.map(function (t) {
                    var isDone = t.status === 'done';
                    var due = u.formatDueInfo(t.dueDate, isDone);
                    return (
                      '<article class="kanban-card ' + (isDone ? 'is-done' : '') + '" draggable="true" data-drag-task="' + u.escapeHtml(t.id) + '">' +
                        '<div class="kanban-card-top">' +
                          '<span class="badge ' + (t.category === 'work' ? 'badge-blue' : 'badge-green') + '">' + (t.category === 'work' ? '工作' : '生活') + '</span>' +
                          '<span class="badge badge-neutral"><span class="priority-dot priority-' + t.priority + '"></span>' + prioLabel[t.priority] + '</span>' +
                          '<div style="margin-left:auto;display:flex;gap:2px;">' +
                            '<button type="button" class="icon-btn" style="width:24px;height:24px;" data-edit-task="' + u.escapeHtml(t.id) + '" title="編輯" aria-label="編輯任務">' + u.icon('edit', 13) + '</button>' +
                            '<button type="button" class="icon-btn danger" style="width:24px;height:24px;" data-del-task="' + u.escapeHtml(t.id) + '" title="刪除" aria-label="刪除任務">' + u.icon('trash', 13) + '</button>' +
                          '</div>' +
                        '</div>' +
                        '<div class="kanban-card-title">' + u.escapeHtml(t.title) + '</div>' +
                        (t.description ? '<p class="task-desc" style="margin-top:4px;">' + u.escapeHtml(t.description) + '</p>' : '') +
                        ((due || (t.recurrence && t.recurrence !== 'none'))
                          ? '<div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;">' +
                              (due ? '<span class="badge ' + due.cls + '">' + u.icon('calendar', 11) + ' ' + u.escapeHtml(due.text) + '</span>' : '') +
                              (t.recurrence && t.recurrence !== 'none' ? '<span class="badge badge-blue">' + u.icon('repeat', 11) + ' ' + recurLabel[t.recurrence] + '</span>' : '') +
                            '</div>'
                          : '') +
                        renderSubtaskSummaryHtml(t) +
                        '<div class="kanban-card-footer">' +
                          '<select class="status-select-inline" style="width:100%;" data-status-task="' + u.escapeHtml(t.id) + '" aria-label="移動卡片狀態">' +
                            '<option value="todo" ' + (t.status === 'todo' ? 'selected' : '') + '>狀態：待辦</option>' +
                            '<option value="in_progress" ' + (t.status === 'in_progress' ? 'selected' : '') + '>狀態：進行中</option>' +
                            '<option value="done" ' + (t.status === 'done' ? 'selected' : '') + '>狀態：已完成</option>' +
                          '</select>' +
                        '</div>' +
                      '</article>'
                    );
                  }).join('')) +
            '</div>' +
          '</section>'
        );
      }).join('') +
      '</div>'
    );
  }

  function render(container) {
    var u = LWD.utils;
    var store = LWD.store;
    var tasks = store.getState().tasks;
    var today = u.todayStr();

    var openCount = tasks.filter(function (t) { return t.status !== 'done'; }).length;
    var doneCount = tasks.filter(function (t) { return t.status === 'done'; }).length;
    var overdueCount = tasks.filter(function (t) { return t.status !== 'done' && t.dueDate && t.dueDate < today; }).length;

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">待辦任務</h1>' +
          '<p class="page-subtitle tabular">未完成 ' + openCount + ' 項・已完成 ' + doneCount + ' 項' + (overdueCount > 0 ? '・<span style="color:var(--accent-rose);font-weight:500;">' + overdueCount + ' 項已逾期</span>' : '') + '</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<div class="segmented" role="group" aria-label="切換檢視模式">' +
            '<button type="button" class="segmented-btn ' + (filters.viewMode === 'list' ? 'active' : '') + '" data-task-view="list">' + u.icon('list', 13) + ' 清單</button>' +
            '<button type="button" class="segmented-btn ' + (filters.viewMode === 'kanban' ? 'active' : '') + '" data-task-view="kanban">' + u.icon('columns', 13) + ' 看板</button>' +
          '</div>' +
          '<button type="button" class="btn btn-primary" id="tasks-new-btn">' + u.icon('plus', 15) + ' 詳細新增</button>' +
        '</div>' +
      '</div>' +

      // Quick Add Bar
      '<form class="quick-add-bar" id="task-quick-form">' +
        '<input type="text" class="quick-title-input" id="tq-title" placeholder="快速新增任務...（按 Enter 立即建立）" autocomplete="off">' +
        '<div class="quick-add-controls">' +
          '<select class="select" id="tq-cat" aria-label="任務分類">' +
            '<option value="work">工作</option>' +
            '<option value="life">生活</option>' +
          '</select>' +
          '<select class="select" id="tq-prio" aria-label="優先級">' +
            '<option value="high">高優先</option>' +
            '<option value="medium" selected>中優先</option>' +
            '<option value="low">低優先</option>' +
          '</select>' +
          '<select class="select" id="tq-recur" aria-label="重複週期" title="重複週期">' +
            '<option value="none">不重複</option>' +
            '<option value="daily">每日</option>' +
            '<option value="weekly">每週</option>' +
            '<option value="monthly">每月</option>' +
          '</select>' +
          '<input type="date" class="input" id="tq-due" aria-label="截止日" title="設定截止日">' +
          '<button type="submit" class="btn btn-primary btn-sm">' + u.icon('plus', 14) + ' 加入</button>' +
        '</div>' +
      '</form>' +

      // Filter Toolbar
      '<div class="toolbar">' +
        '<div class="segmented" role="group" aria-label="任務分類篩選">' +
          '<button type="button" class="segmented-btn ' + (filters.category === 'all' ? 'active' : '') + '" data-filter-cat="all">全部</button>' +
          '<button type="button" class="segmented-btn ' + (filters.category === 'work' ? 'active' : '') + '" data-filter-cat="work">工作</button>' +
          '<button type="button" class="segmented-btn ' + (filters.category === 'life' ? 'active' : '') + '" data-filter-cat="life">生活</button>' +
        '</div>' +
        (filters.viewMode === 'list'
          ? '<select class="select" id="tasks-filter-status" style="width:auto;" aria-label="狀態篩選">' +
              '<option value="active" ' + (filters.status === 'active' ? 'selected' : '') + '>未完成（待辦＋進行中）</option>' +
              '<option value="all" ' + (filters.status === 'all' ? 'selected' : '') + '>全部狀態</option>' +
              '<option value="todo" ' + (filters.status === 'todo' ? 'selected' : '') + '>僅待辦</option>' +
              '<option value="in_progress" ' + (filters.status === 'in_progress' ? 'selected' : '') + '>僅進行中</option>' +
              '<option value="done" ' + (filters.status === 'done' ? 'selected' : '') + '>僅已完成</option>' +
            '</select>'
          : '') +
        '<select class="select" id="tasks-filter-prio" style="width:auto;" aria-label="優先級篩選">' +
          '<option value="all" ' + (filters.priority === 'all' ? 'selected' : '') + '>全部優先級</option>' +
          '<option value="high" ' + (filters.priority === 'high' ? 'selected' : '') + '>高優先</option>' +
          '<option value="medium" ' + (filters.priority === 'medium' ? 'selected' : '') + '>中優先</option>' +
          '<option value="low" ' + (filters.priority === 'low' ? 'selected' : '') + '>低優先</option>' +
        '</select>' +
        '<select class="select" id="tasks-sort" style="width:auto;" aria-label="排序方式">' +
          '<option value="smart" ' + (filters.sort === 'smart' ? 'selected' : '') + '>智慧排序</option>' +
          '<option value="due" ' + (filters.sort === 'due' ? 'selected' : '') + '>按截止日</option>' +
          '<option value="priority" ' + (filters.sort === 'priority' ? 'selected' : '') + '>按優先級</option>' +
          '<option value="newest" ' + (filters.sort === 'newest' ? 'selected' : '') + '>最新建立</option>' +
        '</select>' +
        '<div class="search-box">' +
          '<span class="search-box-icon">' + u.icon('search', 15) + '</span>' +
          '<input type="search" class="input" id="tasks-search" placeholder="搜尋任務標題、子步驟或標籤..." value="' + u.escapeHtml(filters.query) + '">' +
        '</div>' +
      '</div>' +

      '<div id="tasks-content-mount"></div>';

    var contentMount = container.querySelector('#tasks-content-mount');

    function updateContentOnly() {
      var isKanban = filters.viewMode === 'kanban';
      var list = getFilteredTasks(store.getState().tasks, isKanban);
      contentMount.innerHTML = isKanban ? renderKanbanViewHtml(list) : renderListViewHtml(list);
      bindContentEvents();
    }

    function bindContentEvents() {
      contentMount.querySelectorAll('[data-toggle-task]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-toggle-task');
          var before = store.getState().tasks.find(function (x) { return x.id === id; });
          var wasRecurUnspawned = before && before.status !== 'done' && before.recurrence !== 'none' && !before.recurrenceSpawned;
          var updated = store.toggleTaskDone(id);
          if (updated && !wasRecurUnspawned) {
            u.toast(updated.status === 'done' ? '任務已完成' : '已恢復為待辦', updated.status === 'done' ? 'success' : 'info');
          }
        });
      });

      contentMount.querySelectorAll('[data-status-task]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          store.updateTask(sel.getAttribute('data-status-task'), { status: sel.value });
        });
      });

      contentMount.querySelectorAll('[data-edit-task]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-edit-task');
          var target = store.getState().tasks.find(function (x) { return x.id === id; });
          if (target) openTaskEditor(target);
        });
      });

      contentMount.querySelectorAll('[data-del-task]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var id = btn.getAttribute('data-del-task');
          var target = store.getState().tasks.find(function (x) { return x.id === id; });
          if (!target) return;
          var ok = await LWD.modals.confirm({
            title: '刪除任務',
            message: '確定要刪除「' + target.title + '」嗎？',
            confirmText: '刪除',
            danger: true
          });
          if (ok) {
            store.deleteTask(id);
            u.toast('已刪除任務', 'info');
          }
        });
      });

      // Subtasks expand / inline toggle / inline add / inline delete
      contentMount.querySelectorAll('[data-expand-subs]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-expand-subs');
          expandedSubtasks[id] = !expandedSubtasks[id];
          updateContentOnly();
        });
      });

      contentMount.querySelectorAll('[data-inline-sub-toggle]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          store.toggleSubtask(cb.getAttribute('data-inline-sub-toggle'), cb.getAttribute('data-sub-id'));
        });
      });

      contentMount.querySelectorAll('[data-inline-sub-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          store.deleteSubtask(btn.getAttribute('data-inline-sub-del'), btn.getAttribute('data-sub-id'));
        });
      });

      contentMount.querySelectorAll('[data-inline-sub-input]').forEach(function (inp) {
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            var val = inp.value.trim();
            if (!val) return;
            var taskId = inp.getAttribute('data-inline-sub-input');
            expandedSubtasks[taskId] = true;
            store.addSubtask(taskId, val);
          }
        });
      });

      // Kanban quick add per column
      contentMount.querySelectorAll('[data-kanban-add]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openTaskEditor(null, btn.getAttribute('data-kanban-add'));
        });
      });

      // Kanban Drag & Drop (Desktop)
      var draggedTaskId = null;
      contentMount.querySelectorAll('[data-drag-task]').forEach(function (card) {
        card.addEventListener('dragstart', function (e) {
          draggedTaskId = card.getAttribute('data-drag-task');
          card.classList.add('is-dragging');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', draggedTaskId);
          }
        });
        card.addEventListener('dragend', function () {
          card.classList.remove('is-dragging');
          contentMount.querySelectorAll('.kanban-col.drag-over').forEach(function (c) {
            c.classList.remove('drag-over');
          });
          draggedTaskId = null;
        });
      });

      contentMount.querySelectorAll('[data-kanban-col]').forEach(function (colEl) {
        colEl.addEventListener('dragover', function (e) {
          e.preventDefault();
          colEl.classList.add('drag-over');
        });
        colEl.addEventListener('dragleave', function (e) {
          if (!colEl.contains(e.relatedTarget)) {
            colEl.classList.remove('drag-over');
          }
        });
        colEl.addEventListener('drop', function (e) {
          e.preventDefault();
          colEl.classList.remove('drag-over');
          var id = draggedTaskId || (e.dataTransfer ? e.dataTransfer.getData('text/plain') : '');
          var targetStatus = colEl.getAttribute('data-kanban-col');
          if (id && targetStatus) {
            var cur = store.getState().tasks.find(function (x) { return x.id === id; });
            if (cur && cur.status !== targetStatus) {
              store.updateTask(id, { status: targetStatus });
              var labelMap = { todo: '待辦', in_progress: '進行中', done: '已完成' };
              u.toast('已移動至「' + labelMap[targetStatus] + '」', 'success');
            }
          }
        });
      });
    }

    // View mode switch (List / Kanban)
    container.querySelectorAll('[data-task-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-task-view');
        if (next === filters.viewMode) return;
        filters.viewMode = next;
        render(container);
      });
    });

    container.querySelector('#tasks-new-btn').addEventListener('click', function () {
      openTaskEditor(null);
    });

    container.querySelector('#task-quick-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var titleEl = container.querySelector('#tq-title');
      var title = titleEl.value.trim();
      if (!title) return;
      store.addTask({
        title: title,
        category: container.querySelector('#tq-cat').value,
        priority: container.querySelector('#tq-prio').value,
        recurrence: container.querySelector('#tq-recur').value,
        dueDate: container.querySelector('#tq-due').value,
        status: 'todo'
      });
      u.toast('已新增任務', 'success');
    });

    container.querySelectorAll('[data-filter-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filters.category = btn.getAttribute('data-filter-cat');
        container.querySelectorAll('[data-filter-cat]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        updateContentOnly();
      });
    });

    var statusSel = container.querySelector('#tasks-filter-status');
    if (statusSel) {
      statusSel.addEventListener('change', function (e) {
        filters.status = e.target.value;
        updateContentOnly();
      });
    }

    container.querySelector('#tasks-filter-prio').addEventListener('change', function (e) {
      filters.priority = e.target.value;
      updateContentOnly();
    });

    container.querySelector('#tasks-sort').addEventListener('change', function (e) {
      filters.sort = e.target.value;
      updateContentOnly();
    });

    container.querySelector('#tasks-search').addEventListener('input', function (e) {
      filters.query = e.target.value;
      updateContentOnly();
    });

    updateContentOnly();
  }

  LWD.views = LWD.views || {};
  LWD.views.tasks = {
    render: render,
    openEditor: openTaskEditor
  };
})(window);
