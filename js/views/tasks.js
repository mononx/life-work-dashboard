/* ==========================================================================
   View: Tasks Management (待辦任務管理)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var filters = {
    category: 'all', // all | work | life
    status: 'active', // active | all | todo | in_progress | done
    priority: 'all', // all | high | medium | low
    sort: 'smart', // smart | due | priority | newest
    query: ''
  };

  function openTaskEditor(existingTask) {
    var u = LWD.utils;
    var isEdit = Boolean(existingTask);
    var t = existingTask || {
      title: '',
      description: '',
      category: 'work',
      priority: 'medium',
      status: 'todo',
      dueDate: '',
      tags: []
    };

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
          '<div class="form-row">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-due">截止日</label>' +
              '<input type="date" class="input" id="tf-due" value="' + u.escapeHtml(t.dueDate) + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="tf-tags">標籤（逗號或空白分隔）</label>' +
              '<input type="text" class="input" id="tf-tags" placeholder="例如：Q4, 前端" value="' + u.escapeHtml((t.tags || []).join(', ')) + '">' +
            '</div>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="task-editor-form" class="btn btn-primary">' + (isEdit ? '儲存變更' : '建立任務') + '</button>',
      onMount: function (root) {
        root.querySelector('#task-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var title = root.querySelector('#tf-title').value.trim();
          if (!title) return;
          var payload = {
            title: title,
            description: root.querySelector('#tf-desc').value.trim(),
            category: root.querySelector('#tf-cat').value,
            priority: root.querySelector('#tf-prio').value,
            status: root.querySelector('#tf-status').value,
            dueDate: root.querySelector('#tf-due').value,
            tags: u.parseTags(root.querySelector('#tf-tags').value)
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

  function getFilteredTasks(tasks) {
    var q = filters.query.trim().toLowerCase();
    var prioRank = { high: 0, medium: 1, low: 2 };
    var statusRank = { in_progress: 0, todo: 1, done: 2 };

    return tasks
      .filter(function (t) {
        if (filters.category !== 'all' && t.category !== filters.category) return false;
        if (filters.status === 'active' && t.status === 'done') return false;
        if (filters.status !== 'all' && filters.status !== 'active' && t.status !== filters.status) return false;
        if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
        if (q) {
          var hay = (t.title + ' ' + t.description + ' ' + (t.tags || []).join(' ')).toLowerCase();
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
        // Default smart sort: status -> overdue/due -> priority -> newest
        if (statusRank[a.status] !== statusRank[b.status]) return statusRank[a.status] - statusRank[b.status];
        var da = a.dueDate || '9999-99-99';
        var db = b.dueDate || '9999-99-99';
        if (da !== db) return da.localeCompare(db);
        if (prioRank[a.priority] !== prioRank[b.priority]) return prioRank[a.priority] - prioRank[b.priority];
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }

  function renderTaskRowsHtml(list) {
    var u = LWD.utils;
    if (list.length === 0) {
      return (
        '<div class="empty-state">' +
          '<div class="empty-state-icon">' + u.icon('check-square', 18) + '</div>' +
          '<p class="empty-state-title">沒有符合條件的待辦任務</p>' +
          '<p class="empty-state-desc">使用上方快速新增列建立任務，或調整篩選條件。</p>' +
        '</div>'
      );
    }

    var prioLabel = { high: '高', medium: '中', low: '低' };

    return (
      '<div class="task-list">' +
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
                (t.tags || []).map(function (tag) {
                  return '<span class="badge badge-neutral">#' + u.escapeHtml(tag) + '</span>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="task-actions">' +
              '<select class="status-select-inline" data-status-task="' + u.escapeHtml(t.id) + '" aria-label="變更狀態">' +
                '<option value="todo" ' + (t.status === 'todo' ? 'selected' : '') + '>待辦</option>' +
                '<option value="in_progress" ' + (t.status === 'in_progress' ? 'selected' : '') + '>進行中</option>' +
                '<option value="done" ' + (t.status === 'done' ? 'selected' : '') + '>已完成</option>' +
              '</select>' +
              '<button type="button" class="icon-btn" data-edit-task="' + u.escapeHtml(t.id) + '" title="編輯任務" aria-label="編輯任務">' + u.icon('edit', 15) + '</button>' +
              '<button type="button" class="icon-btn danger" data-del-task="' + u.escapeHtml(t.id) + '" title="刪除任務" aria-label="刪除任務">' + u.icon('trash', 15) + '</button>' +
            '</div>' +
          '</div>'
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
          '<button type="button" class="btn btn-primary" id="tasks-new-btn">' + u.icon('plus', 15) + ' 詳細新增任務</button>' +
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
        '<select class="select" id="tasks-filter-status" style="width:auto;" aria-label="狀態篩選">' +
          '<option value="active" ' + (filters.status === 'active' ? 'selected' : '') + '>未完成（待辦＋進行中）</option>' +
          '<option value="all" ' + (filters.status === 'all' ? 'selected' : '') + '>全部狀態</option>' +
          '<option value="todo" ' + (filters.status === 'todo' ? 'selected' : '') + '>僅待辦</option>' +
          '<option value="in_progress" ' + (filters.status === 'in_progress' ? 'selected' : '') + '>僅進行中</option>' +
          '<option value="done" ' + (filters.status === 'done' ? 'selected' : '') + '>僅已完成</option>' +
        '</select>' +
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
          '<input type="search" class="input" id="tasks-search" placeholder="搜尋任務標題、說明或標籤..." value="' + u.escapeHtml(filters.query) + '">' +
        '</div>' +
      '</div>' +

      '<section class="surface-panel" id="tasks-list-panel"></section>';

    var listPanel = container.querySelector('#tasks-list-panel');

    function updateListOnly() {
      var list = getFilteredTasks(store.getState().tasks);
      listPanel.innerHTML = renderTaskRowsHtml(list);
      bindRowEvents();
    }

    function bindRowEvents() {
      listPanel.querySelectorAll('[data-toggle-task]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-toggle-task');
          var updated = store.toggleTaskDone(id);
          if (updated) {
            u.toast(updated.status === 'done' ? '任務已完成' : '已恢復為待辦', updated.status === 'done' ? 'success' : 'info');
          }
        });
      });

      listPanel.querySelectorAll('[data-status-task]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          store.updateTask(sel.getAttribute('data-status-task'), { status: sel.value });
        });
      });

      listPanel.querySelectorAll('[data-edit-task]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-edit-task');
          var target = store.getState().tasks.find(function (x) { return x.id === id; });
          if (target) openTaskEditor(target);
        });
      });

      listPanel.querySelectorAll('[data-del-task]').forEach(function (btn) {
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
    }

    // Bind static toolbar & quick-add events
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
        updateListOnly();
      });
    });

    container.querySelector('#tasks-filter-status').addEventListener('change', function (e) {
      filters.status = e.target.value;
      updateListOnly();
    });

    container.querySelector('#tasks-filter-prio').addEventListener('change', function (e) {
      filters.priority = e.target.value;
      updateListOnly();
    });

    container.querySelector('#tasks-sort').addEventListener('change', function (e) {
      filters.sort = e.target.value;
      updateListOnly();
    });

    container.querySelector('#tasks-search').addEventListener('input', function (e) {
      filters.query = e.target.value;
      updateListOnly();
    });

    updateListOnly();
  }

  LWD.views = LWD.views || {};
  LWD.views.tasks = {
    render: render,
    openEditor: openTaskEditor
  };
})(window);
