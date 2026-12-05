/* ==========================================================================
   Global Command Palette & Full-Text Quick Search (⌘K / Ctrl+K + Mobile)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  function getQuickActions() {
    return [
      {
        id: 'act-new-task',
        group: '快速操作',
        icon: 'plus',
        title: '新增待辦任務',
        subtitle: '支援子任務與重複週期設定',
        keywords: '新增 任務 task todo add',
        run: function () {
          LWD.app.navigate('tasks');
          setTimeout(function () {
            if (LWD.views.tasks && LWD.views.tasks.openEditor) LWD.views.tasks.openEditor(null);
          }, 30);
        }
      },
      {
        id: 'act-daily-log',
        group: '快速操作',
        icon: 'book-open',
        title: '撰寫今日工作日誌（Daily Log）',
        subtitle: '記錄今日完成、問題踩坑與明日待辦',
        keywords: '日誌 daily log record 工作',
        run: function () {
          LWD.app.navigate('records');
          setTimeout(function () {
            if (LWD.views.records && LWD.views.records.openEditor) LWD.views.records.openEditor('daily', null);
          }, 30);
        }
      },
      {
        id: 'act-brag-doc',
        group: '快速操作',
        icon: 'award',
        title: '新增專案成果里程碑（Brag Doc）',
        subtitle: '記錄背景目標、關鍵產出與量化成果',
        keywords: 'brag doc 里程碑 成果 專案',
        run: function () {
          LWD.app.navigate('records');
          setTimeout(function () {
            if (LWD.views.records && LWD.views.records.openEditor) LWD.views.records.openEditor('brag', null);
          }, 30);
        }
      },
      {
        id: 'act-new-okr',
        group: '快速操作',
        icon: 'target',
        title: '新增季度目標（OKR）',
        subtitle: '設定目標與關鍵結果進度追蹤',
        keywords: 'okr 季度 目標 進度 goal',
        run: function () {
          LWD.app.navigate('okr');
          setTimeout(function () {
            if (LWD.views.okr && LWD.views.okr.openEditor) LWD.views.okr.openEditor(null);
          }, 30);
        }
      },
      {
        id: 'act-new-reminder',
        group: '快速操作',
        icon: 'bell',
        title: '新增訂閱續費或紀念日倒數',
        subtitle: '到期前自動在首頁提醒',
        keywords: '訂閱 續費 倒數 紀念日 提醒 subscription',
        run: function () {
          LWD.app.navigate('reminders');
          setTimeout(function () {
            if (LWD.views.reminders && LWD.views.reminders.openEditor) LWD.views.reminders.openEditor('subscription', null);
          }, 30);
        }
      },
      {
        id: 'act-export-report',
        group: '快速操作',
        icon: 'file-text',
        title: '匯出 Markdown 週報／月報',
        subtitle: '整合 Brag Doc、Daily Log 與已完成工作任務',
        keywords: '週報 月報 匯出 markdown report',
        run: function () {
          LWD.modals.openReportModal();
        }
      },
      {
        id: 'act-sync',
        group: '系統與同步',
        icon: 'lock',
        title: '開啟 Gist 加密同步與備份設定',
        subtitle: '管理 Secret Gist、AES-256-GCM 加密與 JSON 備份',
        keywords: '同步 gist 備份 加密 sync backup aes',
        run: function () {
          LWD.modals.openSyncModal();
        }
      },
      {
        id: 'act-theme',
        group: '系統與同步',
        icon: 'moon',
        title: '切換深色／淺色模式',
        subtitle: '即時切換介面配色主題',
        keywords: '深色 淺色 主題 theme dark light',
        run: function () {
          LWD.app.toggleTheme();
        }
      }
    ];
  }

  function getNavItems() {
    return [
      { id: 'nav-go-overview', group: '前往專區', icon: 'home', title: '總覽首頁', subtitle: '關鍵指標、焦點任務與提醒', keywords: '首頁 總覽 overview home', route: 'overview' },
      { id: 'nav-go-tasks', group: '前往專區', icon: 'check-square', title: '待辦任務（清單與看板）', subtitle: '工作／生活任務、子任務與重複排程', keywords: '任務 待辦 看板 tasks kanban', route: 'tasks' },
      { id: 'nav-go-records', group: '前往專區', icon: 'book-open', title: '工作 Record', subtitle: 'Daily Log 與 Brag Doc 成果記錄', keywords: '工作 record 日誌 brag', route: 'records' },
      { id: 'nav-go-okr', group: '前往專區', icon: 'target', title: '季度目標 OKR', subtitle: '季度目標與 Key Results 進度追蹤', keywords: 'okr 季度 目標 關鍵結果', route: 'okr' },
      { id: 'nav-go-habits', group: '前往專區', icon: 'flame', title: '習慣追蹤與熱力圖', subtitle: '7 天打卡矩陣與年度活躍熱力圖', keywords: '習慣 打卡 熱力圖 habits heatmap', route: 'habits' },
      { id: 'nav-go-notes', group: '前往專區', icon: 'lightbulb', title: '靈感收集箱', subtitle: '快速筆記、置頂與一鍵轉待辦', keywords: '筆記 靈感 notes inbox', route: 'notes' },
      { id: 'nav-go-reminders', group: '前往專區', icon: 'bell', title: '訂閱與倒數提醒', subtitle: '軟體訂閱續費與重要紀念日', keywords: '訂閱 倒數 提醒 reminders', route: 'reminders' },
      { id: 'nav-go-k8s', group: '前往專區', icon: 'terminal', title: '溫習區與 K8s 知識庫', subtitle: 'K8s 功能組件、常用指令、6 大對照表、排查手冊與測驗', keywords: 'k8s kubernetes pod kubectl 排查 測驗 閃卡 溫習 組件 架構 指令', route: 'k8s' }
    ].map(function (item) {
      item.run = function () { LWD.app.navigate(item.route); };
      return item;
    });
  }

  function searchAllData(query) {
    var q = query.trim().toLowerCase();
    var state = LWD.store.getState();
    var results = [];

    if (!q) {
      return getQuickActions().concat(getNavItems());
    }

    // 1. Tasks
    (state.tasks || []).forEach(function (t) {
      var subText = (t.subtasks || []).map(function (s) { return s.title; }).join(' ');
      var hay = (t.title + ' ' + t.description + ' ' + (t.tags || []).join(' ') + ' ' + subText).toLowerCase();
      if (hay.indexOf(q) >= 0) {
        var stLabel = t.status === 'done' ? '已完成' : (t.status === 'in_progress' ? '進行中' : '待辦');
        results.push({
          id: 'res-task-' + t.id,
          group: '待辦任務',
          icon: 'check-square',
          title: t.title,
          subtitle: (t.category === 'work' ? '工作' : '生活') + '・' + stLabel + (t.dueDate ? '・截止 ' + t.dueDate : ''),
          run: function () {
            LWD.app.navigate('tasks');
            setTimeout(function () {
              if (LWD.views.tasks && LWD.views.tasks.openEditor) LWD.views.tasks.openEditor(t);
            }, 40);
          }
        });
      }
    });

    // 2. Work Records
    (state.records || []).forEach(function (r) {
      var f = r.fields || {};
      var hay = [r.title, r.date, (r.tags || []).join(' '), f.done, f.blockers, f.tomorrow, f.context, f.deliverables, f.impact].join(' ').toLowerCase();
      if (hay.indexOf(q) >= 0) {
        results.push({
          id: 'res-rec-' + r.id,
          group: '工作 Record',
          icon: r.mode === 'brag' ? 'award' : 'book-open',
          title: r.title,
          subtitle: (r.mode === 'brag' ? 'Brag Doc' : 'Daily Log') + '・' + r.date,
          run: function () {
            LWD.app.navigate('records');
            setTimeout(function () {
              if (LWD.views.records && LWD.views.records.openEditor) LWD.views.records.openEditor(r.mode, r);
            }, 40);
          }
        });
      }
    });

    // 3. OKR Objectives
    (state.objectives || []).forEach(function (o) {
      var krText = (o.keyResults || []).map(function (k) { return k.title; }).join(' ');
      var hay = (o.title + ' ' + o.quarter + ' ' + o.description + ' ' + krText).toLowerCase();
      if (hay.indexOf(q) >= 0) {
        var pct = LWD.store.getObjectiveProgress(o);
        results.push({
          id: 'res-okr-' + o.id,
          group: '季度目標 OKR',
          icon: 'target',
          title: o.title,
          subtitle: o.quarter + '・' + (o.category === 'work' ? '工作' : '生活') + '・進度 ' + pct + '%',
          run: function () {
            LWD.app.navigate('okr');
            setTimeout(function () {
              if (LWD.views.okr && LWD.views.okr.openEditor) LWD.views.okr.openEditor(o);
            }, 40);
          }
        });
      }
    });

    // 4. Notes
    (state.notes || []).forEach(function (n) {
      var hay = (n.title + ' ' + n.content + ' ' + (n.tags || []).join(' ')).toLowerCase();
      if (hay.indexOf(q) >= 0) {
        results.push({
          id: 'res-note-' + n.id,
          group: '靈感收集箱',
          icon: 'lightbulb',
          title: n.title || n.content.split('\n')[0].slice(0, 40),
          subtitle: n.content.replace(/\n+/g, ' ').slice(0, 64),
          run: function () {
            LWD.app.navigate('notes');
          }
        });
      }
    });

    // 5. Reminders
    (state.reminders || []).forEach(function (r) {
      var hay = (r.title + ' ' + r.category + ' ' + r.notes).toLowerCase();
      if (hay.indexOf(q) >= 0) {
        var m = LWD.store.getReminderMeta(r);
        results.push({
          id: 'res-rem-' + r.id,
          group: '訂閱與倒數',
          icon: 'bell',
          title: r.title,
          subtitle: m.effectiveDate + '・' + m.countdownLabel,
          run: function () {
            LWD.app.navigate('reminders');
            setTimeout(function () {
              if (LWD.views.reminders && LWD.views.reminders.openEditor) LWD.views.reminders.openEditor(r.type, r);
            }, 40);
          }
        });
      }
    });

    // 6. Habits
    (state.habits || []).forEach(function (h) {
      var hay = (h.name + ' ' + h.category).toLowerCase();
      if (hay.indexOf(q) >= 0) {
        var st = LWD.store.getHabitStats(h);
        results.push({
          id: 'res-hab-' + h.id,
          group: '習慣追蹤',
          icon: 'flame',
          title: h.name,
          subtitle: h.category + '・目前連續 ' + st.currentStreak + ' 天',
          run: function () {
            LWD.app.navigate('habits');
          }
        });
      }
    });

    // 7. K8s Architecture Components & Core Features
    var k8sCompGroups = (LWD.K8S_COMPONENTS && Array.isArray(LWD.K8S_COMPONENTS.groups)) ? LWD.K8S_COMPONENTS.groups : [];
    k8sCompGroups.forEach(function (g) {
      (g.items || []).forEach(function (comp, idx) {
        var hay = [comp.name, comp.role, comp.desc, g.title].join(' ').toLowerCase();
        if (hay.indexOf(q) >= 0) {
          results.push({
            id: 'res-k8s-comp-' + g.id + '-' + idx,
            group: 'K8s 架構組件',
            icon: 'book-open',
            title: comp.name + '（' + comp.role + '）',
            subtitle: g.title + '・' + comp.desc.slice(0, 60),
            run: function () {
              if (LWD.views.k8s && LWD.views.k8s.openReferencePanel) {
                LWD.views.k8s.openReferencePanel('arch');
              } else {
                LWD.app.navigate('k8s');
              }
            }
          });
        }
      });
    });

    (LWD.K8S_FEATURES || []).forEach(function (feat, idx) {
      var hay = [feat.title, feat.badge, feat.desc, feat.objects].join(' ').toLowerCase();
      if (hay.indexOf(q) >= 0) {
        results.push({
          id: 'res-k8s-feat-' + idx,
          group: 'K8s 核心功能',
          icon: 'book-open',
          title: feat.title,
          subtitle: feat.badge + '・' + feat.desc.slice(0, 60),
          run: function () {
            if (LWD.views.k8s && LWD.views.k8s.openReferencePanel) {
              LWD.views.k8s.openReferencePanel('arch');
            } else {
              LWD.app.navigate('k8s');
            }
          }
        });
      }
    });

    // 8. K8s Common kubectl Commands
    (LWD.K8S_COMMANDS || []).forEach(function (item, idx) {
      var hay = (item.cmd + ' ' + item.desc).toLowerCase();
      if (hay.indexOf(q) >= 0) {
        results.push({
          id: 'res-k8s-cmd-' + idx,
          group: 'K8s 常用指令',
          icon: 'terminal',
          title: item.cmd,
          subtitle: item.desc,
          run: function () {
            if (LWD.views.k8s && LWD.views.k8s.openReferencePanel) {
              LWD.views.k8s.openReferencePanel('commands', item.cmd);
            } else {
              LWD.app.navigate('k8s');
            }
          }
        });
      }
    });

    // 9. K8s Knowledge & Troubleshooting Playbooks
    var allK8s = (LWD.views && LWD.views.k8s && LWD.views.k8s.getAllCards) ? LWD.views.k8s.getAllCards() : (LWD.K8S_BANK || []);
    allK8s.forEach(function (c) {
      var hay = [c.title, c.question, c.definition, (c.steps || []).join(' '), (c.commands || []).join(' ')].join(' ').toLowerCase();
      if (hay.indexOf(q) >= 0) {
        results.push({
          id: 'res-k8s-' + c.id,
          group: 'K8s 排查與定義',
          icon: 'terminal',
          title: c.title,
          subtitle: c.definition ? c.definition.slice(0, 68) : c.question.slice(0, 68),
          run: function () {
            if (LWD.views.k8s && LWD.views.k8s.focusCardInPlaybook) {
              LWD.views.k8s.focusCardInPlaybook(c.id);
            } else {
              LWD.app.navigate('k8s');
            }
          }
        });
      }
    });

    // 10. Matching actions & routes
    getQuickActions().concat(getNavItems()).forEach(function (item) {
      var hay = (item.title + ' ' + item.subtitle + ' ' + (item.keywords || '')).toLowerCase();
      if (hay.indexOf(q) >= 0) {
        results.push(item);
      }
    });

    return results.slice(0, 28);
  }

  function openPalette() {
    var u = LWD.utils;
    var root = document.getElementById('modal-root');
    if (!root) return;

    var activeIndex = 0;
    var currentItems = [];

    LWD.modals.open({
      title: '全域快速搜尋與指令',
      autoFocus: false,
      bodyHtml:
        '<div class="cmd-search-wrap">' +
          '<span class="cmd-search-icon">' + u.icon('search', 16) + '</span>' +
          '<input type="search" class="cmd-search-input" id="cmd-input" autocomplete="off" placeholder="搜尋任務、工作 Record、OKR、筆記、訂閱或輸入指令...">' +
          '<kbd class="kbd-hint">ESC</kbd>' +
        '</div>' +
        '<div class="cmd-results" id="cmd-results" role="listbox"></div>' +
        '<div class="cmd-footer-bar">' +
          '<span><kbd class="kbd-hint">↑</kbd> <kbd class="kbd-hint">↓</kbd> 選擇</span>' +
          '<span><kbd class="kbd-hint">Enter</kbd> 開啟／執行</span>' +
          '<span><kbd class="kbd-hint">⌘K</kbd> 隨時喚出</span>' +
        '</div>',
      onMount: function (modalRoot) {
        var dialog = modalRoot.querySelector('.modal-dialog');
        if (dialog) dialog.classList.add('cmd-dialog');

        var inputEl = modalRoot.querySelector('#cmd-input');
        var listEl = modalRoot.querySelector('#cmd-results');

        function executeItem(item) {
          if (!item) return;
          LWD.modals.close();
          setTimeout(function () {
            if (typeof item.run === 'function') item.run();
          }, 20);
        }

        function renderResults() {
          currentItems = searchAllData(inputEl.value);
          if (activeIndex >= currentItems.length) activeIndex = 0;

          if (currentItems.length === 0) {
            listEl.innerHTML = '<div class="empty-state" style="padding:28px 16px;"><p class="empty-state-title">找不到符合「' + u.escapeHtml(inputEl.value) + '」的項目</p><p class="empty-state-desc" style="margin:0;">試著換個關鍵字，或清空搜尋框檢視快速指令。</p></div>';
            return;
          }

          var html = '';
          var lastGroup = '';
          currentItems.forEach(function (item, idx) {
            if (item.group !== lastGroup) {
              html += '<div class="cmd-group-title">' + u.escapeHtml(item.group) + '</div>';
              lastGroup = item.group;
            }
            html +=
              '<button type="button" class="cmd-item ' + (idx === activeIndex ? 'active' : '') + '" data-cmd-idx="' + idx + '" role="option" aria-selected="' + (idx === activeIndex ? 'true' : 'false') + '">' +
                '<span class="cmd-item-icon">' + u.icon(item.icon || 'search', 15) + '</span>' +
                '<span class="cmd-item-text">' +
                  '<span class="cmd-item-title">' + u.escapeHtml(item.title) + '</span>' +
                  (item.subtitle ? '<span class="cmd-item-sub">' + u.escapeHtml(item.subtitle) + '</span>' : '') +
                '</span>' +
                '<span class="cmd-item-arrow">' + u.icon('arrow-right', 13) + '</span>' +
              '</button>';
          });
          listEl.innerHTML = html;

          listEl.querySelectorAll('[data-cmd-idx]').forEach(function (btn) {
            btn.addEventListener('click', function () {
              var i = parseInt(btn.getAttribute('data-cmd-idx'), 10);
              executeItem(currentItems[i]);
            });
            btn.addEventListener('mouseenter', function () {
              activeIndex = parseInt(btn.getAttribute('data-cmd-idx'), 10);
              updateHighlight();
            });
          });
        }

        function updateHighlight() {
          listEl.querySelectorAll('[data-cmd-idx]').forEach(function (btn) {
            var i = parseInt(btn.getAttribute('data-cmd-idx'), 10);
            var isAct = i === activeIndex;
            btn.classList.toggle('active', isAct);
            btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
            if (isAct && btn.scrollIntoView) {
              btn.scrollIntoView({ block: 'nearest' });
            }
          });
        }

        inputEl.addEventListener('input', function () {
          activeIndex = 0;
          renderResults();
        });

        inputEl.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (currentItems.length > 0) {
              activeIndex = (activeIndex + 1) % currentItems.length;
              updateHighlight();
            }
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (currentItems.length > 0) {
              activeIndex = (activeIndex - 1 + currentItems.length) % currentItems.length;
              updateHighlight();
            }
          } else if (e.key === 'Enter') {
            e.preventDefault();
            if (currentItems[activeIndex]) {
              executeItem(currentItems[activeIndex]);
            }
          }
        });

        renderResults();
        setTimeout(function () { inputEl.focus(); }, 25);
      }
    });
  }

  function init() {
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openPalette();
      }
    });
  }

  LWD.command = {
    init: init,
    open: openPalette
  };
})(window);
