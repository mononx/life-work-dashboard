/* ==========================================================================
   View: Subscriptions & Milestone Countdowns (定期訂閱與重要紀念日倒數提醒)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var filters = {
    type: 'all', // all | subscription | milestone
    query: ''
  };

  var CYCLE_LABELS = {
    weekly: '每週',
    monthly: '每月',
    quarterly: '每季',
    yearly: '每年',
    once: '單次'
  };

  function openReminderEditor(initialType, existing) {
    var u = LWD.utils;
    var isEdit = Boolean(existing);
    var type = isEdit ? existing.type : (initialType === 'milestone' ? 'milestone' : 'subscription');
    var r = existing || {
      type: type,
      title: '',
      category: type === 'subscription' ? 'AI 工具' : '重要紀念日',
      date: u.addDays(u.todayStr(), 14),
      cycle: type === 'subscription' ? 'monthly' : 'yearly',
      amount: '',
      currency: 'TWD',
      remindDays: type === 'subscription' ? 7 : 14,
      notes: '',
      url: ''
    };

    function renderCycleOptions(t, selected) {
      var list = t === 'subscription'
        ? [['monthly', '每月扣款'], ['yearly', '每年扣款'], ['quarterly', '每季扣款'], ['weekly', '每週扣款']]
        : [['yearly', '每年循環'], ['once', '單次到期']];
      return list.map(function (pair) {
        return '<option value="' + pair[0] + '" ' + (selected === pair[0] ? 'selected' : '') + '>' + pair[1] + '</option>';
      }).join('');
    }

    LWD.modals.open({
      title: isEdit ? '編輯提醒項目' : (type === 'subscription' ? '新增定期訂閱提醒' : '新增重要日期／紀念日倒數'),
      bodyHtml:
        '<form id="reminder-editor-form">' +
          (!isEdit
            ? '<div class="form-group">' +
                '<div class="segmented" id="rem-type-switch">' +
                  '<button type="button" class="segmented-btn ' + (type === 'subscription' ? 'active' : '') + '" data-rem-type="subscription">定期訂閱續費</button>' +
                  '<button type="button" class="segmented-btn ' + (type === 'milestone' ? 'active' : '') + '" data-rem-type="milestone">重要日期／紀念日</button>' +
                '</div>' +
              '</div>'
            : '') +
          '<div class="form-row" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rem-title">名稱 *</label>' +
              '<input type="text" class="input" id="rem-title" required placeholder="' + (type === 'subscription' ? '例如：ChatGPT Plus、iCloud+、網域續費' : '例如：護照到期、結婚紀念日、家人生日') + '" value="' + u.escapeHtml(r.title) + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rem-cat">分類</label>' +
              '<input type="text" class="input" id="rem-cat" placeholder="例如：AI 工具 / 雲端 / 家庭" value="' + u.escapeHtml(r.category) + '">' +
            '</div>' +
          '</div>' +
          '<div class="form-row-3" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rem-date" id="rem-date-label">' + (type === 'subscription' ? '下次扣款日 *' : '目標日期 *') + '</label>' +
              '<input type="date" class="input" id="rem-date" required value="' + u.escapeHtml(r.date) + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rem-cycle">週期</label>' +
              '<select class="select" id="rem-cycle">' + renderCycleOptions(type, r.cycle) + '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rem-remind-days">提前幾天提醒</label>' +
              '<input type="number" class="input" id="rem-remind-days" min="0" max="180" value="' + u.escapeHtml(r.remindDays) + '">' +
            '</div>' +
          '</div>' +
          '<div id="rem-cost-row" class="form-row" style="margin-bottom:14px;' + (type === 'milestone' ? 'display:none;' : '') + '">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rem-amount">每期金額（選填）</label>' +
              '<input type="number" class="input" id="rem-amount" min="0" step="0.01" placeholder="例如：20 或 390" value="' + (r.amount > 0 ? u.escapeHtml(r.amount) : '') + '">' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="rem-currency">幣別</label>' +
              '<select class="select" id="rem-currency">' +
                ['TWD', 'HKD', 'USD', 'JPY', 'EUR'].map(function (c) {
                  return '<option value="' + c + '" ' + (r.currency === c ? 'selected' : '') + '>' + c + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="rem-url">管理連結（選填，如取消訂閱頁面）</label>' +
            '<input type="url" class="input" id="rem-url" placeholder="https://..." value="' + u.escapeHtml(r.url) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="rem-notes">備註</label>' +
            '<textarea class="textarea" id="rem-notes" placeholder="扣款信用卡、取消前檢查事項或準備清單...">' + u.escapeHtml(r.notes) + '</textarea>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="reminder-editor-form" class="btn btn-primary">' + (isEdit ? '儲存變更' : '建立提醒') + '</button>',
      onMount: function (root) {
        var curType = type;
        var cycleEl = root.querySelector('#rem-cycle');
        var costRow = root.querySelector('#rem-cost-row');
        var dateLabel = root.querySelector('#rem-date-label');
        var titleInput = root.querySelector('#rem-title');
        var catInput = root.querySelector('#rem-cat');
        var remindInput = root.querySelector('#rem-remind-days');

        var sw = root.querySelector('#rem-type-switch');
        if (sw) {
          sw.querySelectorAll('[data-rem-type]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var next = btn.getAttribute('data-rem-type');
              if (next === curType) return;
              curType = next;
              sw.querySelectorAll('[data-rem-type]').forEach(function (b) {
                b.classList.toggle('active', b === btn);
              });
              root.querySelector('#modal-title').textContent =
                curType === 'subscription' ? '新增定期訂閱提醒' : '新增重要日期／紀念日倒數';
              costRow.style.display = curType === 'subscription' ? '' : 'none';
              dateLabel.textContent = curType === 'subscription' ? '下次扣款日 *' : '目標日期 *';
              titleInput.placeholder = curType === 'subscription' ? '例如：ChatGPT Plus、iCloud+、網域續費' : '例如：護照到期、結婚紀念日、家人生日';
              cycleEl.innerHTML = renderCycleOptions(curType, curType === 'subscription' ? 'monthly' : 'yearly');
              if (!catInput.value || catInput.value === 'AI 工具' || catInput.value === '重要紀念日') {
                catInput.value = curType === 'subscription' ? 'AI 工具' : '重要紀念日';
              }
              remindInput.value = curType === 'subscription' ? '7' : '14';
            });
          });
        }

        root.querySelector('#reminder-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var title = titleInput.value.trim();
          if (!title) return;
          var payload = {
            type: curType,
            title: title,
            category: catInput.value.trim() || (curType === 'subscription' ? '軟體服務' : '重要紀念日'),
            date: root.querySelector('#rem-date').value,
            cycle: cycleEl.value,
            amount: curType === 'subscription' ? (parseFloat(root.querySelector('#rem-amount').value) || 0) : 0,
            currency: root.querySelector('#rem-currency').value,
            remindDays: parseInt(remindInput.value, 10) || 0,
            url: root.querySelector('#rem-url').value.trim(),
            notes: root.querySelector('#rem-notes').value.trim()
          };
          if (isEdit) {
            LWD.store.updateReminder(existing.id, payload);
            u.toast('提醒項目已更新', 'success');
          } else {
            LWD.store.addReminder(payload);
            u.toast('已建立提醒項目', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  function formatSpendSummary(reminders) {
    var byCurrency = {};
    reminders.forEach(function (r) {
      if (r.type !== 'subscription' || !(r.amount > 0)) return;
      var meta = LWD.store.getReminderMeta(r);
      var cur = r.currency || 'TWD';
      byCurrency[cur] = (byCurrency[cur] || 0) + meta.monthlyAmount;
    });
    var keys = Object.keys(byCurrency);
    if (keys.length === 0) return '尚未設定金額';
    return keys.map(function (cur) {
      var val = Math.round(byCurrency[cur] * 100) / 100;
      return cur + ' ' + val.toLocaleString();
    }).join(' ＋ ');
  }

  function renderCardsHtml(items) {
    var u = LWD.utils;
    if (items.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<div class="empty-state-icon">' + u.icon('bell', 18) + '</div>' +
          '<p class="empty-state-title">尚無符合條件的訂閱或倒數項目</p>' +
          '<p class="empty-state-desc">記錄 AI 工具、雲端空間、網域續費日或重要紀念日，到期前自動在首頁提醒。</p>' +
        '</div></div>'
      );
    }

    return (
      '<div class="reminders-grid">' +
      items.map(function (item) {
        var r = item.reminder;
        var m = item.meta;
        var isSub = r.type === 'subscription';
        var priceText = isSub && r.amount > 0
          ? (u.escapeHtml(r.currency) + ' ' + Number(r.amount).toLocaleString() + ' / ' + (CYCLE_LABELS[r.cycle] || r.cycle))
          : (CYCLE_LABELS[r.cycle] || '');

        return (
          '<article class="reminder-card ' + (m.isWithinAlert ? 'is-alert' : '') + '">' +
            '<div class="reminder-card-top">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<span class="badge ' + (isSub ? 'badge-blue' : 'badge-green') + '">' +
                  (isSub ? u.icon('credit-card', 11) + ' 定期訂閱' : u.icon('calendar', 11) + ' 重要倒數') +
                '</span>' +
                '<span class="badge badge-neutral">' + u.escapeHtml(r.category) + '</span>' +
              '</div>' +
              '<span class="badge ' + m.badgeCls + ' tabular">' + u.escapeHtml(m.countdownLabel) + '</span>' +
            '</div>' +

            '<h3 class="reminder-card-title">' + u.escapeHtml(r.title) + '</h3>' +

            '<div class="reminder-card-meta-row">' +
              '<span class="mono" style="font-size:12.5px;color:var(--text-secondary);">' +
                (isSub ? '下次扣款：' : '目標日期：') + u.escapeHtml(m.effectiveDate) + '（週' + u.getWeekdayZh(m.effectiveDate) + '）' +
              '</span>' +
              (priceText ? '<span class="reminder-price tabular">' + priceText + '</span>' : '') +
            '</div>' +

            (r.notes ? '<p class="reminder-card-notes">' + u.escapeHtml(r.notes) + '</p>' : '') +

            '<div class="reminder-card-footer">' +
              '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                (isSub
                  ? '<button type="button" class="btn btn-secondary btn-sm" data-rem-advance="' + u.escapeHtml(r.id) + '" title="推算至下一個扣款週期">' +
                      u.icon('repeat', 12) + ' 已續費→下期' +
                    '</button>'
                  : '<span class="form-hint">提前 ' + r.remindDays + ' 天提醒</span>') +
                (r.url
                  ? '<a href="' + u.escapeHtml(r.url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">管理 ' + u.icon('external-link', 12) + '</a>'
                  : '') +
              '</div>' +
              '<div style="display:flex;gap:2px;">' +
                '<button type="button" class="icon-btn" data-rem-edit="' + u.escapeHtml(r.id) + '" title="編輯" aria-label="編輯提醒">' + u.icon('edit', 14) + '</button>' +
                '<button type="button" class="icon-btn danger" data-rem-del="' + u.escapeHtml(r.id) + '" title="刪除" aria-label="刪除提醒">' + u.icon('trash', 14) + '</button>' +
              '</div>' +
            '</div>' +
          '</article>'
        );
      }).join('') +
      '</div>'
    );
  }

  function render(container) {
    var u = LWD.utils;
    var store = LWD.store;
    var reminders = store.getState().reminders || [];

    var enriched = reminders.map(function (r) {
      return { reminder: r, meta: store.getReminderMeta(r) };
    }).sort(function (a, b) {
      return a.meta.daysUntil - b.meta.daysUntil;
    });

    var subCount = reminders.filter(function (r) { return r.type === 'subscription'; }).length;
    var milestoneCount = reminders.filter(function (r) { return r.type === 'milestone'; }).length;
    var alertCount = enriched.filter(function (x) { return x.meta.isWithinAlert; }).length;
    var spendSummary = formatSpendSummary(reminders);

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">訂閱與倒數提醒</h1>' +
          '<p class="page-subtitle">追蹤軟體訂閱續費日與重要紀念日，到期前自動於首頁主動提醒，避免忘記取消扣款。</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-secondary" id="rem-new-mile-btn">' + u.icon('calendar', 15) + ' 新增紀念日</button>' +
          '<button type="button" class="btn btn-primary" id="rem-new-sub-btn">' + u.icon('plus', 15) + ' 新增訂閱</button>' +
        '</div>' +
      '</div>' +

      '<section class="habit-summary-row" aria-label="訂閱與提醒摘要">' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>即將到期警示</span>' + u.icon('bell', 14) + '</div>' +
          '<div class="metric-value" style="margin-top:6px;' + (alertCount > 0 ? 'color:var(--accent-amber);' : '') + '">' + alertCount + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">項</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>定期訂閱數</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + subCount + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">個服務</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>重要紀念日／倒數</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + milestoneCount + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">項</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>月均訂閱估算</span></div>' +
          '<div class="metric-value tabular" style="margin-top:6px;font-size:16px;line-height:1.45;">' + u.escapeHtml(spendSummary) + '</div>' +
        '</div>' +
      '</section>' +

      '<div class="toolbar">' +
        '<div class="segmented" role="group" aria-label="類型篩選">' +
          '<button type="button" class="segmented-btn ' + (filters.type === 'all' ? 'active' : '') + '" data-rem-filter="all">全部 (' + reminders.length + ')</button>' +
          '<button type="button" class="segmented-btn ' + (filters.type === 'subscription' ? 'active' : '') + '" data-rem-filter="subscription">定期訂閱 (' + subCount + ')</button>' +
          '<button type="button" class="segmented-btn ' + (filters.type === 'milestone' ? 'active' : '') + '" data-rem-filter="milestone">重要倒數 (' + milestoneCount + ')</button>' +
        '</div>' +
        '<div class="search-box">' +
          '<span class="search-box-icon">' + u.icon('search', 15) + '</span>' +
          '<input type="search" class="input" id="rem-search" placeholder="搜尋訂閱服務、紀念日或備註..." value="' + u.escapeHtml(filters.query) + '">' +
        '</div>' +
      '</div>' +

      '<div id="reminders-grid-mount"></div>';

    var gridMount = container.querySelector('#reminders-grid-mount');

    function updateGridOnly() {
      var q = filters.query.trim().toLowerCase();
      var filtered = enriched.filter(function (x) {
        if (filters.type !== 'all' && x.reminder.type !== filters.type) return false;
        if (q) {
          var hay = (x.reminder.title + ' ' + x.reminder.category + ' ' + x.reminder.notes).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
      gridMount.innerHTML = renderCardsHtml(filtered);

      gridMount.querySelectorAll('[data-rem-advance]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var updated = store.advanceSubscriptionDate(btn.getAttribute('data-rem-advance'));
          if (updated) {
            u.toast('已更新下次扣款日為 ' + updated.date, 'success');
          }
        });
      });

      gridMount.querySelectorAll('[data-rem-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-rem-edit');
          var target = store.getState().reminders.find(function (x) { return x.id === id; });
          if (target) openReminderEditor(target.type, target);
        });
      });

      gridMount.querySelectorAll('[data-rem-del]').forEach(function (btn) {
        btn.addEventListener('click', async function () {
          var id = btn.getAttribute('data-rem-del');
          var target = store.getState().reminders.find(function (x) { return x.id === id; });
          if (!target) return;
          var ok = await LWD.modals.confirm({
            title: '刪除提醒項目',
            message: '確定要刪除「' + target.title + '」嗎？',
            confirmText: '刪除',
            danger: true
          });
          if (ok) {
            store.deleteReminder(id);
            u.toast('已刪除提醒項目', 'info');
          }
        });
      });
    }

    container.querySelector('#rem-new-sub-btn').addEventListener('click', function () {
      openReminderEditor('subscription', null);
    });
    container.querySelector('#rem-new-mile-btn').addEventListener('click', function () {
      openReminderEditor('milestone', null);
    });

    container.querySelectorAll('[data-rem-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filters.type = btn.getAttribute('data-rem-filter');
        container.querySelectorAll('[data-rem-filter]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        updateGridOnly();
      });
    });

    container.querySelector('#rem-search').addEventListener('input', function (e) {
      filters.query = e.target.value;
      updateGridOnly();
    });

    updateGridOnly();
  }

  LWD.views = LWD.views || {};
  LWD.views.reminders = {
    render: render,
    openEditor: openReminderEditor
  };
})(window);
