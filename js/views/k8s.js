/* ==========================================================================
   View: Tech Study Hub & K8s Trainer (溫習區・對照總表・多科目・測驗・閃卡)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  var ui = {
    subjectId: 'k8s', // 'k8s' | custom subject id
    mode: 'study', // study | quiz | flashcard | playbook
    category: 'all',
    query: '',
    // Study Hub state
    activeRecallMask: false,
    revealedMaskIds: {}, // cardId -> boolean (when activeRecallMask is ON)
    refPanel: 'arch', // 'arch' (功能與組件) | 'commands' (常用指令) | 'sheets' (6大對照表)
    cmdGroup: 'all',
    cmdQuery: '',
    activeSheetId: 'cs_incidents',
    editingMnemonicId: null,
    // Quiz session state
    quizQueue: [],
    quizIndex: 0,
    quizSelectedIdx: null,
    quizShuffledOptions: [],
    quizCorrectCount: 0,
    quizWrongIds: [],
    quizFinished: false,
    quizScope: 'random10',
    // Flashcard session state
    flashQueue: [],
    flashIndex: 0,
    flashFlipped: false,
    // Playbook expanded card IDs
    expandedIds: {}
  };

  function getK8sState() {
    var k = LWD.store.getState().k8s;
    return k || { progress: {}, mnemonics: {}, subjects: [], customCards: [] };
  }

  function getSubjects() {
    var builtIn = [{
      id: 'k8s',
      name: 'Kubernetes',
      description: 'K8s 核心架構定義、網路儲存 RBAC、6 大高頻對照表與 11 大線上故障排查 SOP',
      builtIn: true
    }];
    var customs = (getK8sState().subjects || []).map(function (s) {
      return Object.assign({}, s, { builtIn: false });
    });
    return builtIn.concat(customs);
  }

  function getAllCards() {
    var builtIn = (Array.isArray(LWD.K8S_BANK) ? LWD.K8S_BANK : []).map(function (c) {
      return Object.assign({ subjectId: 'k8s' }, c);
    });
    var custom = (getK8sState().customCards || []).map(function (c) {
      return Object.assign({ subjectId: 'k8s' }, c);
    });
    return custom.concat(builtIn);
  }

  function getCardsForSubject(subjId) {
    var target = subjId || ui.subjectId || 'k8s';
    return getAllCards().filter(function (c) { return (c.subjectId || 'k8s') === target; });
  }

  function getProgressMap() {
    return getK8sState().progress || {};
  }

  function getMnemonicsMap() {
    return getK8sState().mnemonics || {};
  }

  function getCardProgress(cardId) {
    var p = getProgressMap()[cardId];
    return p || { mastery: 'unseen', rightCount: 0, wrongCount: 0, intervalDays: 0, nextReviewDate: '', lastReviewedAt: null };
  }

  function isCardDueOrWeak(cardId) {
    var pr = getCardProgress(cardId);
    var today = LWD.utils.todayStr();
    if (pr.mastery === 'learning') return true;
    if (pr.wrongCount > pr.rightCount) return true;
    if (pr.nextReviewDate && pr.nextReviewDate <= today) return true;
    return false;
  }

  function shuffle(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function categoryLabel(catId) {
    var cats = LWD.K8S_CATEGORIES || [];
    var found = cats.find(function (c) { return c.id === catId; });
    return found ? found.label : catId;
  }

  function masteryBadge(pr) {
    var today = LWD.utils.todayStr();
    if (pr.nextReviewDate && pr.nextReviewDate <= today && pr.mastery === 'mastered') {
      return '<span class="badge badge-amber">今日到期複習</span>';
    }
    if (pr.mastery === 'mastered') {
      return '<span class="badge badge-green">已熟練' + (pr.nextReviewDate ? '・' + LWD.utils.formatShortMD(pr.nextReviewDate) + ' 再溫' : '') + '</span>';
    }
    if (pr.mastery === 'learning') return '<span class="badge badge-amber">加強複習</span>';
    return '<span class="badge badge-neutral">未溫習</span>';
  }

  function prepareQuizOptions(card) {
    var opts = (card.options || []).map(function (text, idx) {
      return { text: text, isCorrect: idx === (card.answerIndex || 0) };
    });
    return shuffle(opts);
  }

  function startQuizSession(scopeOverride, specificIds) {
    var subjectCards = getCardsForSubject(ui.subjectId).filter(function (c) {
      return Array.isArray(c.options) && c.options.length >= 2;
    });
    var pool = subjectCards.filter(function (c) {
      return ui.category === 'all' || c.category === ui.category;
    });
    var scope = scopeOverride || ui.quizScope;
    ui.quizScope = scope;

    var selected;
    if (Array.isArray(specificIds) && specificIds.length > 0) {
      selected = getAllCards().filter(function (c) {
        return specificIds.indexOf(c.id) >= 0 && Array.isArray(c.options) && c.options.length >= 2;
      });
    } else if (scope === 'weak') {
      selected = pool.filter(function (c) { return isCardDueOrWeak(c.id) || getCardProgress(c.id).mastery !== 'mastered'; });
      if (selected.length === 0) selected = pool;
      selected = shuffle(selected);
    } else if (scope === 'all') {
      selected = shuffle(pool);
    } else {
      selected = shuffle(pool).slice(0, 10);
    }

    ui.quizQueue = selected.map(function (c) { return c.id; });
    ui.quizIndex = 0;
    ui.quizSelectedIdx = null;
    ui.quizCorrectCount = 0;
    ui.quizWrongIds = [];
    ui.quizFinished = false;
    ui.quizShuffledOptions = selected.length > 0 ? prepareQuizOptions(selected[0]) : [];
  }

  function startFlashSession() {
    var pool = getCardsForSubject(ui.subjectId).filter(function (c) {
      return ui.category === 'all' || c.category === ui.category;
    });
    var due = shuffle(pool.filter(function (c) { return isCardDueOrWeak(c.id); }));
    var dueSet = new Set(due.map(function (c) { return c.id; }));
    var unseen = shuffle(pool.filter(function (c) { return !dueSet.has(c.id) && getCardProgress(c.id).mastery === 'unseen'; }));
    var mastered = shuffle(pool.filter(function (c) { return !dueSet.has(c.id) && getCardProgress(c.id).mastery === 'mastered'; }));
    ui.flashQueue = due.concat(unseen).concat(mastered).map(function (c) { return c.id; });
    ui.flashIndex = 0;
    ui.flashFlipped = false;
  }

  function renderMnemonicBoxHtml(cardId) {
    var u = LWD.utils;
    var note = getMnemonicsMap()[cardId] || '';
    var isEditing = ui.editingMnemonicId === cardId;

    if (isEditing) {
      return (
        '<div class="k8s-mnemonic-edit">' +
          '<div class="k8s-section-label">個人記憶口訣／踩坑備註（自動同步至 Secret Gist）</div>' +
          '<textarea class="textarea" data-mnemonic-input="' + u.escapeHtml(cardId) + '" style="min-height:60px;font-size:12.5px;" placeholder="寫下幫助自己秒記的口訣、真實踩坑案例或重點提示...">' + u.escapeHtml(note) + '</textarea>' +
          '<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:6px;">' +
            '<button type="button" class="btn btn-ghost btn-sm" data-mnemonic-cancel>取消</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-mnemonic-save="' + u.escapeHtml(cardId) + '">儲存口訣</button>' +
          '</div>' +
        '</div>'
      );
    }

    if (note) {
      return (
        '<div class="k8s-mnemonic-note">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:3px;">' +
            '<span class="k8s-mnemonic-label">' + u.icon('lightbulb', 12) + ' 我的記憶口訣</span>' +
            '<button type="button" class="btn btn-ghost btn-sm" style="height:22px;padding:0 6px;font-size:11.5px;" data-mnemonic-open="' + u.escapeHtml(cardId) + '">編輯</button>' +
          '</div>' +
          '<div class="k8s-mnemonic-text">' + u.escapeHtml(note) + '</div>' +
        '</div>'
      );
    }

    return (
      '<div style="margin-top:6px;">' +
        '<button type="button" class="btn btn-ghost btn-sm" style="height:26px;font-size:12px;color:var(--text-tertiary);" data-mnemonic-open="' + u.escapeHtml(cardId) + '">' +
          u.icon('lightbulb', 12) + ' 新增個人記憶口訣／備註' +
        '</button>' +
      '</div>'
    );
  }

  function renderRunbookDetailsHtml(card, opts) {
    var u = LWD.utils;
    var steps = Array.isArray(card.steps) ? card.steps : [];
    var cmds = Array.isArray(card.commands) ? card.commands : [];
    var isMasked = Boolean(opts && opts.masked);

    var innerHtml =
      '<div class="k8s-runbook">' +
        (card.definition
          ? '<div class="k8s-section-box">' +
              '<div class="k8s-section-label">核心定義與原理</div>' +
              '<p class="k8s-def-text">' + u.escapeHtml(card.definition) + '</p>' +
            '</div>'
          : '') +
        (steps.length > 0
          ? '<div class="k8s-section-box">' +
              '<div class="k8s-section-label">實際排查與處理步驟</div>' +
              '<ol class="k8s-steps-list">' +
                steps.map(function (st) { return '<li>' + u.escapeHtml(st) + '</li>'; }).join('') +
              '</ol>' +
            '</div>'
          : '') +
        (cmds.length > 0
          ? '<div class="k8s-section-box">' +
              '<div class="k8s-section-label">常用指令（點擊複製）</div>' +
              '<div class="k8s-cmd-list">' +
                cmds.map(function (cmd) {
                  return (
                    '<div class="k8s-cmd-row">' +
                      '<code class="k8s-cmd-code">' + u.escapeHtml(cmd) + '</code>' +
                      '<button type="button" class="icon-btn" data-copy-cmd="' + u.escapeHtml(cmd) + '" title="複製指令" aria-label="複製指令">' + u.icon('copy', 13) + '</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>'
          : '') +
      '</div>';

    if (isMasked) {
      return (
        '<div class="recall-mask-wrap" data-unmask-card="' + u.escapeHtml(card.id) + '">' +
          '<div class="recall-mask-blur" aria-hidden="true">' + innerHtml + '</div>' +
          '<button type="button" class="recall-mask-overlay">' +
            u.icon('eye', 15) + ' <span>遮罩默背中 — 點擊揭曉定義、排查步驟與指令</span>' +
          '</button>' +
        '</div>'
      );
    }

    return innerHtml + renderMnemonicBoxHtml(card.id);
  }

  /* ========================================================================
     Modals: Subject Editor & Custom Card Editor
     ======================================================================== */
  function openSubjectEditor(existing) {
    var u = LWD.utils;
    var isEdit = Boolean(existing);
    var s = existing || { name: '', description: '' };

    LWD.modals.open({
      title: isEdit ? '編輯溫習科目' : '新增自訂溫習科目',
      bodyHtml:
        '<form id="subject-editor-form">' +
          '<div class="form-group">' +
            '<label class="form-label" for="sf-name">科目名稱 *</label>' +
            '<input type="text" class="input" id="sf-name" required placeholder="例如：AWS Cloud、Docker、系統設計、面試題庫" value="' + u.escapeHtml(s.name) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="sf-desc">簡介說明（選填）</label>' +
            '<textarea class="textarea" id="sf-desc" style="min-height:70px;" placeholder="這個科目的溫習目標或備考範圍...">' + u.escapeHtml(s.description) + '</textarea>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="subject-editor-form" class="btn btn-primary">' + (isEdit ? '儲存科目' : '建立科目') + '</button>',
      onMount: function (root) {
        root.querySelector('#subject-editor-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var name = root.querySelector('#sf-name').value.trim();
          if (!name) return;
          var payload = {
            name: name,
            description: root.querySelector('#sf-desc').value.trim()
          };
          if (isEdit) {
            LWD.store.updateStudySubject(existing.id, payload);
            u.toast('已更新溫習科目', 'success');
          } else {
            var created = LWD.store.addStudySubject(payload);
            ui.subjectId = created.id;
            ui.mode = 'study';
            u.toast('已建立新科目「' + created.name + '」', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  function openCustomCardEditor(existing) {
    var u = LWD.utils;
    var isEdit = Boolean(existing);
    var subjects = getSubjects();
    var c = existing || {
      subjectId: ui.subjectId || 'k8s',
      category: 'troubleshooting',
      difficulty: '自訂',
      title: '',
      question: '',
      options: ['', '', '', ''],
      answerIndex: 0,
      definition: '',
      steps: [],
      commands: []
    };
    var opts = (c.options || []).slice(0, 4);
    while (opts.length < 4) opts.push('');

    LWD.modals.open({
      title: isEdit ? '編輯溫習筆記／題目' : '新增溫習筆記／自訂考題',
      large: true,
      bodyHtml:
        '<form id="k8s-card-form">' +
          '<div class="form-row-3" style="margin-bottom:14px;">' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="kf-subj">所屬科目</label>' +
              '<select class="select" id="kf-subj">' +
                subjects.map(function (s) {
                  return '<option value="' + u.escapeHtml(s.id) + '" ' + ((c.subjectId || 'k8s') === s.id ? 'selected' : '') + '>' + u.escapeHtml(s.name) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="kf-cat">分類</label>' +
              '<select class="select" id="kf-cat">' +
                '<option value="troubleshooting" ' + (c.category === 'troubleshooting' ? 'selected' : '') + '>故障排查實戰</option>' +
                '<option value="core" ' + (c.category === 'core' ? 'selected' : '') + '>核心架構與定義</option>' +
                '<option value="networking" ' + (c.category === 'networking' ? 'selected' : '') + '>網路與流量</option>' +
                '<option value="storage_rbac" ' + (c.category === 'storage_rbac' ? 'selected' : '') + '>儲存與安全 RBAC</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group" style="margin:0;">' +
              '<label class="form-label" for="kf-diff">難度標籤</label>' +
              '<input type="text" class="input" id="kf-diff" placeholder="基礎 / 進階 / 實戰" value="' + u.escapeHtml(c.difficulty || '實戰') + '">' +
            '</div>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-title">主題／概念／事故標題 *</label>' +
            '<input type="text" class="input" id="kf-title" required placeholder="例如：Istio Sidecar 注入失敗、AWS IAM Role 信任策略" value="' + u.escapeHtml(c.title) + '">' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-question">自我提問／考題題目 *</label>' +
            '<textarea class="textarea" id="kf-question" required style="min-height:58px;" placeholder="輸入你想考自己的問題或線上故障情境...">' + u.escapeHtml(c.question) + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-def">核心定義與解析 *</label>' +
            '<textarea class="textarea" id="kf-def" required style="min-height:68px;" placeholder="簡明扼要的核心原理、結論或根因...">' + u.escapeHtml(c.definition) + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-steps">實際排查或重點步驟（每行一步，選填）</label>' +
            '<textarea class="textarea" id="kf-steps" style="min-height:80px;" placeholder="第一步：...&#10;第二步：...">' + u.escapeHtml((c.steps || []).join('\n')) + '</textarea>' +
          '</div>' +
          '<div class="form-group">' +
            '<label class="form-label" for="kf-cmds">常用指令／語法（每行一條，選填）</label>' +
            '<textarea class="textarea mono" id="kf-cmds" style="min-height:56px;font-size:12.5px;" placeholder="kubectl ... / aws ... / ss -tulpn">' + u.escapeHtml((c.commands || []).join('\n')) + '</textarea>' +
          '</div>' +
          '<div class="sync-section" style="margin-top:10px;margin-bottom:0;">' +
            '<div class="sync-section-title" style="margin-bottom:6px;"><span>隨堂測驗選項（選填：填寫至少 2 項即可加入選擇題測驗）</span></div>' +
            '<div class="form-group" style="margin-bottom:8px;">' +
              '<input type="text" class="input" id="kf-opt-0" placeholder="選項 1（請填入「正確答案」）" value="' + u.escapeHtml(opts[0]) + '">' +
            '</div>' +
            '<div class="form-group" style="margin-bottom:8px;">' +
              '<input type="text" class="input" id="kf-opt-1" placeholder="選項 2（干擾選項）" value="' + u.escapeHtml(opts[1]) + '">' +
            '</div>' +
            '<div class="form-row">' +
              '<input type="text" class="input" id="kf-opt-2" placeholder="選項 3（選填）" value="' + u.escapeHtml(opts[2]) + '">' +
              '<input type="text" class="input" id="kf-opt-3" placeholder="選項 4（選填）" value="' + u.escapeHtml(opts[3]) + '">' +
            '</div>' +
          '</div>' +
        '</form>',
      footerHtml:
        '<button type="button" class="btn btn-secondary" data-modal-close>取消</button>' +
        '<button type="submit" form="k8s-card-form" class="btn btn-primary">' + (isEdit ? '儲存變更' : '建立筆記／題目') + '</button>',
      onMount: function (root) {
        root.querySelector('#k8s-card-form').addEventListener('submit', function (e) {
          e.preventDefault();
          var title = root.querySelector('#kf-title').value.trim();
          var question = root.querySelector('#kf-question').value.trim();
          var definition = root.querySelector('#kf-def').value.trim();
          if (!title || !question || !definition) return;

          var rawOpts = [0, 1, 2, 3].map(function (i) {
            return root.querySelector('#kf-opt-' + i).value.trim();
          }).filter(Boolean);

          var payload = {
            subjectId: root.querySelector('#kf-subj').value,
            category: root.querySelector('#kf-cat').value,
            difficulty: root.querySelector('#kf-diff').value.trim() || '自訂',
            title: title,
            question: question,
            definition: definition,
            steps: root.querySelector('#kf-steps').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
            commands: root.querySelector('#kf-cmds').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
            options: rawOpts.length >= 2 ? rawOpts : [],
            answerIndex: 0
          };

          if (isEdit) {
            LWD.store.updateCustomK8sCard(existing.id, payload);
            u.toast('已更新溫習筆記', 'success');
          } else {
            LWD.store.addCustomK8sCard(payload);
            ui.subjectId = payload.subjectId;
            u.toast('已新增溫習筆記', 'success');
          }
          LWD.modals.close();
        });
      }
    });
  }

  /* ========================================================================
     Tab 1: Structured Study Hub (溫習區：對照總表 + 錯題弱點 + 遮罩默背 + 個人口訣)
     ======================================================================== */
  function renderStudyHubHtml(subjectCards, activeSubject) {
    var u = LWD.utils;
    var isK8s = activeSubject.id === 'k8s';
    var sheets = isK8s && Array.isArray(LWD.K8S_CHEATSHEETS) ? LWD.K8S_CHEATSHEETS : [];
    var activeSheet = sheets.find(function (s) { return s.id === ui.activeSheetId; }) || sheets[0];

    var dueOrWeak = subjectCards.filter(function (c) { return isCardDueOrWeak(c.id); });
    var filteredCards = subjectCards.filter(function (c) {
      if (ui.category !== 'all' && c.category !== ui.category) return false;
      if (ui.query.trim()) {
        var q = ui.query.trim().toLowerCase();
        var mnem = getMnemonicsMap()[c.id] || '';
        var hay = [c.title, c.question, c.definition, mnem, (c.steps || []).join(' '), (c.commands || []).join(' ')].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    function renderArchPanelHtml() {
      var feats = Array.isArray(LWD.K8S_FEATURES) ? LWD.K8S_FEATURES : [];
      var comp = LWD.K8S_COMPONENTS || { flow: [], groups: [] };
      return (
        '<div class="panel-body">' +
          '<div class="k8s-ref-subtitle">一、Kubernetes 六大核心功能</div>' +
          '<div class="k8s-feature-grid">' +
            feats.map(function (f) {
              return (
                '<div class="k8s-feature-card">' +
                  '<div class="k8s-feature-head">' +
                    '<strong>' + u.escapeHtml(f.title) + '</strong>' +
                    '<span class="badge badge-blue">' + u.escapeHtml(f.badge) + '</span>' +
                  '</div>' +
                  '<p class="k8s-feature-desc">' + u.escapeHtml(f.desc) + '</p>' +
                  '<div class="k8s-feature-objs mono">' + u.escapeHtml(f.objects) + '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +

          '<div class="k8s-ref-subtitle" style="margin-top:20px;">二、組件協作一條龍（從 kubectl apply 到 Pod 啟動）</div>' +
          '<div class="k8s-flow-list">' +
            (comp.flow || []).map(function (step) {
              return '<div class="k8s-flow-step">' + u.escapeHtml(step) + '</div>';
            }).join('') +
          '</div>' +

          '<div class="k8s-ref-subtitle" style="margin-top:20px;">三、Kubernetes 完整架構組件拆解</div>' +
          '<div class="k8s-comp-groups">' +
            (comp.groups || []).map(function (g) {
              return (
                '<div class="k8s-comp-group">' +
                  '<div class="k8s-comp-group-head">' +
                    '<strong>' + u.escapeHtml(g.title) + '</strong>' +
                    '<span class="badge badge-neutral">' + u.escapeHtml(g.badge) + '</span>' +
                  '</div>' +
                  '<div class="k8s-comp-grid">' +
                    (g.items || []).map(function (it) {
                      return (
                        '<div class="k8s-comp-card">' +
                          '<div class="k8s-comp-name mono">' + u.escapeHtml(it.name) + '</div>' +
                          '<div class="k8s-comp-role">' + u.escapeHtml(it.role) + '</div>' +
                          '<p class="k8s-comp-desc">' + u.escapeHtml(it.desc) + '</p>' +
                        '</div>'
                      );
                    }).join('') +
                  '</div>' +
                '</div>'
              );
            }).join('') +
          '</div>' +
        '</div>'
      );
    }

    function renderCommandsPanelHtml() {
      var groups = Array.isArray(LWD.K8S_COMMAND_GROUPS) ? LWD.K8S_COMMAND_GROUPS : [];
      var cmds = Array.isArray(LWD.K8S_COMMANDS) ? LWD.K8S_COMMANDS : [];
      var cq = ui.cmdQuery.trim().toLowerCase();
      var filtered = cmds.filter(function (item) {
        if (ui.cmdGroup !== 'all' && item.group !== ui.cmdGroup) return false;
        if (cq && (item.cmd + ' ' + item.desc).toLowerCase().indexOf(cq) === -1) return false;
        return true;
      });
      var groupLabelMap = {};
      groups.forEach(function (g) { groupLabelMap[g.id] = g.label; });

      return (
        '<div class="cheatsheet-tabs" style="justify-content:space-between;">' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
            groups.map(function (g) {
              return '<button type="button" class="tag-pill ' + (ui.cmdGroup === g.id ? 'active' : '') + '" data-cmd-group="' + u.escapeHtml(g.id) + '">' + u.escapeHtml(g.label) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="search-box" style="max-width:240px;flex:1 1 180px;">' +
            '<span class="search-box-icon">' + u.icon('search', 14) + '</span>' +
            '<input type="search" class="input" id="k8s-cmd-search" style="height:30px;font-size:12.5px;" placeholder="篩選指令（如 logs / drain / rollout）..." value="' + u.escapeHtml(ui.cmdQuery) + '">' +
          '</div>' +
        '</div>' +
        '<div class="panel-body">' +
          (filtered.length === 0
            ? '<div class="empty-state" style="padding:24px 12px;"><p class="empty-state-desc" style="margin:0;">找不到符合的 kubectl 指令</p></div>'
            : '<div class="k8s-cmdref-list">' +
                filtered.map(function (item) {
                  return (
                    '<div class="k8s-cmdref-row">' +
                      '<div class="k8s-cmdref-main">' +
                        '<div class="k8s-cmdref-code-line">' +
                          '<code class="k8s-cmd-code">' + u.escapeHtml(item.cmd) + '</code>' +
                          '<span class="badge badge-neutral" style="font-size:10.5px;">' + u.escapeHtml(groupLabelMap[item.group] || item.group) + '</span>' +
                        '</div>' +
                        '<div class="k8s-cmdref-desc">' + u.escapeHtml(item.desc) + '</div>' +
                      '</div>' +
                      '<button type="button" class="btn btn-secondary btn-sm" data-copy-cmd="' + u.escapeHtml(item.cmd) + '" title="複製指令">' + u.icon('copy', 12) + ' 複製</button>' +
                    '</div>'
                  );
                }).join('') +
              '</div>') +
        '</div>'
      );
    }

    function renderSheetsPanelHtml() {
      if (!activeSheet) return '';
      return (
        '<div class="cheatsheet-tabs">' +
          sheets.map(function (sh) {
            return (
              '<button type="button" class="tag-pill ' + (sh.id === activeSheet.id ? 'active' : '') + '" data-select-sheet="' + u.escapeHtml(sh.id) + '">' +
                u.escapeHtml(sh.title.replace(/^\d+\.\s*/, '').split('（')[0]) +
              '</button>'
            );
          }).join('') +
        '</div>' +
        '<div class="panel-body">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap;">' +
            '<strong style="font-size:14px;color:var(--text-primary);">' + u.escapeHtml(activeSheet.title) + '</strong>' +
            '<span class="badge badge-blue">' + u.escapeHtml(activeSheet.tag) + '</span>' +
          '</div>' +
          '<div class="cheatsheet-table-wrap">' +
            '<table class="cheatsheet-table">' +
              '<thead><tr>' + activeSheet.columns.map(function (col) { return '<th>' + u.escapeHtml(col) + '</th>'; }).join('') + '</tr></thead>' +
              '<tbody>' +
                activeSheet.rows.map(function (row) {
                  return '<tr>' + row.map(function (cell, idx) {
                    return '<td class="' + (idx === 0 ? 'cs-col-key' : '') + '">' + u.escapeHtml(cell) + '</td>';
                  }).join('') + '</tr>';
                }).join('') +
              '</tbody>' +
            '</table>' +
          '</div>' +
        '</div>'
      );
    }

    var totalCmds = Array.isArray(LWD.K8S_COMMANDS) ? LWD.K8S_COMMANDS.length : 0;
    var cheatSheetSection = isK8s
      ? '<section class="surface-panel study-cheatsheet-panel" id="k8s-ref-hub">' +
          '<div class="panel-header" style="flex-wrap:wrap;gap:10px;">' +
            '<h2 class="panel-title">' + u.icon('book-open', 15) + ' K8s 知識庫總覽（功能組件・常用指令・對照總表）</h2>' +
            '<div class="segmented" role="group" aria-label="切換 K8s 參考模組">' +
              '<button type="button" class="segmented-btn ' + (ui.refPanel === 'arch' ? 'active' : '') + '" data-ref-panel="arch">功能與組件</button>' +
              '<button type="button" class="segmented-btn ' + (ui.refPanel === 'commands' ? 'active' : '') + '" data-ref-panel="commands">常用指令 (' + totalCmds + ')</button>' +
              '<button type="button" class="segmented-btn ' + (ui.refPanel === 'sheets' ? 'active' : '') + '" data-ref-panel="sheets">6 大對照表</button>' +
            '</div>' +
          '</div>' +
          (ui.refPanel === 'arch' ? renderArchPanelHtml() :
            ui.refPanel === 'commands' ? renderCommandsPanelHtml() :
            renderSheetsPanelHtml()) +
        '</section>'
      : '';

    var weakSection =
      '<section class="surface-panel study-weak-panel">' +
        '<div class="panel-header" style="flex-wrap:wrap;gap:8px;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<h2 class="panel-title">' + u.icon('flame', 15) + ' 今日待溫習與弱點集中區</h2>' +
            '<span class="badge ' + (dueOrWeak.length > 0 ? 'badge-amber' : 'badge-green') + ' tabular">' + dueOrWeak.length + ' 題待溫</span>' +
          '</div>' +
          (dueOrWeak.length > 0
            ? '<button type="button" class="btn btn-primary btn-sm" id="study-quiz-weak-btn">' + u.icon('terminal', 13) + ' 立刻只考這些弱點題</button>'
            : '<span class="form-hint">目前沒有待重溫的錯題或到期卡片，保持得很好！</span>') +
        '</div>' +
        (dueOrWeak.length > 0
          ? '<div class="panel-body-flush">' +
              dueOrWeak.slice(0, 6).map(function (c) {
                var pr = getCardProgress(c.id);
                return (
                  '<div class="study-weak-row" data-jump-study-card="' + u.escapeHtml(c.id) + '">' +
                    '<div style="min-width:0;flex:1;">' +
                      '<div class="task-title-line">' +
                        '<span class="task-title">' + u.escapeHtml(c.title) + '</span>' +
                        masteryBadge(pr) +
                      '</div>' +
                      '<p class="task-desc">' + u.escapeHtml(c.question) + '</p>' +
                    '</div>' +
                    '<span class="btn btn-ghost btn-sm">展開溫習 ' + u.icon('arrow-right', 12) + '</span>' +
                  '</div>'
                );
              }).join('') +
            '</div>'
          : '') +
      '</section>';

    return (
      '<div class="study-hub-stack">' +
        weakSection +
        cheatSheetSection +
        '<section class="study-cards-section">' +
          '<div class="study-cards-toolbar">' +
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<h2 style="margin:0;font-size:15.5px;font-weight:600;">' + u.escapeHtml(activeSubject.name) + ' 重點溫習清單（' + filteredCards.length + '）</h2>' +
              '<label class="checkbox-row recall-toggle-pill">' +
                '<input type="checkbox" id="study-mask-toggle" ' + (ui.activeRecallMask ? 'checked' : '') + '>' +
                '<span>' + u.icon('eye-off', 13) + ' 遮罩默背模式（隱藏答案，點擊揭曉）</span>' +
              '</label>' +
            '</div>' +
            '<div class="search-box" style="max-width:280px;">' +
              '<span class="search-box-icon">' + u.icon('search', 15) + '</span>' +
              '<input type="search" class="input" id="study-search" placeholder="篩選重點、口訣或指令..." value="' + u.escapeHtml(ui.query) + '">' +
            '</div>' +
          '</div>' +

          (filteredCards.length === 0
            ? '<div class="surface-panel"><div class="empty-state">' +
                '<p class="empty-state-title">此科目尚無溫習卡片</p>' +
                '<p class="empty-state-desc">點擊右上角「新增筆記／題目」開始累積這個科目的重點與實戰排查步驟。</p>' +
                '<button type="button" class="btn btn-primary btn-sm" id="study-empty-add">' + u.icon('plus', 14) + ' 新增第一張溫習卡</button>' +
              '</div></div>'
            : '<div class="study-card-list" id="study-card-list">' +
                filteredCards.map(function (c) {
                  var pr = getCardProgress(c.id);
                  var isCustom = c.id.indexOf('k8s_custom_') === 0;
                  var isMasked = ui.activeRecallMask && !ui.revealedMaskIds[c.id];
                  return (
                    '<article class="study-note-card" id="study-card-' + u.escapeHtml(c.id) + '">' +
                      '<div class="study-note-head">' +
                        '<div style="min-width:0;flex:1;">' +
                          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">' +
                            '<span class="badge badge-blue">' + u.escapeHtml(categoryLabel(c.category)) + '</span>' +
                            '<span class="badge badge-neutral">' + u.escapeHtml(c.difficulty || '實戰') + '</span>' +
                            masteryBadge(pr) +
                          '</div>' +
                          '<h3 class="study-note-title">' + u.escapeHtml(c.title) + '</h3>' +
                          '<p class="study-note-q">' + u.escapeHtml(c.question) + '</p>' +
                        '</div>' +
                        (isCustom
                          ? '<div style="display:flex;gap:2px;flex-shrink:0;">' +
                              '<button type="button" class="icon-btn" data-edit-k8s="' + u.escapeHtml(c.id) + '" title="編輯" aria-label="編輯卡片">' + u.icon('edit', 14) + '</button>' +
                              '<button type="button" class="icon-btn danger" data-del-k8s="' + u.escapeHtml(c.id) + '" title="刪除" aria-label="刪除卡片">' + u.icon('trash', 14) + '</button>' +
                            '</div>'
                          : '') +
                      '</div>' +

                      renderRunbookDetailsHtml(c, { masked: isMasked }) +

                      '<div class="study-sr-footer">' +
                        '<span class="form-hint">間隔重複溫習打卡：</span>' +
                        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                          '<button type="button" class="btn btn-secondary btn-sm" data-sr-rate="' + u.escapeHtml(c.id) + '" data-sr-mastery="learning" data-sr-days="1">明天再溫 (1天)</button>' +
                          '<button type="button" class="btn btn-secondary btn-sm" data-sr-rate="' + u.escapeHtml(c.id) + '" data-sr-mastery="learning" data-sr-days="3">模糊 (3天)</button>' +
                          '<button type="button" class="btn btn-primary btn-sm" data-sr-rate="' + u.escapeHtml(c.id) + '" data-sr-mastery="mastered" data-sr-days="0">' + u.icon('check', 13) + ' 已記牢</button>' +
                        '</div>' +
                      '</div>' +
                    '</article>'
                  );
                }).join('') +
              '</div>') +
        '</section>' +
      '</div>'
    );
  }

  /* ========================================================================
     Tab 2: Quiz Mode (隨堂測驗)
     ======================================================================== */
  function renderQuizModeHtml(subjectCards) {
    var u = LWD.utils;
    if (ui.quizQueue.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<div class="empty-state-icon">' + u.icon('terminal', 18) + '</div>' +
          '<p class="empty-state-title">此科目或分類下尚無附帶選項的測驗題</p>' +
          '<p class="empty-state-desc">可在「新增筆記／題目」填寫 2～4 個選項，或切換至「溫習區／閃卡記憶」複習。</p>' +
          '<button type="button" class="btn btn-primary btn-sm" id="k8s-restart-quiz">重新抽題</button>' +
        '</div></div>'
      );
    }

    if (ui.quizFinished) {
      var total = ui.quizQueue.length;
      var acc = total > 0 ? Math.round((ui.quizCorrectCount / total) * 100) : 0;
      return (
        '<section class="surface-panel k8s-finish-card">' +
          '<div class="k8s-finish-score tabular">' + ui.quizCorrectCount + ' / ' + total + '</div>' +
          '<h2 class="k8s-finish-title">本輪測驗完成・正確率 ' + acc + '%</h2>' +
          '<p class="page-subtitle" style="margin-bottom:18px;">' +
            (acc >= 85 ? '非常紮實！這批觀念與排查步驟已經掌握得很好。' :
              acc >= 60 ? '表現不錯！建議把答錯的題目點進去重練一次加深肌肉記憶。' :
              '剛好抓出知識盲區！點擊下方「只重練本輪錯題」複習排查步驟最有效。') +
          '</p>' +
          '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">' +
            (ui.quizWrongIds.length > 0
              ? '<button type="button" class="btn btn-primary" id="k8s-retry-wrong">' + u.icon('repeat', 14) + ' 只重練本輪錯題（' + ui.quizWrongIds.length + ' 題）</button>'
              : '') +
            '<button type="button" class="btn ' + (ui.quizWrongIds.length > 0 ? 'btn-secondary' : 'btn-primary') + '" id="k8s-restart-quiz">再來一輪測驗</button>' +
            '<button type="button" class="btn btn-ghost" data-k8s-mode="study">回到溫習區看總表</button>' +
          '</div>' +
        '</section>'
      );
    }

    var cardId = ui.quizQueue[ui.quizIndex];
    var card = getAllCards().find(function (c) { return c.id === cardId; });
    if (!card) {
      startQuizSession();
      return renderQuizModeHtml(subjectCards);
    }

    var pr = getCardProgress(card.id);
    var answered = ui.quizSelectedIdx !== null;
    var letters = ['A', 'B', 'C', 'D'];
    var pct = Math.round(((ui.quizIndex + (answered ? 1 : 0)) / ui.quizQueue.length) * 100);

    return (
      '<section class="surface-panel k8s-quiz-card">' +
        '<div class="k8s-quiz-topbar">' +
          '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
            '<span class="badge badge-blue">' + u.escapeHtml(categoryLabel(card.category)) + '</span>' +
            '<span class="badge badge-neutral">' + u.escapeHtml(card.difficulty || '實戰') + '</span>' +
            masteryBadge(pr) +
          '</div>' +
          '<span class="mono" style="font-size:12px;color:var(--text-tertiary);">第 ' + (ui.quizIndex + 1) + ' / ' + ui.quizQueue.length + ' 題・答對 ' + ui.quizCorrectCount + '</span>' +
        '</div>' +
        '<div class="okr-progress-track" style="margin:0;border-radius:0;border-left:none;border-right:none;height:4px;">' +
          '<div class="okr-progress-fill" style="width:' + pct + '%;"></div>' +
        '</div>' +
        '<div class="k8s-quiz-body">' +
          '<div class="k8s-topic-kicker">' + u.escapeHtml(card.title) + '</div>' +
          '<h2 class="k8s-question-text">' + u.escapeHtml(card.question) + '</h2>' +

          '<div class="k8s-options">' +
            ui.quizShuffledOptions.map(function (opt, idx) {
              var cls = 'k8s-option-btn';
              if (answered) {
                if (opt.isCorrect) cls += ' is-correct';
                else if (idx === ui.quizSelectedIdx && !opt.isCorrect) cls += ' is-wrong';
                else cls += ' is-dim';
              }
              return (
                '<button type="button" class="' + cls + '" data-quiz-pick="' + idx + '" ' + (answered ? 'disabled' : '') + '>' +
                  '<span class="k8s-option-letter">' + letters[idx] + '</span>' +
                  '<span class="k8s-option-text">' + u.escapeHtml(opt.text) + '</span>' +
                '</button>'
              );
            }).join('') +
          '</div>' +

          (answered
            ? '<div class="k8s-answer-reveal">' +
                '<div class="k8s-verdict ' + (ui.quizShuffledOptions[ui.quizSelectedIdx].isCorrect ? 'verdict-ok' : 'verdict-no') + '">' +
                  (ui.quizShuffledOptions[ui.quizSelectedIdx].isCorrect
                    ? u.icon('check-circle', 16) + ' 回答正確！以下是標準定義與實戰排查步驟：'
                    : u.icon('x', 16) + ' 答錯了，已自動加入「溫習區弱點」清單！請檢視正解與步驟：') +
                '</div>' +
                renderRunbookDetailsHtml(card) +
                '<div class="k8s-quiz-next-bar">' +
                  '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(card.id) + '" data-mastery-val="learning">加入弱點重溫</button>' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(card.id) + '" data-mastery-val="mastered">標記已熟練</button>' +
                  '</div>' +
                  '<button type="button" class="btn btn-primary" id="k8s-quiz-next">' +
                    (ui.quizIndex + 1 < ui.quizQueue.length ? '下一題 ' + u.icon('arrow-right', 14) : '檢視測驗成績') +
                  '</button>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>' +
      '</section>'
    );
  }

  /* ========================================================================
     Tab 3: Flashcard Mode (閃卡記憶)
     ======================================================================== */
  function renderFlashcardModeHtml(subjectCards) {
    var u = LWD.utils;
    if (ui.flashQueue.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<p class="empty-state-title">此科目分類下暫無閃卡</p>' +
        '</div></div>'
      );
    }

    var cardId = ui.flashQueue[ui.flashIndex % ui.flashQueue.length];
    var card = getAllCards().find(function (c) { return c.id === cardId; });
    if (!card) {
      startFlashSession();
      return renderFlashcardModeHtml(subjectCards);
    }
    var pr = getCardProgress(card.id);

    return (
      '<section class="surface-panel k8s-flash-card">' +
        '<div class="k8s-quiz-topbar">' +
          '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">' +
            '<span class="badge badge-blue">' + u.escapeHtml(categoryLabel(card.category)) + '</span>' +
            '<span class="badge badge-neutral">' + u.escapeHtml(card.difficulty || '實戰') + '</span>' +
            masteryBadge(pr) +
          '</div>' +
          '<span class="mono" style="font-size:12px;color:var(--text-tertiary);">閃卡 ' + (ui.flashIndex + 1) + ' / ' + ui.flashQueue.length + '</span>' +
        '</div>' +

        '<div class="k8s-flash-body">' +
          '<div class="k8s-topic-kicker">' + u.escapeHtml(card.title) + '</div>' +
          '<h2 class="k8s-question-text" style="margin-bottom:16px;">' + u.escapeHtml(card.question) + '</h2>' +

          (!ui.flashFlipped
            ? '<div class="k8s-flash-prompt">' +
                '<p style="margin:0 0 12px;color:var(--text-tertiary);font-size:13px;">先在腦中回想核心定義與第 1～3 步排查指令，再翻面核對。</p>' +
                '<button type="button" class="btn btn-primary" id="k8s-flip-btn">翻面查看定義與排查步驟</button>' +
              '</div>'
            : '<div class="k8s-answer-reveal">' +
                renderRunbookDetailsHtml(card) +
                '<div class="k8s-rate-bar">' +
                  '<span class="form-hint">自我評估並自動排程下次複習日：</span>' +
                  '<div class="k8s-rate-btns">' +
                    '<button type="button" class="btn btn-danger btn-sm" data-flash-rate="learning" data-flash-days="1" data-card-id="' + u.escapeHtml(card.id) + '">不熟 (明天)</button>' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-flash-rate="learning" data-flash-days="3" data-card-id="' + u.escapeHtml(card.id) + '">有印象 (3天)</button>' +
                    '<button type="button" class="btn btn-primary btn-sm" data-flash-rate="mastered" data-flash-days="0" data-card-id="' + u.escapeHtml(card.id) + '">' + u.icon('check', 14) + ' 已熟練</button>' +
                  '</div>' +
                '</div>' +
              '</div>') +
        '</div>' +

        '<div class="k8s-flash-nav">' +
          '<button type="button" class="btn btn-ghost btn-sm" id="k8s-flash-prev">' + u.icon('chevron-left', 14) + ' 上一張</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="k8s-flash-shuffle">' + u.icon('repeat', 13) + ' 重新洗牌</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="k8s-flash-next">下一張 ' + u.icon('chevron-right', 14) + '</button>' +
        '</div>' +
      '</section>'
    );
  }

  /* ========================================================================
     Tab 4: Playbook Accordion (排查手冊與題庫)
     ======================================================================== */
  function renderPlaybookModeHtml(subjectCards) {
    var u = LWD.utils;
    var q = ui.query.trim().toLowerCase();
    var list = subjectCards.filter(function (c) {
      if (ui.category !== 'all' && c.category !== ui.category) return false;
      if (q) {
        var mnem = getMnemonicsMap()[c.id] || '';
        var hay = [c.title, c.question, c.definition, mnem, (c.steps || []).join(' '), (c.commands || []).join(' ')].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    if (list.length === 0) {
      return (
        '<div class="surface-panel"><div class="empty-state">' +
          '<p class="empty-state-title">找不到符合關鍵字的知識或排查手冊</p>' +
        '</div></div>'
      );
    }

    return (
      '<div class="k8s-playbook-list">' +
      list.map(function (c) {
        var pr = getCardProgress(c.id);
        var isOpen = Boolean(ui.expandedIds[c.id]);
        var isCustom = c.id.indexOf('k8s_custom_') === 0;
        return (
          '<article class="k8s-playbook-item">' +
            '<div class="k8s-playbook-head" data-pb-toggle="' + u.escapeHtml(c.id) + '" role="button" tabindex="0" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">' +
                  '<span class="badge badge-blue">' + u.escapeHtml(categoryLabel(c.category)) + '</span>' +
                  '<span class="badge badge-neutral">' + u.escapeHtml(c.difficulty || '實戰') + '</span>' +
                  masteryBadge(pr) +
                '</div>' +
                '<h3 class="k8s-playbook-title">' + u.escapeHtml(c.title) + '</h3>' +
                '<p class="k8s-playbook-sub">' + u.escapeHtml(c.question) + '</p>' +
              '</div>' +
              '<span class="subtask-chevron ' + (isOpen ? 'open' : '') + '">' + u.icon('chevron-down', 16) + '</span>' +
            '</div>' +
            (isOpen
              ? '<div class="k8s-playbook-body">' +
                  renderRunbookDetailsHtml(c) +
                  '<div class="k8s-playbook-actions">' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                      '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(c.id) + '" data-mastery-val="learning">加入弱點重溫</button>' +
                      '<button type="button" class="btn btn-secondary btn-sm" data-set-mastery="' + u.escapeHtml(c.id) + '" data-mastery-val="mastered">標記已熟練</button>' +
                    '</div>' +
                    (isCustom
                      ? '<div style="display:flex;gap:4px;">' +
                          '<button type="button" class="icon-btn" data-edit-k8s="' + u.escapeHtml(c.id) + '" title="編輯卡片" aria-label="編輯卡片">' + u.icon('edit', 14) + '</button>' +
                          '<button type="button" class="icon-btn danger" data-del-k8s="' + u.escapeHtml(c.id) + '" title="刪除卡片" aria-label="刪除卡片">' + u.icon('trash', 14) + '</button>' +
                        '</div>'
                      : '') +
                  '</div>' +
                '</div>'
              : '') +
          '</article>'
        );
      }).join('') +
      '</div>'
    );
  }

  /* ========================================================================
     Main Render
     ======================================================================== */
  function render(container) {
    var u = LWD.utils;
    var subjects = getSubjects();
    var activeSubject = subjects.find(function (s) { return s.id === ui.subjectId; }) || subjects[0];
    ui.subjectId = activeSubject.id;

    var allCards = getAllCards();
    var subjectCards = getCardsForSubject(activeSubject.id);
    var prog = getProgressMap();

    var masteredCount = subjectCards.filter(function (c) { return prog[c.id] && prog[c.id].mastery === 'mastered'; }).length;
    var dueWeakCount = subjectCards.filter(function (c) { return isCardDueOrWeak(c.id); }).length;
    var masteryPct = subjectCards.length > 0 ? Math.round((masteredCount / subjectCards.length) * 100) : 0;
    var mnemonicCount = subjectCards.filter(function (c) { return Boolean(getMnemonicsMap()[c.id]); }).length;

    if (ui.mode === 'quiz' && ui.quizQueue.length === 0) startQuizSession();
    if (ui.mode === 'flashcard' && ui.flashQueue.length === 0) startFlashSession();

    container.innerHTML =
      '<div class="page-header">' +
        '<div class="page-title-group">' +
          '<h1 class="page-title">技術溫習與測驗</h1>' +
          '<p class="page-subtitle">' + u.escapeHtml(activeSubject.description || '結構化溫習對照總表、遮罩默背、個人記憶口訣與實戰隨堂測驗，離線也能刷題。') + '</p>' +
        '</div>' +
        '<div class="page-actions">' +
          '<button type="button" class="btn btn-secondary" id="k8s-add-subject-btn">' + u.icon('plus', 14) + ' 新增科目</button>' +
          '<button type="button" class="btn btn-primary" id="k8s-add-custom-btn">' + u.icon('plus', 15) + ' 新增筆記／題目</button>' +
        '</div>' +
      '</div>' +

      // Multi-subject Switcher Bar
      '<div class="subject-bar" role="tablist" aria-label="切換溫習科目">' +
        subjects.map(function (s) {
          var cnt = getCardsForSubject(s.id).length;
          var isAct = s.id === activeSubject.id;
          return (
            '<button type="button" class="subject-pill ' + (isAct ? 'active' : '') + '" data-select-subject="' + u.escapeHtml(s.id) + '" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '">' +
              '<span>' + u.escapeHtml(s.name) + '</span>' +
              '<span class="subject-pill-count tabular">' + cnt + '</span>' +
            '</button>'
          );
        }).join('') +
        (!activeSubject.builtIn
          ? '<div style="margin-left:auto;display:inline-flex;gap:4px;">' +
              '<button type="button" class="icon-btn" id="subj-edit-cur" title="編輯此科目" aria-label="編輯科目">' + u.icon('edit', 14) + '</button>' +
              '<button type="button" class="icon-btn danger" id="subj-del-cur" title="刪除此科目" aria-label="刪除科目">' + u.icon('trash', 14) + '</button>' +
            '</div>'
          : '') +
      '</div>' +

      '<section class="habit-summary-row" aria-label="溫習進度摘要">' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>本科熟練進度</span>' + u.icon('terminal', 14) + '</div>' +
          '<div class="metric-value" style="margin-top:6px;">' + masteredCount + '<span style="font-size:15px;font-weight:500;color:var(--text-tertiary);"> / ' + subjectCards.length + ' (' + masteryPct + '%)</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>今日待溫／弱點</span></div>' +
          '<div class="metric-value" style="margin-top:6px;' + (dueWeakCount > 0 ? 'color:var(--accent-amber);' : '') + '">' + dueWeakCount + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">題</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>個人口訣筆記</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + mnemonicCount + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">則</span></div>' +
        '</div>' +
        '<div class="habit-stat-box">' +
          '<div class="metric-label"><span>已建立溫習科目</span></div>' +
          '<div class="metric-value" style="margin-top:6px;">' + subjects.length + ' <span style="font-size:13px;font-weight:500;color:var(--text-tertiary);">科（共 ' + allCards.length + ' 題）</span></div>' +
        '</div>' +
      '</section>' +

      '<div class="toolbar" style="justify-content:space-between;">' +
        '<div class="segmented" role="group" aria-label="溫習與測驗模式">' +
          '<button type="button" class="segmented-btn ' + (ui.mode === 'study' ? 'active' : '') + '" data-k8s-mode="study">溫習區</button>' +
          '<button type="button" class="segmented-btn ' + (ui.mode === 'quiz' ? 'active' : '') + '" data-k8s-mode="quiz">隨堂測驗</button>' +
          '<button type="button" class="segmented-btn ' + (ui.mode === 'flashcard' ? 'active' : '') + '" data-k8s-mode="flashcard">閃卡記憶</button>' +
          '<button type="button" class="segmented-btn ' + (ui.mode === 'playbook' ? 'active' : '') + '" data-k8s-mode="playbook">排查手冊 (' + subjectCards.length + ')</button>' +
        '</div>' +

        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;flex:1;justify-content:flex-end;">' +
          '<select class="select" id="k8s-cat-filter" style="width:auto;" aria-label="分類篩選">' +
            (LWD.K8S_CATEGORIES || []).map(function (cat) {
              return '<option value="' + cat.id + '" ' + (ui.category === cat.id ? 'selected' : '') + '>' + u.escapeHtml(cat.label) + '</option>';
            }).join('') +
          '</select>' +
          (ui.mode === 'quiz'
            ? '<select class="select" id="k8s-quiz-scope" style="width:auto;" aria-label="出題範圍">' +
                '<option value="random10" ' + (ui.quizScope === 'random10' ? 'selected' : '') + '>隨機 10 題</option>' +
                '<option value="weak" ' + (ui.quizScope === 'weak' ? 'selected' : '') + '>專攻不熟與錯題</option>' +
                '<option value="all" ' + (ui.quizScope === 'all' ? 'selected' : '') + '>全部題目</option>' +
              '</select>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="k8s-new-round">' + u.icon('repeat', 13) + ' 重新抽題</button>'
            : '') +
          (ui.mode === 'playbook'
            ? '<div class="search-box" style="max-width:280px;">' +
                '<span class="search-box-icon">' + u.icon('search', 15) + '</span>' +
                '<input type="search" class="input" id="k8s-search" placeholder="搜尋錯誤如 OOMKilled / DNS / RBAC..." value="' + u.escapeHtml(ui.query) + '">' +
              '</div>'
            : '') +
        '</div>' +
      '</div>' +

      '<div id="k8s-stage">' +
        (ui.mode === 'study' ? renderStudyHubHtml(subjectCards, activeSubject) :
          ui.mode === 'quiz' ? renderQuizModeHtml(subjectCards) :
          ui.mode === 'flashcard' ? renderFlashcardModeHtml(subjectCards) :
          renderPlaybookModeHtml(subjectCards)) +
      '</div>';

    // Top-level bindings
    container.querySelector('#k8s-add-subject-btn').addEventListener('click', function () {
      openSubjectEditor(null);
    });
    container.querySelector('#k8s-add-custom-btn').addEventListener('click', function () {
      openCustomCardEditor(null);
    });

    container.querySelectorAll('[data-select-subject]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextSubj = btn.getAttribute('data-select-subject');
        if (nextSubj === ui.subjectId) return;
        ui.subjectId = nextSubj;
        ui.category = 'all';
        ui.query = '';
        ui.editingMnemonicId = null;
        startQuizSession();
        startFlashSession();
        render(container);
      });
    });

    var editSubjBtn = container.querySelector('#subj-edit-cur');
    if (editSubjBtn) {
      editSubjBtn.addEventListener('click', function () { openSubjectEditor(activeSubject); });
    }
    var delSubjBtn = container.querySelector('#subj-del-cur');
    if (delSubjBtn) {
      delSubjBtn.addEventListener('click', async function () {
        var ok = await LWD.modals.confirm({
          title: '刪除溫習科目',
          message: '確定要刪除「' + activeSubject.name + '」及其底下所有筆記與考題嗎？',
          confirmText: '刪除',
          danger: true
        });
        if (ok) {
          var idToDel = activeSubject.id;
          ui.subjectId = 'k8s';
          LWD.store.deleteStudySubject(idToDel);
          u.toast('已刪除溫習科目', 'info');
        }
      });
    }

    container.querySelectorAll('[data-k8s-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = btn.getAttribute('data-k8s-mode');
        if (next === ui.mode) return;
        ui.mode = next;
        ui.editingMnemonicId = null;
        if (ui.mode === 'quiz') startQuizSession();
        if (ui.mode === 'flashcard') startFlashSession();
        render(container);
      });
    });

    container.querySelector('#k8s-cat-filter').addEventListener('change', function (e) {
      ui.category = e.target.value;
      if (ui.mode === 'quiz') startQuizSession();
      if (ui.mode === 'flashcard') startFlashSession();
      render(container);
    });

    var scopeSel = container.querySelector('#k8s-quiz-scope');
    if (scopeSel) {
      scopeSel.addEventListener('change', function (e) {
        startQuizSession(e.target.value);
        render(container);
      });
    }

    var newRoundBtn = container.querySelector('#k8s-new-round');
    if (newRoundBtn) {
      newRoundBtn.addEventListener('click', function () {
        startQuizSession();
        render(container);
      });
    }

    var searchInput = container.querySelector('#k8s-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        ui.query = e.target.value;
        var stage = container.querySelector('#k8s-stage');
        stage.innerHTML = renderPlaybookModeHtml(getCardsForSubject(ui.subjectId));
        bindStageEvents(stage, container);
      });
    }

    bindStageEvents(container.querySelector('#k8s-stage'), container);
  }

  function bindStageEvents(stage, container) {
    var u = LWD.utils;
    var store = LWD.store;

    // Copy commands
    stage.querySelectorAll('[data-copy-cmd]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var cmd = btn.getAttribute('data-copy-cmd');
        u.copyToClipboard(cmd).then(function () {
          u.toast('已複製指令', 'success');
        });
      });
    });

    // Study Hub: Reference Panel tab switch (功能與組件 / 常用指令 / 6 大對照表)
    stage.querySelectorAll('[data-ref-panel]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.refPanel = btn.getAttribute('data-ref-panel');
        render(container);
      });
    });

    stage.querySelectorAll('[data-cmd-group]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.cmdGroup = btn.getAttribute('data-cmd-group');
        render(container);
      });
    });

    var cmdSearch = stage.querySelector('#k8s-cmd-search');
    if (cmdSearch) {
      cmdSearch.addEventListener('input', function (e) {
        ui.cmdQuery = e.target.value;
        var pos = cmdSearch.selectionStart;
        render(container);
        var nextInp = container.querySelector('#k8s-cmd-search');
        if (nextInp) {
          nextInp.focus();
          if (typeof pos === 'number') nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    // Study Hub: Cheat Sheet tab switch
    stage.querySelectorAll('[data-select-sheet]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.activeSheetId = btn.getAttribute('data-select-sheet');
        render(container);
      });
    });

    // Study Hub: Quiz weak/due cards directly
    var quizWeakBtn = stage.querySelector('#study-quiz-weak-btn');
    if (quizWeakBtn) {
      quizWeakBtn.addEventListener('click', function () {
        var ids = getCardsForSubject(ui.subjectId).filter(function (c) { return isCardDueOrWeak(c.id); }).map(function (c) { return c.id; });
        ui.mode = 'quiz';
        startQuizSession('weak', ids);
        render(container);
      });
    }

    // Study Hub: Jump to card in list
    stage.querySelectorAll('[data-jump-study-card]').forEach(function (row) {
      row.addEventListener('click', function () {
        var id = row.getAttribute('data-jump-study-card');
        var el = document.getElementById('study-card-' + id);
        if (el && el.scrollIntoView) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('study-card-highlight');
          setTimeout(function () { el.classList.remove('study-card-highlight'); }, 1200);
        }
      });
    });

    // Study Hub: Active Recall Mask toggle & individual unmask
    var maskToggle = stage.querySelector('#study-mask-toggle');
    if (maskToggle) {
      maskToggle.addEventListener('change', function () {
        ui.activeRecallMask = maskToggle.checked;
        ui.revealedMaskIds = {};
        render(container);
      });
    }

    stage.querySelectorAll('[data-unmask-card]').forEach(function (wrap) {
      wrap.addEventListener('click', function () {
        var id = wrap.getAttribute('data-unmask-card');
        ui.revealedMaskIds[id] = true;
        render(container);
      });
    });

    // Study Hub: Search inside Study Hub
    var studySearch = stage.querySelector('#study-search');
    if (studySearch) {
      studySearch.addEventListener('input', function (e) {
        ui.query = e.target.value;
        var pos = studySearch.selectionStart;
        render(container);
        var nextInp = container.querySelector('#study-search');
        if (nextInp) {
          nextInp.focus();
          if (typeof pos === 'number') nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    var studyEmptyAdd = stage.querySelector('#study-empty-add');
    if (studyEmptyAdd) {
      studyEmptyAdd.addEventListener('click', function () { openCustomCardEditor(null); });
    }

    // Study Hub: Spaced Repetition buttons
    stage.querySelectorAll('[data-sr-rate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-sr-rate');
        var mastery = btn.getAttribute('data-sr-mastery');
        var days = parseInt(btn.getAttribute('data-sr-days'), 10) || 0;
        var res = store.setK8sCardMastery(id, mastery, days > 0 ? days : undefined);
        u.toast('已記錄溫習進度，下次建議複習：' + res.nextReviewDate, 'success');
      });
    });

    // Personal Mnemonic Note editing
    stage.querySelectorAll('[data-mnemonic-open]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        ui.editingMnemonicId = btn.getAttribute('data-mnemonic-open');
        render(container);
        var ta = container.querySelector('[data-mnemonic-input="' + ui.editingMnemonicId + '"]');
        if (ta) ta.focus();
      });
    });

    stage.querySelectorAll('[data-mnemonic-cancel]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        ui.editingMnemonicId = null;
        render(container);
      });
    });

    stage.querySelectorAll('[data-mnemonic-save]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var id = btn.getAttribute('data-mnemonic-save');
        var ta = stage.querySelector('[data-mnemonic-input="' + id + '"]');
        ui.editingMnemonicId = null;
        store.setK8sMnemonic(id, ta ? ta.value : '');
        u.toast('已儲存個人記憶口訣', 'success');
      });
    });

    // Quiz bindings
    stage.querySelectorAll('[data-quiz-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (ui.quizSelectedIdx !== null) return;
        var idx = parseInt(btn.getAttribute('data-quiz-pick'), 10);
        ui.quizSelectedIdx = idx;
        var cardId = ui.quizQueue[ui.quizIndex];
        var isCorrect = ui.quizShuffledOptions[idx] && ui.quizShuffledOptions[idx].isCorrect;
        if (isCorrect) ui.quizCorrectCount += 1;
        else ui.quizWrongIds.push(cardId);
        store.recordK8sQuizResult(cardId, isCorrect);
      });
    });

    var nextQuizBtn = stage.querySelector('#k8s-quiz-next');
    if (nextQuizBtn) {
      nextQuizBtn.addEventListener('click', function () {
        if (ui.quizIndex + 1 < ui.quizQueue.length) {
          ui.quizIndex += 1;
          ui.quizSelectedIdx = null;
          var nextCard = getAllCards().find(function (c) { return c.id === ui.quizQueue[ui.quizIndex]; });
          ui.quizShuffledOptions = nextCard ? prepareQuizOptions(nextCard) : [];
        } else {
          ui.quizFinished = true;
        }
        render(container);
      });
    }

    var restartBtn = stage.querySelector('#k8s-restart-quiz');
    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        startQuizSession();
        render(container);
      });
    }

    var retryWrongBtn = stage.querySelector('#k8s-retry-wrong');
    if (retryWrongBtn) {
      retryWrongBtn.addEventListener('click', function () {
        var wrongs = ui.quizWrongIds.slice();
        startQuizSession(ui.quizScope, wrongs);
        render(container);
      });
    }

    // Flashcard controls
    var flipBtn = stage.querySelector('#k8s-flip-btn');
    if (flipBtn) {
      flipBtn.addEventListener('click', function () {
        ui.flashFlipped = true;
        render(container);
      });
    }

    stage.querySelectorAll('[data-flash-rate]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cardId = btn.getAttribute('data-card-id');
        var val = btn.getAttribute('data-flash-rate');
        var days = parseInt(btn.getAttribute('data-flash-days'), 10) || 0;
        ui.flashFlipped = false;
        ui.flashIndex = (ui.flashIndex + 1) % Math.max(ui.flashQueue.length, 1);
        store.setK8sCardMastery(cardId, val, days > 0 ? days : undefined);
      });
    });

    var fPrev = stage.querySelector('#k8s-flash-prev');
    if (fPrev) {
      fPrev.addEventListener('click', function () {
        ui.flashFlipped = false;
        ui.flashIndex = (ui.flashIndex - 1 + ui.flashQueue.length) % ui.flashQueue.length;
        render(container);
      });
    }
    var fNext = stage.querySelector('#k8s-flash-next');
    if (fNext) {
      fNext.addEventListener('click', function () {
        ui.flashFlipped = false;
        ui.flashIndex = (ui.flashIndex + 1) % ui.flashQueue.length;
        render(container);
      });
    }
    var fShuffle = stage.querySelector('#k8s-flash-shuffle');
    if (fShuffle) {
      fShuffle.addEventListener('click', function () {
        startFlashSession();
        u.toast('已重新洗牌閃卡', 'info');
        render(container);
      });
    }

    // Playbook accordion toggle
    stage.querySelectorAll('[data-pb-toggle]').forEach(function (head) {
      var toggle = function () {
        var id = head.getAttribute('data-pb-toggle');
        ui.expandedIds[id] = !ui.expandedIds[id];
        stage.innerHTML = renderPlaybookModeHtml(getCardsForSubject(ui.subjectId));
        bindStageEvents(stage, container);
      };
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      });
    });

    // Manual mastery tagging
    stage.querySelectorAll('[data-set-mastery]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-set-mastery');
        var val = btn.getAttribute('data-mastery-val');
        store.setK8sCardMastery(id, val);
        u.toast(val === 'mastered' ? '已標記為「已熟練」' : '已加入「溫習區弱點」', 'success');
      });
    });

    // Edit / delete custom cards
    stage.querySelectorAll('[data-edit-k8s]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-edit-k8s');
        var target = getAllCards().find(function (c) { return c.id === id; });
        if (target) openCustomCardEditor(target);
      });
    });

    stage.querySelectorAll('[data-del-k8s]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        var id = btn.getAttribute('data-del-k8s');
        var ok = await LWD.modals.confirm({
          title: '刪除溫習筆記',
          message: '確定要刪除這張自訂溫習筆記／題目嗎？',
          confirmText: '刪除',
          danger: true
        });
        if (ok) {
          store.deleteCustomK8sCard(id);
          u.toast('已刪除溫習筆記', 'info');
        }
      });
    });
  }

  function focusCardInPlaybook(cardId) {
    var target = getAllCards().find(function (c) { return c.id === cardId; });
    if (target && target.subjectId) {
      ui.subjectId = target.subjectId;
    }
    ui.mode = 'playbook';
    ui.category = 'all';
    ui.query = '';
    ui.expandedIds[cardId] = true;
    LWD.app.navigate('k8s');
  }

  function openReferencePanel(panelName, cmdQuery) {
    ui.subjectId = 'k8s';
    ui.mode = 'study';
    ui.refPanel = panelName || 'arch';
    if (typeof cmdQuery === 'string') {
      ui.cmdGroup = 'all';
      ui.cmdQuery = cmdQuery;
    }
    LWD.app.navigate('k8s');
  }

  LWD.views = LWD.views || {};
  LWD.views.k8s = {
    render: render,
    openEditor: openCustomCardEditor,
    openSubjectEditor: openSubjectEditor,
    focusCardInPlaybook: focusCardInPlaybook,
    openReferencePanel: openReferencePanel,
    getAllCards: getAllCards
  };
})(window);
