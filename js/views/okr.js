/* ==========================================================================
   View: Quarterly Goals & OKR Tracker (季度目標／OKR 進度追蹤專區)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var filters = {
    quarter: 'all',
    category: 'all' // all | work | life
  };

  function getCurrentQuarterLabel() {
    var now = new Date();
    var q = Math.floor(now.getMonth() / 3) + 1;
    return now.getFullYear() + ' Q' + q;
  }

  function getQuarterSuggestions() {
    var now = new Date();
    var y = now.getFullYear();
    var q = Math.floor(now.getMonth() / 3) + 1;
    var list = [];
    for (var offset = -1; offset <= 3; offset++) {
      var total = (y * 4 + (q - 1)) + offset;
      var ty = Math.floor(total / 4);
      var tq = (total % 4) + 1;
      list.push(ty + ' Q' + tq);
    }
    return list;
  }

  function openOkrEditor(existing) {
    var u = LWD.utils;
    var isEdit = Boolean(existing);
    var curQ = getCurrentQuarterLabel();
    var obj = existing || {
      quarter: curQ,
      category: 'work',
      title: '',
      description: '',
      status: 'on_track',
      keyResults: [
        { id: u.uid('kr'), title: '', current: 0, target: 100, unit: '%' }
      ]
    };

    var draftKrs = (obj.keyResults || []).map(function (kr) {
      return {
        id: kr.id || u.uid('kr'),
        title: kr.title || '',
        current: Number(kr.current) || 0,
        target: Number(kr.target) > 0 ? Number(kr.target) : 100,
        unit: kr.unit || '%'
      };
    });
    if (draftKrs.length === 0) {
      draftKrs.push({ id: u.uid('kr'), title: '', current: 0, target: 100, unit: '%' });
    }

    var quarterOptions = Array.from(new Set([obj.quarter].concat(getQuarterSuggestions()))).sort();

    LWD.modals.open({
      title: isEdit ? '編輯季度目標（OKR）' : '新增季度目標（OKR）',
      large: true,
      bodyHtml:
        '<form id="okr-editor-form">' +
          '<div class="form-group">' +
            '<label class="form-label" for="okr-title">目標名稱（Objective）*</label>' +
            '<input type="text" class="input" id="okr-title" required placeholder="例如：打造高效前端交付流程、本季穩定減脂與閱讀" value="' + u.escapeHtml(obj.title) + '">' +
          '</div>' +
          '<div class="form-row-3" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="okr-quarter">所屬季度</label>' +
              '<select class="select" id="okr-quarter">' +
                quarterOptions.map(function (q) {
                  return '<option value="' + u.escapeHtml(q) + '" ' + (obj.quarter === q ? 'selected' : '') + '>' + u.escapeHtml(q) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="okr-cat">領域分類</label>' +
              '<select class="select" id="okr-cat">' +
                '<option value="work" ' + (obj.category === 'work' ? 'selected' : '') + '>工作目標</option>' +
                '<option value="life" ' + (obj.category === 'life' ? 'selected' : '') + '>生活目標</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="okr-status">健康度狀態</label>' +
              '<select class="select" id="okr-status">' +
                '<option value="on_track" ' + (obj.status === 'on_track' ? 'selected' : '') + '>進度正常</option>' +
                '<option value="at_risk" ' + (obj.status === 'at_risk' ? 'selected' : '') + '>需要關注</option>' +
                '<option value="completed" ' + (obj.status === 'completed' ? 'selected' : '') + '>已達成</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="okr-desc">背景與策略備註（選填）</label>' +
            '<textarea class="textarea" id="okr-desc" style="min-height:64px;" placeholder="為什麼這季這個目標最重要？主要推進策略是什麼...">' + u.escapeHtml(obj.description) + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<div class="form-label">' +
              '<span>關鍵結果（Key Results）</span>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="okr-add-kr-btn">' + u.icon('plus', 13) + ' 新增 KR</button>' +
            '</div>' +
            '<div id="okr-kr-list" class="kr-editor-list"></div>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="okr-editor-form" class="btn btn-primary">' + (isEdit ? '儲存目標' : '建立目標') + '</button>',
      onMount: function (root) {
        var krListEl = root.querySelector('#okr-kr-list');

        function syncDraftFromInputs() {
          krListEl.querySelectorAll('[data-kr-row]').forEach(function (row, idx) {
            if (!draftKrs[idx]) return;
            draftKrs[idx].title = row.querySelector('[data-kr-title]').value;
            draftKrs[idx].current = parseFloat(row.querySelector('[data-kr-cur]').value) || 0;
            var tgt = parseFloat(row.querySelector('[data-kr-tgt]').value);
            draftKrs[idx].target = !isNaN(tgt) && tgt > 0 ? tgt : 100;
            draftKrs[idx].unit = row.querySelector('[data-kr-unit]').value.trim() || '%';
          });
        }

        function renderKrs() {
          krListEl.innerHTML = draftKrs.map(function (kr, idx) {
            return (
              '<div class="kr-editor-row" data-kr-row="' + idx + '">' +
                '<input type="text" class="input" data-kr-title placeholder="KR ' + (idx + 1) + '：例如「完成 4 本深度技術書閱讀」" value="' + u.escapeHtml(kr.title) + '">' +
                '<div class="kr-editor-nums">' +
                  '<input type="number" class="input" data-kr-cur step="any" min="0" title="目前值" placeholder="目前" value="' + u.escapeHtml(kr.current) + '">' +
                  '<span style="color:var(--text-tertiary);">/</span>' +
                  '<input type="number" class="input" data-kr-tgt step="any" min="1" title="目標值" placeholder="目標" value="' + u.escapeHtml(kr.target) + '">' +
                  '<input type="text" class="input" data-kr-unit title="單位" placeholder="單位" value="' + u.escapeHtml(kr.unit) + '" style="width:64px;">' +
                  '<button type="button" class="icon-btn danger" data-kr-del="' + idx + '" title="移除此 KR" aria-label="移除 KR">' + u.icon('x', 14) + '</button>' +
                '</div>' +
              '</div>'
            );
          }).join('');

          krListEl.querySelectorAll('[data-kr-del]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              syncDraftFromInputs();
              var i = parseInt(btn.getAttribute('data-kr-del'), 10);
              if (draftKrs.length > 1) {
                draftKrs.splice(i, 1);
                renderKrs();
              } else {
                draftKrs[0] = { id: u.uid('kr'), title: '', current: 0, target: 100, unit: '%' };
                renderKrs();
              }
            });
          });
        }

        root.querySelector('#okr-add-kr-btn').addEventListener('click', function () {
          syncDraftFromInputs();
          draftKrs.push({ id: u.uid('kr'), title: '', current: 0, target: 100, unit: '%' });
          renderKrs();
        });

        renderKrs();

        root.querySelector('#okr-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          syncDraftFromInputs();
          var title = root.querySelector('#okr-title').value.trim();
          if (!title) return;
          var cleanKrs = draftKrs.filter(function (k) { return k.title.trim(); });
          var payload = {
            title: title,
            quarter: root.querySelector('#okr-quarter').value,
            category: root.querySelector('#okr-cat').value,
            status: root.querySelector('#okr-status').value,
            description: root.querySelector('#okr-desc').value.trim(),
            keyResults: cleanKrs
          };
          if (isEdit) {
            LWD.store.updateObjective(existing.id, payload);
            u.toast('已更新季度目標', 'success');
          } else {
            LWD.store.addObjective(payload);
            u.toast('已建立新的季度目標', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  function render(container) {
    var u = LWD.utils;
    var store = LWD.store;
    var objectives = store.getState().objectives || [];
    var curQ = getCurrentQuarterLabel();

    var allQuarters = Array.from(new Set(objectives.map(function (o) { return o.quarter; }).filter(Boolean))).sort().reverse();
    if (filters.quarter !== 'all' && allQuarters.indexOf(filters.quarter) === -1) {
      filters.quarter = 'all';
    }

    var filtered = objectives.filter(function (o) {
      if (filters.quarter !== 'all' && o.quarter !== filters.quarter) return false;
      if (filters.category !== 'all' && o.category !== filters.category) return false;
      return true;
    });

    var avgProgress = filtered.length > 0
      ? Math.round(filtered.reduce(function (sum, o) { return sum + store.getObjectiveProgress(o); }, 0) / filtered.length)
      : 0;
    var workObjs = filtered.filter(function (o) { return o.category === 'work'; }).length;
    var lifeObjs = filtered.filter(function (o) { return o.category === 'life'; }).length;
    var doneObjs = filtered.filter(function (o) { return o.status === 'completed' || store.getObjectiveProgress(o) >= 100; }).length;

    var statusMeta = {
      on_track: { label: '進度正常', cls: 'badge-green' },
      at_risk: { label: '需要關注', cls: 'badge-amber' },
      completed: { label: '已達成', cls: 'badge-blue' }
    };

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">季度目標 OKR</h1>' +
          '<p class="page-subtitle">聚焦每季最重要的工作與生活關鍵結果，即時滑動更新進度，避免忙碌卻偏離方向。</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-primary" id="okr-new-btn">' + u.icon('plus', 15) + ' 新增季度目標</button>' +
        '</div>' +
      '</div>' +

      '<section class="habit-summary-row" aria-label="OKR 進度摘要">' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>目前篩選平均進度</span>' + u.icon('target', 14) + '</div>' +
          '<div class="metric-value" style="margin-top:6px;">' + avgProgress + '<span style="font-size:15px;font-weight:500;color:var(--text-tertiary);">%</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>工作目標</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + workObjs + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">項</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>生活目標</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + lifeObjs + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">項</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>已達成目標</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + doneObjs + '<span style="font-size:15px;font-weight:500;color:var(--text-tertiary);"> / ' + filtered.length + '</span></div>' +
        '</div>' +
      '</section>' +

      '<div class="toolbar">' +
        '<div class="segmented" role="group" aria-label="領域分類">' +
          '<button type="button" class="segmented-btn ' + (filters.category === 'all' ? 'active' : '') + '" data-okr-cat="all">全部</button>' +
          '<button type="button" class="segmented-btn ' + (filters.category === 'work' ? 'active' : '') + '" data-okr-cat="work">工作</button>' +
          '<button type="button" class="segmented-btn ' + (filters.category === 'life' ? 'active' : '') + '" data-okr-cat="life">生活</button>' +
        '</div>' +
        '<select class="select" id="okr-quarter-filter" style="width:auto;" aria-label="季度篩選">' +
          '<option value="all" ' + (filters.quarter === 'all' ? 'selected' : '') + '>全部季度</option>' +
          allQuarters.map(function (q) {
            return '<option value="' + u.escapeHtml(q) + '" ' + (filters.quarter === q ? 'selected' : '') + '>' + u.escapeHtml(q) + (q === curQ ? '（本季）' : '') + '</option>';
          }).join('') +
        '</select>' +
      '</div>' +

      (filtered.length === 0
        ? '<div class="surface-panel"><div class="empty-state">' +
            '<div class="empty-state-icon">' + u.icon('target', 18) + '</div>' +
            '<p class="empty-state-title">尚無符合條件的季度目標</p>' +
            '<p class="empty-state-desc">建議每季設定 2～4 個最具影響力的工作與生活目標，搭配可量化的 Key Results。</p>' +
            '<button type="button" class="btn btn-primary btn-sm" id="okr-empty-new">' + u.icon('plus', 14) + ' 建立第一個 OKR</button>' +
          '</div></div>'
        : '<div class="okr-list">' +
          filtered.map(function (obj) {
            var pct = store.getObjectiveProgress(obj);
            var st = statusMeta[obj.status] || statusMeta.on_track;
            var krs = obj.keyResults || [];
            return (
              '<article class="okr-card">' +
                '<div class="okr-card-header">' +
                  '<div style="min-width:0;flex:1;">' +
                    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px;">' +
                      '<span class="badge badge-neutral mono">' + u.escapeHtml(obj.quarter) + '</span>' +
                      '<span class="badge ' + (obj.category === 'work' ? 'badge-blue' : 'badge-green') + '">' + (obj.category === 'work' ? '工作' : '生活') + '</span>' +
                      '<span class="badge ' + st.cls + '">' + st.label + '</span>' +
                    '</div>' +
                    '<h3 class="okr-card-title">' + u.escapeHtml(obj.title) + '</h3>' +
                    (obj.description ? '<p class="okr-card-desc">' + u.escapeHtml(obj.description) + '</p>' : '') +
                  '</div>' +
                  '<div class="okr-head-right">' +
                    '<div class="okr-pct-badge tabular">' + pct + '%</div>' +
                    '<div style="display:flex;gap:2px;">' +
                      '<button type="button" class="icon-btn" data-okr-edit="' + u.escapeHtml(obj.id) + '" title="編輯目標與 KR" aria-label="編輯目標">' + u.icon('edit', 15) + '</button>' +
                      '<button type="button" class="icon-btn danger" data-okr-del="' + u.escapeHtml(obj.id) + '" title="刪除目標" aria-label="刪除目標">' + u.icon('trash', 15) + '</button>' +
                    '</div>' +
                  '</div>' +
                '</div>' +

                '<div class="okr-progress-track">' +
                  '<div class="okr-progress-fill" style="width:' + pct + '%;"></div>' +
                '</div>' +

                (krs.length > 0
                  ? '<div class="kr-list">' +
                    krs.map(function (kr) {
                      var krPct = kr.target > 0 ? Math.min(100, Math.max(0, Math.round((kr.current / kr.target) * 100))) : 0;
                      var step = kr.target <= 20 ? 1 : (kr.target <= 100 ? 5 : Math.max(1, Math.round(kr.target / 20)));
                      return (
                        '<div class="kr-item">' +
                          '<div class="kr-item-top">' +
                            '<span class="kr-item-title">' + u.escapeHtml(kr.title) + '</span>' +
                            '<span class="kr-item-metric tabular">' +
                              '<strong>' + Number(kr.current) + '</strong> / ' + Number(kr.target) + ' ' + u.escapeHtml(kr.unit || '') +
                              ' <span style="color:var(--text-tertiary);">(' + krPct + '%)</span>' +
                            '</span>' +
                          '</div>' +
                          '<div class="kr-controls-row">' +
                            '<button type="button" class="kr-step-btn" data-kr-step="-' + step + '" data-obj-id="' + u.escapeHtml(obj.id) + '" data-kr-id="' + u.escapeHtml(kr.id) + '" aria-label="減少進度">−</button>' +
                            '<input type="range" class="kr-slider" min="0" max="' + kr.target + '" step="' + (kr.target <= 10 ? 0.5 : 1) + '" value="' + Math.min(kr.current, kr.target) + '" data-kr-slider data-obj-id="' + u.escapeHtml(obj.id) + '" data-kr-id="' + u.escapeHtml(kr.id) + '" aria-label="' + u.escapeHtml(kr.title) + ' 進度">' +
                            '<button type="button" class="kr-step-btn" data-kr-step="' + step + '" data-obj-id="' + u.escapeHtml(obj.id) + '" data-kr-id="' + u.escapeHtml(kr.id) + '" aria-label="增加進度">＋</button>' +
                          '</div>' +
                        '</div>'
                      );
                    }).join('') +
                    '</div>'
                  : '<p class="form-hint" style="margin:10px 0 0;">尚未設定關鍵結果（KR），點擊右上角編輯新增。</p>') +
              '</article>'
            );
          }).join('') +
          '</div>');

    // Bind events
    container.querySelector('#okr-new-btn').addEventListener('click', function () {
      openOkrEditor(null);
    });
    var emptyBtn = container.querySelector('#okr-empty-new');
    if (emptyBtn) emptyBtn.addEventListener('click', function () { openOkrEditor(null); });

    container.querySelectorAll('[data-okr-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filters.category = btn.getAttribute('data-okr-cat');
        render(container);
      });
    });

    container.querySelector('#okr-quarter-filter').addEventListener('change', function (e) {
      filters.quarter = e.target.value;
      render(container);
    });

    container.querySelectorAll('[data-okr-edit]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-okr-edit');
        var target = (store.getState().objectives || []).find(function (x) { return x.id === id; });
        if (target) openOkrEditor(target);
      });
    });

    container.querySelectorAll('[data-okr-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-okr-del');
        var target = (store.getState().objectives || []).find(function (x) { return x.id === id; });
        if (!target) return;
        var ok = await LWD.modals.confirm({
          title: '刪除季度目標',
          message: '確定要刪除「' + target.title + '」及其所有關鍵結果嗎？',
          confirmText: '刪除',
          danger: true
        });
        if (ok) {
          store.deleteObjective(id);
          u.toast('已刪除季度目標', 'info');
        }
      });
    });

    container.querySelectorAll('[data-kr-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var delta = parseFloat(btn.getAttribute('data-kr-step')) || 1;
        var objId = btn.getAttribute('data-obj-id');
        var krId = btn.getAttribute('data-kr-id');
        var obj = (store.getState().objectives || []).find(function (x) { return x.id === objId; });
        if (!obj) return;
        var kr = (obj.keyResults || []).find(function (k) { return k.id === krId; });
        if (!kr) return;
        var nextVal = Math.max(0, Math.min(kr.target, Math.round((Number(kr.current) + delta) * 100) / 100));
        store.updateKeyResultValue(objId, krId, nextVal);
      });
    });

    container.querySelectorAll('[data-kr-slider]').forEach(function (slider) {
      slider.addEventListener('change', function () {
        var objId = slider.getAttribute('data-obj-id');
        var krId = slider.getAttribute('data-kr-id');
        var val = parseFloat(slider.value) || 0;
        store.updateKeyResultValue(objId, krId, val);
      });
    });
  }

  LWD.views = LWD.views || {};
  LWD.views.okr = {
    render: render,
    openEditor: openOkrEditor,
    getCurrentQuarterLabel: getCurrentQuarterLabel
  };
})(window);
