/* ==========================================================================
   View: Work Record (每日工作日誌 Daily Log & 專案成果里程碑 Brag Doc)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var filters = {
    mode: 'all', // all | daily | brag
    tag: '',
    query: ''
  };

  function getTodayCompletedWorkTasksText() {
    var today = LWD.utils.todayStr();
    var tasks = LWD.store.getState().tasks.filter(function (t) {
      if (t.category !== 'work' || t.status !== 'done') return false;
      var iso = t.completedAt || t.updatedAt;
      if (!iso) return false;
      var d = new Date(iso);
      var dateStr = isNaN(d.getTime()) ? String(iso).slice(0, 10) : LWD.utils.formatDateStr(d);
      return dateStr === today;
    });
    return tasks.map(function (t) { return '• ' + t.title; }).join('\n');
  }

  function openRecordEditor(initialMode, existingRecord) {
    var u = LWD.utils;
    var isEdit = Boolean(existingRecord);
    var mode = isEdit ? existingRecord.mode : (initialMode === 'brag' ? 'brag' : 'daily');
    var today = u.todayStr();
    var rec = existingRecord || {
      mode: mode,
      date: today,
      title: mode === 'daily' ? (today + ' 工作日誌') : '',
      tags: [],
      fields: mode === 'brag'
        ? { context: '', deliverables: '', impact: '' }
        : { done: '', blockers: '', tomorrow: '' }
    };

    function renderFieldsHtml(m, f) {
      if (m === 'brag') {
        return (
          '<div class="form-group">' +
            '<label class="form-label" for="rf-context">背景與目標（Context &amp; Goal）</label>' +
            '<textarea class="textarea" id="rf-context" placeholder="專案背景、要解決的痛點與預期目標...">' + u.escapeHtml(f.context || '') + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="rf-deliverables">關鍵產出（Key Deliverables）</label>' +
            '<textarea class="textarea" id="rf-deliverables" placeholder="你的核心設計、技術決策、主導事項或交付物...">' + u.escapeHtml(f.deliverables || '') + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="rf-impact">量化成果（Quantified Impact）</label>' +
            '<textarea class="textarea" id="rf-impact" placeholder="具體數字、效能提升、節省工時、營收或團隊影響力...">' + u.escapeHtml(f.impact || '') + '</textarea>' +
          '</div>'
        );
      }
      return (
        '<div class="form-group">' +
          '<label class="form-label" for="rf-done">' +
            '<span>今日完成（Done）</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" id="rf-import-tasks-btn" style="height:24px;font-size:11.5px;color:var(--accent-blue);">' + u.icon('list-plus', 13) + ' 帶入今日已完成工作任務</button>' +
          '</label>' +
          '<textarea class="textarea" id="rf-done" placeholder="今天完成了哪些開發、會議、文件或推進事項...">' + u.escapeHtml(f.done || '') + '</textarea>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="rf-blockers">問題與踩坑（Blockers &amp; Learnings）</label>' +
          '<textarea class="textarea" id="rf-blockers" placeholder="遇到的技術問題、卡點、排查紀錄或可複用的經驗...">' + u.escapeHtml(f.blockers || '') + '</textarea>' +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label" for="rf-tomorrow">明日待辦（Next / Tomorrow）</label>' +
          '<textarea class="textarea" id="rf-tomorrow" placeholder="明天最優先要推進的 1～3 件事...">' + u.escapeHtml(f.tomorrow || '') + '</textarea>' +
        '</div>'
      );
    }

    LWD.modals.open({
      title: isEdit ? '編輯工作 Record' : (mode === 'brag' ? '新增專案／成果里程碑（Brag Doc）' : '撰寫每日工作日誌（Daily Log）'),
      large: true,
      bodyHtml:
        '<form id="record-editor-form">' +
          (!isEdit
            ? '<div class="form-group">' +
                '<div class="segmented" id="rf-mode-switch">' +
                  '<button type="button" class="segmented-btn ' + (mode === 'daily' ? 'active' : '') + '" data-rec-mode="daily">每日工作日誌（Daily Log）</button>' +
                  '<button type="button" class="segmented-btn ' + (mode === 'brag' ? 'active' : '') + '" data-rec-mode="brag">專案／成果里程碑（Brag Doc）</button>' +
                '</div>' +
              '</div>'
            : '') +
          '<div class="form-row" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rf-title">標題 *</label>' +
              '<input type="text" class="input" id="rf-title" required placeholder="' + (mode === 'brag' ? '例如：結帳流程效能優化專案' : '例如：2026-12-04 工作日誌') + '" value="' + u.escapeHtml(rec.title) + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rf-date">日期 *</label>' +
              '<input type="date" class="input" id="rf-date" required value="' + u.escapeHtml(rec.date) + '">' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="rf-tags">分類標籤（逗號或空白分隔）</label>' +
            '<input type="text" class="input" id="rf-tags" placeholder="例如：前端架構, Q4, 效能優化" value="' + u.escapeHtml((rec.tags || []).join(', ')) + '">' +
          '</div>' +
          '<div id="rf-dynamic-fields">' + renderFieldsHtml(mode, rec.fields || {}) + '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="record-editor-form" class="btn btn-primary">' + (isEdit ? '儲存變更' : '儲存 Record') + '</button>',
      onMount: function (root) {
        var currentMode = mode;
        var fieldsContainer = root.querySelector('#rf-dynamic-fields');
        var titleEl = root.querySelector('#rf-title');
        var dateEl = root.querySelector('#rf-date');

        function bindImportTasksBtn() {
          var importBtn = root.querySelector('#rf-import-tasks-btn');
          if (!importBtn) return;
          importBtn.addEventListener('click', function () {
            var text = getTodayCompletedWorkTasksText();
            if (!text) {
              u.toast('今天尚無已完成的工作任務可帶入', 'info');
              return;
            }
            var doneEl = root.querySelector('#rf-done');
            doneEl.value = doneEl.value.trim() ? (doneEl.value.trim() + '\n' + text) : text;
            u.toast('已帶入今日已完成的工作任務', 'success');
          });
        }

        bindImportTasksBtn();

        var modeSwitch = root.querySelector('#rf-mode-switch');
        if (modeSwitch) {
          modeSwitch.querySelectorAll('[data-rec-mode]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var nextMode = btn.getAttribute('data-rec-mode');
              if (nextMode === currentMode) return;
              currentMode = nextMode;
              modeSwitch.querySelectorAll('[data-rec-mode]').forEach(function (b) {
                b.classList.toggle('active', b === btn);
              });
              root.querySelector('#modal-title').textContent =
                currentMode === 'brag' ? '新增專案／成果里程碑（Brag Doc）' : '撰寫每日工作日誌（Daily Log）';
              titleEl.placeholder = currentMode === 'brag' ? '例如：結帳流程效能優化專案' : '例如：' + dateEl.value + ' 工作日誌';
              if (currentMode === 'daily' && !titleEl.value.trim()) {
                titleEl.value = dateEl.value + ' 工作日誌';
              } else if (currentMode === 'brag' && titleEl.value.trim().endsWith(' 工作日誌')) {
                titleEl.value = '';
              }
              fieldsContainer.innerHTML = renderFieldsHtml(currentMode, {});
              bindImportTasksBtn();
            });
          });
        }

        root.querySelector('#record-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var title = titleEl.value.trim();
          if (!title) return;
          var fields = currentMode === 'brag'
            ? {
                context: (root.querySelector('#rf-context').value || '').trim(),
                deliverables: (root.querySelector('#rf-deliverables').value || '').trim(),
                impact: (root.querySelector('#rf-impact').value || '').trim()
              }
            : {
                done: (root.querySelector('#rf-done').value || '').trim(),
                blockers: (root.querySelector('#rf-blockers').value || '').trim(),
                tomorrow: (root.querySelector('#rf-tomorrow').value || '').trim()
              };

          var payload = {
            mode: currentMode,
            date: dateEl.value || today,
            title: title,
            tags: u.parseTags(root.querySelector('#rf-tags').value),
            fields: fields
          };

          if (isEdit) {
            LWD.store.updateRecord(existingRecord.id, payload);
            u.toast('工作 Record 已更新', 'success');
          } else {
            LWD.store.addRecord(payload);
            u.toast('已儲存新的工作 Record', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  function getAllTags(records) {
    var counts = {};
    records.forEach(function (r) {
      (r.tags || []).forEach(function (tag) {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    return Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); })
      .map(function (t) { return { tag: t, count: counts[t] }; });
  }

  function getFilteredRecords(records) {
    var q = filters.query.trim().toLowerCase();
    return records
      .filter(function (r) {
        if (filters.mode !== 'all' && r.mode !== filters.mode) return false;
        if (filters.tag && (r.tags || []).indexOf(filters.tag) === -1) return false;
        if (q) {
          var f = r.fields || {};
          var hay = [
            r.title,
            r.date,
            (r.tags || []).join(' '),
            f.done, f.blockers, f.tomorrow,
            f.context, f.deliverables, f.impact
          ].join(' ').toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      })
      .sort(function (a, b) {
        return (b.date || '').localeCompare(a.date || '') || (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }

  function renderRecordCardsHtml(list) {
    var u = LWD.utils;
    if (list.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<div class="empty-state-icon">' + u.icon('book-open', 18) + '</div>' +
          '<p class="empty-state-title">尚無符合條件的工作 Record</p>' +
          '<p class="empty-state-desc">可記錄每日工作日誌（Daily Log）或專案量化成果（Brag Doc），隨時一鍵匯出週報／月報。</p>' +
        '</div></div>'
      );
    }

    return (
      '<div class="record-list">' +
      list.map(function (r) {
        var isBrag = r.mode === 'brag';
        var f = r.fields || {};
        var blocks = isBrag
          ? [
              { label: '背景與目標', value: f.context },
              { label: '關鍵產出', value: f.deliverables },
              { label: '量化成果', value: f.impact }
            ]
          : [
              { label: '今日完成', value: f.done },
              { label: '問題與踩坑', value: f.blockers },
              { label: '明日待辦', value: f.tomorrow }
            ];

        var wd = u.getWeekdayZh(r.date);

        return (
          '<article class="record-card">' +
            '<div class="record-card-header">' +
              '<div class="record-head-left">' +
                '<div class="record-meta-top">' +
                  '<span class="badge ' + (isBrag ? 'badge-amber' : 'badge-blue') + '">' +
                    (isBrag ? u.icon('award', 12) + ' Brag Doc 成果里程碑' : u.icon('book-open', 12) + ' Daily Log 每日日誌') +
                  '</span>' +
                  '<span class="record-date">' + u.escapeHtml(r.date) + (wd ? '（週' + wd + '）' : '') + '</span>' +
                '</div>' +
                '<h3 class="record-title">' + u.escapeHtml(r.title) + '</h3>' +
              '</div>' +
              '<div class="task-actions">' +
                '<button type="button" class="icon-btn" data-edit-rec="' + u.escapeHtml(r.id) + '" title="編輯" aria-label="編輯 Record">' + u.icon('edit', 15) + '</button>' +
                '<button type="button" class="icon-btn danger" data-del-rec="' + u.escapeHtml(r.id) + '" title="刪除" aria-label="刪除 Record">' + u.icon('trash', 15) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="record-sections">' +
              blocks.map(function (b) {
                return (
                  '<div class="record-block">' +
                    '<div class="record-block-label">' + b.label + '</div>' +
                    (b.value
                      ? '<div class="record-block-content">' + u.escapeHtml(b.value) + '</div>'
                      : '<div class="record-block-empty">未填寫</div>') +
                  '</div>'
                );
              }).join('') +
            '</div>' +
            ((r.tags && r.tags.length)
              ? '<div class="record-tags">' + r.tags.map(function (tag) {
                  return '<button type="button" class="tag-pill ' + (filters.tag === tag ? 'active' : '') + '" data-pick-tag="' + u.escapeHtml(tag) + '">#' + u.escapeHtml(tag) + '</button>';
                }).join('') + '</div>'
              : '') +
          '</article>'
        );
      }).join('') +
      '</div>'
    );
  }

  function render(container) {
    var u = LWD.utils;
    var store = LWD.store;
    var records = store.getState().records;
    var dailyCount = records.filter(function (r) { return r.mode === 'daily'; }).length;
    var bragCount = records.filter(function (r) { return r.mode === 'brag'; }).length;
    var allTags = getAllTags(records);

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">工作 Record</h1>' +
          '<p class="page-subtitle tabular">每日工作日誌 ' + dailyCount + ' 篇・專案成果里程碑 ' + bragCount + ' 項</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-secondary" id="rec-export-btn">' + u.icon('file-text', 15) + ' 匯出週報／月報</button>' +
          '<button type="button" class="btn btn-secondary" id="rec-new-brag-btn">' + u.icon('award', 15) + ' 新增 Brag Doc</button>' +
          '<button type="button" class="btn btn-primary" id="rec-new-daily-btn">' + u.icon('plus', 15) + ' 寫 Daily Log</button>' +
        '</div>' +
      '</div>' +

      '<div class="toolbar">' +
        '<div class="segmented" role="group" aria-label="Record 模式篩選">' +
          '<button type="button" class="segmented-btn ' + (filters.mode === 'all' ? 'active' : '') + '" data-rec-filter="all">全部 (' + records.length + ')</button>' +
          '<button type="button" class="segmented-btn ' + (filters.mode === 'daily' ? 'active' : '') + '" data-rec-filter="daily">每日日誌 (' + dailyCount + ')</button>' +
          '<button type="button" class="segmented-btn ' + (filters.mode === 'brag' ? 'active' : '') + '" data-rec-filter="brag">Brag Doc (' + bragCount + ')</button>' +
        '</div>' +
        '<div class="search-box">' +
          '<span class="search-box-icon">' + u.icon('search', 15) + '</span>' +
          '<input type="search" class="input" id="rec-search" placeholder="全文搜尋標題、內容、踩坑紀錄或量化成果..." value="' + u.escapeHtml(filters.query) + '">' +
        '</div>' +
      '</div>' +

      (allTags.length > 0
        ? '<div class="tag-bar" id="rec-tag-bar">' +
            '<button type="button" class="tag-pill ' + (!filters.tag ? 'active' : '') + '" data-filter-tag="">全部標籤</button>' +
            allTags.map(function (item) {
              return '<button type="button" class="tag-pill ' + (filters.tag === item.tag ? 'active' : '') + '" data-filter-tag="' + u.escapeHtml(item.tag) + '">#' + u.escapeHtml(item.tag) + ' <span class="tabular" style="opacity:0.7;">' + item.count + '</span></button>';
            }).join('') +
          '</div>'
        : '') +

      '<div id="records-list-mount"></div>';

    var listMount = container.querySelector('#records-list-mount');

    function updateListOnly() {
      var list = getFilteredRecords(store.getState().records);
      listMount.innerHTML = renderRecordCardsHtml(list);

      // Update active tag pills in header bar
      container.querySelectorAll('[data-filter-tag]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-filter-tag') === filters.tag);
      });

      listMount.querySelectorAll('[data-edit-rec]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-edit-rec');
          var target = store.getState().records.find(function (x) { return x.id === id; });
          if (target) openRecordEditor(target.mode, target);
        });
      });

      listMount.querySelectorAll('[data-del-rec]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var id = btn.getAttribute('data-del-rec');
          var target = store.getState().records.find(function (x) { return x.id === id; });
          if (!target) return;
          var ok = await LWD.modals.confirm({
            title: '刪除工作 Record',
            message: '確定要刪除「' + target.title + '」嗎？',
            confirmText: '刪除',
            danger: true
          });
          if (ok) {
            store.deleteRecord(id);
            u.toast('已刪除工作 Record', 'info');
          }
        });
      });

      listMount.querySelectorAll('[data-pick-tag]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tag = btn.getAttribute('data-pick-tag');
          filters.tag = filters.tag === tag ? '' : tag;
          updateListOnly();
        });
      });
    }

    container.querySelector('#rec-export-btn').addEventListener('click', function () {
      LWD.modals.openReportModal();
    });
    container.querySelector('#rec-new-daily-btn').addEventListener('click', function () {
      openRecordEditor('daily', null);
    });
    container.querySelector('#rec-new-brag-btn').addEventListener('click', function () {
      openRecordEditor('brag', null);
    });

    container.querySelectorAll('[data-rec-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filters.mode = btn.getAttribute('data-rec-filter');
        container.querySelectorAll('[data-rec-filter]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        updateListOnly();
      });
    });

    container.querySelectorAll('[data-filter-tag]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filters.tag = btn.getAttribute('data-filter-tag');
        updateListOnly();
      });
    });

    container.querySelector('#rec-search').addEventListener('input', function (e) {
      filters.query = e.target.value;
      updateListOnly();
    });

    updateListOnly();
  }

  LWD.views = LWD.views || {};
  LWD.views.records = {
    render: render,
    openEditor: openRecordEditor
  };
})(window);
